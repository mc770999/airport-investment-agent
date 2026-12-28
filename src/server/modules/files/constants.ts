export const FILE_TYPES = {
  xlsx: { label: 'Excel', contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  csv: { label: 'CSV', contentType: 'text/csv; charset=utf-8' },
  pdf: { label: 'PDF', contentType: 'application/pdf' },
  md: { label: 'Markdown', contentType: 'text/markdown; charset=utf-8' },
} as const;
