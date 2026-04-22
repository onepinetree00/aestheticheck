# AesthetiCheck 🛡️
**Instagram Content Compliance Tool for Medical Aesthetics**

AI-powered review tool that checks Instagram captions and hashtags against Meta Community Guidelines and regional medical advertising regulations across 32+ countries.

---

## Architecture

```
Browser (GitHub Pages)
        │  POST /api/review  { system, content }
        ▼
Cloudflare Worker          ← API key stored here as Secret
        │  POST /v1/messages  { x-api-key, ... }
        ▼
Anthropic Claude API
```

The API key is **never exposed** to the browser. The Cloudflare Worker acts as a secure proxy.

---

## Deployment Guide

### Prerequisites
- GitHub account
- Cloudflare account (free tier is sufficient)
- Node.js 18+ installed locally
- Anthropic API key

---

### STEP 1 — Fork / Create GitHub Repository

1. Go to [github.com](https://github.com) and create a new repository
   - Repository name: `aestheticheck` (or any name you prefer)
   - Visibility: **Public** (required for free GitHub Pages)
   - Do NOT initialize with README

2. Clone to your local machine:
   ```bash
   git clone https://github.com/YOUR_USERNAME/aestheticheck.git
   cd aestheticheck
   ```

3. Copy all project files into the cloned folder, then push:
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

---

### STEP 2 — Enable GitHub Pages

1. Go to your repository on GitHub
2. Click **Settings** → **Pages** (left sidebar)
3. Under **Source**, select **GitHub Actions**
4. Save

> The GitHub Actions workflow (`.github/workflows/deploy.yml`) will automatically deploy the `frontend/` folder to GitHub Pages every time you push to `main`.

Your site will be live at:
```
https://YOUR_USERNAME.github.io/aestheticheck/
```

---

### STEP 3 — Deploy Cloudflare Worker

#### 3-1. Install Wrangler CLI
```bash
npm install -g wrangler
```

#### 3-2. Login to Cloudflare
```bash
wrangler login
```
This opens a browser window — log in with your Cloudflare account.

#### 3-3. Deploy the Worker
```bash
cd worker
wrangler deploy
```

After deployment, your Worker URL will be shown:
```
https://aestheticheck-api.YOUR_SUBDOMAIN.workers.dev
```
**Copy this URL** — you will need it in Step 4.

#### 3-4. Set the Anthropic API Key as a Secret
```bash
wrangler secret put ANTHROPIC_API_KEY
```
You will be prompted to paste your API key. It is stored encrypted in Cloudflare — never in code.

---

### STEP 4 — Connect Frontend to Worker

Open `frontend/index.html` and replace the placeholder Worker URL:

**Find this line (appears once):**
```javascript
const response = await fetch('https://YOUR_WORKER_NAME.YOUR_SUBDOMAIN.workers.dev/api/review', {
```

**Replace with your actual Worker URL:**
```javascript
const response = await fetch('https://aestheticheck-api.YOUR_SUBDOMAIN.workers.dev/api/review', {
```

Also open `worker/index.js` and update the allowed origin:
```javascript
const ALLOWED_ORIGIN = 'https://YOUR_USERNAME.github.io';
```

Then commit and push:
```bash
git add frontend/index.html worker/index.js
git commit -m "Set worker URL and CORS origin"
git push origin main
```

GitHub Actions will automatically redeploy the frontend.

---

### STEP 5 — Verify Deployment

1. Wait ~1 minute for GitHub Actions to finish (check the **Actions** tab)
2. Open your site: `https://YOUR_USERNAME.github.io/aestheticheck/`
3. Select a region, enter a test caption, click **Analyze Content**
4. You should see a compliance review result

---

## Project Structure

```
aestheticheck/
├── frontend/
│   └── index.html              ← Single-page app (deployed to GitHub Pages)
├── worker/
│   ├── index.js                ← Cloudflare Worker (API proxy)
│   └── wrangler.toml           ← Worker configuration
├── .github/
│   └── workflows/
│       └── deploy.yml          ← Auto-deploy frontend on push
├── .gitignore
└── README.md
```

---

## Cost Estimate

| Service | Free Tier | Typical Usage |
|---|---|---|
| GitHub Pages | Free (public repos) | Unlimited |
| Cloudflare Workers | 100,000 req/day free | Well within free tier |
| Anthropic Claude API | Pay-per-use | ~$0.003 per review |

---

## Troubleshooting

**"Analysis failed" error in the app**
- Check browser DevTools → Network tab for the actual error
- Verify the Worker URL in `frontend/index.html` is correct
- Check Cloudflare dashboard → Workers → Logs for errors

**GitHub Pages shows 404**
- Confirm GitHub Pages source is set to **GitHub Actions** (not a branch)
- Check the Actions tab to see if the deploy workflow ran successfully

**Worker returns 502**
- Verify `ANTHROPIC_API_KEY` secret is set: `wrangler secret list`
- Check your API key has sufficient credits at console.anthropic.com

**CORS errors in browser**
- Update `ALLOWED_ORIGIN` in `worker/index.js` to match your exact GitHub Pages URL
- Redeploy the worker: `wrangler deploy` from the `worker/` directory
