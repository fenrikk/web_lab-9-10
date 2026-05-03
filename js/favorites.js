const FAVORITES_STORAGE_KEY = 'studylab_catalog_favorites';

function readFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeFavorites(ids) {
  const unique = [...new Set(ids)];
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(unique));
}

function isFavorite(id) {
  return readFavorites().includes(id);
}

function toggleFavorite(id) {
  const ids = readFavorites();
  const index = ids.indexOf(id);
  if (index === -1) {
    ids.push(id);
  } else {
    ids.splice(index, 1);
  }
  writeFavorites(ids);
  return index === -1;
}

function removeFavorite(id) {
  const ids = readFavorites().filter((x) => x !== id);
  writeFavorites(ids);
}
