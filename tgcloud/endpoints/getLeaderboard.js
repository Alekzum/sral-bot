// tgcloud/endpoints/getLeaderboard.js
import { db, EndpointError } from 'sdk';
import { eq, desc } from 'sdk/db';
import { sral } from '../schema.js';

/**
 * @param {{ chatId?: number }} input
 * @param {import('sdk').EndpointContext} ctx
 */
export default async function (input, ctx) {
    const user = ctx.initData.user;
    if (!user) {
        throw new EndpointError('Не удалось определить пользователя', { code: 'NO_USER' });
    }

    // Если Mini App открыт из конкретного чата (передан start_param), берем его.
    // Иначе берем ID самого пользователя (для лички)
    const rawChatId = input.chatId || Number(ctx.initData.start_param) || user.id;

    const rows = await db.select()
        .from(sral)
        .where(eq(sral.chatId, rawChatId))
        .orderBy(desc(sral.count))
        .limit(20)
        .all();

    return {
        chatId: rawChatId,
        currentUserId: user.id,
        leaders: rows,
    };
}
