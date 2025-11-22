export type Cell = {
  value: number | null;
  row: number;
  col: number;
  block: number;
  candidates: number[];
};
