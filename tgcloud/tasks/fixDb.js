import { db } from 'sdk';
import { sql, eq, and } from 'sdk/db';
import { sral } from '../schema.js';



/**
 * @typedef {Object} Argument
 * @property {string} name
 * @property {Function} type
 * 
 * @typedef {Object} CommandSchema
 * @property {'list' | 'sub' | 'set' | 'delete'} action
 * @property {Array<Argument>} arguments
 * @property {string} description
 * 
 * @type {Array<CommandSchema>}
 */
const commands = [
    {
        action: "list",
        arguments: [],
        description: "посмотреть все текущие записи в базе"
    },
    {
        action: "sub",
        arguments: [{ name: "key", type: String }, { name: "amount", type: Number }],
        description: "убавить счётчик для конкретного ключа"
    },
    {
        action: "set",
        arguments: [{ name: "key", type: String }, { name: "count", type: Number }],
        description: "установить точное значение счётчика по ключу"
    },
    {
        action: "delete",
        arguments: [{ name: "key", type: String }],
        description: "удалить запись целиком"
    },
];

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
    let result;
    // Вариант А: Посмотреть все текущие записи в базе
    if (input.action === 'list') {
        result = await db.select().from(sral).all();
        console.log('Текущие записи в БД:', result);
    }

    // Вариант Б: Убавить счётчик для конкретного ключа (например, "inline:123456" или "-1003997469851:123456")
    else if (input.action === 'sub' && input.key && input.amount) {
        [result] = await db.update(sral)
            .set({ count: sql`${sral.count} - ${input.amount}` })
            .where(eq(sral.key, input.key))
            .returning();
        console.log('Обновлено:', result);
    }

    // Вариант В: Установить точное значение счётчика по ключу
    else if (input.action === 'set' && input.key && typeof input.count === 'number') {
        [result] = await db.update(sral)
            .set({ count: input.count })
            .where(eq(sral.key, input.key))
            .returning();
        console.log('Установлено:', result);
    }

    // Вариант Г: Удалить тестовую запись целиком (например, от фейкового userId: -5)
    else if (input.action === 'delete' && input.key) {
        result = await db.delete(sral).where(eq(sral.key, input.key));
        console.log('Удалено:', input.key);
    }

    else {
        console.log(getHelpString())
        result = getHelpObject()
    }

    return result;
}


/** @returns help text about commands */
function getHelpString() {
    return 'Помощь по командам:\n' + commands.map((command) => {
        let commandArgs = `action: ${command.action}` + (command.arguments
            ? command.arguments.map(
                (argument) => `, ${argument.name}: <${argument.type.name}>`
            ).join('')
            : '');
        return `- {${commandArgs}} - ${command.description}`
    }).join("\n")
}


/** @returns <String> help text about commands */
function getHelpObject() {
    return commands.map((command) => {
        return {
            action: command.action,
            arguments: command.arguments.map((argument) => {
                return {
                    name: argument.name,
                    type: argument.type.name,
                }
            }),
            description: command.description
        }
    })
}
