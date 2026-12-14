# TikTok Manager (own app skeleton) — 20+ accounts

Built 14 Dec 2026. Supports 20 account slots in `channels.json` (14 channels + 6 extra); add rows for more. **Live public posting does NOT work yet** — it needs Hafeez's own TikTok developer app, scope approval, and the Direct Post audit. No passwords are used; each TikTok account authorizes once via OAuth on TikTok's own page.

## Run locally
```bash
cd ~/workspace/tiktok-manager
node server.js          # http://localhost:8787
node --check server.js  # syntax test
```

## Exact setup steps (Hafeez does these; Muse guides)
1. Go to https://developers.tiktok.com → sign up as developer (his account).
2. Manage apps → Connect an app. Name e.g. "TAVEXA TikTok Manager", icon, category, description. Needs a public website URL with Privacy Policy + Terms pages (required for review).
3. Add products: **Login Kit** (Web) and **Content Posting API** → enable **Direct Post** (and Upload if drafts wanted).
4. Scopes to request: `user.info.basic`, `video.publish` (Direct Post), `video.upload` (inbox draft), `video.list` (own videos). Only request scopes actually used — unused scopes delay review.
5. Redirect URI: register exactly one HTTPS URI, e.g. `https://YOUR-DOMAIN/auth/tiktok/callback` (static, no query/fragment, max 10 URIs). Localhost will not work for production review; deploy this app on a public HTTPS domain first.
6. Copy Client key + Client secret into server environment only (never chat/files):
```bash
export TIKTOK_CLIENT_KEY=...
export TIKTOK_CLIENT_SECRET=...
export TIKTOK_REDIRECT_URI=https://YOUR-DOMAIN/auth/tiktok/callback
node server.js
```
7. In the app UI click **Connect TikTok** per channel (1–20). Hafeez logs in on TikTok's page and approves. Tokens stored in `data/store.json` (mode 600, git-ignored) — for production move to encrypted DB/secret store.
8. Submit app for **review** (demo video of full flow, privacy/terms, description). TikTok states private/personal-use-only and in-development apps are not approved — describe it as a multi-channel creator management tool.
9. After scope approval, test posting: posts will be **private only** until audit.
10. Submit **Direct Post audit** (separate from app review) with usage estimates (15–20 accounts). Audit checks required UX: creator nickname shown, privacy dropdown with no default, interaction toggles, commercial/AI disclosure.

## Limits before audit (official, Dec 2026)
- All Direct Post content restricted to `SELF_ONLY` private viewing.
- Max **5 users** can post in a 24-hour window; posting accounts must be **private** at posting time. Public account → error `unaudited_client_can_only_post_to_private_accounts`.
- After audit: active-creator cap set by TikTok from audit estimates; per-creator cap typically ~15 posts/day shared across API clients.
- Access token 24h; refresh token 365 days.
- `PULL_FROM_URL` needs verified URL/domain ownership, else use FILE_UPLOAD chunked upload (to implement after credentials).

## AI label
Every queue item forces `post_info.is_aigc=true` → TikTok shows "Creator labeled as AI-generated". Never publish AI video without it.

## Comments — separate blocker
Login Kit + Content Posting API have **no comment read/reply endpoints**. Comment list/reply/like/hide/delete live in the separate **TikTok API for Business** (Accounts API, business-api.tiktok.com), scopes `comment.list` / `comment.list.manage`, needing separate app + business account authorization (`business_id`) and access approval. The comments inbox UI/API stub is ready; wiring it needs that second approval. Research API comments are non-commercial researchers only — not usable.

## Files
- `server.js` — OAuth URL + callback token exchange, queue API, publish dry-run payload, comments stub
- `channels.json` — 20 slots
- `public/index.html` — account list, connect buttons, queue form, comments inbox
- `.env.example`, `.gitignore`

## Sources (official first)
- https://developers.tiktok.com/docs/en/content-sharing-guidelines
- https://developers.tiktok.com/docs/en/content-posting-api-reference-direct-post
- https://developers.tiktok.com/docs/en/content-posting-api-get-started
