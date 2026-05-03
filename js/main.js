const THEME_KEY = 'studylab_theme';

document.addEventListener('DOMContentLoaded', init);

async function init() {
  initStaticUI();
  await initCatalogPage();
  initFavoritesPage();
  initContactForm();
}

function initStaticUI() {
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  const navToggle = document.querySelector('[data-nav-toggle]');
  const nav = document.querySelector('[data-nav]');
  if (navToggle && nav) {
    navToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  const themeToggle = document.querySelector('[data-theme-toggle]');
  if (themeToggle) {
    applyStoredTheme();
    themeToggle.addEventListener('click', () => {
      const next = document.body.classList.contains('theme-dark') ? 'light' : 'dark';
      setTheme(next);
    });
  }
}

function applyStoredTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'dark' || stored === 'light') {
    setTheme(stored);
    return;
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    setTheme('dark');
  }
}

function setTheme(mode) {
  document.body.classList.toggle('theme-dark', mode === 'dark');
  localStorage.setItem(THEME_KEY, mode);
}

function initContactForm() {
  const form = document.querySelector('[data-contact-form]');
  if (!form) return;

  const success = form.querySelector('[data-form-success]');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    let valid = true;

    form.querySelectorAll('[data-error-for]').forEach((el) => {
      el.classList.add('is-hidden');
      el.textContent = '';
    });

    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const message = String(data.get('message') || '').trim();

    if (name.length < 2) {
      showFieldError(form, 'name', 'Вкажіть ім’я (мінімум 2 символи).');
      valid = false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFieldError(form, 'email', 'Вкажіть коректний email.');
      valid = false;
    }

    if (message.length < 10) {
      showFieldError(form, 'message', 'Повідомлення закоротке (мінімум 10 символів).');
      valid = false;
    }

    if (!valid) return;
    if (success) {
      success.classList.remove('is-hidden');
      success.textContent = 'Дякуємо! Повідомлення прийнято (демо-форма без відправки на сервер).';
    }
    form.reset();
  });
}

function showFieldError(form, fieldName, text) {
  const errorEl = form.querySelector(`[data-error-for="${fieldName}"]`);
  if (errorEl) {
    errorEl.textContent = text;
    errorEl.classList.remove('is-hidden');
  }
}
