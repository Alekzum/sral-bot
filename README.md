# бот-счётчик «насрал»

первая настройка типа
* в @BotFather: бот → Serverless → включить; там же CLI Access → Access token (вид app<id>:<secret>)
* npm create @tgcloud/bot sral-bot && cd sral-bot
* закинь tgcloud/schema.js и tgcloud/handlers/message.js из этого архива поверх
* npx tgcloud login   (вставить токен из шага 1)

а далее цикл
-  npx tgcloud push    (залить код)
-  npx tgcloud migrate (создать таблицу sral)
-  в чате: напиши что-нибудь со словом «насрал» → бот считает; /top → таблица лидеров

нужен Node.js 18+.
