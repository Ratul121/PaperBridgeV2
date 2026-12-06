const CACHE_KEY = 'paperbridge_ext_media_cache';
const SYNC_KEY = 'paperbridge_ext_last_sync';

export async function getCachedMedia() {
  const result = await chrome.storage.local.get([CACHE_KEY, SYNC_KEY]);
  return {
    items: Array.isArray(result[CACHE_KEY]) ? result[CACHE_KEY] : [],
    lastSync: result[SYNC_KEY] || null,
  };
}

export async function saveCachedMedia(items) {
  const sorted = [...items].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  );
  const now = new Date().toISOString();
  await chrome.storage.local.set({
    [CACHE_KEY]: sorted,
    [SYNC_KEY]: now,
  });
  return { items: sorted, lastSync: now };
}

export async function clearCachedMedia() {
  await chrome.storage.local.remove([CACHE_KEY, SYNC_KEY]);
}

export function filterMedia(items, { filter = 'all', search = '' } = {}) {
  const q = search.trim().toLowerCase();
  return items.filter((item) => {
    if (filter !== 'all' && item.resource_type !== filter) return false;
    if (q) {
      const name = (item.display_name || item.public_id || '').toLowerCase();
      return name.includes(q);
    }
    return true;
  });
}
