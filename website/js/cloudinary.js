const CONFIG_KEY = 'paperbridge_config';
const UPLOADS_KEY = 'paperbridge_uploads';

export function getConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      cloudName: (parsed.cloudName || '').trim(),
      apiKey: (parsed.apiKey || '').trim(),
      apiSecret: (parsed.apiSecret || '').trim(),
      folder: (parsed.folder || 'paperbridge').trim() || 'paperbridge',
      autoDeleteHours: Number(parsed.autoDeleteHours) || 0,
    };
  } catch {
    return null;
  }
}

export function saveConfig(cfg) {
  const normalized = {
    cloudName: (cfg.cloudName || '').trim(),
    apiKey: (cfg.apiKey || '').trim(),
    apiSecret: (cfg.apiSecret || '').trim(),
    folder: (cfg.folder || 'paperbridge').trim() || 'paperbridge',
    autoDeleteHours: Number(cfg.autoDeleteHours) || 0,
  };
  localStorage.setItem(CONFIG_KEY, JSON.stringify(normalized));
  return normalized;
}

export function clearConfig() {
  localStorage.removeItem(CONFIG_KEY);
}

export function isConfigured() {
  const cfg = getConfig();
  return Boolean(cfg && cfg.cloudName && cfg.apiKey && cfg.apiSecret);
}

export async function sha1(message) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-1', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function signParams(params, apiSecret) {
  const sortedKeys = Object.keys(params).sort();
  const toSign = sortedKeys.map((k) => `${k}=${params[k]}`).join('&') + apiSecret;
  return sha1(toSign);
}

export function uploadFile(file, onProgress) {
  return new Promise(async (resolve, reject) => {
    const cfg = getConfig();
    if (!cfg || !cfg.cloudName || !cfg.apiKey || !cfg.apiSecret) {
      reject(new Error('Cloudinary is not configured. Please check Settings.'));
      return;
    }

    const isVideo = file.type.startsWith('video/');
    const resourceType = isVideo ? 'video' : 'image';
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = {
      asset_folder: cfg.folder,
      timestamp,
    };

    let signature;
    try {
      signature = await signParams(paramsToSign, cfg.apiSecret);
    } catch (err) {
      reject(new Error('Failed to sign upload request.'));
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', cfg.apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('signature', signature);
    formData.append('asset_folder', cfg.folder);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/${resourceType}/upload`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300) {
          const item = {
            public_id: data.public_id,
            resource_type: data.resource_type || resourceType,
            format: data.format || '',
            bytes: data.bytes || file.size,
            width: data.width || 0,
            height: data.height || 0,
            secure_url: data.secure_url,
            original_filename: data.original_filename || file.name,
            created_at: data.created_at || new Date().toISOString(),
          };
          addCachedUpload(item);
          resolve(item);
        } else {
          reject(new Error(data.error?.message || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error(`Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during upload.'));
    xhr.send(formData);
  });
}

export async function deleteAsset(publicId, resourceType = 'image') {
  const cfg = getConfig();
  if (!cfg) throw new Error('Cloudinary is not configured.');
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = await signParams({ public_id: publicId, timestamp }, cfg.apiSecret);

  const formData = new FormData();
  formData.append('public_id', publicId);
  formData.append('api_key', cfg.apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('signature', signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/${resourceType}/destroy`,
    { method: 'POST', body: formData }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || 'Failed to delete asset.');
  }
  removeCachedUpload(publicId);
  return data;
}

export async function testConnection(cfg) {
  const timestamp = Math.floor(Date.now() / 1000);
  const testId = 'paperbridge_connection_test_nonexistent';
  const signature = await signParams({ public_id: testId, timestamp }, cfg.apiSecret);

  const formData = new FormData();
  formData.append('public_id', testId);
  formData.append('api_key', cfg.apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('signature', signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/destroy`,
    { method: 'POST', body: formData }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || `Authentication failed (${res.status})`);
  }
  return true;
}

export function getCachedUploads() {
  try {
    const raw = localStorage.getItem(UPLOADS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function addCachedUpload(item) {
  const list = getCachedUploads().filter((x) => x.public_id !== item.public_id);
  list.unshift(item);
  localStorage.setItem(UPLOADS_KEY, JSON.stringify(list.slice(0, 200)));
}

export function removeCachedUpload(publicId) {
  const list = getCachedUploads().filter((x) => x.public_id !== publicId);
  localStorage.setItem(UPLOADS_KEY, JSON.stringify(list));
}

export async function cleanupExpiredUploads() {
  const cfg = getConfig();
  if (!cfg || !cfg.autoDeleteHours) return 0;
  const maxAgeMs = cfg.autoDeleteHours * 3600 * 1000;
  const now = Date.now();
  const expired = getCachedUploads().filter(
    (item) => item.created_at && now - new Date(item.created_at).getTime() > maxAgeMs
  );
  let deleted = 0;
  for (const item of expired) {
    try {
      await deleteAsset(item.public_id, item.resource_type);
      deleted++;
    } catch {
      // Skip items that fail to delete
    }
  }
  return deleted;
}
