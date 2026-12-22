# 💩 Sral-bot (Telegram Serverless)

*сделано с помощью ии* - Рофл-бот для подсчёта упоминаний триггера («насрал», «насрала», «насрали», «насрало») в групповых чатах и через инлайн-режим с таблицей лидеров в Mini App. Построен целиком на бессерверной платформе **Telegram Serverless** (V8 isolate + встроенный SQLite + KV/Cache).

## Возможности

* **Автоподсчёт в группах:** реагирует на словоформы триггера в тексте и подписях к медиафайлам.
* **Инлайн-режим:** позволяет отметиться или похвастаться глобальной статистикой в любом чате через `@username_бота`.
* **Mini App:** интерактивная таблица лидеров с вкладками «Этот чат» и «Глобальный топ», адаптирующаяся под тему Telegram.
* **Антиспам:** защита от накрутки на базе встроенного `cache` с настраиваемым кулдауном.
* **Админ-панель:** управление счётом участников и длительностью кулдауна прямо из чата через `/admin` (доступ привязан к `config:admin_id` в `kv`).

## Структура проекта

```text
sral-bot/
├── public/
│   └── index.html                  # Фронтенд Mini App
├── tgcloud/
│   ├── endpoints/
│   │   └── getLeaderboard.js       # API-эндпоинт для Mini App
│   ├── handlers/
│   │   ├── chosen_inline_result.js # Фиксация инлайн-отметок
│   │   ├── inline_query.js         # Генерация инлайн-карточек
│   │   └── message.js              # Обработка сообщений, /top, /start, /admin
│   ├── lib/
│   │   └── utils.js                # Кэширование профиля бота
│   ├── tasks/
│   │   ├── fixDb.js                # Утилита ручной правки БД через CLI
│   │   └── setConfig.js            # Установка config:admin_id и config:cooldown в kv
│   └── schema.js                   # Схема таблицы SQLite
├── jsconfig.json                   # Настройки автодополнения IDE
├── tgcloud.d.ts                    # Типы Telegram Serverless SDK
├── tgcloud.jsonc                   # Конфигурация статики Mini App
└── package.json
```

## Быстрый старт и деплой

1. **Инициализация и авторизация:**
   В `@BotFather` включите режим **Serverless** для бота, получите токен CLI Access (`app<id>:<secret>`) и выполните:
   ```bash
   npm install
   npx tgcloud login
   ```

2. **Настройки в `@BotFather`:**
   * **Group Privacy** → `Turn off` (чтобы бот видел сообщения в группах; после смены нужно передобавить бота в чат).
   * **Inline Mode** → `Turn on` (для работы через `@bot`).
   * **Inline Feedback** → `100%` (для засчитывания кликов по инлайн-карточкам).
   * **Configure Mini App** → указать URL вида `https://app<id>.tgcloud.ai/`, который выдаст команда `push`.

3. **Деплой и миграция БД:**
   ```bash
   npx tgcloud push      # залить код и статику Mini App
   npx tgcloud migrate   # применить схему базы данных
   ```

4. **Назначение администратора:**
   Запишите свой Telegram User ID в постоянное хранилище `kv`:
   ```bash
   npx tgcloud run tasks/setConfig '{ adminId: 123456789 }'
   ```

## Команды в чате

* `/start` или `/help` — справка и кнопки быстрого запуска Mini App / инлайна.
* `/top` — текстовый топ-10 текущего чата с кнопкой открытия Mini App.
* `/admin help` — справка по админ-командам (`cooldown`, `set`, `add`, `reset`, `cd`).
