import { getConfig, saveConfig, clearConfig, testConnection } from './cloudinary.js';

export function initSettings(onConfigChange, showToast) {
  const form = document.getElementById('settings-form');
  const cloudInput = document.getElementById('cfg-cloud-name');
  const keyInput = document.getElementById('cfg-api-key');
  const secretInput = document.getElementById('cfg-api-secret');
  const folderInput = document.getElementById('cfg-folder');
  const autoDeleteSelect = document.getElementById('cfg-auto-delete');
  const testBtn = document.getElementById('btn-test-conn');
  const clearBtn = document.getElementById('btn-clear-creds');

  const DRAFT_KEY = 'paperbridge_settings_draft';

  function saveDraft() {
    sessionStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        cloudName: cloudInput.value,
        apiKey: keyInput.value,
        apiSecret: secretInput.value,
        folder: folderInput.value,
      })
    );
  }

  [cloudInput, keyInput, secretInput, folderInput].forEach((el) => {
    el.addEventListener('input', saveDraft);
  });

  function loadForm() {
    const cfg = getConfig();
    if (cfg) {
      cloudInput.value = cfg.cloudName || '';
      keyInput.value = cfg.apiKey || '';
      secretInput.value = cfg.apiSecret || '';
      folderInput.value = cfg.folder || 'paperbridge';
      autoDeleteSelect.value = String(cfg.autoDeleteHours || 0);
    } else {
      try {
        const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
        cloudInput.value = draft?.cloudName || '';
        keyInput.value = draft?.apiKey || '';
        secretInput.value = draft?.apiSecret || '';
        folderInput.value = draft?.folder || 'paperbridge';
      } catch {
        cloudInput.value = '';
        keyInput.value = '';
        secretInput.value = '';
        folderInput.value = 'paperbridge';
      }
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cfg = saveConfig({
      cloudName: cloudInput.value,
      apiKey: keyInput.value,
      apiSecret: secretInput.value,
      folder: folderInput.value,
      autoDeleteHours: Number(autoDeleteSelect.value) || 0,
    });
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Connecting...';
    try {
      await testConnection(cfg);
      showToast('Configuration saved & connected!');
      onConfigChange();
      window.app.navigate('dashboard');
    } catch (err) {
      showToast(err.message || 'Saved, but connection failed.', 'error');
      onConfigChange();
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save Configuration';
    }
  });

  testBtn.addEventListener('click', async () => {
    const cfg = {
      cloudName: cloudInput.value.trim(),
      apiKey: keyInput.value.trim(),
      apiSecret: secretInput.value.trim(),
      folder: folderInput.value.trim() || 'paperbridge',
    };
    if (!cfg.cloudName || !cfg.apiKey || !cfg.apiSecret) {
      showToast('Please fill in Cloud name, API key, and API secret.', 'error');
      return;
    }
    testBtn.disabled = true;
    testBtn.textContent = 'Testing...';
    try {
      await testConnection(cfg);
      showToast('Connection successful!');
    } catch (err) {
      showToast(err.message || 'Connection failed.', 'error');
    } finally {
      testBtn.disabled = false;
      testBtn.textContent = 'Test Connection';
    }
  });

  clearBtn.addEventListener('click', () => {
    clearConfig();
    loadForm();
    showToast('Credentials removed.');
    onConfigChange();
  });

  loadForm();
}
