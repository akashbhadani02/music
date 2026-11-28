# Aducate MP3 Player — Vercel + MongoDB (routing fix)

1. Upload these project files to the **root** of your GitHub repository (not an enclosing folder).
2. Import/connect the repository in Vercel.
3. Vercel Settings → Environment Variables: add `MONGODB_URI` (Atlas URI) and `DB_NAME` (`aducate_music`).
4. Redeploy.
5. Visit `/api/health` on your deployment to check the backend/MongoDB connection.

Uploads and deletion are public (no login), so anyone with the site can add/remove songs. GridFS streaming supports byte-range requests.

**Hosting limits:** Vercel serverless has request, runtime, temporary-file and response limits; this cannot guarantee arbitrarily large uploads. ZIP/source syntax checked, but no live Vercel or MongoDB test was performed.
