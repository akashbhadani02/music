# Aducate Music — MongoDB Backend + Vercel

React/Vite frontend and Express/Mongoose API, designed for Vercel deployment.

## Setup
1. Create a MongoDB Atlas database. Allow your deployment IP/network access (Atlas network access configuration).
2. Create a database user and copy the connection string. URL-encode special characters in its password if necessary.
3. Add environment variables in Vercel Project Settings > Environment Variables:
   - `MONGODB_URI`: Atlas connection string
   - `JWT_SECRET`: long, random secret
4. Upload this project to GitHub and import it into Vercel.
5. Build command: `npm run build`; output directory: `dist`. `vercel.json` routes `/api/*` to the Express serverless API.
6. Locally: `npm install`, create `.env` based on `.env.example`, then `npm run dev` (frontend). For local API testing, run API with a server wrapper or deploy to Vercel; API file is serverless-oriented.

## API endpoints
- GET `/api/health`
- POST `/api/register` JSON `{name,email,password}`
- POST `/api/login` JSON `{email,password}` returns JWT
- GET `/api/songs` public
- POST `/api/songs` (JWT) JSON `{title,artist,album,art,audioUrl}`
- DELETE `/api/songs/:id` (JWT; only song owner)
- GET `/api/playlists` (JWT)
- POST `/api/playlists` (JWT) JSON `{name}`
- POST `/api/playlists/:id/songs` (JWT) JSON `{songId}`
- DELETE `/api/playlists/:id` (JWT)

## Important
The demo UI still plays sample audio URLs and doesn't yet consume these API endpoints or implement sign-in UI. Backend APIs and MongoDB schema/auth are provided as a starter for integration. Use only music you own or are licensed to stream.
