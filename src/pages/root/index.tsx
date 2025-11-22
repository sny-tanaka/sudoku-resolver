import { useState } from 'react';

import { Button, FormControlLabel, Switch, TextField } from '@mui/material';

import styles from './style.module.scss';

import { Board } from '@/components/Board/Board';
import { Cell } from '@/types';

const DEFAULT_CELLS: Cell[] = Array.from({ length: 81 }, (_, index) => {
  const row = Math.floor(index / 9);
  const col = index % 9;
  const block = Math.floor(row / 3) * 3 + Math.floor(col / 3);
  return {
    value: null,
    row,
    col,
    block,
    candidates: [],
  };
});

export const Page = () => {
  const [input, setInput] = useState('');
  const [cells, setCells] = useState<Cell[]>(DEFAULT_CELLS);
  const [calculating, setCalculating] = useState(false);
  const [watchStep, setWatchStep] = useState(false);
  const [stepDelay, setStepDelay] = useState(100);

  const onSetCells = () => {
    const rows = input.split('\n');
    const newCells: Cell[] = [];

    rows.forEach((rowString, rowIndex) => {
      const values = rowString.split('').map((char) => parseInt(char, 10));
      values.forEach((value, colIndex) => {
        const block = Math.floor(rowIndex / 3) * 3 + Math.floor(colIndex / 3);
        newCells.push({
          value: value === 0 ? null : value,
          row: rowIndex,
          col: colIndex,
          block,
          candidates: [],
        });
      });
    });

    if (newCells.length === 81) {
      setCells(newCells);
    } else {
      alert('入力が不正です。9x9の盤面を入力してください。');
    }
  };

  const setCellsWithStep = async (newCells: Cell[]) => {
    setCells(newCells);
    if (watchStep) {
      await new Promise((resolve) => setTimeout(resolve, stepDelay));
    }
  };

  const removeOtherCellCandidates = (cells: Cell[], targetCell: Cell, num: number) => {
    // 確定時に同じ行・列・ブロックの他のセルから候補を削除
    cells.forEach((cell) => {
      if (
        cell !== targetCell &&
        cell.value === null &&
        (cell.row === targetCell.row ||
          cell.col === targetCell.col ||
          cell.block === targetCell.block)
      ) {
        cell.candidates = cell.candidates.filter((candidate) => candidate !== num);
      }
    });
  };

  const horizontalCandidates = (cells: Cell[], row: number): number[] => {
    const existingNumbers = cells
      .filter((cell) => cell.row === row && cell.value !== null)
      .map((cell) => cell.value) as number[];
    return Array.from({ length: 9 }, (_, index) => index + 1).filter(
      (num) => !existingNumbers.includes(num)
    );
  };

  const verticalCandidates = (cells: Cell[], col: number): number[] => {
    const existingNumbers = cells
      .filter((cell) => cell.col === col && cell.value !== null)
      .map((cell) => cell.value) as number[];
    return Array.from({ length: 9 }, (_, index) => index + 1).filter(
      (num) => !existingNumbers.includes(num)
    );
  };

  const blockCandidates = (cells: Cell[], block: number): number[] => {
    const existingNumbers = cells
      .filter((cell) => cell.block === block && cell.value !== null)
      .map((cell) => cell.value) as number[];
    return Array.from({ length: 9 }, (_, index) => index + 1).filter(
      (num) => !existingNumbers.includes(num)
    );
  };

  const findAndSetHiddenSingles = async (
    cells: Cell[],
    filterCondition: (cell: Cell, index: number) => boolean
  ) => {
    const targetCells = cells.filter(
      (cell, index) => cell.value === null && filterCondition(cell, index)
    );
    const candidateCount: { [key: number]: number } = {};

    targetCells.forEach((cell) => {
      cell.candidates.forEach((candidate) => {
        candidateCount[candidate] = (candidateCount[candidate] || 0) + 1;
      });
    });

    for (const [numStr, count] of Object.entries(candidateCount)) {
      const num = parseInt(numStr, 10);
      if (count === 1) {
        const targetCell = targetCells.find((cell) => cell.candidates.includes(num));
        if (targetCell) {
          targetCell.value = num;
          targetCell.candidates = [];
          removeOtherCellCandidates(cells, targetCell, num);
          await setCellsWithStep([...cells]);
        }
      }
    }
  };

  const resolve = async (count: number, cells: Cell[]) => {
    // すべて埋まっていたら終了
    if (cells.every((cell) => cell.value !== null)) {
      return;
    }

    // 防止策: 無限ループ回避のため、一定回数以上は処理を中断
    if (count > 100) {
      alert('解決できませんでした。');
      return;
    }

    // 1マスずつ候補をすべて埋める
    for (const [index, cell] of cells.entries()) {
      // すでに値が入っている場合はスキップ
      if (cell.value !== null) continue;

      const hCandidates = horizontalCandidates(cells, cell.row);
      const vCandidates = verticalCandidates(cells, cell.col);
      const bCandidates = blockCandidates(cells, cell.block);
      const candidates = hCandidates.filter(
        (num) => vCandidates.includes(num) && bCandidates.includes(num)
      );

      // 候補が変わっていなければスキップ
      if (
        candidates.length === cell.candidates.length &&
        candidates.every((num) => cell.candidates.includes(num))
      ) {
        continue;
      }

      cell.candidates = candidates;
      cells[index] = cell;

      await setCellsWithStep([...cells]);
    }

    // 候補が1つだけのマスを確定
    for (const cell of cells) {
      if (cell.value === null && cell.candidates.length === 1) {
        cell.value = cell.candidates[0];
        cell.candidates = [];
        removeOtherCellCandidates(cells, cell, cell.value);
        await setCellsWithStep([...cells]);
      }
    }

    // 同行に同じ候補が1つだけの数字があれば確定
    for (let row = 0; row < 9; row++) {
      await findAndSetHiddenSingles(cells, (cell) => cell.row === row);
    }

    // // 同列に同じ候補が1つだけの数字があれば確定
    for (let col = 0; col < 9; col++) {
      await findAndSetHiddenSingles(cells, (cell) => cell.col === col);
    }

    // // 同ブロックに同じ候補が1つだけの数字があれば確定
    for (let block = 0; block < 9; block++) {
      await findAndSetHiddenSingles(cells, (cell) => cell.block === block);
    }

    // 再帰的に解く
    await resolve(count + 1, cells);
  };

  const onClickResolve = async () => {
    setCalculating(true);
    await resolve(0, cells);
    setCalculating(false);
  };

  return (
    <div className={styles.container}>
      <Board cells={cells} />
      <TextField
        label="初期盤面 空欄は0で入力"
        variant="outlined"
        multiline
        rows={9}
        fullWidth
        className={styles.textarea}
        onChange={(e) => {
          setInput(e.target.value);
        }}
      />
      <div className={styles.buttons}>
        <Button onClick={() => setCells(DEFAULT_CELLS)}>盤面をクリア</Button>
        <Button onClick={onSetCells}>初期盤面を設定</Button>
        <Button
          onClick={onClickResolve}
          disabled={calculating}
        >
          計算
        </Button>
      </div>
      <FormControlLabel
        control={
          <Switch
            checked={watchStep}
            onChange={() => setWatchStep(!watchStep)}
          />
        }
        label="ステップ実行"
      />
      <TextField
        label="ステップ実行の遅延時間 (ms)"
        type="number"
        value={stepDelay}
        onChange={(e) => setStepDelay(parseInt(e.target.value, 10))}
        disabled={!watchStep}
        className={styles.textarea}
      />
    </div>
  );
};
