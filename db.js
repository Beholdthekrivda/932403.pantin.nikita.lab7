'use strict';

const path = require('path');
const { DatabaseSync } = require('node:sqlite');

// Файл БД создаётся автоматически рядом с проектом
const db = new DatabaseSync(path.join(__dirname, 'contacts.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS contacts (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    name  TEXT NOT NULL,
    phone TEXT,
    email TEXT
  )
`);

module.exports = db;