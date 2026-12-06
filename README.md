<div align="center">
  <img src="website/assets/icons/icon128.png" alt="PaperBridge Logo" width="80" height="80" />
  <h1>PaperBridge</h1>
  <p><strong>Snap handwritten notes &amp; exam scripts on your phone. Paste straight into ChatGPT or Gemini on your laptop.</strong></p>
  <p>The fastest way to send handwritten pages from your phone to your laptop clipboard for instant LLM evaluation—no cables, no messaging yourself, and no manual file transfers.</p>
  <p><a href="https://ratul121.github.io/PaperBridgeV2"><strong>Open Live Website →</strong></a></p>

  <p>
    <img src="https://img.shields.io/badge/Backend-None-2563eb?style=flat-square" alt="No Backend" />
    <img src="https://img.shields.io/badge/Extension-Chrome%20MV3-0f172a?style=flat-square" alt="Chrome MV3" />
    <img src="https://img.shields.io/badge/Storage-Bring%20Your%20Own%20Cloudinary-3448c5?style=flat-square" alt="Bring Your Own Cloudinary" />
    <img src="https://img.shields.io/badge/Mobile-Camera%20First-10b981?style=flat-square" alt="Mobile Camera First" />
  </p>
</div>

---

## Bring Your Own Cloudinary

PaperBridge has **no central server or shared database**—your photos and videos go straight from your phone to **your own free Cloudinary account**.

Before you start, you will need three values from your Cloudinary account:
- **Cloud Name**
- **API Key**
- **API Secret**

👉 Follow the **[Cloudinary Credentials Guide](Cloudinary.md)** (with screenshots) to get them in 2 minutes.

---

## How to Use PaperBridge

### Step 1: Connect the Mobile Website
1. Open **[https://ratul121.github.io/PaperBridgeV2](https://ratul121.github.io/PaperBridgeV2)** on your phone's browser.
2. Go to **Settings** (bottom navigation bar).
3. Enter your **Cloud Name**, **API Key**, **API Secret**, and **Target Folder** (leave as `paperbridge`).
4. *(Optional)* Set **Auto-delete old media** (e.g., `After 1 hour` or `After 24 hours`) to keep your folder clean automatically.
5. Tap **Save Configuration** — it will test your connection and take you to the **Dashboard**.

### Step 2: Install & Connect the Chrome Extension
1. Download the latest `paperbridge-extension-*.zip` from **[GitHub Releases](https://github.com/Ratul121/PaperBridgeV2/releases/latest)** and extract it.
2. Open `chrome://extensions` in Chrome and enable **Developer mode** (top right).
3. Click **Load unpacked** and select the extracted `extension/` folder.
4. Click the **PaperBridge** icon in your Chrome toolbar.
5. Enter the **same** Cloud Name, API Key, API Secret, and Target Folder (`paperbridge`), then click **Save & Sync**.

### Step 3: Snap on Phone, Paste on Laptop
1. On your phone, open the PaperBridge **Dashboard** and tap **Tap to take a photo** (opens your camera directly), **Record video**, or **Choose from gallery / files**.
   - *Tip:* Leave **Image Resolution & Size** on **Reduced** for fast uploads and crisp, LLM-ready images.
2. On your laptop, click the **PaperBridge** extension icon.
   - If your latest photo was uploaded within the **last 3 minutes**, it is **automatically copied** to your clipboard as soon as the popup opens!
   - Otherwise, click any image to copy it to your clipboard, or click a video to preview, copy its URL, or download it.
3. Press `Ctrl+V` / `Cmd+V` to paste directly into ChatGPT, Claude, Docs, or any app.

---

## Features

- **Camera-First Mobile UI:** Opens the rear camera by default on mobile, with separate buttons for video recording and gallery selection.
- **Smart Compression:** Client-side 1280px JPEG resizing for fast uploads, plus Cloudinary delivery optimization when copying.
- **Instant Auto-Copy:** Automatically copies the newest image on extension open if uploaded within 3 minutes.
- **Auto-Cleanup:** Optional auto-delete (`1 hour`, `24 hours`, `7 days`, `30 days`) on open for both the website and extension.
- **Offline Cache:** Extension caches your media list locally so thumbnails appear immediately while syncing.

---

## Self-Hosting on GitHub Pages

1. Push this repository to GitHub.
2. Go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. The included [pages.yml](.github/workflows/pages.yml) workflow will automatically publish `website/` to `https://<your-username>.github.io/<your-repo>/`.

*(Or run locally with `python3 -m http.server 8080 --directory website`.)*

---

## Security Note

PaperBridge has no backend. Your Cloudinary credentials are stored locally in `localStorage` (website) and `chrome.storage.local` (extension) and used directly from your browser. Never commit your credentials to GitHub, and use PaperBridge only on personal devices.
