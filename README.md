# Connect Facebook Tasks

**Connect Facebook Tasks** is a full-stack web & installable mobile PWA application for automating daily Facebook Page posts, generating matching static promotional images (`1080×1080` PNG), managing comments, attaching WhatsApp/Phone/Link Call-to-Action buttons, and accepting online Debit/Credit Card subscriptions.

- **No Video Generation** (text + crisp static images only)
- **No Facebook Ads / Ad Manager**
- **Free-Tier Deployment Ready** (works out of the box in Sandbox Mode; add free-tier keys only when going live)

---

## Quick Start (Local & GitHub)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your free Google AI Studio key:
   ```bash
   cp .env.example .env
   ```
   - `GEMINI_API_KEY`: Free key from [Google AI Studio](https://aistudio.google.com/) (uses `gemini-4-hydrogen`).
3. Start development server on port `3000`:
   ```bash
   npm run dev
   ```

---

## Free Cloud Deployment (Render / Railway / Fly.io)

1. Push this repository to **GitHub**.
2. Create a free Web Service pointing to your GitHub repo:
   - **Build Command**: `npm run build`
   - **Start Command**: `npm run start`
3. Set Environment Variables:
   - `GEMINI_API_KEY` — Your free Google AI Studio key.
   - `APP_URL` — Your live deployed URL (e.g. `https://connect-fb-tasks.onrender.com`).
   - *(Optional Live Facebook OAuth)*: `FACEBOOK_APP_ID` and `FACEBOOK_APP_SECRET` from [Meta for Developers](https://developers.facebook.com/). Add `<APP_URL>/auth/callback` to Valid OAuth Redirect URIs.
   - *(Optional Live Card Payments)*: `STRIPE_SECRET_KEY` from Stripe when ready to collect live Debit/Credit Card payments.
   - *(Optional Daily GitHub Cron)*: `CRON_SECRET` matching your GitHub repository Secrets (`APP_URL` and `CRON_SECRET`) for `.github/workflows/auto-post.yml`.

---

## Mobile App (PWA)

Open the live URL on Android Chrome or iPhone Safari and tap **Install Mobile App** (or **Share → Add to Home Screen** on iOS) to run Connect Facebook Tasks as a standalone mobile app.
