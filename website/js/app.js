import { isConfigured, getConfig, getCachedUploads, cleanupExpiredUploads } from './cloudinary.js';
import { initUpload } from './upload.js';
import { initGallery, renderGallery } from './gallery.js';
import { initSettings } from './settings.js';

let toastTimer = null;

function showToast(message, type = 'info') {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = `fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg ${
    type === 'error' ? 'bg-red-600' : 'bg-slate-900'
  }`;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
}

function navigate(screenName) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.add('hidden'));
  const target = document.getElementById(`screen-${screenName}`);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.screen === screenName);
  });

  if (window.location.hash !== `#${screenName}`) {
    history.replaceState(null, '', `#${screenName}`);
  }

  if (screenName === 'gallery') renderGallery();
  if (screenName === 'dashboard') renderDashboard();
}

function renderDashboard() {
  const uploads = getCachedUploads();
  const images = uploads.filter((u) => u.resource_type === 'image').length;
  const videos = uploads.filter((u) => u.resource_type === 'video').length;
  const totalBytes = uploads.reduce((acc, u) => acc + (u.bytes || 0), 0);

  document.getElementById('stat-images').textContent = images;
  document.getElementById('stat-videos').textContent = videos;
  document.getElementById('stat-storage').textContent = `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`;

  const configured = isConfigured();
  document.getElementById('dashboard-landing').classList.toggle('hidden', configured);
  document.getElementById('dashboard-active').classList.toggle('hidden', !configured);

  const recentEl = document.getElementById('dashboard-recent');
  const recent = uploads.slice(0, 8);
  if (recent.length === 0) {
    recentEl.innerHTML = `<p class="col-span-full text-xs text-slate-400 py-4 text-center">No uploads yet.</p>`;
    return;
  }

  recentEl.innerHTML = recent
    .map((item) => {
      const thumb =
        item.resource_type === 'video'
          ? item.secure_url.replace(/\.[^/.]+$/, '.jpg')
          : item.secure_url;
      return `
        <div class="aspect-square rounded-xl overflow-hidden bg-slate-100 relative">
          <img src="${thumb}" alt="" class="w-full h-full object-cover" loading="lazy" />
          ${
            item.resource_type === 'video'
              ? '<span class="absolute top-1.5 right-1.5 bg-black/70 text-white text-[9px] px-1 rounded">VID</span>'
              : ''
          }
        </div>
      `;
    })
    .join('');
}

function updateConnectionBadge() {
  const badge = document.getElementById('connection-badge');
  if (isConfigured()) {
    const cfg = getConfig();
    badge.textContent = `Connected: ${cfg.cloudName}`;
    badge.className = 'text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700';
  } else {
    badge.textContent = 'Not configured';
    badge.className = 'text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = { navigate };

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.screen));
  });

  const refreshAll = () => {
    updateConnectionBadge();
    renderDashboard();
    renderGallery();
  };

  initUpload(refreshAll, showToast);
  initGallery(refreshAll, showToast);
  initSettings(refreshAll, showToast);

  refreshAll();
  const initialScreen = window.location.hash.replace('#', '') || 'dashboard';
  navigate(['dashboard', 'gallery', 'settings'].includes(initialScreen) ? initialScreen : 'dashboard');

  if (isConfigured()) {
    cleanupExpiredUploads().then((count) => {
      if (count > 0) {
        refreshAll();
        showToast(`Auto-deleted ${count} expired item(s).`);
      }
    });
  }
});
