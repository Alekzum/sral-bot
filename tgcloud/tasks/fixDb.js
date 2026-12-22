import { db } from 'sdk';
import { sql, eq, and } from 'sdk/db';
import { sral } from '../schema.js';


/**
 * @typedef {Object} FixDbInput
 * @property {'list' | 'sub' | 'set' | 'delete'} action
 * @property {string} [key]
 * @property {number} [amount]
 * @property {number} [count]
 * 
 * @param {FixDbInput} input
 */
export default async function (input) {
    // Вариант А: Посмотреть все текущие записи в базе
    if (input.action === 'list') {
        const rows = await db.select().from(sral).all();
        console.log('Текущие записи в БД:', rows);
        return;
    }

    // Вариант Б: Убавить счётчик для конкретного ключа (например, "inline:123456" или "-1003997469851:123456")
    if (input.action === 'sub' && input.key && input.amount) {
        const [updated] = await db.update(sral)
            .set({ count: sql`${sral.count} - ${input.amount}` })
            .where(eq(sral.key, input.key))
            .returning();
        console.log('Обновлено:', updated);
        return;
    }

    // Вариант В: Установить точное значение счётчика по ключу
    if (input.action === 'set' && input.key && typeof input.count === 'number') {
        const [updated] = await db.update(sral)
            .set({ count: input.count })
            .where(eq(sral.key, input.key))
            .returning();
        console.log('Установлено:', updated);
        return;
    }

    // Вариант Г: Удалить тестовую запись целиком (например, от фейкового userId: -5)
    if (input.action === 'delete' && input.key) {
        await db.delete(sral).where(eq(sral.key, input.key));
        console.log('Удалено:', input.key);
    }
}
