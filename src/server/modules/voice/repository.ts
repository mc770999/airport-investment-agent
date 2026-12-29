import { and, eq, lt, sql, sum } from 'drizzle-orm';
import { db } from '@/server/db';
import { voiceUses } from './tables';

export async function countUse({ day, visitor, userId, maxUses }: { day: string; visitor: string; userId: string; maxUses: number }) {
  await db.delete(voiceUses).where(lt(voiceUses.day, day));
  return db.transaction(async (count) => {
    await count.execute(sql`select pg_advisory_xact_lock(hashtextextended(${visitor}, 0))`);
    const [{ used }] = await count.select({ used: sum(voiceUses.uses).mapWith(Number) }).from(voiceUses).where(and(eq(voiceUses.day, day), eq(voiceUses.visitor, visitor)));
    if (used !== null && used >= maxUses) return false;
    await count.insert(voiceUses).values({ day, visitor, userId })
      .onConflictDoUpdate({ target: [voiceUses.day, voiceUses.visitor, voiceUses.userId], set: { uses: sql`${voiceUses.uses} + 1` } });
    return true;
  });
}
