# Лабораторная работа №7. SQLite и CRUD-операции

**Вариант 8. Контакты** (поиск и пагинация). Стек: Node.js, Express, SQLite (`better-sqlite3`).

## Запуск

```bash
npm install
npm start
```

Откройте http://localhost:3000. Файл базы `contacts.db` создаётся автоматически.

## Структура

| Файл | Назначение |
|------|-----------|
| `server.js` | запуск Express, статика, обработка ошибок |
| `db.js` | подключение к SQLite, создание таблицы `contacts` |
| `contactsModel.js` | CRUD-функции работы с БД |
| `routes/contacts.js` | REST-маршруты `/api/contacts` |
| `public/` | веб-интерфейс (`index.html`, `style.css`, `script.js`) |

## Таблица `contacts`

| Поле | Тип |
|------|-----|
| id | INTEGER PRIMARY KEY AUTOINCREMENT |
| name | TEXT NOT NULL |
| phone | TEXT |
| email | TEXT |

## API

| Метод | URL | Описание | Коды ответа |
|-------|-----|----------|-------------|
| GET | `/api/contacts?q=&page=&limit=` | список с поиском (имя, телефон, email) и пагинацией | 200, 400 |
| GET | `/api/contacts/:id` | один контакт | 200, 400, 404 |
| POST | `/api/contacts` | создать контакт (`name` обязателен) | 201, 400 |
| PUT | `/api/contacts/:id` | изменить контакт | 200, 400, 404 |
| DELETE | `/api/contacts/:id` | удалить контакт | 204, 400, 404 |

Ответ `GET /api/contacts`:

```json
{ "total": 37, "page": 2, "limit": 10, "data": [ { "id": 11, "name": "Alex", "phone": "+7...", "email": "a@b.c" } ] }
```

Ошибки возвращаются в формате `{ "error": "текст" }`. Отрицательный или нулевой `limit` даёт 400.

## Скриншоты

![Example](photos/screenshot.png)
