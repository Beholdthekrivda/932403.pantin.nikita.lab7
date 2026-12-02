'use strict';

const express = require('express');
const model = require('../contactsModel');

const router = express.Router();

// Достаём id из URL. Возвращает число или null, если id некорректный
function parseId(req) {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Достаём поля из тела запроса
function readBody(req) {
  const body = req.body ?? {};
  return {
    name: typeof body.name === 'string' ? body.name.trim() : '',
    phone: typeof body.phone === 'string' ? body.phone.trim() : '',
    email: typeof body.email === 'string' ? body.email.trim() : '',
  };
}

// GET /api/contacts?q=Alex&page=2&limit=10
router.get('/', (req, res) => {
  const q = String(req.query.q ?? '').trim();
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);

  if (!Number.isInteger(limit) || limit <= 0) {
    return res.status(400).json({ error: 'limit должен быть положительным целым числом' });
  }
  if (!Number.isInteger(page) || page <= 0) {
    return res.status(400).json({ error: 'page должен быть положительным целым числом' });
  }

  res.json(model.getAll({ q, page, limit }));
});

// GET /api/contacts/:id
router.get('/:id', (req, res) => {
  const id = parseId(req);
  if (id === null) return res.status(400).json({ error: 'Неверный id' });

  const contact = model.getById(id);
  if (!contact) return res.status(404).json({ error: 'Контакт не найден' });
  res.json(contact);
});

// POST /api/contacts
router.post('/', (req, res) => {
  const data = readBody(req);
  if (!data.name) {
    return res.status(400).json({ error: 'Имя не может быть пустым' });
  }
  res.status(201).json(model.create(data));
});

// PUT /api/contacts/:id
router.put('/:id', (req, res) => {
  const id = parseId(req);
  if (id === null) return res.status(400).json({ error: 'Неверный id' });

  const data = readBody(req);
  if (!data.name) {
    return res.status(400).json({ error: 'Имя не может быть пустым' });
  }

  const updated = model.update(id, data);
  if (!updated) return res.status(404).json({ error: 'Контакт не найден' });
  res.json(updated);
});

// DELETE /api/contacts/:id
router.delete('/:id', (req, res) => {
  const id = parseId(req);
  if (id === null) return res.status(400).json({ error: 'Неверный id' });

  if (!model.remove(id)) return res.status(404).json({ error: 'Контакт не найден' });
  res.status(204).end();
});

module.exports = router;
