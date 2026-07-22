# Подключение новой таблицы

Сайт настроен на таблицу:

`https://docs.google.com/spreadsheets/d/1uZcP0HOsGHNPn0-lfu9asf27P2LgFjmfP7KR3QkUp7w/edit`

## Порядок столбцов

1. name
2. phone
3. email
4. lossAmount
5. message
6. Google Click ID
7. Conversion Name
8. Conversion Time
9. gbraid
10. gad_campaignid
11. review
12. Website Domain

`Website Domain` заполняется автоматически. В нём будет указан домен, с которого отправлена заявка, например `site4-sandy.vercel.app`.

`Conversion Name` всегда получает значение `sale`. `Conversion Time` записывается в формате `YYYY-MM-DD HH:mm:ss` по GMT+2. Поле `review` сайт оставляет пустым — его заполняет менеджер в таблице.

## Как включить запись заявок

1. Откройте Google Apps Script, который использует текущий сайт.
2. Полностью замените его код содержимым файла `apps-script.gs`.
3. Выберите **Развернуть → Управление развертываниями → Изменить**.
4. Создайте новую версию и нажмите **Развернуть**.
5. Доступ к Web App должен быть разрешён всем пользователям.

Для проверки выберите функцию `testConnection` и нажмите **Выполнить**. В журнале должно появиться название подключённой таблицы.

Функцию `installBotWebhook` запускать не нужно — в новом коде её больше нет.

Telegram для записи заявок не используется. Новая заявка только добавляет строку в Google Sheets.

URL веб-приложения этого сайта:

`https://script.google.com/macros/s/AKfycbzrGxH7gwUq1BUmZ0WnVZNAA9RR6ogRyjybbZfnYG2XOfJXh4-Xrqg5jeCDOeVbvAwjGg/exec`
