import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const app = express();
app.use(cors());
app.use(express.json({limit:"10mb"}));

const connect = async () => {
  if (mongoose.connection.readyState === 1) return;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not configured");
  await mongoose.connect(uri);
};

const userSchema = new mongoose.Schema({name:{type:String,required:true},email:{type:String,required:true,unique:true},password:{type:String,required:true}}, {timestamps:true});
const songSchema = new mongoose.Schema({title:{type:String,required:true},artist:{type:String,required:true},album:String,art:String,audioUrl:{type:String,required:true},owner:String},{timestamps:true});
const playlistSchema = new mongoose.Schema({name:{type:String,required:true},owner:{type:String,required:true},songs:[{type:mongoose.Schema.Types.ObjectId,ref:"Song"}]}, {timestamps:true});
const User=mongoose.models.User||mongoose.model("User",userSchema);
const Song=mongoose.models.Song||mongoose.model("Song",songSchema);
const Playlist=mongoose.models.Playlist||mongoose.model("Playlist",playlistSchema);

app.get("/api/health",async(req,res)=>res.json({ok:true,service:"Aducate Music API"}));
app.post("/api/register",async(req,res)=>{try{await connect();const {name,email,password}=req.body||{};if(!name||!email||!password||password.length<6)return res.status(400).json({error:"Name, email and password (6+ chars) required"});const exists=await User.findOne({email:email.toLowerCase()});if(exists)return res.status(409).json({error:"Email already registered"});const user=await User.create({name,email:email.toLowerCase(),password:await bcrypt.hash(password,10)});res.status(201).json({id:user._id,name:user.name,email:user.email});}catch(e){res.status(500).json({error:e.message})}});
app.post("/api/login",async(req,res)=>{try{await connect();const {email,password}=req.body||{};const user=await User.findOne({email:(email||"").toLowerCase()});if(!user||!await bcrypt.compare(password||"",user.password))return res.status(401).json({error:"Invalid credentials"});const token=jwt.sign({id:user._id,email:user.email},process.env.JWT_SECRET||"change-this-secret",{expiresIn:"7d"});res.json({token,user:{id:user._id,name:user.name,email:user.email}});}catch(e){res.status(500).json({error:e.message})}});
const auth=async(req,res,next)=>{try{const token=(req.headers.authorization||"").replace(/^Bearer /,"");if(!token) return res.status(401).json({error:"Sign in required"});req.user=jwt.verify(token,process.env.JWT_SECRET||"change-this-secret");await connect();next();}catch(e){res.status(401).json({error:"Invalid or expired token"})}};
app.get("/api/songs",async(req,res)=>{try{await connect();res.json(await Song.find().sort({createdAt:-1}).limit(300));}catch(e){res.status(500).json({error:e.message})}});
app.post("/api/songs",auth,async(req,res)=>{try{const {title,artist,album,art,audioUrl}=req.body||{};if(!title||!artist||!audioUrl)return res.status(400).json({error:"Title, artist and audio URL required"});const song=await Song.create({title,artist,album,art,audioUrl,owner:req.user.id});res.status(201).json(song);}catch(e){res.status(500).json({error:e.message})}});
app.delete("/api/songs/:id",auth,async(req,res)=>{try{const song=await Song.findById(req.params.id);if(!song)return res.status(404).json({error:"Song not found"});if(song.owner!==req.user.id)return res.status(403).json({error:"Not allowed"});await song.deleteOne();res.json({ok:true});}catch(e){res.status(500).json({error:e.message})}});
app.get("/api/playlists",auth,async(req,res)=>{try{res.json(await Playlist.find({owner:req.user.id}).populate("songs"));}catch(e){res.status(500).json({error:e.message})}});
app.post("/api/playlists",auth,async(req,res)=>{try{const p=await Playlist.create({name:req.body?.name||"My playlist",owner:req.user.id});res.status(201).json(p);}catch(e){res.status(500).json({error:e.message})}});
app.post("/api/playlists/:id/songs",auth,async(req,res)=>{try{const p=await Playlist.findOne({_id:req.params.id,owner:req.user.id});if(!p)return res.status(404).json({error:"Playlist not found"});const s=await Song.findById(req.body?.songId);if(!s)return res.status(404).json({error:"Song not found"});p.songs.push(s._id);await p.save();res.json(await p.populate("songs"));}catch(e){res.status(500).json({error:e.message})}});
app.delete("/api/playlists/:id/songs/:songId",auth,async(req,res)=>{try{const p=await Playlist.findOne({_id:req.params.id,owner:req.user.id});if(!p)return res.status(404).json({error:"Playlist not found"});p.songs=p.songs.filter(id=>id.toString()!==req.params.songId);await p.save();res.json(await p.populate("songs"));}catch(e){res.status(500).json({error:e.message})}});
app.delete("/api/playlists/:id",auth,async(req,res)=>{try{const p=await Playlist.findOneAndDelete({_id:req.params.id,owner:req.user.id});if(!p)return res.status(404).json({error:"Playlist not found"});res.json({ok:true});}catch(e){res.status(500).json({error:e.message})}});
export default app;
