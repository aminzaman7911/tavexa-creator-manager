# Demo video script — TikTok app review (Login Kit + Content Posting API)

Record one screen video, mp4/mov, ≤50 MB, domain visible must match
Web/Desktop URL: https://tavexa-creator-manager.vercel.app/
Use a Sandbox target account (private). Do not show any password/secret.
Narrate or caption each step in English. Target length 60–90 seconds.

## Steps (in order)
1. (0:00) Open https://tavexa-creator-manager.vercel.app/ — show app name,
   Privacy and Terms links at the bottom. Say: "TAVEXA Creator Manager,
   a multi-channel creator dashboard."
2. (0:10) Show the 3 Connect buttons (one per creator group Gmail).
   Click Connect on the first button.
3. (0:15) TikTok login/authorization page opens (Login Kit). Log in with the
   Sandbox target account and approve the requested scopes:
   user.info.basic, video.publish, video.upload.
4. (0:30) Browser returns to the app. Show the Connected list now displaying
   the account name/avatar automatically (user.info.basic proof).
5. (0:40) Open the upload form. Select the connected account, enter a video
   URL/title/caption for a test AI-generated video.
6. (0:50) Show privacy dropdown — choose a level yourself (no default is
   pre-selected; Direct Post audit UX). Show comment/duet/stitch toggles.
   Show "AI-generated content label: ON" — it is always on, cannot be turned off.
7. (1:00) Click publish/queue. Show the success/queued confirmation.
   Before audit the post is SELF_ONLY private — say this on camera:
   "Before audit, posts are private SELF_ONLY."
8. (1:15) Open the TikTok app/profile of the sandbox account and show the
   private post with the AI-generated label visible.
9. (1:25) End back on the dashboard Connected list. Say: "Creators connect
   their own accounts and publish their own approved, AI-labelled videos."

## Before recording — checklist
- [ ] Sandbox target account added (up to 10) and set to private
- [ ] TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET / TIKTOK_REDIRECT_URI set in
      Vercel env (redirect = https://tavexa-creator-manager.vercel.app/auth/tiktok/callback)
- [ ] UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN set in Vercel env
      (free Upstash DB) so the connected account survives restarts
- [ ] Test video URL reachable and owned/verified for PULL_FROM_URL,
      or use sandbox-accepted source
- [ ] No password, client secret, or token visible anywhere in the recording

## After recording
Upload in TikTok for Developers → app 7719210286833469448 → App review,
with scope explanations from CONNECTION-PACKAGE.md. Then, after approval,
submit the separate Direct Post audit (~15 accounts, 2–4 posts/account/day).
Comment reply is NOT in this app — it needs separate TikTok API for
Business approval; do not claim it in the demo.
