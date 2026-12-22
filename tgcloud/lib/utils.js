import { api, cache } from 'sdk';

/**
 * @typedef {import('sdk').User & { username: string }} BotProfile
 */

const CACHE_KEY = 'bot:profile';
const CACHE_TTL = 86400; // 24 часа

/**
 * Возвращает закэшированный профиль бота (id, username, first_name и др.)
 * @returns {Promise<BotProfile>}
 * @throws {Error} Если у бота не задан username
 */
export async function getBot() {
    /** @type {BotProfile | null} */
    const cached = await cache.get(CACHE_KEY);
    if (cached?.username) {
        return cached;
    }

    const me = await api.getMe();
    if (!me.username) {
        throw new Error("Didn't find username on bot!");
    }

    /** @type {BotProfile} */
    const profile = { ...me, username: me.username };
    await cache.set(CACHE_KEY, profile, { ttl: CACHE_TTL });

    return profile;
}

/** 
 * Возвращает закэшированный username бота
 * @returns {Promise<string>}
 * @throws {Error} Если у бота не задан username
*/
export async function getUsername() {
    let bot = await getBot();
    return bot.username;
}

/** 
 * Возвращает закэшированный id бота
 * @returns {Promise<number>}
 * @throws {Error} Если у бота не задан username
*/
export async function getId() {
    let bot = await getBot();
    return bot.id;
}