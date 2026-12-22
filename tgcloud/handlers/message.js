import { api, db, cache } from 'sdk';
import { sql, eq, desc } from 'sdk/db';
import { sral } from '../schema.js';

const COOLDOWN_SEC = 60; // защита от спама: 1 раз в минуту

/** @param {import('sdk').Message} message */
async function handle_top(message) {
  const chatId = message.chat.id;
  const me = await api.getMe();

  const rows = await db.select().from(sral)
    .where(eq(sral.chatId, chatId))
    .orderBy(desc(sral.count))
    .limit(10)
    .all();

  const text = rows.length
    ? 'топ насравших:\n' + rows.map((r, i) => `${i + 1}. ${r.name ?? r.userId} — ${r.count}`).join('\n')
    : 'пока никто не насрал';

  return api.sendMessage({
    chat_id: chatId,
    text,
    reply_markup: {
      inline_keyboard: [[
        {
          text: '📊 Открыть Mini App',
          url: `https://t.me{me.username}?startapp=${chatId}`,
        },
      ]],
    },
  });
}

/** @param {import('sdk').Message} message */
async function handle_sral(message) {
  const from = message.from;
  if (!from || from.is_bot) return;

  const chatId = message.chat.id;

  // Атомарная проверка кулдауна через встроенный cache
  const allowed = await cache.add(`cd:${chatId}:${from.id}`, 1, { ttl: COOLDOWN_SEC });
  if (!allowed) return;

  const name = from.first_name ?? from.username ?? String(from.id);
  const key = `${chatId}:${from.id}`;

  const [row] = await db.insert(sral)
    .values({ key, chatId, userId: from.id, name, count: 1 })
    .onConflictDoUpdate({
      target: sral.key,
      set: { count: sql`${sral.count} + 1`, name },
    })
    .returning();

  return api.sendMessage({
    chat_id: chatId,
    text: `${row.name} насрал ${row.count}-й раз`,
    reply_to_message_id: message.message_id,
  });
}

/** @param {import('sdk').Message} message */
export default async function (message) {
  const from = message.from;
  const text = message.text ?? message.caption ?? '';

  // Игнорируем ботов и сообщения, отправленные через инлайн-режим любого бота
  if (!from || from.is_bot || message.via_bot) return;

  if (text.startsWith('/top')) return handle_top(message);
  if (/насрал[аио]?/i.test(text)) return handle_sral(message);
}
