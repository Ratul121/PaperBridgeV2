import {
  getCredentials,
  saveCredentials,
  clearCredentials,
  fetchFolderAssets,
  deleteRemoteAsset,
} from './services/cloudinary.js';
import {
  getCachedMedia,
  saveCachedMedia,
  clearCachedMedia,
  filterMedia,
} from './services/media.js';
import {
  copyImageToClipboard,
  copyTextToClipboard,
} from './services/clipboard.js';

let allItems = [];
let nextCursor = null;
let currentFilter = 'all';
let currentSearch = '';
let activeVideoUrl = null;
let toastTimer = null;

const viewSetup = document.getElementById('view-setup');
const viewLibrary = document.getElementById('view-library');
const mediaGrid = document.getElementById('media-grid');
const errorBanner = document.getElementById('error-banner');
const loadMoreWrap = document.getElementById('load-more-wrap');
const syncStatus = document.getElementById('sync-status');
const syncTime = document.getElementById('sync-time');

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}

function showError(msg) {
  if (!msg) {
    errorBanner.classList.add('hidden');
    errorBanner.textContent = '';
  } else {
    errorBanner.textContent = msg;
    errorBanner.classList.remove('hidden');
  }
}

function showView(name, hasCreds = false) {
  viewSetup.classList.toggle('hidden', name !== 'setup');
  viewLibrary.classList.toggle('hidden', name !== 'library');
  document.getElementById('btn-cancel-setup').classList.toggle('hidden', !hasCreds);
  document.getElementById('btn-clear-creds').classList.toggle('hidden', !hasCreds);
}

function renderGrid() {
  const filtered = filterMedia(allItems, {
    filter: currentFilter,
    search: currentSearch,
  });

  if (filtered.length === 0) {
    mediaGrid.innerHTML = `
      <div class="empty-state">
        No media found. Upload images or videos from the PaperBridge website.
      </div>
    `;
    return;
  }

  mediaGrid.innerHTML = '';
  for (const item of filtered) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'media-card';
    btn.title = item.display_name || item.public_id;

    const thumb =
      item.resource_type === 'video'
        ? item.secure_url.replace(/\.[^/.]+$/, '.jpg')
        : item.secure_url;

    btn.innerHTML = `
      <img src="${thumb}" alt="" loading="lazy" />
      ${item.resource_type === 'video' ? '<span class="badge-video">VIDEO</span>' : ''}
    `;

    btn.addEventListener('click', () => handleItemClick(item));
    mediaGrid.appendChild(btn);
  }
}

function getOptimizedImageUrl(secureUrl) {
  return secureUrl.replace('/upload/', '/upload/w_1280,c_limit,q_auto:good/');
}

async function handleItemClick(item) {
  if (item.resource_type === 'video') {
    openVideoModal(item);
    return;
  }

  showToast('Copying image...');
  try {
    await copyImageToClipboard(getOptimizedImageUrl(item.secure_url));
    showToast('Copied!');
  } catch {
    try {
      await copyTextToClipboard(item.secure_url);
      showToast('Clipboard image denied — URL copied!');
    } catch {
      showToast('Failed to copy.');
    }
  }
}

function openVideoModal(item) {
  activeVideoUrl = item.secure_url;
  document.getElementById('video-modal-title').textContent =
    item.display_name || item.public_id;
  document.getElementById('video-player').src = item.secure_url;
  document.getElementById('video-download').href = item.secure_url;
  document.getElementById('video-modal').classList.remove('hidden');
}

function closeVideoModal() {
  const player = document.getElementById('video-player');
  player.pause();
  player.src = '';
  activeVideoUrl = null;
  document.getElementById('video-modal').classList.add('hidden');
}

async function syncAssets(append = false) {
  const creds = await getCredentials();
  if (!creds) {
    await loadDraft();
    showView('setup', false);
    return;
  }

  showError(null);
  syncStatus.textContent = 'Syncing...';

  try {
    const { resources, nextCursor: cursor } = await fetchFolderAssets(
      creds,
      append ? nextCursor : null
    );
    nextCursor = cursor;
    loadMoreWrap.classList.toggle('hidden', !nextCursor);

    let activeResources = resources;
    if (creds.autoDeleteHours > 0) {
      const maxAgeMs = creds.autoDeleteHours * 3600 * 1000;
      const now = Date.now();
      const expired = resources.filter(
        (r) => r.created_at && now - new Date(r.created_at).getTime() > maxAgeMs
      );
      if (expired.length > 0) {
        activeResources = resources.filter((r) => !expired.includes(r));
        Promise.all(
          expired.map((r) =>
            deleteRemoteAsset(creds, r.public_id, r.resource_type).catch(() => {})
          )
        );
      }
    }

    if (append) {
      const existingIds = new Set(allItems.map((x) => x.public_id));
      const merged = [
        ...allItems,
        ...activeResources.filter((r) => !existingIds.has(r.public_id)),
      ];
      const saved = await saveCachedMedia(merged);
      allItems = saved.items;
      updateSyncTime(saved.lastSync);
    } else {
      const saved = await saveCachedMedia(activeResources);
      allItems = saved.items;
      updateSyncTime(saved.lastSync);
    }

    syncStatus.textContent = 'Synced';
    renderGrid();

    if (!append) {
      const latestImage = allItems.find((item) => item.resource_type === 'image');
      if (
        latestImage?.created_at &&
        Date.now() - new Date(latestImage.created_at).getTime() <= 3 * 60 * 1000
      ) {
        try {
          await copyImageToClipboard(getOptimizedImageUrl(latestImage.secure_url));
          showToast('Latest image copied!');
        } catch {
          // Ignore if clipboard write is blocked without user gesture
        }
      }
    }
  } catch (err) {
    syncStatus.textContent = 'Offline / Error';
    showError(err.message || 'Could not sync with Cloudinary.');
  }
}

function updateSyncTime(iso) {
  if (!iso) {
    syncTime.textContent = '';
    return;
  }
  const d = new Date(iso);
  syncTime.textContent = `Last: ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

const DRAFT_KEY = 'paperbridge_ext_draft';

async function saveDraft() {
  await chrome.storage.local.set({
    [DRAFT_KEY]: {
      cloudName: document.getElementById('ext-cloud-name').value,
      apiKey: document.getElementById('ext-api-key').value,
      apiSecret: document.getElementById('ext-api-secret').value,
      folder: document.getElementById('ext-folder').value,
    },
  });
}

async function loadDraft() {
  const res = await chrome.storage.local.get(DRAFT_KEY);
  const draft = res[DRAFT_KEY];
  if (!draft) return;
  if (draft.cloudName) document.getElementById('ext-cloud-name').value = draft.cloudName;
  if (draft.apiKey) document.getElementById('ext-api-key').value = draft.apiKey;
  if (draft.apiSecret) document.getElementById('ext-api-secret').value = draft.apiSecret;
  if (draft.folder) document.getElementById('ext-folder').value = draft.folder;
}

async function clearDraft() {
  await chrome.storage.local.remove(DRAFT_KEY);
}

async function init() {
  const creds = await getCredentials();

  ['ext-cloud-name', 'ext-api-key', 'ext-api-secret', 'ext-folder'].forEach((id) => {
    document.getElementById(id).addEventListener('input', saveDraft);
  });

  document.getElementById('btn-refresh').addEventListener('click', () => syncAssets(false));
  document.getElementById('btn-settings').addEventListener('click', async () => {
    const c = await getCredentials();
    if (c) {
      document.getElementById('ext-cloud-name').value = c.cloudName;
      document.getElementById('ext-api-key').value = c.apiKey;
      document.getElementById('ext-api-secret').value = c.apiSecret;
      document.getElementById('ext-folder').value = c.folder;
      document.getElementById('ext-auto-delete').value = String(c.autoDeleteHours || 0);
    }
    showView('setup', Boolean(c));
  });

  document.getElementById('btn-cancel-setup').addEventListener('click', () => {
    showView('library', true);
  });

  document.getElementById('btn-clear-creds').addEventListener('click', async () => {
    await clearCredentials();
    await clearCachedMedia();
    await clearDraft();
    allItems = [];
    document.getElementById('setup-form').reset();
    document.getElementById('ext-folder').value = 'paperbridge';
    showView('setup', false);
    showToast('Credentials removed');
  });

  document.getElementById('setup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveCredentials({
      cloudName: document.getElementById('ext-cloud-name').value,
      apiKey: document.getElementById('ext-api-key').value,
      apiSecret: document.getElementById('ext-api-secret').value,
      folder: document.getElementById('ext-folder').value,
      autoDeleteHours: Number(document.getElementById('ext-auto-delete').value) || 0,
    });
    await clearDraft();
    showView('library', true);
    await syncAssets(false);
  });

  document.getElementById('search-input').addEventListener('input', (e) => {
    currentSearch = e.target.value;
    renderGrid();
  });

  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderGrid();
    });
  });

  document.getElementById('btn-load-more').addEventListener('click', () => syncAssets(true));
  document.getElementById('video-modal-close').addEventListener('click', closeVideoModal);
  document.getElementById('video-copy-url').addEventListener('click', async () => {
    if (!activeVideoUrl) return;
    await copyTextToClipboard(activeVideoUrl);
    showToast('Video URL copied!');
  });

  if (!creds) {
    await loadDraft();
    showView('setup', false);
    return;
  }

  showView('library', true);
  const cached = await getCachedMedia();
  if (cached.items.length > 0) {
    allItems = cached.items;
    updateSyncTime(cached.lastSync);
    renderGrid();
  }
  await syncAssets(false);
}

document.addEventListener('DOMContentLoaded', init);
