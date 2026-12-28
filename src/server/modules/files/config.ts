export const fileSettings = {
  name: { maxCharacters: 80 },
  table: { maxColumns: 30, maxRows: 1000, maxCellCharacters: 1000 },
  report: { maxCharacters: 50_000 },
} as const;
