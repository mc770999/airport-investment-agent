import { lt, sql } from 'drizzle-orm';
import { db } from '@/server/db';
import { voiceUses } from './tables';

export async function countUse(day: string, visitor: string, maxUses: number) {
  const counted = await db
    .insert(voiceUses)
    .values({ day, visitor })
    .onConflictDoUpdate({ target: [voiceUses.day, voiceUses.visitor], set: { uses: sql`${voiceUses.uses} + 1` }, setWhere: lt(voiceUses.uses, maxUses) })
    .returning({ uses: voiceUses.uses });
  return counted.length > 0;
}

export const removeUsesBefore = (day: string) => db.delete(voiceUses).where(lt(voiceUses.day, day));
