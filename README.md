# Aducate Music — MongoDB API + Vercel

Starter project: Spotify-style frontend UI + Express/Mongoose API.

## Deploy
1. Create MongoDB Atlas cluster and DB user; copy connection string.
2. Upload all files to GitHub.
3. Import repo in Vercel.
4. Environment Variables in Vercel:
   - `MONGODB_URI` (Atlas URI)
   - `JWT_SECRET` (strong random secret)
5. Build command `npm run build`, output `dist`; deployment config is `vercel.json`.

## API endpoints
- GET `/api/health`
- POST `/api/register` `{name,email,password}`
- POST `/api/login` `{email,password}` returns JWT
- GET `/api/songs`
- POST `/api/songs` JWT `{title,artist,album,art,audioUrl}`
- DELETE `/api/songs/:id` JWT, owner only
- GET `/api/playlists` JWT
- POST `/api/playlists` JWT `{name}`
- POST `/api/playlists/:id/songs` JWT `{songId}`
- DELETE `/api/playlists/:id/songs/:songId` JWT
- DELETE `/api/playlists/:id` JWT

## Music file hosting
This serverless deployment stores track metadata/URLs in MongoDB; it does not upload large audio files into MongoDB or Vercel functions. Upload audio files to a storage provider (Cloudinary, Supabase Storage, S3, etc.) or a hosting bucket and store the playable URL as `audioUrl`. Cover images similarly can be external URLs.

## Important limitation
This package includes the API/backend starter but the existing frontend UI is still demo-based and does not yet have admin upload UI or wire every endpoint into the interface. Background playback/lock-screen behavior is browser/device-dependent and not guaranteed in a website. Use only audio you have rights to stream.
