const API_URL = '/api/contacts';

const state = {
  q: '',
  page: 1,
  limit: 10,
  total: 0,
  editingId: null,
};

// Элементы страницы
const els = {
  list: document.getElementById('contactList'),
  empty: document.getElementById('emptyMsg'),
  total: document.getElementById('totalInfo'),
  search: document.getElementById('searchInput'),
  limit: document.getElementById('limitSelect'),
  errorBox: document.getElementById('errorBox'),
  pager: document.getElementById('pager'),
  prev: document.getElementById('prevBtn'),
  next: document.getElementById('nextBtn'),
  pageInfo: document.getElementById('pageInfo'),
  addBtn: document.getElementById('addBtn'),
  dialog: document.getElementById('formDialog'),
  form: document.getElementById('contactForm'),
  formTitle: document.getElementById('formTitle'),
  formError: document.getElementById('formError'),
  cancel: document.getElementById('cancelBtn'),
  name: document.getElementById('nameInput'),
  phone: document.getElementById('phoneInput'),
  email: document.getElementById('emailInput'),
  toast: document.getElementById('toast'),
};

// Работа с API
async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  // DELETE может вернуть 204 без тела
  let body = null;
  if (res.status !== 204) {
    try {
      body = await res.json();
    } catch {
      body = null;
    }
  }

  if (!res.ok) {
    const message = (body && body.error) || `Ошибка сервера (${res.status})`;
    throw new Error(message);
  }
  return body;
}

async function loadContacts() {
  const params = new URLSearchParams({
    page: state.page,
    limit: state.limit,
  });
  if (state.q) params.set('q', state.q);

  try {
    const body = await request(`${API_URL}?${params}`);

    // Поддержка и формата { total, data }, и простого массива
    const items = Array.isArray(body) ? body : body.data;
    state.total = Array.isArray(body) ? body.length : body.total;

    hideError();
    render(items);
  } catch (err) {
    showError(err.message);
  }
}

// Отрисовка
function render(items) {
  els.list.replaceChildren();

  const pages = Math.max(1, Math.ceil(state.total / state.limit));

  // Если после удаления страница опустела — возвращаемся на последнюю
  if (items.length === 0 && state.total > 0 && state.page > pages) {
    state.page = pages;
    loadContacts();
    return;
  }

  els.total.textContent = state.q
    ? `Найдено: ${state.total}`
    : `Всего контактов: ${state.total}`;

  for (const contact of items) {
    els.list.append(createContactItem(contact));
  }

  if (items.length === 0) {
    els.empty.hidden = false;
    els.empty.textContent = state.q
      ? 'Ничего не найдено. Попробуйте изменить запрос.'
      : 'Контактов пока нет. Нажмите «Новый контакт», чтобы добавить первый.';
  } else {
    els.empty.hidden = true;
  }

  els.pager.hidden = state.total <= state.limit;
  els.pageInfo.textContent = `Страница ${state.page} из ${pages}`;
  els.prev.disabled = state.page <= 1;
  els.next.disabled = state.page >= pages;
}

function createContactItem(contact) {
  const li = document.createElement('li');
  li.className = 'contact';

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.textContent = getInitials(contact.name);
  avatar.style.background = colorFromString(contact.name || '');
  avatar.setAttribute('aria-hidden', 'true');

  const info = document.createElement('div');
  const name = document.createElement('p');
  name.className = 'contact__name';
  name.textContent = contact.name;

  const meta = document.createElement('p');
  meta.className = 'contact__meta';
  if (contact.phone) {
    const phone = document.createElement('span');
    phone.textContent = contact.phone;
    meta.append(phone);
  }
  if (contact.email) {
    const email = document.createElement('span');
    email.textContent = contact.email;
    meta.append(email);
  }
  info.append(name, meta);

  const actions = document.createElement('div');
  actions.className = 'contact__actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn';
  editBtn.textContent = 'Изменить';
  editBtn.addEventListener('click', () => openForm(contact));

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn btn--danger';
  deleteBtn.textContent = 'Удалить';
  deleteBtn.addEventListener('click', () => deleteContact(contact));

  actions.append(editBtn, deleteBtn);
  li.append(avatar, info, actions);
  return li;
}

function getInitials(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0];
  const second = parts.length > 1 ? parts[1][0] : '';
  return (first + second).toUpperCase();
}

// Один и тот же человек всегда получает один и тот же цвет аватара
function colorFromString(str) {
  let hash = 0;
  for (const ch of str) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${hash}, 45%, 38%)`;
}

// Форма создания / редактирования
function openForm(contact = null) {
  state.editingId = contact ? contact.id : null;
  els.formTitle.textContent = contact ? 'Изменить контакт' : 'Новый контакт';
  els.name.value = contact ? contact.name : '';
  els.phone.value = contact && contact.phone ? contact.phone : '';
  els.email.value = contact && contact.email ? contact.email : '';
  hideFormError();
  els.dialog.showModal();
  els.name.focus();
}

function closeForm() {
  els.dialog.close();
}

async function submitForm(event) {
  event.preventDefault();
  hideFormError();

  const payload = {
    name: els.name.value.trim(),
    phone: els.phone.value.trim(),
    email: els.email.value.trim(),
  };

  // Лёгкая проверка на клиенте (основная валидация — на сервере)
  if (!payload.name) {
    showFormError('Введите имя контакта.', els.name);
    return;
  }
  if (payload.email && !/^\S+@\S+\.\S+$/.test(payload.email)) {
    showFormError('Email указан в неверном формате.', els.email);
    return;
  }

  const isEdit = state.editingId !== null;
  try {
    await request(isEdit ? `${API_URL}/${state.editingId}` : API_URL, {
      method: isEdit ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
    closeForm();
    showToast(isEdit ? 'Контакт обновлён' : 'Контакт добавлен');
    if (!isEdit) state.page = 1;
    loadContacts();
  } catch (err) {
    showFormError(err.message);
  }
}

async function deleteContact(contact) {
  if (!confirm(`Удалить контакт «${contact.name}»?`)) return;
  try {
    await request(`${API_URL}/${contact.id}`, { method: 'DELETE' });
    showToast('Контакт удалён');
    loadContacts();
  } catch (err) {
    showError(err.message);
  }
}

// Сообщения
function showError(message) {
  els.errorBox.textContent = message;
  els.errorBox.hidden = false;
}
function hideError() {
  els.errorBox.hidden = true;
}

function showFormError(message, field = null) {
  els.formError.textContent = message;
  els.formError.hidden = false;
  els.form.querySelectorAll('input').forEach((i) => i.removeAttribute('aria-invalid'));
  if (field) {
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  }
}
function hideFormError() {
  els.formError.hidden = true;
  els.form.querySelectorAll('input').forEach((i) => i.removeAttribute('aria-invalid'));
}

let toastTimer;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, 2500);
}

// Обработчики событий
let searchTimer;
els.search.addEventListener('input', () => {
  // debounce: не отправляем запрос на каждую букву
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.q = els.search.value.trim();
    state.page = 1;
    loadContacts();
  }, 300);
});

els.limit.addEventListener('change', () => {
  state.limit = Number(els.limit.value);
  state.page = 1;
  loadContacts();
});

els.prev.addEventListener('click', () => {
  if (state.page > 1) {
    state.page -= 1;
    loadContacts();
  }
});

els.next.addEventListener('click', () => {
  state.page += 1;
  loadContacts();
});

els.addBtn.addEventListener('click', () => openForm());
els.cancel.addEventListener('click', closeForm);
els.form.addEventListener('submit', submitForm);

// Закрытие диалога по клику на затемнённый фон
els.dialog.addEventListener('click', (event) => {
  if (event.target === els.dialog) closeForm();
});

// Старт
loadContacts();
