import postgres from 'postgres';

export type Row = Record<string, string | number | boolean | null>;
export type TableRows = { table: string; key: string[]; rows: Row[]; stampColumn?: string };

const ROWS_AT_ONCE = 5000;

export function connectLoader() {
  const url = process.env.DATABASE_LOADER_URL;
  if (!url) throw new Error('DATABASE_LOADER_URL is missing');
  return postgres(url, { prepare: false, max: 1, max_pipeline: 1 } as postgres.Options<Record<string, never>>);
}

export const saveTables = (sql: ReturnType<typeof connectLoader>, tables: TableRows[]) =>
  sql.begin(async (save) => {
    for (const { table, key, rows, stampColumn } of tables) {
      const columns = Object.keys(rows[0]);
      const updates = columns.filter((column) => !key.includes(column)).map((column) => `${column} = excluded.${column}`).concat(stampColumn ? `${stampColumn} = now()` : []);
      const insert = `insert into ${table} (${columns}) select ${columns} from json_populate_recordset(null::${table}, $1::text::json) on conflict (${key}) do ${updates.length > 0 ? `update set ${updates}` : 'nothing'}`;
      for (let start = 0; start < rows.length; start += ROWS_AT_ONCE) await save.unsafe(insert, [JSON.stringify(rows.slice(start, start + ROWS_AT_ONCE))]);
      console.log(`${table}: ${rows.length}`);
    }
  });
