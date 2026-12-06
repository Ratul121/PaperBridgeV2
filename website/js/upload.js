import { isConfigured, uploadFile } from './cloudinary.js';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/quicktime',
  'video/webm',
]);

const LARGE_FILE_BYTES = 25 * 1024 * 1024; // 25 MB warning threshold

export function initUpload(onUploadComplete, showToast) {
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const galleryInput = document.getElementById('gallery-file-input');
  const videoInput = document.getElementById('video-file-input');
  const chooseGalleryBtn = document.getElementById('btn-choose-gallery');
  const recordVideoBtn = document.getElementById('btn-record-video');
  const queueEl = document.getElementById('upload-queue');

  dropZone.addEventListener('click', () => fileInput.click());
  chooseGalleryBtn.addEventListener('click', () => galleryInput.click());
  recordVideoBtn.addEventListener('click', () => videoInput.click());

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('border-blue-500', 'bg-blue-50/60');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('border-blue-500', 'bg-blue-50/60');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('border-blue-500', 'bg-blue-50/60');
    if (e.dataTransfer?.files?.length) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files?.length) {
      handleFiles(Array.from(fileInput.files));
      fileInput.value = '';
    }
  });

  galleryInput.addEventListener('change', () => {
    if (galleryInput.files?.length) {
      handleFiles(Array.from(galleryInput.files));
      galleryInput.value = '';
    }
  });

  videoInput.addEventListener('change', () => {
    if (videoInput.files?.length) {
      handleFiles(Array.from(videoInput.files));
      videoInput.value = '';
    }
  });

  async function handleFiles(files) {
    if (!isConfigured()) {
      showToast('Please configure Cloudinary in Settings first.', 'error');
      window.app.navigate('settings');
      return;
    }

    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type)) {
        addQueueItem(file.name, 'Unsupported file type', 'error');
        continue;
      }

      const qualityMode =
        document.querySelector('input[name="upload-quality"]:checked')?.value || 'reduced';

      let fileToUpload = file;
      if (
        qualityMode === 'reduced' &&
        file.type.startsWith('image/') &&
        file.type !== 'image/gif'
      ) {
        try {
          fileToUpload = await resizeImage(file, 1280, 0.8);
        } catch {
          fileToUpload = file;
        }
      }

      const warnLarge = fileToUpload.size > LARGE_FILE_BYTES;
      const itemEl = addQueueItem(
        file.name,
        warnLarge ? 'Large file (>25MB) — uploading...' : 'Uploading...',
        'uploading'
      );

      try {
        await uploadFile(fileToUpload, (pct) => {
          updateQueueItem(itemEl, `Uploading ${pct}%`, pct);
        });
        updateQueueItem(itemEl, 'Uploaded', 100, 'done');
        onUploadComplete();
      } catch (err) {
        updateQueueItem(itemEl, err.message || 'Upload failed', 0, 'error');
      }
    }
  }

  function addQueueItem(name, statusText, state) {
    const div = document.createElement('div');
    div.className = 'bg-white border border-slate-200 rounded-xl p-3 space-y-1.5';
    div.innerHTML = `
      <div class="flex items-center justify-between text-xs">
        <span class="font-medium text-slate-800 truncate pr-2">${escapeHtml(name)}</span>
        <span class="status-text shrink-0 ${state === 'error' ? 'text-red-600' : 'text-slate-500'}">${escapeHtml(statusText)}</span>
      </div>
      <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div class="progress-bar h-full bg-blue-600 transition-all duration-150" style="width: 0%"></div>
      </div>
    `;
    queueEl.prepend(div);
    return div;
  }

  function updateQueueItem(el, statusText, pct, state) {
    const statusEl = el.querySelector('.status-text');
    const barEl = el.querySelector('.progress-bar');
    statusEl.textContent = statusText;
    barEl.style.width = `${pct}%`;
    if (state === 'done') {
      statusEl.className = 'status-text shrink-0 text-emerald-600 font-medium';
      barEl.classList.replace('bg-blue-600', 'bg-emerald-500');
    } else if (state === 'error') {
      statusEl.className = 'status-text shrink-0 text-red-600 font-medium';
      barEl.classList.replace('bg-blue-600', 'bg-red-500');
    }
  }
}

async function resizeImage(file, maxDim = 1280, quality = 0.8) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', quality)
  );
  if (!blob) return file;
  const baseName = file.name.replace(/\.[^/.]+$/, '');
  return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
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
