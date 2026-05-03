const CATALOG_PAGE_SIZE = 4;

function getItemsJsonUrl() {
  const path = window.location.pathname || '';
  return path.includes('/pages/') ? '../data/items.json' : 'data/items.json';
}

async function loadItems() {
  const url = getItemsJsonUrl();
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Не вдалося завантажити дані каталогу. Перевірте шлях до JSON або сервер.');
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('Некоректний формат даних: очікується масив.');
  }
  return data;
}

function filterItems(items, query, category) {
  const q = (query || '').trim().toLowerCase();
  return items.filter((item) => {
    const title = (item.title || '').toLowerCase();
    const description = (item.description || '').toLowerCase();
    const matchesQuery = !q || title.includes(q) || description.includes(q);
    const matchesCategory = category === 'all' || item.category === category;
    return matchesQuery && matchesCategory;
  });
}

function sortItems(items, sortBy) {
  const copy = [...items];
  if (sortBy === 'title-asc') {
    copy.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'uk'));
  } else if (sortBy === 'title-desc') {
    copy.sort((a, b) => (b.title || '').localeCompare(a.title || '', 'uk'));
  } else if (sortBy === 'rating-desc') {
    copy.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
  } else if (sortBy === 'price-asc') {
    copy.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  } else if (sortBy === 'price-desc') {
    copy.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
  } else if (sortBy === 'date-desc') {
    copy.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }
  return copy;
}

function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return String(text).replace(/[&<>"']/g, (ch) => map[ch] || ch);
}

function formatPrice(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return '—';
  return `${n} ₴`;
}

function renderCatalogCards(grid, items) {
  if (!grid) return;
  const html = items
    .map((item) => {
      const id = escapeHtml(item.id);
      const title = escapeHtml(item.title);
      const category = escapeHtml(item.category);
      const description = escapeHtml(item.description);
      const image = escapeHtml(item.image);
      const rating = escapeHtml(item.rating ?? '—');
      const price = formatPrice(item.price);
      const level = escapeHtml(item.level || '');
      const featured = item.featured ? '<span class="card__badge">Топ</span>' : '';
      const favActive = isFavorite(item.id) ? ' is-active' : '';
      const favLabel = isFavorite(item.id) ? 'У обраному' : 'В обране';

      return `
        <article class="card" data-id="${id}">
          <div class="card__media">
            <img src="${image}" alt="" width="640" height="360" loading="lazy" />
            ${featured}
          </div>
          <div class="card__body">
            <p class="card__meta">${category} · ${level}</p>
            <h2 class="card__title">${title}</h2>
            <p class="card__desc">${description}</p>
            <p class="card__stats">Рейтинг: ${rating} · ${escapeHtml(price)}</p>
            <div class="card__actions">
              <button type="button" class="button button-secondary" data-action="details" data-id="${id}">
                Деталі
              </button>
              <button type="button" class="button button-ghost favorite-btn${favActive}" data-action="favorite" data-id="${id}">
                ${favLabel}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.innerHTML = html;
}

function buildModalContent(item) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-detail';

  const title = document.createElement('h2');
  title.id = 'modal-title';
  title.textContent = item.title || '';
  wrap.appendChild(title);

  const meta = document.createElement('p');
  meta.className = 'modal-detail__meta';
  meta.textContent = [item.category, item.level].filter(Boolean).join(' · ');
  wrap.appendChild(meta);

  if (item.image) {
    const figure = document.createElement('figure');
    figure.className = 'modal-detail__figure';
    const img = document.createElement('img');
    img.src = item.image;
    img.alt = '';
    img.width = 640;
    img.height = 360;
    figure.appendChild(img);
    wrap.appendChild(figure);
  }

  const longText = document.createElement('p');
  longText.className = 'modal-detail__text';
  longText.textContent = item.longDescription || item.description || '';
  wrap.appendChild(longText);

  const stats = document.createElement('ul');
  stats.className = 'modal-detail__stats';
  const addLi = (label, value) => {
    const li = document.createElement('li');
    const strong = document.createElement('strong');
    strong.textContent = `${label}: `;
    li.appendChild(strong);
    li.appendChild(document.createTextNode(String(value)));
    stats.appendChild(li);
  };
  addLi('Ціна', formatPrice(item.price));
  addLi('Рейтинг', item.rating ?? '—');
  addLi('Оновлено', item.createdAt ?? '—');
  wrap.appendChild(stats);

  return wrap;
}

function getCatalogStateElements(root) {
  return {
    loading: root.querySelector('[data-catalog-loading]'),
    error: root.querySelector('[data-catalog-error]'),
    errorText: root.querySelector('[data-catalog-error-text]'),
    empty: root.querySelector('[data-catalog-empty]'),
    main: root.querySelector('[data-catalog-main]'),
    grid: root.querySelector('[data-catalog-grid]'),
    search: root.querySelector('[data-catalog-search]'),
    category: root.querySelector('[data-catalog-category]'),
    sort: root.querySelector('[data-catalog-sort]'),
    loadMore: root.querySelector('[data-catalog-load-more]'),
    retry: root.querySelector('[data-catalog-retry]'),
  };
}

function toggleCatalogVisibility(els, phase) {
  const { loading, error, empty, main } = els;
  if (loading) loading.classList.toggle('is-hidden', phase !== 'loading');
  if (error) error.classList.toggle('is-hidden', phase !== 'error');
  if (empty) empty.classList.toggle('is-hidden', phase !== 'empty');
  if (main) main.classList.toggle('is-hidden', phase !== 'ready');
}

function setModalOpen(modalRoot, open) {
  if (!modalRoot) return;
  modalRoot.classList.toggle('is-hidden', !open);
  modalRoot.setAttribute('aria-hidden', open ? 'false' : 'true');
}

function wireModal(modalRoot) {
  if (!modalRoot || modalRoot.dataset.modalWired === 'true') return;
  modalRoot.dataset.modalWired = 'true';
  modalRoot.addEventListener('click', (event) => {
    const target = event.target;
    if (target && target.closest && target.closest('[data-modal-close]')) {
      setModalOpen(modalRoot, false);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modalRoot.classList.contains('is-hidden')) {
      setModalOpen(modalRoot, false);
    }
  });
}

function openItemDetailsModal(item, modalRoot) {
  const body = modalRoot.querySelector('[data-modal-body]');
  if (!body) return;
  body.innerHTML = '';
  body.appendChild(buildModalContent(item));
  setModalOpen(modalRoot, true);
}

function createCatalogController() {
  let visibleCount = CATALOG_PAGE_SIZE;

  return {
    get visibleCount() {
      return visibleCount;
    },
    resetPagination() {
      visibleCount = CATALOG_PAGE_SIZE;
    },
    showMore(totalLength) {
      visibleCount = Math.min(totalLength, visibleCount + CATALOG_PAGE_SIZE);
    },
    setFromTotal(totalLength) {
      visibleCount = Math.min(visibleCount, totalLength);
    },
  };
}

async function initCatalogPage() {
  const root = document.querySelector('[data-catalog]');
  if (!root) return;

  const els = getCatalogStateElements(root);
  const modalRoot = document.querySelector('[data-modal]');
  wireModal(modalRoot);

  const itemsById = new Map();
  let allItems = [];
  const pagination = createCatalogController();

  const readControls = () => ({
    query: els.search ? els.search.value : '',
    category: els.category ? els.category.value : 'all',
    sortBy: els.sort ? els.sort.value : 'title-asc',
  });

  const applyView = () => {
    const { query, category, sortBy } = readControls();
    const filtered = filterItems(allItems, query, category);
    const sorted = sortItems(filtered, sortBy);
    pagination.setFromTotal(sorted.length);

    if (sorted.length === 0) {
      toggleCatalogVisibility(els, 'empty');
      if (els.loadMore) els.loadMore.classList.add('is-hidden');
      return;
    }

    toggleCatalogVisibility(els, 'ready');
    const slice = sorted.slice(0, pagination.visibleCount);
    renderCatalogCards(els.grid, slice);

    if (els.loadMore) {
      const hasMore = pagination.visibleCount < sorted.length;
      els.loadMore.classList.toggle('is-hidden', !hasMore);
    }
  };

  const bindGridActions = () => {
    if (!els.grid || els.grid.dataset.delegationBound === 'true') return;
    els.grid.dataset.delegationBound = 'true';
    els.grid.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-action]');
      if (!btn || !els.grid.contains(btn)) return;
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');
      if (!id) return;

      if (action === 'favorite') {
        toggleFavorite(id);
        applyView();
        return;
      }

      if (action === 'details') {
        const item = itemsById.get(id);
        if (item) openItemDetailsModal(item, modalRoot);
      }
    });
  };

  const loadAndRender = async () => {
    toggleCatalogVisibility(els, 'loading');
    try {
      allItems = await loadItems();
      itemsById.clear();
      allItems.forEach((item) => {
        if (item && item.id) itemsById.set(item.id, item);
      });
      pagination.resetPagination();
      applyView();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Сталася невідома помилка.';
      if (els.errorText) els.errorText.textContent = message;
      toggleCatalogVisibility(els, 'error');
    }
  };

  bindGridActions();

  if (els.search) {
    els.search.addEventListener('input', () => {
      pagination.resetPagination();
      applyView();
    });
  }
  if (els.category) {
    els.category.addEventListener('change', () => {
      pagination.resetPagination();
      applyView();
    });
  }
  if (els.sort) {
    els.sort.addEventListener('change', () => {
      pagination.resetPagination();
      applyView();
    });
  }
  if (els.loadMore) {
    els.loadMore.addEventListener('click', () => {
      const { query, category, sortBy } = readControls();
      const sorted = sortItems(filterItems(allItems, query, category), sortBy);
      pagination.showMore(sorted.length);
      applyView();
    });
  }
  if (els.retry) {
    els.retry.addEventListener('click', () => {
      loadAndRender();
    });
  }

  await loadAndRender();
}

async function initFavoritesPage() {
  const root = document.querySelector('[data-favorites-page]');
  if (!root) return;

  const loading = root.querySelector('[data-favorites-loading]');
  const errorBox = root.querySelector('[data-favorites-error]');
  const errorText = root.querySelector('[data-favorites-error-text]');
  const empty = root.querySelector('[data-favorites-empty]');
  const grid = root.querySelector('[data-favorites-grid]');
  const modalRoot = document.querySelector('[data-modal]');
  wireModal(modalRoot);

  const showPhase = (phase) => {
    if (loading) loading.classList.toggle('is-hidden', phase !== 'loading');
    if (errorBox) errorBox.classList.toggle('is-hidden', phase !== 'error');
    if (empty) empty.classList.toggle('is-hidden', phase !== 'empty');
    if (grid) grid.classList.toggle('is-hidden', phase !== 'ready');
  };

  showPhase('loading');

  let itemsById = new Map();

  try {
    const all = await loadItems();
    itemsById = new Map(all.filter((i) => i && i.id).map((i) => [i.id, i]));
    const ids = readFavorites();
    const favoriteItems = ids.map((id) => itemsById.get(id)).filter(Boolean);

    if (favoriteItems.length === 0) {
      showPhase('empty');
      return;
    }

    showPhase('ready');
    renderCatalogCards(grid, favoriteItems);

    if (grid && grid.dataset.favDelegationBound !== 'true') {
      grid.dataset.favDelegationBound = 'true';
      grid.addEventListener('click', (event) => {
        const btn = event.target.closest('[data-action]');
        if (!btn || !grid.contains(btn)) return;
        const action = btn.getAttribute('data-action');
        const id = btn.getAttribute('data-id');
        if (!id) return;

        if (action === 'favorite') {
          removeFavorite(id);
          const nextIds = readFavorites();
          const nextItems = nextIds.map((fid) => itemsById.get(fid)).filter(Boolean);
          if (nextItems.length === 0) {
            showPhase('empty');
            if (grid) grid.innerHTML = '';
          } else {
            renderCatalogCards(grid, nextItems);
          }
          return;
        }

        if (action === 'details') {
          const item = itemsById.get(id);
          if (item) openItemDetailsModal(item, modalRoot);
        }
      });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Не вдалося завантажити дані.';
    if (errorText) errorText.textContent = message;
    showPhase('error');
  }
}
