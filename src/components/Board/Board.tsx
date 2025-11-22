import styles from './style.module.scss';

import { Cell } from '@/types';

type Props = {
  cells: Cell[];
};

const BLOCK_NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export const Board = ({ cells }: Props) => {
  return (
    <div className={styles.board}>
      {BLOCK_NUMBERS.map((blockNumber) => (
        <Block
          key={`block-${blockNumber}`}
          cells={cells.filter((cell) => cell.block === blockNumber)}
        />
      ))}
    </div>
  );
};

const BLOCK_SIZE = [0, 1, 2];

const Block = ({ cells }: Props) => {
  // cellsの中で最もrowが小さいものを取得
  const topRowNumber = cells.reduce((min, cell) => Math.min(min, cell.row), Infinity);

  return (
    <div className={styles.block}>
      {BLOCK_SIZE.map((i) => (
        <div
          className={styles.row}
          key={`row-${topRowNumber + i}`}
        >
          {cells
            .filter((cell) => cell.row === topRowNumber + i)
            .sort((a, b) => a.col - b.col)
            .map((cell) => (
              <div
                key={`cell-${cell.row}-${cell.col}`}
                className={styles.cell}
              >
                {cell.value !== null ? (
                  <>{cell.value}</>
                ) : (
                  <Candidate candidates={cell.candidates} />
                )}
              </div>
            ))}
        </div>
      ))}
    </div>
  );
};

const Candidate = ({ candidates }: { candidates: number[] }) => {
  return (
    <div className={styles.candidate}>
      {Array.from({ length: 9 }, (_, index) => index + 1).map((num) => (
        <div
          key={`candidate-${num}`}
          className={styles.candidateNumber}
        >
          {candidates.includes(num) ? num : ''}
        </div>
      ))}
    </div>
  );
};
