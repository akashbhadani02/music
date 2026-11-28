const express = require('express');
const multer = require('multer');
const { MongoClient, GridFSBucket, ObjectId } = require('mongodb');
const path = require('path');
const fs = require('fs');
const { pipeline } = require('stream/promises');

const app = express();
app.disable('x-powered-by');
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const tmpDir = process.env.VERCEL ? '/tmp' : path.join(__dirname, '..', 'tmp');
fs.mkdirSync(tmpDir, { recursive: true });
const upload = multer({ dest: tmpDir });
let db, bucket, connecting;
const client = new MongoClient(process.env.MONGODB_URI || '');
async function ready() {
  if (db && bucket) return;
  if (!connecting) connecting = client.connect().then(() => {
    db = client.db(process.env.DB_NAME || 'aducate_music');
    bucket = new GridFSBucket(db, { bucketName: 'audio' });
  }).catch(e => { connecting = null; throw e; });
  await connecting;
}
const validId = id => ObjectId.isValid(id);

app.get('/api/health', async (_req, res) => {
  try { await ready(); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ ok:false, error:'MongoDB connection failed', detail:e.message }); }
});
app.get('/api/songs', async (_req, res) => {
  try {
    await ready();
    const files = await db.collection('audio.files').find({}, { projection:{ filename:1,length:1,metadata:1,uploadDate:1 } }).sort({uploadDate:-1}).toArray();
    res.json(files.map(f => ({ id:f._id.toString(), name:f.metadata?.name || f.filename, artist:f.metadata?.artist || '', size:f.length, uploadedAt:f.uploadDate })));
  } catch(e) { res.status(500).json({error:'Could not load library', detail:e.message}); }
});
app.post('/api/upload', upload.single('file'), async (req,res) => {
  const tempPath=req.file?.path;
  if (!req.file) return res.status(400).json({error:'Choose an audio file first.'});
  try {
    await ready();
    const original=path.basename(req.file.originalname || 'audio');
    const name=String(req.body?.name || original.replace(/\.[^.]+$/,'')).slice(0,250);
    const artist=String(req.body?.artist || '').slice(0,250);
    const contentType=req.file.mimetype || 'audio/mpeg';
    const stream=bucket.openUploadStream(original,{metadata:{name,artist,contentType}});
    await pipeline(fs.createReadStream(tempPath),stream);
    res.status(201).json({id:stream.id.toString(),name});
  } catch(e) { if(!res.headersSent) res.status(500).json({error:'Upload failed',detail:e.message}); }
  finally { if(tempPath) fs.unlink(tempPath,()=>{}); }
});
app.get('/api/audio/:id', async (req,res) => {
  try {
    await ready();
    if(!validId(req.params.id)) return res.sendStatus(400);
    const id=new ObjectId(req.params.id);
    const file=await db.collection('audio.files').findOne({_id:id});
    if(!file) return res.sendStatus(404);
    res.setHeader('Content-Type',file.metadata?.contentType || 'audio/mpeg');
    res.setHeader('Accept-Ranges','bytes');
    res.setHeader('Cache-Control','no-store');
    const range=req.headers.range;
    if(!range) {
      res.setHeader('Content-Length',file.length);
      return bucket.openDownloadStream(id).on('error',e=>res.destroy(e)).pipe(res);
    }
    const m=/^bytes=(\d*)-(\d*)$/.exec(range);
    if(!m || (!m[1] && !m[2])) return res.status(416).set('Content-Range',`bytes */${file.length}`).end();
    let start=m[1] ? Number(m[1]) : Math.max(0,file.length-Number(m[2]));
    let end=m[2] && m[1] ? Number(m[2]) : file.length-1;
    end=Math.min(end,file.length-1);
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=file.length||start>end)
      return res.status(416).set('Content-Range',`bytes */${file.length}`).end();
    res.status(206);
    res.setHeader('Content-Range',`bytes ${start}-${end}/${file.length}`);
    res.setHeader('Content-Length',end-start+1);
    bucket.openDownloadStream(id,{start,end:end+1}).on('error',e=>res.destroy(e)).pipe(res);
  } catch(e) { if(!res.headersSent) res.status(500).send(e.message); else res.destroy(e); }
});
app.delete('/api/songs/:id', async (req,res) => {
  try { await ready(); if(!validId(req.params.id)) return res.sendStatus(400); await bucket.delete(new ObjectId(req.params.id)); res.json({ok:true}); }
  catch(e) { res.status(500).json({error:e.message}); }
});
app.delete('/api/songs', async (_req,res) => {
  try { await ready(); const files=await db.collection('audio.files').find({}, {projection:{_id:1}}).toArray(); for(const f of files) await bucket.delete(f._id); res.json({ok:true,deleted:files.length}); }
  catch(e) { res.status(500).json({error:e.message}); }
});
// Serve app for non-API paths as fallback.
app.get('*', (_req,res) => res.sendFile(path.join(__dirname,'..','public','index.html')));
module.exports=app;
