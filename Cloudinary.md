# Get Your Cloudinary Credentials

PaperBridge uses **your own Cloudinary account** (free tier works). Follow these steps to get your **Cloud name**, **API Key**, and **API Secret**.

← [Back to README](README.md)

## 1. Sign in to Cloudinary

Open <https://console.cloudinary.com/users/login> and sign in (or click **Sign Up** to create a free account).

![Cloudinary login page](images/step-1.png)

## 2. Copy your Cloud name

On the **Cloudinary Console** dashboard, look at the **Product Environment** panel:
1. Copy your **Cloud name** (marker **1**).
2. Click **Go to API Keys** (marker **2**), or open **Settings → API Keys** from the left sidebar.

![Find Cloud name and API Keys button](images/step-2.png)

## 3. Copy your API Key & API Secret

On the **API Keys** page:
- **API Key** (marker **2**): Copy the key value.
- **API Secret** (marker **3**): Click the reveal/eye icon (Cloudinary may ask for email verification) and copy the secret.
- *(Optional)* Click **Generate New API Key** (marker **1**) to create a dedicated key pair for PaperBridge.

![API Keys page](images/step-3.png)

## 4. Enter credentials in PaperBridge

Enter the **same** values in both the PaperBridge **Website (Settings)** and **Chrome Extension**:

| PaperBridge Field | Cloudinary Value |
| --- | --- |
| **Cloud Name** | Cloud name from Product Environment |
| **API Key** | API Key from API Keys page |
| **API Secret** | Revealed API Secret |
| **Target Folder** | `paperbridge` (default) |

> **Security Note:** Never commit your API Secret to GitHub or share it publicly. PaperBridge has no backend, so credentials are stored locally in your browser (`localStorage` / `chrome.storage.local`).
