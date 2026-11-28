# Aducate MP3 Player — Vercel + MongoDB

## Deploy on Vercel
1. Upload the contents of this project folder to the root of your GitHub repository.
2. Import the repository into Vercel and deploy.
3. In Vercel Project Settings → Environment Variables, add:
   - `MONGODB_URI`: MongoDB Atlas connection string
   - `DB_NAME`: `aducate_music` (optional; defaults to this value)
4. Redeploy after adding environment variables.
5. Open `/api/health` to check the API/MongoDB connection.

## Features
- Upload multiple files sequentially with an aggregate percentage and byte counter.
- Server-side MongoDB GridFS storage.
- Audio streaming with HTTP Range support for seeking.
- Play, pause, next, previous, volume, delete, clear library.

## Limits and notes
- The percentage reflects bytes sent by the browser during the upload batch, including per-file progress. A failed file is reported separately at the end.
- Vercel serverless request size, duration, and temporary storage limits still apply; very large MP3 files may fail. This is not unlimited upload.
- Public library: upload and delete are not protected by login. Anyone with access to the site can upload/delete songs.
- Only upload audio that you have rights to distribute.
- Do not commit MongoDB credentials; set them in Vercel Environment Variables.
