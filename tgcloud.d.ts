declare module 'sdk' {
    // --- Telegram Bot API Types ---
    export interface User {
        id: number;
        is_bot: boolean;
        first_name: string;
        last_name?: string;
        username?: string;
        language_code?: string;
        is_premium?: boolean;
    }

    export interface Chat {
        id: number;
        type: 'private' | 'group' | 'supergroup' | 'channel';
        title?: string;
        username?: string;
        first_name?: string;
        last_name?: string;
    }

    export interface MessageEntity {
        type: string;
        offset: number;
        length: number;
        url?: string;
        user?: User;
    }

    export interface Message {
        message_id: number;
        message_thread_id?: number;
        date: number;
        chat: Chat;
        from?: User;
        sender_chat?: Chat;
        reply_to_message?: Message;
        text?: string;
        caption?: string;
        entities?: MessageEntity[];
        caption_entities?: MessageEntity[];
        photo?: any[];
        document?: any;
        sticker?: any;
        voice?: any;
        video?: any;
        video_note?: any;
        contact?: any;
        location?: any;
        [key: string]: any;
    }

    export interface CallbackQuery {
        id: string;
        from: User;
        message?: Message;
        inline_message_id?: string;
        chat_instance: string;
        data?: string;
        game_short_name?: string;
        [key: string]: any;
    }

    export interface InlineQuery {
        id: string;
        from: User;
        query: string;
        offset: string;
        chat_type?: 'sender' | 'private' | 'group' | 'supergroup' | 'channel';
        location?: {
            latitude: number;
            longitude: number;
        };
        [key: string]: any;
    }

    export interface ChosenInlineResult {
        result_id: string;
        from: User;
        location?: {
            latitude: number;
            longitude: number;
        };
        inline_message_id?: string;
        query: string;
        [key: string]: any;
    }

    export interface InlineQueryResultArticle {
        type: 'article';
        id: string;
        title: string;
        input_message_content: {
            message_text: string;
            parse_mode?: 'MarkdownV2' | 'HTML' | 'Markdown';
            entities?: MessageEntity[];
            link_preview_options?: Record<string, any>;
        };
        reply_markup?: Record<string, any>;
        url?: string;
        description?: string;
        thumbnail_url?: string;
        thumbnail_width?: number;
        thumbnail_height?: number;
    }

    export type InlineQueryResult = InlineQueryResultArticle | Record<string, any>;

    export interface Update {
        update_id: number;
        message?: Message;
        edited_message?: Message;
        channel_post?: Message;
        edited_channel_post?: Message;
        callback_query?: CallbackQuery;
        inline_query?: InlineQuery;
        chosen_inline_result?: ChosenInlineResult;
        [key: string]: any;
    }

    // --- Contexts ---
    export interface HandlerContext {
        update: Update;
    }

    export interface EndpointContext {
        initData: {
            user?: User;
            chat?: Chat;
            chat_type?: string;
            chat_instance?: string;
            start_param?: string;
            can_send_after?: number;
            auth_date: number;
            hash: string;
            [key: string]: any;
        };
    }

    export interface TaskContext {
        task?: {
            name: string;
            enqueued_at: number;
            run_at: number;
            schedule?: {
                name: string;
                time: number;
            };
        };
    }

    // --- Files ---
    export class InputFile {
        constructor(
            bytes: Uint8Array | ArrayBuffer,
            filename: string,
            options?: { type?: string }
        );
    }

    // --- Errors ---
    export class BotApiError extends Error {
        code: number;
        description: string;
        method: string;
        parameters?: {
            migrate_to_chat_id?: number;
            retry_after?: number;
            [key: string]: any;
        };
    }

    export class EndpointError extends Error {
        description: string;
        parameters?: Record<string, any>;
        constructor(description: string, parameters?: Record<string, any>);
    }

    export type KvErrorType =
        | 'LIMIT_EXCEEDED'
        | 'INVALID_REQUEST'
        | 'NOT_A_NUMBER'
        | 'RATE_LIMITED'
        | 'UNAVAILABLE';

    export class CacheError extends Error {
        type: KvErrorType;
        description: string;
        parameters?: Record<string, any>;
    }

    export class KvError extends Error {
        type: KvErrorType;
        description: string;
        parameters?: Record<string, any>;
    }

    export type TaskErrorType =
        | 'TASK_NOT_FOUND'
        | 'LIMIT_EXCEEDED'
        | 'AT_MILLISECONDS';

    export class TaskError extends Error {
        type: TaskErrorType;
        description: string;
        parameters?: Record<string, any>;
    }

    // --- Bot API ---
    export interface FileStream {
        file: {
            file_id: string;
            file_unique_id: string;
            file_size?: number;
        };
        body: AsyncIterable<Uint8Array>;
        bytes(): Promise<Uint8Array>;
        readonly bodyUsed: boolean;
    }

    export interface BotApi {
        sendMessage(params: {
            chat_id: number | string;
            text: string;
            message_thread_id?: number;
            parse_mode?: 'MarkdownV2' | 'HTML' | 'Markdown';
            entities?: MessageEntity[];
            disable_notification?: boolean;
            protect_content?: boolean;
            reply_to_message_id?: number;
            reply_parameters?: Record<string, any>;
            reply_markup?: Record<string, any>;
        }): Promise<Message>;
        editMessageText(params: Record<string, any>): Promise<Message | boolean>;
        deleteMessage(params: { chat_id: number | string; message_id: number }): Promise<boolean>;
        answerCallbackQuery(params: {
            callback_query_id: string;
            text?: string;
            show_alert?: boolean;
            url?: string;
            cache_time?: number;
        }): Promise<boolean>;
        answerInlineQuery(params: {
            inline_query_id: string;
            results: InlineQueryResult[];
            cache_time?: number;
            is_personal?: boolean;
            next_offset?: string;
            button?: {
                text: string;
                web_app?: { url: string };
                start_parameter?: string;
            };
        }): Promise<boolean>;
        getMe(): Promise<User>;
        getFileContent(file: string | { file_id: string }): Promise<Uint8Array>;
        getFileStream(file: string | { file_id: string }): Promise<FileStream>;
        [method: string]: (params?: Record<string, any>) => Promise<any>;
    }

    export const api: BotApi;

    // --- HTTP Fetch ---
    export interface FetchResponse {
        readonly status: number;
        readonly statusText: string;
        readonly ok: boolean;
        readonly url: string;
        readonly bodyUsed: boolean;
        readonly headers: {
            get(name: string): string | null;
            has(name: string): boolean;
            keys(): IterableIterator<string>;
            entries(): IterableIterator<[string, string]>;
        };
        readonly body: AsyncIterable<Uint8Array> | null;
        json<T = any>(): Promise<T>;
        text(): Promise<string>;
    }

    export interface FetchFunction {
        (
            url: string,
            init?: {
                method?: string;
                headers?: Record<string, string>;
                body?: string | Uint8Array | InputFile | FormData | any;
            }
        ): Promise<FetchResponse>;
        body: {
            json(data: any): any;
            form(data: Record<string, any>): any;
            text(text: string): any;
        };
    }

    export const fetch: FetchFunction;

    // --- Key-Value Stores ---
    export interface CacheStore {
        get<T = any>(key: string): Promise<T | null>;
        get<T = any>(key: string, options: { bigint: true }): Promise<T | bigint | null>;
        getMany<T = any>(keys: string[]): Promise<(T | null)[]>;
        getMany<T = any>(keys: string[], options: { bigint: true }): Promise<(T | bigint | null)[]>;
        set(key: string, value: any, options?: { ttl?: number }): Promise<true>;
        add(key: string, value: any, options?: { ttl?: number }): Promise<boolean>;
        replace(key: string, value: any, options?: { ttl?: number }): Promise<boolean>;
        delete(key: string): Promise<boolean>;
        incr(key: string, delta?: number, options?: { ttl?: number; create?: true }): Promise<number>;
        incr(key: string, delta: number | undefined, options: { create: false }): Promise<number | null>;
        incr(key: string, delta: number | undefined, options: { ttl?: number; create?: boolean; bigint: true }): Promise<number | bigint | null>;
        decr(key: string, delta?: number): Promise<number | null>;
        decr(key: string, delta: number | undefined, options: { bigint: true }): Promise<number | bigint | null>;
        compareAndSwap<T = any>(
            key: string,
            expected: any,
            value: T,
            options?: { ttl?: number }
        ): Promise<{ ok: true; value: T } | { ok: false; value: any }>;
        compareAndSwap<T = any>(
            key: string,
            expected: any,
            value: T,
            options: { ttl?: number; bigint: true }
        ): Promise<{ ok: true; value: T | bigint } | { ok: false; value: any }>;
    }

    export interface KvStore extends CacheStore {
        get<T = any>(key: string, options?: { consistent?: boolean }): Promise<T | null>;
        get<T = any>(key: string, options?: { consistent?: boolean; bigint: true }): Promise<T | bigint | null>;
        getMany<T = any>(keys: string[], options?: { consistent?: boolean }): Promise<(T | null)[]>;
        getMany<T = any>(keys: string[], options?: { consistent?: boolean; bigint: true }): Promise<(T | bigint | null)[]>;
        list(options?: {
            prefix?: string;
            limit?: number;
            cursor?: string | null;
        }): Promise<{ keys: string[]; cursor: string | null }>;
        entries<T = any>(options?: {
            prefix?: string;
            limit?: number;
            cursor?: string | null;
            bigint?: boolean;
        }): Promise<{ entries: [string, T][]; cursor: string | null }>;
    }

    export const cache: CacheStore;
    export const kv: KvStore;

    // --- Background Tasks ---
    export interface TasksClient {
        enqueue(
            name: string,
            input?: Record<string, any>,
            options?: { delay?: number } | { at?: number | Date }
        ): Promise<void>;
    }

    export const tasks: TasksClient;

    // --- Database ---
    export interface RunResult {
        rowsAffected: number;
        lastInsertRowid: number;
        rows: Record<string, any>[];
    }
    export interface ReturningBuilder<T = any> extends PromiseLike<T[]> {
        all(): Promise<T[]>;
        get(): Promise<T | null>;
        values(): Promise<any[][]>;
        run(): Promise<T[]>;
    }
    export interface SelectBuilder<T = any> extends PromiseLike<T[]> {
        from(table: any): SelectBuilder;
        where(...conditions: any[]): SelectBuilder;
        orderBy(...columns: any[]): SelectBuilder;
        limit(count: number): SelectBuilder;
        offset(count: number): SelectBuilder;
        groupBy(...columns: any[]): SelectBuilder;
        having(condition: any): SelectBuilder;
        distinct(): SelectBuilder;
        all(): Promise<T[]>;
        get(): Promise<T | null>;
        values(): Promise<any[][]>;
    }
    export interface InsertBuilder<T = any> extends PromiseLike {
        values(data: Record<string, any> | Record<string, any>[]): InsertBuilder;
        onConflictDoNothing(config?: { target?: any }): InsertBuilder;
        onConflictDoUpdate(config: {
            target: any;
            set: Record<string, any>;
        }): InsertBuilder;
        returning(fields?: Record<string, any>): ReturningBuilder;
        run(): Promise;
    }
    export interface UpdateBuilder<T = any> extends PromiseLike {
        set(data: Record<string, any>): UpdateBuilder;
        where(...conditions: any[]): UpdateBuilder;
        returning(fields?: Record<string, any>): ReturningBuilder;
        run(): Promise;
    }
    export interface DeleteBuilder<T = any> extends PromiseLike {
        where(...conditions: any[]): DeleteBuilder;
        returning(fields?: Record<string, any>): ReturningBuilder;
        run(): Promise;
    }
    export interface Database {
        select(projection?: Record<string, any>): SelectBuilder;
        insert<T = any>(table: any): InsertBuilder;
        update<T = any>(table: any): UpdateBuilder;
        delete<T = any>(table: any): DeleteBuilder;
        run(query: any, params?: Record<string, any> | any[]): Promise;
        all<T = any>(query: any, params?: Record<string, any> | any[]): Promise<T[]>;
        get<T = any>(query: any, params?: Record<string, any> | any[]): Promise<T | null>;
        values(query: any, params?: Record<string, any> | any[]): Promise<any[][]>;
        $count(table: any, where?: any): Promise;
    }
    export const db: Database;
}
// --- Submodule Re-exports ---
declare module 'sdk/api' {
    export { api, BotApiError } from 'sdk';
}
declare module 'sdk/fetch' {
    export { fetch } from 'sdk';
}
declare module 'sdk/cache' {
    export { cache, CacheError } from 'sdk';
}
declare module 'sdk/kv' {
    export { kv, KvError } from 'sdk';
}
declare module 'sdk/tasks' {
    export { tasks, TaskError } from 'sdk';
}
declare module 'sdk/db' {
    import { Database } from 'sdk';
    export interface ColumnBuilder {
        primaryKey(options?: { autoIncrement?: boolean }): this;
        notNull(): this;
        unique(): this;
        default(value: any): this;
        generatedAlwaysAs(expr: any, options?: { mode?: 'virtual' | 'stored' }): this;
        constraint(ddl: string): this;
        deprecated(reason: string): void;
    }
    export interface Table<T extends Record<string, ColumnBuilder>> {
        strict(): this;
        withoutRowid(): this;
        constraint(ddl: string, name?: string): this;
        deprecated(reason: string): void;
    }
    export function table<T extends Record<string, ColumnBuilder>>(
        name: string,
        columns: T,
        constraints?: (t: { [K in keyof T]: any }) => Record<string, any>
    ): Table & { [K in keyof T]: any };
    export function text(name?: string, opts?: { mode?: 'json' }): ColumnBuilder;
    export function integer(
        name?: string,
        opts?: { mode?: 'boolean' | 'timestamp' | 'timestamp_ms' }
    ): ColumnBuilder;
    export function real(name?: string): ColumnBuilder;
    export function float(name?: string): ColumnBuilder;
    export function numeric(name?: string): ColumnBuilder;
    export function blob(name?: string, opts?: { mode?: 'bytes' }): ColumnBuilder;
    export function boolean(name?: string): ColumnBuilder;
    export function json(name?: string): ColumnBuilder;
    export function primaryKey(config: { columns: any[] }): any;
    export function unique(name: string): { on(...columns: any[]): any };
    export function check(name: string, expr: any): any;
    export function index(name: string): { on(...columns: any[]): { where(expr: any): any } };
    export function uniqueIndex(name: string): { on(...columns: any[]): { where(expr: any): any } };
    export interface SqlTag {
        (strings: TemplateStringsArray, ...values: any[]): any;
        raw(sqlString: string): any;
    }
    export const sql: SqlTag;
    export function eq(left: any, right: any): any;
    export function ne(left: any, right: any): any;
    export function gt(left: any, right: any): any;
    export function gte(left: any, right: any): any;
    export function lt(left: any, right: any): any;
    export function lte(left: any, right: any): any;
    export function like(left: any, pattern: string): any;
    export function notLike(left: any, pattern: string): any;
    export function isNull(col: any): any;
    export function isNotNull(col: any): any;
    export function and(...conditions: any[]): any;
    export function or(...conditions: any[]): any;
    export function not(condition: any): any;
    export function between(col: any, min: any, max: any): any;
    export function notBetween(col: any, min: any, max: any): any;
    export function inArray(col: any, values: any[]): any;
    export function notInArray(col: any, values: any[]): any;
    export function count(col?: any): any;
    export function sum(col: any): any;
    export function avg(col: any): any;
    export function min(col: any): any;
    export function max(col: any): any;
    export function asc(col: any): any;
    export function desc(col: any): any;
    const db: Database;
    export default db;
}