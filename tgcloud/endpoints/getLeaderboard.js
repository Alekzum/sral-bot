import { db, EndpointError } from 'sdk';
import { eq, desc, sql } from 'sdk/db';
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

    // Если Mini App открыт из группы, здесь будет отрицательный ID группы.
    // Если открыт из лички или кнопки без startapp — будет 0.
    const chatId = Number(input.chatId) || Number(ctx.initData.start_param) || 0;

    // 1. Топ конкретного чата (если chatId передан)
    const chatLeaders = chatId !== 0
        ? await db.select({
            userId: sral.userId,
            name: sral.name,
            count: sral.count,
        })
            .from(sral)
            .where(eq(sral.chatId, chatId))
            .orderBy(desc(sral.count))
            .limit(20)
            .all()
        : [];

    // 2. Глобальный топ — используем сырой SQL с сортировкой по алиасу total
    const globalLeaders = await db.all(sql`
    SELECT
      user_id AS userId,
      MAX(name) AS name,
      SUM(count) AS count
    FROM sral
    GROUP BY user_id
    ORDER BY count DESC
    LIMIT 20
  `);

    return {
        currentUserId: user.id,
        hasChat: chatId !== 0,
        chatLeaders,
        globalLeaders,
    };
}
