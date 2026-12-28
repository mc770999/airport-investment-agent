import { readCsv } from './csv.ts';
import { downloadTable } from './transtats.ts';

const TABLE = 'gnoyr_VQ=FLL&QO_fu146_anzr=N8vn6v10%20f722146%20gnoyrf';

export async function fetchDotAirports() {
  const csv = await downloadTable({ table: TABLE, file: 'T_MASTER_CORD.csv' });
  return readCsv(csv).filter((row) => row.AIRPORT_IS_LATEST === '1');
}
