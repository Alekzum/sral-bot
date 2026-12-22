import { db } from 'sdk';
import { sql } from 'sdk/db';
import { sral } from '../schema.js';

/**
 * @param {import('sdk').ChosenInlineResult} chosen
 * @param {import('sdk').HandlerContext} ctx
 */
export default async function (chosen, ctx) {
    if (chosen.result_id !== 'inline_sral') return;

    const from = chosen.from;
    const name = from.first_name ?? from.username ?? String(from.id);
    const key = `inline:${from.id}`;

    await db.insert(sral)
        .values({ key, chatId: 0, userId: from.id, name, count: 1 })
        .onConflictDoUpdate({
            target: sral.key,
            set: { count: sql`${sral.count} + 1`, name },
        });
}

