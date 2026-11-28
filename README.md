# Aducate Music — MongoDB-backed music community starter

User accounts, music upload to MongoDB GridFS (chunked API upload), public library, player, basic playlists, and uploader-owned deletion.

## Deploy
- Push repository to GitHub and import into Vercel.
- Vercel environment variables: `MONGODB_URI` and `JWT_SECRET` (strong secret).
- Configure build `npm run build`, output directory `dist`. The provided `vercel.json` routes API.
- Atlas Network Access allow connections from Vercel (often `0.0.0.0/0` is needed for serverless; restrict where possible), and create database user.
- Register an account, log in, then upload a track. File chunks are stored in MongoDB temporarily, then merged into GridFS. Max file 25MB.
- Register does not auto-login; after registering, switch to Login and sign in.

## API
`/api/register`, `/api/login`, `/api/songs`, `/api/audio/:id`, `/api/upload/start`, `/api/upload/:id/chunk`, `/api/upload/:id/finish`, song delete, playlists.
## Important caveats
- This is a functional starter, not a fully hardened commercial service. The library endpoint currently exposes uploaded metadata and the audio URLs to everyone. Basic upload ownership checks and hashed passwords are implemented; no moderator/admin role.
- Vercel serverless cold starts, upload duration and request limits apply. Chunking avoids sending the whole file in one request but is not a guarantee for all file sizes/devices. Consider a dedicated server host if users routinely upload larger tracks.
- No search-by-recommendation, robust playlist UI, shareable playlist, or production abuse controls. Only upload music you have the legal rights to distribute.
- Background/lock-screen playback varies by browser and device. Media session controls are not fully integrated yet.

## Guest uploads and batch uploads
The upload section supports selecting multiple audio files at once and uploading without registering or signing in. For batch uploads, each song's title is derived from its filename; artist defaults to `Unknown Artist` unless a shared artist name is entered. The public upload API is intentionally open, so deploy with abuse controls/storage quotas if exposed publicly. Audio upload remains capped at 25MB per file.


## Large and multiple uploads

This version removes the application-level 25 MB per-file limit and uploads files in small chunks. It can queue multiple selected audio files. Actual upload size and total capacity still depend on hosting execution/time limits, MongoDB Atlas storage and quotas, network stability, and browser memory; it is not literally unlimited. For very large files or reliably unlimited-scale uploads, use direct object-storage uploads (such as S3-compatible storage) rather than passing data through Vercel functions.
