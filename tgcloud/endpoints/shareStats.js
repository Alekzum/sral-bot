import { api, BotApiError, EndpointError } from "sdk";
import { getChatLeaderboard, getGlobalLeaderboard } from "../lib/stats.js";
import { getUsername } from "../lib/utils.js";

/**
 * Экранирование HTML-символов для parse_mode: "HTML"
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Готовит нативное инлайн-сообщение со статистикой пользователя для WebApp.shareMessage
 * @param {{ chatId?: number; tab?: 'chat' | 'global' }} input
 * @param {import('sdk').EndpointContext} ctx
 */
export default async function (input, ctx) {
  const user = ctx.initData.user;
  if (!user) {
    throw new EndpointError("Не удалось определить пользователя", {
      code: "NO_USER",
    });
  }

  const chatId = Number(input.chatId) || Number(ctx.initData.start_param) || 0;
  const isChatMode = input.tab === "chat" && chatId !== 0;

  const stats = isChatMode
    ? (await getChatLeaderboard(user, chatId)).myRank
    : (await getGlobalLeaderboard(user)).myRank;

  const safeName = escapeHtml(stats.name);
  const messageText = isChatMode
    ? stats.count > 0 && stats.rank !== null
      ? `💩 <b>${safeName}</b> в этом чате:\n🏆 Место: <b>#${stats.rank}</b> из ${stats.totalUsers}\n📊 Насрал(а): <b>${stats.count}</b> раз(а)`
      : `💩 <b>${safeName}</b> пока ни разу не отметился(лась) в этом чате`
    : stats.count > 0 && stats.rank !== null
      ? `🌍 <b>${safeName}</b> в глобальном топе:\n🏆 Место: <b>#${stats.rank}</b> из ${stats.totalUsers}\n📊 Всего насрал(а): <b>${stats.count}</b> раз(а)`
      : `🌍 <b>${safeName}</b> пока не отметился(лась) ни в одном чате`;

  const username = await getUsername();
  const appUrl =
    isChatMode
      ? `https://t.me/${username}?startapp=${chatId}`
      : `https://t.me/${username}?startapp`;

  try {
    const prepared = await api.savePreparedInlineMessage({
      user_id: user.id,
      result: {
        type: "article",
        id: `share_${isChatMode ? "chat" : "global"}_${user.id}`,
        title: isChatMode ? "Моя стата в чате" : "Моя глобальная стата",
        input_message_content: {
          message_text: messageText,
          parse_mode: "HTML",
        },
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "💩 Тоже отметиться",
                switch_inline_query_current_chat: "",
              },
              {
                text: "📊 Топ",
                url: appUrl,
              },
            ],
          ],
        },
      },
      allow_user_chats: true,
      allow_group_chats: true,
      allow_bot_chats: false,
      allow_channel_chats: false,
    });

    return {
      preparedMessageId: String(prepared.id),
    };
  } catch (err) {
    if (err instanceof BotApiError) {
      throw new EndpointError(err.description || "Не удалось подготовить сообщение", {
        code: "TELEGRAM_API_ERROR",
        apiCode: err.code,
      });
    }
    throw err;
  }
}
