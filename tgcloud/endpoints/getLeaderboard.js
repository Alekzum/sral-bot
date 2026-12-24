import { EndpointError } from "sdk";
import { getChatLeaderboard, getGlobalLeaderboard } from "../lib/stats.js";

/**
 * @param {{ chatId?: number }} input
 * @param {import('sdk').EndpointContext} ctx
 */
export default async function (input, ctx) {
  const user = ctx.initData.user;
  if (!user) {
    throw new EndpointError("Не удалось определить пользователя", {
      code: "NO_USER",
    });
  }

  // Если Mini App открыт из группы, здесь будет отрицательный ID группы.
  // Если открыт из лички или кнопки без startapp — будет 0.
  const chatId = Number(input.chatId) || Number(ctx.initData.start_param) || 0;
  const hasChat = chatId !== 0;

  const [chatData, globalData] = await Promise.all([
    hasChat ? getChatLeaderboard(user, chatId) : Promise.resolve(null),
    getGlobalLeaderboard(user),
  ]);

  return {
    currentUserId: user.id,
    hasChat,
    chatLeaders: chatData ? chatData.leaders : [],
    globalLeaders: globalData.leaders,
    myChatRank: chatData ? chatData.myRank : null,
    myGlobalRank: globalData.myRank,
  };
}

