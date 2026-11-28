const express = require('express');
const multer = require('multer');
const { MongoClient, GridFSBucket, ObjectId } = require('mongodb');
const path = require('path');
const fs = require('fs');
const { pipeline } = require('stream/promises');

const app = express();
app.use(express.json());
const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));
const tmpDir = process.env.VERCEL ? '/tmp' : path.join(__dirname, 'tmp');
if (!process.env.VERCEL) fs.mkdirSync(tmpDir, { recursive: true });
const upload = multer({ dest: tmpDir }); // platform request limits still apply
let db, bucket, connecting;
const client = new MongoClient(process.env.MONGODB_URI);
async function ready() {
  if (db) return;
  if (!connecting) connecting = client.connect().then(() => {
    db = client.db(process.env.DB_NAME || 'aducate_music');
    bucket = new GridFSBucket(db, { bucketName: 'audio' });
  });
  await connecting;
}
function validId(id) { return ObjectId.isValid(id); }

app.get('/api/health', async (req, res) => { try { await ready(); res.json({ ok: true }); } catch (e) { res.status(500).json({ ok: false, error: e.message }); } });
app.get('/api/songs', async (req, res) => {
  try { await ready(); const files = await db.collection('audio.files').find({}, { projection: { filename: 1, length: 1, metadata: 1, uploadDate: 1 } }).sort({ uploadDate: -1 }).toArray();
    res.json(files.map(f => ({ id: f._id.toString(), name: f.metadata?.name || f.filename, artist: f.metadata?.artist || '', size: f.length, uploadedAt: f.uploadDate }))); }
  catch (e) { res.status(500).json({ error: 'Could not load library', detail: e.message }); }
});
app.post('/api/upload', upload.single('file'), async (req, res) => {
  const tempPath = req.file?.path;
  if (!req.file) return res.status(400).json({ error: 'Choose an audio file first.' });
  try {
    await ready();
    const original = path.basename(req.file.originalname || 'audio');
    const name = String(req.body.name || original.replace(/\.[^.]+$/, '')).slice(0, 250);
    const artist = String(req.body.artist || '').slice(0, 250);
    const contentType = req.file.mimetype || 'application/octet-stream';
    const up = bucket.openUploadStream(original, { metadata: { name, artist, contentType } });
    await pipeline(fs.createReadStream(tempPath), up);
    res.status(201).json({ id: up.id.toString(), name });
  } catch (e) { if (!res.headersSent) res.status(500).json({ error: 'Upload failed', detail: e.message }); }
  finally { if (tempPath) fs.unlink(tempPath, () => {}); }
});
app.get('/api/audio/:id', async (req, res) => {
  try {
    await ready(); if (!validId(req.params.id)) return res.sendStatus(400);
    const id = new ObjectId(req.params.id); const file = await db.collection('audio.files').findOne({ _id: id });
    if (!file) return res.sendStatus(404);
    const range = req.headers.range; res.setHeader('Content-Type', file.metadata?.contentType || 'audio/mpeg'); res.setHeader('Accept-Ranges', 'bytes');
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range); if (!match) return res.status(416).set('Content-Range', `bytes */${file.length}`).end();
      let start = match[1] ? Number(match[1]) : Math.max(0, file.length - Number(match[2]));
      let end = match[2] && match[1] ? Number(match[2]) : file.length - 1;
      if (!match[1] && match[2]) end = file.length - 1;
      end = Math.min(end, file.length - 1);
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end || start >= file.length) return res.status(416).set('Content-Range', `bytes */${file.length}`).end();
      res.status(206); res.setHeader('Content-Range', `bytes ${start}-${end}/${file.length}`); res.setHeader('Content-Length', end - start + 1);
      bucket.openDownloadStream(id, { start, end: end + 1 }).on('error', e => { if (!res.headersSent) res.status(500); res.destroy(e); }).pipe(res);
    } else { res.setHeader('Content-Length', file.length); bucket.openDownloadStream(id).pipe(res); }
  } catch (e) { if (!res.headersSent) res.status(500).send(e.message); else res.destroy(e); }
});
app.delete('/api/songs/:id', async (req, res) => { try { await ready(); if (!validId(req.params.id)) return res.sendStatus(400); await bucket.delete(new ObjectId(req.params.id)); res.json({ ok: true }); } catch (e) { res.status(500).json({ error: e.message }); } });
app.delete('/api/songs', async (req, res) => { try { await ready(); const files = await db.collection('audio.files').find({}, { projection: { _id: 1 } }).toArray(); for (const f of files) await bucket.delete(f._id); res.json({ ok: true, deleted: files.length }); } catch (e) { res.status(500).json({ error: e.message }); } });
app.get('*', (req, res) => res.sendFile(path.join(publicDir, 'index.html')));
module.exports = app;
if (require.main === module) { const port = process.env.PORT || 3000; app.listen(port, () => console.log('Aducate MP3 Player listening on', port)); }
