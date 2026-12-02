'use strict';

const db = require('./db');

// Экранируем % и _ , чтобы они искались как обычные символы, а не как шаблоны LIKE
function toLikePattern(q) {
  return `%${q.replace(/[\\%_]/g, '\\$&')}%`;
}

// READ: список с поиском (имя / телефон / email) и пагинацией
function getAll({ q = '', page = 1, limit = 10 }) {
  const like = toLikePattern(q);
  const where = `WHERE name  LIKE ? ESCAPE '\\'
                    OR phone LIKE ? ESCAPE '\\'
                    OR email LIKE ? ESCAPE '\\'`;

  const total = db
    .prepare(`SELECT COUNT(*) AS count FROM contacts ${where}`)
    .get(like, like, like).count;

  const data = db
    .prepare(`SELECT id, name, phone, email FROM contacts ${where} ORDER BY id LIMIT ? OFFSET ?`)
    .all(like, like, like, limit, (page - 1) * limit);

  return { total, page, limit, data };
}

// READ: один контакт (undefined, если не найден)
function getById(id) {
  return db.prepare('SELECT id, name, phone, email FROM contacts WHERE id = ?').get(id);
}

// CREATE
function create({ name, phone, email }) {
  const info = db
    .prepare('INSERT INTO contacts (name, phone, email) VALUES (?, ?, ?)')
    .run(name, phone, email);
  return getById(info.lastInsertRowid);
}

// UPDATE (null, если контакта с таким id нет)
function update(id, { name, phone, email }) {
  const info = db
    .prepare('UPDATE contacts SET name = ?, phone = ?, email = ? WHERE id = ?')
    .run(name, phone, email, id);
  return info.changes > 0 ? getById(id) : null;
}

// DELETE (true, если запись была удалена)
function remove(id) {
  return db.prepare('DELETE FROM contacts WHERE id = ?').run(id).changes > 0;
}

module.exports = { getAll, getById, create, update, remove };
