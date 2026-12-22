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

    const rawChatId = input.chatId || Number(ctx.initData.start_param) || user.id;

    // 1. Топ конкретного чата
    const chatLeaders = await db.select({
        userId: sral.userId,
        name: sral.name,
        count: sral.count,
    })
        .from(sral)
        .where(eq(sral.chatId, rawChatId))
        .orderBy(desc(sral.count))
        .limit(20)
        .all();

    // 2. Глобальный топ (сумма по всем чатам + инлайн)
    const globalLeaders = await db.select({
        userId: sral.userId,
        name: sql`max(${sral.name})`,
        count: sql`sum(${sral.count})`,
    })
        .from(sral)
        .groupBy(sral.userId)
        .orderBy(desc(sql`sum(${sral.count})`))
        .limit(20)
        .all();

    return {
        currentUserId: user.id,
        chatLeaders,
        globalLeaders,
    };
}
