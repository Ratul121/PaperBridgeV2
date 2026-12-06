const CREDS_KEY = 'paperbridge_ext_creds';

export async function getCredentials() {
  const result = await chrome.storage.local.get(CREDS_KEY);
  const creds = result[CREDS_KEY];
  if (!creds || !creds.cloudName || !creds.apiKey || !creds.apiSecret) {
    return null;
  }
  return {
    cloudName: creds.cloudName.trim(),
    apiKey: creds.apiKey.trim(),
    apiSecret: creds.apiSecret.trim(),
    folder: (creds.folder || 'paperbridge').trim() || 'paperbridge',
    autoDeleteHours: Number(creds.autoDeleteHours) || 0,
  };
}

export async function saveCredentials(creds) {
  const normalized = {
    cloudName: (creds.cloudName || '').trim(),
    apiKey: (creds.apiKey || '').trim(),
    apiSecret: (creds.apiSecret || '').trim(),
    folder: (creds.folder || 'paperbridge').trim() || 'paperbridge',
    autoDeleteHours: Number(creds.autoDeleteHours) || 0,
  };
  await chrome.storage.local.set({ [CREDS_KEY]: normalized });
  return normalized;
}

export async function clearCredentials() {
  await chrome.storage.local.remove(CREDS_KEY);
}

export async function deleteRemoteAsset(creds, publicId, resourceType = 'image') {
  const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(creds.cloudName)}/resources/${resourceType}/upload?public_ids[]=${encodeURIComponent(publicId)}`;
  const authHeader = 'Basic ' + btoa(`${creds.apiKey}:${creds.apiSecret}`);
  const res = await fetch(url, {
    method: 'DELETE',
    credentials: 'omit',
    headers: {
      Authorization: authHeader,
    },
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error?.message || `Failed to delete (${res.status})`);
  }
  return res.json();
}

export async function createFolder(creds) {
  const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(creds.cloudName)}/folders/${encodeURIComponent(creds.folder)}`;
  const authHeader = 'Basic ' + btoa(`${creds.apiKey}:${creds.apiSecret}`);
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'omit',
    headers: {
      Authorization: authHeader,
    },
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error?.message || `Failed to create folder (${res.status})`);
  }
  return res.json();
}

export async function fetchFolderAssets(creds, nextCursor = null) {
  const url = new URL(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(creds.cloudName)}/resources/by_asset_folder`
  );
  url.searchParams.set('asset_folder', creds.folder);
  url.searchParams.set('max_results', '100');
  url.searchParams.set('direction', 'desc');
  if (nextCursor) {
    url.searchParams.set('next_cursor', nextCursor);
  }

  const authHeader = 'Basic ' + btoa(`${creds.apiKey}:${creds.apiSecret}`);
  const res = await fetch(url.toString(), {
    method: 'GET',
    credentials: 'omit',
    headers: {
      Authorization: authHeader,
    },
  });

  if (res.status === 401 || res.status === 403) {
    throw new Error('Invalid Cloudinary credentials.');
  }
  if (res.status === 420 || res.status === 429) {
    throw new Error('Cloudinary rate limit reached. Please retry shortly.');
  }
  if (res.status === 404) {
    const errData = await res.json().catch(() => ({}));
    const msg = errData.error?.message || '';
    if (msg.toLowerCase().includes('folder') && msg.toLowerCase().includes('exist')) {
      await createFolder(creds);
      return { resources: [], nextCursor: null };
    }
    throw new Error(msg || 'Folder not found (404)');
  }
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error?.message || `Failed to fetch assets (${res.status})`);
  }

  const data = await res.json();
  return {
    resources: Array.isArray(data.resources) ? data.resources : [],
    nextCursor: data.next_cursor || null,
  };
}
