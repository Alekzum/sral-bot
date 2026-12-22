import { api, db } from 'sdk';
import { eq, sql } from 'sdk/db';
import { sral } from '../schema.js';

/**
 * @param {import('sdk').InlineQuery} inlineQuery
 * @param {import('sdk').HandlerContext} ctx
 */
export default async function (inlineQuery, ctx) {
    const from = inlineQuery.from;
    const query = inlineQuery.query.trim();
    const name = from.first_name ?? from.username ?? String(from.id);

    // Считаем общий счёт пользователя по всем чатам и инлайну
    const stats = await db.select({
        total: sql`coalesce(sum(${sral.count}), 0)`,
        chats: sql`count(*)`,
    })
        .from(sral)
        .where(eq(sral.userId, from.id))
        .get();

    const currentTotal = Number(stats?.total ?? 0);
    const nextCount = currentTotal + 1;

    const actionText = query
        ? `${query} (уже ${nextCount}-й раз 💩)`
        : `${name} насрал (${nextCount}-й раз 💩)`;

    /** @type {import('sdk').InlineQueryResultArticle[]} */
    const results = [
        {
            type: 'article',
            id: 'inline_sral',
            title: `💩 Засчитать (+1 → станет ${nextCount})`,
            description: actionText,
            input_message_content: {
                message_text: actionText,
            },
        },
        {
            type: 'article',
            id: 'inline_flex',
            title: `📊 Показать статистику (${currentTotal})`,
            description: `Отправить общий счёт без накрутки`,
            input_message_content: {
                message_text: `📊 <b>${name}</b> насрал уже <b>${currentTotal}</b> раз(а)`,
                parse_mode: 'HTML',
            },
        },
    ];

    return api.answerInlineQuery({
        inline_query_id: inlineQuery.id,
        results,
        cache_time: 0,
        is_personal: true,
    });
}
