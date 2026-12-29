export function readCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [[]];
  let value = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted && char === '"' && text[i + 1] === '"') {
      value += '"';
      i++;
    } else if (char === '"') quoted = !quoted;
    else if (!quoted && (char === ',' || char === '\n')) {
      rows[rows.length - 1].push(value.trim());
      value = '';
      if (char === '\n') rows.push([]);
    } else value += char;
  }
  rows[rows.length - 1].push(value.trim());

  const [headers, ...lines] = rows;
  return lines.filter((line) => line.length === headers.length).map((line) => Object.fromEntries(headers.map((header, i) => [header, line[i]])));
}
