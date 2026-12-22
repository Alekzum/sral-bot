import { api, cache, db } from 'sdk';
import { eq, sql } from 'sdk/db';
import { sral } from '../schema.js';
import { getUsername } from '../lib/utils.js';

/**
 * @param {import('sdk').InlineQuery} inlineQuery
 */
export default async function (inlineQuery) {
    const from = inlineQuery.from;
    const query = inlineQuery.query.trim();
    const name = from.first_name ?? from.username ?? String(from.id);

    // Получаем username бота для ссылки на Mini App
    let username = await getUsername();

    const stats = await db.select({
        total: sql`coalesce(sum(${sral.count}), 0)`,
    })
        .from(sral)
        .where(eq(sral.userId, from.id))
        .get();

    const currentTotal = Number(stats?.total ?? 0);
    const nextCount = currentTotal + 1;

    const actionText = query
        ? `${query} (уже ${nextCount}-й раз 💩)`
        : `${name} насрал (${nextCount}-й раз 💩)`;

    // Клавиатура, которая прикрепится прямо к отправленному инлайн-сообщению
    const inlineKeyboard = {
        inline_keyboard: [[
            {
                text: '💩 Тоже отметиться',
                switch_inline_query_current_chat: '',
            },
            {
                text: '📊 Топ',
                url: `https://t.me/${username}?startapp`,
            },
        ]],
    };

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
            reply_markup: inlineKeyboard,
        },
        {
            type: 'article',
            id: 'inline_flex',
            title: `📊 Показать статистику (${currentTotal})`,
            description: 'Отправить общий счёт без накрутки',
            input_message_content: {
                message_text: `📊 <b>${name}</b> насрал уже <b>${currentTotal}</b> раз(а)`,
                parse_mode: 'HTML',
            },
            reply_markup: inlineKeyboard,
        },
    ];

    return api.answerInlineQuery({
        inline_query_id: inlineQuery.id,
        results,
        cache_time: 0,
        is_personal: true,
    });
}
