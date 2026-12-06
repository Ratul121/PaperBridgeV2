import { getCachedUploads, deleteAsset } from './cloudinary.js';

let currentFilter = 'all';
let currentSearch = '';
let activeItem = null;

export function initGallery(onDataChange, showToast) {
  const searchInput = document.getElementById('gallery-search');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const modal = document.getElementById('preview-modal');
  const modalClose = document.getElementById('modal-close');
  const modalCopy = document.getElementById('modal-copy-url');
  const modalDelete = document.getElementById('modal-delete');

  searchInput.addEventListener('input', (e) => {
    currentSearch = e.target.value.trim().toLowerCase();
    renderGallery();
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderGallery();
    });
  });

  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  modalCopy.addEventListener('click', async () => {
    if (!activeItem) return;
    try {
      await navigator.clipboard.writeText(activeItem.secure_url);
      showToast('URL copied to clipboard!');
    } catch {
      showToast('Could not copy URL.', 'error');
    }
  });

  modalDelete.addEventListener('click', async () => {
    if (!activeItem) return;
    modalDelete.disabled = true;
    modalDelete.textContent = 'Deleting...';
    try {
      await deleteAsset(activeItem.public_id, activeItem.resource_type);
      showToast('Asset deleted.');
      closeModal();
      onDataChange();
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    } finally {
      modalDelete.disabled = false;
      modalDelete.textContent = 'Delete';
    }
  });

  renderGallery();
}

export function renderGallery() {
  const grid = document.getElementById('gallery-grid');
  const items = getCachedUploads()
    .filter((item) => {
      if (currentFilter !== 'all' && item.resource_type !== currentFilter) return false;
      if (currentSearch) {
        const name = (item.original_filename || item.public_id || '').toLowerCase();
        return name.includes(currentSearch);
      }
      return true;
    })
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  if (items.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
        No media found. Upload images or videos to see them here.
      </div>
    `;
    return;
  }

  grid.innerHTML = '';
  for (const item of items) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'group relative bg-white border border-slate-200 rounded-xl overflow-hidden text-left hover:shadow-md transition focus:outline-none focus:ring-2 focus:ring-blue-500';

    const thumbUrl =
      item.resource_type === 'video'
        ? item.secure_url.replace(/\.[^/.]+$/, '.jpg')
        : item.secure_url;

    card.innerHTML = `
      <div class="aspect-square bg-slate-100 overflow-hidden relative">
        <img src="${thumbUrl}" alt="${escapeHtml(item.original_filename || 'media')}" class="w-full h-full object-cover group-hover:scale-105 transition duration-200" loading="lazy" />
        ${
          item.resource_type === 'video'
            ? '<span class="absolute top-2 right-2 bg-black/70 text-white text-[10px] font-medium px-1.5 py-0.5 rounded">VIDEO</span>'
            : ''
        }
      </div>
      <div class="p-2">
        <p class="text-xs font-medium text-slate-800 truncate">${escapeHtml(item.original_filename || item.public_id)}</p>
        <p class="text-[11px] text-slate-400">${formatBytes(item.bytes)}</p>
      </div>
    `;
    card.addEventListener('click', () => openModal(item));
    grid.appendChild(card);
  }
}

function openModal(item) {
  activeItem = item;
  const modal = document.getElementById('preview-modal');
  const title = document.getElementById('modal-title');
  const body = document.getElementById('modal-body');

  title.textContent = item.original_filename || item.public_id;
  if (item.resource_type === 'video') {
    body.innerHTML = `<video src="${item.secure_url}" controls autoplay class="max-h-[60vh] w-full"></video>`;
  } else {
    body.innerHTML = `<img src="${item.secure_url}" alt="${escapeHtml(item.original_filename || '')}" class="max-h-[60vh] object-contain" />`;
  }
  modal.classList.remove('hidden');
}

function closeModal() {
  const modal = document.getElementById('preview-modal');
  const body = document.getElementById('modal-body');
  body.innerHTML = '';
  modal.classList.add('hidden');
  activeItem = null;
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}
