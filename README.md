# Aducate Normal MP3 Player — Vercel + MongoDB

## Deploy
1. Upload this folder's contents to GitHub.
2. Import the repo in Vercel; deploy with the included `vercel.json`.
3. Vercel Project Settings → Environment Variables: `MONGODB_URI` (Atlas connection string) and `DB_NAME` (`aducate_music`).
4. Redeploy after setting variables.

## Notes
- MongoDB GridFS stores songs and playback is streamed with byte-range support.
- Uploads are public and deletion is public; no login/authentication.
- Vercel serverless request/response, duration, and temporary storage limits apply. This is not truly unlimited upload; large files/many uploads may fail on Vercel. For large media use object storage/direct upload or a dedicated backend.
- Never commit MongoDB credentials.
