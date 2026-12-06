# PaperBridge

A zero-backend personal media bridge: capture or upload images and videos from your phone to **your own Cloudinary account**, and retrieve/copy them directly to your clipboard from a Chrome Manifest V3 extension on your computer.

> **Bring Your Own Cloudinary:** PaperBridge has no backend or shared storage. You must use your own (free) Cloudinary account. See the **[Cloudinary Credentials Guide](Cloudinary.md)** for step-by-step setup.

## Features

- **No Backend / No Database:** Direct HTTPS requests between your browser and your Cloudinary account.
- **Mobile-First Uploader (`website/`):**
  - Opens the rear camera by default on mobile for quick photo capture, with separate **Record video** and **Choose from gallery / files** options.
  - **Reduced** (1280px, compressed JPEG for fast LLM reading) or **Keep original** resolution toggle.
  - Auto-delete old media on open (`Off`, `1 hour`, `24 hours`, `7 days`, `30 days`).
- **Chrome Extension (`extension/`):**
  - Syncs your Cloudinary folder on open and caches results in `chrome.storage.local`.
  - Automatically copies the latest image to your clipboard on open if uploaded within the last 3 minutes.
  - Click any image to copy a compressed, LLM-ready PNG to your clipboard; preview/download/copy URL for videos.

## Project Structure

```text
PaperBridgeV2/
├── website/        # Static mobile-first web app (HTML, CSS, JS + Tailwind CDN)
├── extension/      # Chrome Manifest V3 extension
├── docs.md         # Technical specification
└── README.md
```

## Deploying to GitHub & GitHub Pages

1. **Push to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial PaperBridge v1.0"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

2. **Host the Website on GitHub Pages:**
   - Go to your repository on GitHub → **Settings** → **Pages**.
   - **Recommended (GitHub Actions):** Under **Build and deployment**, set **Source** to **GitHub Actions**. The included [pages.yml](.github/workflows/pages.yml) workflow will automatically deploy `website/` to `https://<your-username>.github.io/<your-repo>/`.
   - **Alternative (Deploy from a branch):** Set **Source** to **Deploy from a branch**, choose `main` and `/ (root)`, then open `https://<your-username>.github.io/<your-repo>/website/`.

3. **Run Locally (Optional):**
   ```bash
   python3 -m http.server 8080 --directory website
   ```
   Open `http://localhost:8080`, go to **Settings**, and enter your Cloudinary **Cloud Name**, **API Key**, **API Secret**, and **Target Folder** (default: `paperbridge`).

## Installing the Chrome Extension

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select the `extension/` folder.
4. Click the PaperBridge extension icon, enter your Cloudinary credentials, and click **Save & Sync**.

## Security Note

PaperBridge has no backend. Your Cloudinary credentials are stored locally in `localStorage` (website) and `chrome.storage.local` (extension) and used directly from your browser. Never commit credentials to GitHub, and use PaperBridge only on personal devices.
