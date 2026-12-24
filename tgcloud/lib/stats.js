import { db } from "sdk";
import { eq, desc, asc, and, gt, sql } from "sdk/db";
import { sral } from "../schema.js";

/**
 * @typedef {Object} LeaderItem
 * @property {number} userId
 * @property {string | null} name
 * @property {number} count
 */

/**
 * @typedef {Object} PersonalRank
 * @property {number | null} rank
 * @property {number} count
 * @property {number} totalUsers
 * @property {string} name
 */

/**
 * Возвращает отображаемое имя пользователя из Telegram User
 * @param {import('sdk').User} user
 * @returns {string}
 */
export function getUserDisplayName(user) {
  return user.first_name || user.username || String(user.id);
}

/**
 * Получает топ чата и личный ранг пользователя в этом чате
 * @param {import('sdk').User} user
 * @param {number} chatId
 * @returns {Promise<{ leaders: LeaderItem[]; myRank: PersonalRank }>}
 */
export async function getChatLeaderboard(user, chatId) {
  const fallbackName = getUserDisplayName(user);

  const leaders = await db
    .select({
      userId: sral.userId,
      name: sral.name,
      count: sral.count,
    })
    .from(sral)
    .where(and(eq(sral.chatId, chatId), gt(sral.count, 0)))
    .orderBy(desc(sral.count), asc(sral.userId))
    .limit(20)
    .all();

  const myRow = await db
    .select({
      name: sral.name,
      count: sral.count,
    })
    .from(sral)
    .where(and(eq(sral.chatId, chatId), eq(sral.userId, user.id)))
    .get();

  const totalUsers = Number(
    await db.$count(sral, and(eq(sral.chatId, chatId), gt(sral.count, 0))),
  );

  const myCount = myRow?.count ?? 0;
  /** @type {number | null} */
  let rank = null;

  if (myCount > 0) {
    const rankRow = await db.get(sql`
      SELECT COUNT(*) + 1 AS rank
      FROM sral
      WHERE chat_id = ${chatId}
        AND count > 0
        AND (count > ${myCount} OR (count = ${myCount} AND user_id < ${user.id}))
    `);
    rank = Number(rankRow?.rank ?? 1);
  }

  return {
    leaders,
    myRank: {
      rank,
      count: myCount,
      totalUsers,
      name: myRow?.name || fallbackName,
    },
  };
}

/**
 * Получает глобальный топ и личный глобальный ранг пользователя
 * @param {import('sdk').User} user
 * @returns {Promise<{ leaders: LeaderItem[]; myRank: PersonalRank }>}
 */
export async function getGlobalLeaderboard(user) {
  const fallbackName = getUserDisplayName(user);

  /** @type {LeaderItem[]} */
  const leaders = await db.all(sql`
    SELECT
      user_id AS userId,
      MAX(name) AS name,
      SUM(count) AS count
    FROM sral
    GROUP BY user_id
    HAVING SUM(count) > 0
    ORDER BY count DESC, user_id ASC
    LIMIT 20
  `);

  const myRow = await db.get(sql`
    SELECT
      MAX(name) AS name,
      COALESCE(SUM(count), 0) AS count
    FROM sral
    WHERE user_id = ${user.id}
  `);

  const totalRow = await db.get(sql`
    SELECT COUNT(*) AS total
    FROM (
      SELECT user_id
      FROM sral
      GROUP BY user_id
      HAVING SUM(count) > 0
    )
  `);

  const myCount = Number(myRow?.count ?? 0);
  const totalUsers = Number(totalRow?.total ?? 0);
  /** @type {number | null} */
  let rank = null;

  if (myCount > 0) {
    const rankRow = await db.get(sql`
      SELECT COUNT(*) + 1 AS rank
      FROM (
        SELECT user_id, SUM(count) AS total
        FROM sral
        GROUP BY user_id
        HAVING SUM(count) > 0
      )
      WHERE total > ${myCount}
         OR (total = ${myCount} AND user_id < ${user.id})
    `);
    rank = Number(rankRow?.rank ?? 1);
  }

  return {
    leaders,
    myRank: {
      rank,
      count: myCount,
      totalUsers,
      name: (myRow?.name ? String(myRow.name) : "") || fallbackName,
    },
  };
}
