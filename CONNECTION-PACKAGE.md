# TAVEXA Creator Manager — TikTok connection package (14 Dec 2026)

App in this folder: 20 account slots, OAuth connect, upload queue, AI label forced ON
(`is_aigc=true`), comments inbox stub. Public pages now served by the app itself:
`/` (home, with visible Privacy/Terms links), `/privacy`, `/terms`,
OAuth callback `/auth/tiktok/callback`.

**Honest status:** live public posting does NOT work yet. It needs, in order:
(1) public HTTPS hosting, (2) Hafeez's TikTok developer app + app review,
(3) separate Direct Post audit. Before audit: private `SELF_ONLY` posts only,
max 5 posting users/24h, posting accounts must be private.
Comment read/reply is NOT in Login Kit/Content Posting API — it needs the
separate TikTok API for Business approval. Approval is TikTok's decision;
private/personal-use-only apps are rejected, so present it as below.

## App description (paste into developers.tiktok.com)

> TAVEXA Creator Manager is a multi-channel creator management tool for a
> creator network operating 20 themed short-video channels. Creators connect
> their own TikTok accounts once, then prepare, queue and publish their own
> approved videos to the selected account from one dashboard, with correct
> privacy settings and AI-generated content labelling applied to every post.
> Login Kit identifies each connected account; the Content Posting API
> publishes the creator's approved videos. Expected volume: up to 20
> connected creator accounts, about 2–4 posts per account per day.

Short description (if a short field is asked):
> Multi-channel creator dashboard to connect TikTok accounts and publish
> approved videos with AI labelling.

Scope explanations (paste in App review):
- `user.info.basic` — Show the connected account's name/avatar in the dashboard so the creator can confirm which of their 20 channels is connected.
- `video.publish` — Publish the creator's own approved video to the account they select (Direct Post), with their chosen privacy level and the AI-generated label on.
- `video.upload` — Send a video to the creator's TikTok inbox as a draft when they prefer to finish posting in the TikTok app.
- `video.list` — List the connected account's own published videos in the dashboard to confirm publication status and avoid duplicates.
  (Drop any scope not demonstrated in the demo video — unused scopes delay review.)

## Exact fields Hafeez fills at developers.tiktok.com

1. Sign up / log in as developer (his own account; Muse never takes the password).
2. Manage apps → **Connect an app**:
   - App icon: 1024×1024 px JPG/PNG, ≤5 MB (needs making — bright TAVEXA logo, no TikTok logo).
   - App name: `TAVEXA Creator Manager` (must not contain "TikTok").
   - Category: Entertainment / Social (choose closest offered).
   - Description: paste the app description above.
   - Terms of Service URL: `https://YOUR-DOMAIN/terms`
   - Privacy Policy URL: `https://YOUR-DOMAIN/privacy`
   - Platform: **Web**; Website URL: `https://YOUR-DOMAIN/`
3. Add products: **Login Kit** (Web) and **Content Posting API** → enable **Direct Post** (and Upload).
4. Login Kit → Redirect URI: `https://YOUR-DOMAIN/auth/tiktok/callback` (exact, HTTPS, no query).
5. Scopes: `user.info.basic`, `video.publish`, `video.upload`, `video.list`.
6. URL properties: verify ownership of website/privacy/terms URLs (DNS record or signature file — Muse does this once hosting exists).
7. Copy **Client key** and **Client secret** into the server environment only
   (`TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, `TIKTOK_REDIRECT_URI`) — never in chat or files.
8. Sandbox: add test target users (private test accounts), record demo video.
9. App review: paste scope explanations, upload demo video(s) (≤5, ≤50 MB each), Submit.
10. After approval: connect the real 15–20 accounts one by one (Hafeez approves each on TikTok's page).
11. Then submit the **Direct Post audit** stating ~20 accounts, 2–4 posts/account/day.
    Audit UX must show: creator nickname, privacy dropdown with no default,
    comment/duet/stitch toggles, commercial + AI disclosure. (Queue UI needs
    these controls added before audit — currently privacy defaults to SELF_ONLY.)

## Demo / review video script (record in sandbox, same domain)

1. Open `https://YOUR-DOMAIN/` — show product name, description, visible Privacy/Terms links; open both pages briefly.
2. Show the 20-channel list; click **Connect TikTok** on one channel.
3. TikTok authorization page: log in with the sandbox test account, approve scopes.
4. Back in dashboard: account shows connected with name/avatar (`user.info.basic`).
5. Add a video to the queue: select channel, title/caption, show AI label ON.
6. Publish (Direct Post): show privacy choice, then the resulting private post in TikTok (`video.publish`). If claiming `video.upload`, also send one draft to inbox and show it.
7. Show the account's video list/status in dashboard (`video.list`) — only if that scope is requested.
8. End: show disconnect/revoke option.
Narration or captions in English explaining each step; every requested scope must appear.

## Free HTTPS hosting for this Node server + OAuth callback (checked Dec 2026)

| Option | Free? | Card? | Fit |
|---|---|---|---|
| **Render** free web service | 512 MB, 750 hrs/mo, HTTPS URL, env vars, custom domain on free tier | **No card required**; suspends rather than bills | **Best free route.** Sleeps after 15 min idle, ~1 min wake — OAuth callback still works (slow first hit). Free Postgres expires 30 days — not needed; token store is a file, but free filesystem is ephemeral: tokens lost on redeploy/restart. Fix before real use: persistent disk (paid) or external free DB. |
| Railway free | $5 trial 30 days, then $1/mo credit | No card (GitHub verify) | $1/mo won't keep it running; free services sleep, no custom domain. Test only. |
| Fly.io free | $1/7 days no card; $5/mo usage with card | Card for the $5/mo tier | Small machine ~$2.19/mo fits in $5 credit, but card required — Hafeez rejected card routes. |
| Cloudflare Workers/Pages free | Generous, no card | No | Not a Node server — would need rewriting app to Workers + KV/D1. Possible later, not drop-in. |
| Vercel/Netlify free | No card | No | Serverless, not a long-lived Node server; queue/token file storage doesn't fit without rework. |

Sources: render.com free-tier article; flaviocopes.com hosting free tiers
(checked 2 Dec 2026); codeprofs.com Node hosting (29 Nov 2026);
TikTok app review guidelines (updated 30 Nov 2026).

**Cheapest/free route: Render free web service, no card.** Caveats to state
plainly: sleeps when idle (wake ~1 min), ephemeral disk loses tokens on
restart/redeploy, and TikTok review may dislike a free subdomain/sleeping
site — a real domain (~$10/yr) + always-on instance ($7/mo Render) is the
paid upgrade if review fails. Do not promise approval.

## Exact next step for Hafeez

1. Approve the free Render route (no card) — or say if a domain will be bought.
2. Muse deploys the app, gives the live `https://…onrender.com` URL with
   `/privacy` and `/terms` working.
3. Hafeez creates the developer app at developers.tiktok.com with the fields
   above (Muse guides step by step; password stays with Hafeez).
4. Client key/secret go into Render env vars via its dashboard.
5. Sandbox test + demo video → submit review → connect accounts → audit.
Until then, keep the current TikTok text handoff; do not claim live posting.
