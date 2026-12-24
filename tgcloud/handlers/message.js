import { api, db, cache, kv } from "sdk";
import { sql, eq, desc } from "sdk/db";
import { sral } from "../schema.js";
import { getUsername, getBot } from "../lib/utils.js";

const DEFAULT_COOLDOWN_SEC = 60;

/** @param {import('sdk').Message} message */
async function handle_admin(message) {
  const adminId = await kv.get("config:admin_id");
  if (!adminId || message.from?.id !== Number(adminId)) return;

  const chatId = message.chat.id;
  const text = message.text ?? "";
  const args = text.trim().split(/\s+/);
  const sub = args[1]; // set | add | reset | cd | cooldown

  // --- Новая команда: /admin cooldown <секунды> ---
  if (sub === "cooldown") {
    const sec = Number(args[2]);
    if (isNaN(sec) || sec < 0 || sec > 2592000) {
      const current = (await kv.get("config:cooldown")) ?? DEFAULT_COOLDOWN_SEC;
      return api.sendMessage({
        chat_id: chatId,
        text: `⏱ Текущий кулдаун: <b>${current} сек.</b>\nЧтобы изменить: <code>/admin cooldown 300</code> (0 — отключить).`,
        parse_mode: "HTML",
      });
    }

    await kv.set("config:cooldown", Math.floor(sec));
    return api.sendMessage({
      chat_id: chatId,
      text:
        sec === 0
          ? "✅ Кулдаун отключён."
          : `✅ Новый кулдаун установлен: <b>${Math.floor(sec)} сек.</b>`,
      parse_mode: "HTML",
    });
  }

  // Справка по командам
  if (!sub || sub === "help") {
    return api.sendMessage({
      chat_id: chatId,
      parse_mode: "HTML",
      text: [
        "🛠 <b>Админ-панель:</b>",
        "• <code>/admin cooldown 120</code> — задать глобальный кулдаун (0 = выкл)",
        "• <code>/admin set 10</code> (в реплай) или <code>/admin set &lt;userId&gt; 10</code> — задать счёт",
        "• <code>/admin add -2</code> (в реплай) или <code>/admin add &lt;userId&gt; -2</code> — прибавить/убавить",
        "• <code>/admin reset</code> (в реплай) или <code>/admin reset &lt;userId&gt;</code> — удалить из топа",
        "• <code>/admin cd</code> (в реплай) или <code>/admin cd &lt;userId&gt;</code> — снять кулдаун с юзера",
      ].join("\n"),
    });
  }

  // Определяем цель для команд над пользователями
  const targetUser = message.reply_to_message?.from;
  const targetId = targetUser ? targetUser.id : Number(args[2]);
  const targetName = targetUser
    ? (targetUser.first_name ?? targetUser.username ?? String(targetUser.id))
    : String(targetId);

  if (!targetId || isNaN(targetId)) {
    return api.sendMessage({
      chat_id: chatId,
      text: "⚠️ Ответь на сообщение пользователя (реплаем) или укажи его ID первым аргументом.",
    });
  }

  const key = `${chatId}:${targetId}`;

  if (sub === "set") {
    const val = Number(targetUser ? args[2] : args[3]);
    if (isNaN(val))
      return api.sendMessage({ chat_id: chatId, text: "⚠️ Укажи число." });

    const [row] = await db
      .insert(sral)
      .values({ key, chatId, userId: targetId, name: targetName, count: val })
      .onConflictDoUpdate({
        target: sral.key,
        set: { count: val },
      })
      .returning();

    return api.sendMessage({
      chat_id: chatId,
      text: `✅ Счёт для <b>${row.name}</b> установлен на <b>${row.count}</b>`,
      parse_mode: "HTML",
    });
  }

  if (sub === "add") {
    const delta = Number(targetUser ? args[2] : args[3]);
    if (isNaN(delta))
      return api.sendMessage({
        chat_id: chatId,
        text: "⚠️ Укажи число (можно с минусом).",
      });

    const [row] = await db
      .update(sral)
      .set({ count: sql`max(0, ${sral.count} + ${delta})` })
      .where(eq(sral.key, key))
      .returning();

    if (!row)
      return api.sendMessage({
        chat_id: chatId,
        text: "❌ Запись не найдена в этом чате.",
      });

    return api.sendMessage({
      chat_id: chatId,
      text: `✅ Обновлено: <b>${row.name}</b> теперь имеет <b>${row.count}</b>`,
      parse_mode: "HTML",
    });
  }

  if (sub === "reset") {
    await db.delete(sral).where(eq(sral.key, key));
    return api.sendMessage({
      chat_id: chatId,
      text: `🗑 Запись для <code>${targetId}</code> в этом чате удалена.`,
      parse_mode: "HTML",
    });
  }

  if (sub === "cd") {
    await cache.delete(`cd:${chatId}:${targetId}`);
    return api.sendMessage({
      chat_id: chatId,
      text: `⏱ Кулдаун для <code>${targetId}</code> сброшен.`,
      parse_mode: "HTML",
    });
  }
}

/** @param {import('sdk').Message} message */
async function handle_top(message) {
  const chatId = message.chat.id;
  const username = await getUsername();

  const rows = await db
    .select()
    .from(sral)
    .where(eq(sral.chatId, chatId))
    .orderBy(desc(sral.count))
    .limit(10)
    .all();

  const text = rows.length
    ? "топ насравших:\n" +
      rows
        .map((r, i) => `${i + 1}. ${r.name ?? r.userId} — ${r.count}`)
        .join("\n")
    : "пока никто не насрал";

  return api.sendMessage({
    chat_id: chatId,
    text,
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: "📊 Открыть Mini App",
            url: `https://t.me/${username}?startapp=${chatId}`,
          },
        ],
      ],
    },
  });
}

/** @param {import('sdk').Message} message */
async function handle_sral(message) {
  const from = message.from;
  if (!from || from.is_bot) return;

  const chatId = message.chat.id;

  // Читаем настройку кулдауна из kv (null -> берем дефолт 60 сек)
  const storedCd = await kv.get("config:cooldown");
  const cooldownSec =
    storedCd !== null ? Number(storedCd) : DEFAULT_COOLDOWN_SEC;

  if (cooldownSec > 0) {
    const allowed = await cache.add(`cd:${chatId}:${from.id}`, 1, {
      ttl: cooldownSec,
    });
    if (!allowed) return;
  }

  const name = from.first_name ?? from.username ?? String(from.id);
  const key = `${chatId}:${from.id}`;

  const [row] = await db
    .insert(sral)
    .values({ key, chatId, userId: from.id, name, count: 1 })
    .onConflictDoUpdate({
      target: sral.key,
      set: { count: sql`${sral.count} + 1`, name },
    })
    .returning();

  const username = await getUsername();
  const appLink = `https://t.me/${username}?startapp=${chatId}`;
  return api.sendMessage({
    chat_id: chatId,
    text: `${row.name} насрал ${row.count}-й раз`,
    reply_to_message_id: message.message_id,
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: "📊 Топ чата",
            url: appLink,
          },
        ],
      ],
    },
  });
}

/**
 * @param {import('sdk').Message} message
 */
async function handle_start(message) {
  const chatId = message.chat.id;
  const isPrivate = message.chat.type === "private";
  const { username, id } = await getBot();

  const text = [
    "💩 <b>Бот-счётчик на базе Telegram Serverless</b>",
    "",
    "<b>Как пользоваться:</b>",
    "• В группе: напиши сообщение с триггером, и бот запишет результат в таблицу чата.",
    `• В любом чате: введи <code>@${username}</code> в поле ввода или нажми кнопку ниже.`,
    "• Команда <code>/top</code> — показать лидеров текущего чата.",
  ].join("\n");

  const appButton = isPrivate
    ? {
        text: "📊 Открыть таблицу лидеров",
        web_app: { url: `https://app${id}.tgcloud.ai/` },
      }
    : {
        text: "📊 Открыть топ этого чата",
        url: `https://t.me/${username}?startapp=${chatId}`,
      };

  const inlineButton = {
    text: "📢 Отправить в любой чат",
    switch_inline_query_chosen_chat: {
      query: "насрал",
      allow_user_chats: true,
      allow_group_chats: true,
      allow_bot_chats: false,
      allow_channel_chats: false,
    },
  };

  return api.sendMessage({
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [[appButton], [inlineButton]],
    },
  });
}

/** @param {import('sdk').Message} message */
export default async function (message) {
  const from = message.from;
  const text = message.text ?? message.caption ?? "";

  // Игнорируем ботов и сообщения, отправленные через инлайн-режим любого бота
  if (!from || from.is_bot || message.via_bot) return;

  if (text.startsWith("/start") || text.startsWith("/help"))
    return handle_start(message);
  if (text.startsWith("/admin")) return handle_admin(message);
  if (text.startsWith("/top")) return handle_top(message);
  if (/насрал[аио]?/i.test(text)) return handle_sral(message);
}
