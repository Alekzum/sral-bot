declare module 'sdk' {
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
        [key: string]: any;
    }

    export interface SendMessageParams {
        chat_id: number | string;
        text: string;
        message_thread_id?: number;
        parse_mode?: 'MarkdownV2' | 'HTML' | 'Markdown';
        entities?: MessageEntity[];
        disable_notification?: boolean;
        protect_content?: boolean;
        reply_to_message_id?: number;
        reply_parameters?: {
            message_id: number;
            chat_id?: number | string;
            allow_sending_without_reply?: boolean;
        };
        reply_markup?: any;
    }

    export class BotApiError extends Error {
        code: number;
        description: string;
        parameters?: Record<string, any>;
    }

    export const api: {
        sendMessage(params: SendMessageParams): Promise<Message>;
        editMessageText(params: Record<string, any>): Promise<Message | boolean>;
        deleteMessage(params: { chat_id: number | string; message_id: number }): Promise<boolean>;
        answerCallbackQuery(params: {
            callback_query_id: string;
            text?: string;
            show_alert?: boolean;
            url?: string;
            cache_time?: number;
        }): Promise<boolean>;
        getMe(): Promise<User>;
        [method: string]: (params?: Record<string, any>) => Promise<any>;
    };

    export interface QueryResult<T = any> {
        all(): Promise<T[]>;
        get(): Promise<T | undefined>;
        values(): Promise<any[][]>;
        run(): Promise<{ rows?: T[]; rowsAffected?: number;[key: string]: any }>;
    }

    export interface SelectBuilder<T = any> extends QueryResult<T> {
        from(table: any): SelectBuilder<T>;
        where(condition: any): SelectBuilder<T>;
        orderBy(...columns: any[]): SelectBuilder<T>;
        limit(count: number): SelectBuilder<T>;
        offset(count: number): SelectBuilder<T>;
    }

    export interface InsertBuilder<T = any> extends QueryResult<T> {
        values(data: Record<string, any> | Record<string, any>[]): InsertBuilder<T>;
        onConflictDoUpdate(config: {
            target: any;
            set: Record<string, any>;
        }): InsertBuilder<T>;
        onConflictDoNothing(config?: { target?: any }): InsertBuilder<T>;
        returning(fields?: Record<string, any>): QueryResult<T>;
    }

    export interface UpdateBuilder<T = any> extends QueryResult<T> {
        set(data: Record<string, any>): UpdateBuilder<T>;
        where(condition: any): UpdateBuilder<T>;
        returning(fields?: Record<string, any>): QueryResult<T>;
    }

    export interface DeleteBuilder<T = any> extends QueryResult<T> {
        where(condition: any): DeleteBuilder<T>;
        returning(fields?: Record<string, any>): QueryResult<T>;
    }

    export const db: {
        select(fields?: Record<string, any>): SelectBuilder;
        insert(table: any): InsertBuilder;
        update(table: any): UpdateBuilder;
        delete(table: any): DeleteBuilder;
        run(query: string, params?: any[]): Promise<any>;
        all<T = any>(query: string, params?: any[]): Promise<T[]>;
        get<T = any>(query: string, params?: any[]): Promise<T | undefined>;
        $count(table: any, filter?: any): Promise<number>;
    };

    export const fetch: typeof globalThis.fetch;
}

declare module 'sdk/db' {
    export interface ColumnBuilder {
        primaryKey(): this;
        notNull(): this;
        unique(): this;
        default(value: any): this;
        deprecated(reason: string): this;
    }

    export function table<T extends Record<string, ColumnBuilder>>(
        name: string,
        columns: T
    ): { [K in keyof T]: any };

    export function text(name: string): ColumnBuilder;
    export function integer(name: string): ColumnBuilder;
    export function real(name: string): ColumnBuilder;
    export function blob(name: string): ColumnBuilder;

    export function sql(strings: TemplateStringsArray, ...values: any[]): any;
    export function eq(left: any, right: any): any;
    export function ne(left: any, right: any): any;
    export function gt(left: any, right: any): any;
    export function gte(left: any, right: any): any;
    export function lt(left: any, right: any): any;
    export function lte(left: any, right: any): any;
    export function and(...conditions: any[]): any;
    export function or(...conditions: any[]): any;
    export function asc(column: any): any;
    export function desc(column: any): any;
}
