// TikTok Manager skeleton — no secrets in code. Env: TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, TIKTOK_REDIRECT_URI, PORT
// Live public posting needs TikTok app review (video.publish scope) + Direct Post audit. Before audit: SELF_ONLY, private accounts, max 5 posting users/24h.
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const ROOT=__dirname, PORT=process.env.PORT||8787;
const channels=JSON.parse(fs.readFileSync(path.join(ROOT,'channels.json'),'utf8')); // internal slots only; home shows 3 Gmail buttons
const GROUPS=[{id:1,gmail:'aminzaman7911@gmail.com'},{id:2,gmail:'ma7020014@gmail.com'},{id:3,gmail:'umarjan7911@gmail.com'}];
const {createStorage}=require('./storage');
const storage=createStorage({root:ROOT});
let store={accounts:{},connected:[],queue:[],comments:[]},loaded=null;
const ensureLoaded=()=>loaded||(loaded=storage.load().then(s=>{store=s}).catch(e=>{console.error('storage load failed:',e.message)}));
const save=async()=>{try{await storage.save(store)}catch(e){console.error('storage save failed:',e.message)}};
const json=(res,o,c=200)=>{res.writeHead(c,{'Content-Type':'application/json'});res.end(JSON.stringify(o))};
const body=req=>new Promise(r=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{r(JSON.parse(d||'{}'))}catch{r({})}})});
const SCOPES='user.info.basic,video.publish,video.upload,video.list';
function authUrl(channelId){
  const key=process.env.TIKTOK_CLIENT_KEY, redir=process.env.TIKTOK_REDIRECT_URI;
  if(!key||!redir) return null;
  const state=crypto.randomBytes(16).toString('hex')+'.'+channelId;
  const u=new URL('https://www.tiktok.com/v2/auth/authorize/');
  u.searchParams.set('client_key',key);u.searchParams.set('scope',SCOPES);
  u.searchParams.set('response_type','code');u.searchParams.set('redirect_uri',redir);u.searchParams.set('state',state);
  return u.toString();
}
async function exchangeCode(code){
  const f=new URLSearchParams({client_key:process.env.TIKTOK_CLIENT_KEY,client_secret:process.env.TIKTOK_CLIENT_SECRET,code,grant_type:'authorization_code',redirect_uri:process.env.TIKTOK_REDIRECT_URI});
  const r=await fetch('https://open.tiktokapis.com/v2/oauth/token/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:f});
  return r.json();
}
async function fetchUserInfo(accessToken){
  try{
    const r=await fetch('https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,username,avatar_url',
      {headers:{Authorization:'Bearer '+accessToken}});
    const j=await r.json();
    return j?.data?.user||{};
  }catch{return{}}
}
const publicAccount=a=>({open_id:a.open_id,groupId:a.groupId,gmail:a.gmail,display_name:a.display_name||'',username:a.username||'',avatar_url:a.avatar_url||''});
// Build Direct Post payload. is_aigc=true ALWAYS for Hafeez AI videos (AI label ON).
const PRIVACY_LEVELS=['PUBLIC_TO_EVERYONE','MUTUAL_FOLLOW_FRIENDS','FOLLOWER_OF_CREATOR','SELF_ONLY'];
function directPostPayload(item){
  // Privacy must be chosen by the user in the UI (Direct Post audit UX: no default).
  // is_aigc stays true always. Comment/duet/stitch follow the user's toggles.
  return {post_info:{title:item.caption||item.title,privacy_level:item.privacy,disable_comment:!!item.disableComment,disable_duet:!!item.disableDuet,disable_stitch:!!item.disableStitch,is_aigc:true},
    source_info:{source:'PULL_FROM_URL',video_url:item.videoUrl}};
}
const server=http.createServer(async(req,res)=>{
  await ensureLoaded();
  const u=new URL(req.url,'http://x');
  if(u.pathname==='/api/groups') return json(res,{groups:GROUPS});
  if(u.pathname==='/api/health') return json(res,{ok:true,storage:storage.backend,persistent:storage.persistent,connected:(store.connected||[]).length,ai_label:'forced_on'});
  if(u.pathname==='/api/connected') return json(res,{accounts:(store.connected||[]).map(publicAccount)});
  if(u.pathname==='/api/channels') return json(res,channels.map(c=>({...c,connected:!!store.accounts[c.id],open_id:store.accounts[c.id]?.open_id||null})));
  if(u.pathname==='/api/connect'){const url=authUrl(u.searchParams.get('group')||u.searchParams.get('channel'));return url?json(res,{url}):json(res,{error:'Set TIKTOK_CLIENT_KEY and TIKTOK_REDIRECT_URI env first (see README)'},400)}
  if(u.pathname==='/auth/tiktok/callback'){
    const code=u.searchParams.get('code'),state=u.searchParams.get('state')||'';
    const groupId=Number(state.split('.')[1]);
    const group=GROUPS.find(g=>g.id===groupId);
    if(!code||!group) return json(res,{error:'missing code/state'},400);
    if(!process.env.TIKTOK_CLIENT_SECRET) return json(res,{error:'TIKTOK_CLIENT_SECRET env not set'},400);
    const tok=await exchangeCode(code);
    if(tok.access_token){
      const user=await fetchUserInfo(tok.access_token);
      const acct={open_id:tok.open_id||user.open_id,groupId:group.id,gmail:group.gmail,
        display_name:user.display_name||'',username:user.username||'',avatar_url:user.avatar_url||'',
        access_token:tok.access_token,refresh_token:tok.refresh_token,scope:tok.scope,expires_at:Date.now()+tok.expires_in*1000};
      store.connected=store.connected||[];
      const i=store.connected.findIndex(a=>a.open_id===acct.open_id);
      if(i>=0) store.connected[i]={...store.connected[i],...acct}; else store.connected.push(acct);
      await save();
      res.writeHead(302,{Location:'/?connected=1'});return res.end();}
    return json(res,{error:'token exchange failed',detail:tok},400);
  }
  if(u.pathname==='/api/queue'&&req.method==='GET') return json(res,store.queue);
  if(u.pathname==='/api/queue'&&req.method==='POST'){const b=await body(req);
    if(!PRIVACY_LEVELS.includes(b.privacy)) return json(res,{error:'Choose a privacy level first (no default)'},400);
    const item={id:Date.now(),channelId:b.channelId,title:b.title,caption:b.caption,videoUrl:b.videoUrl,privacy:b.privacy,disableComment:!!b.disableComment,disableDuet:!!b.disableDuet,disableStitch:!!b.disableStitch,is_aigc:true,status:'queued',created:new Date().toISOString()};
    store.queue.push(item);await save();return json(res,item);}
  if(u.pathname==='/api/publish-preview'&&req.method==='POST'){const b=await body(req);
    if(!PRIVACY_LEVELS.includes(b.privacy)) return json(res,{error:'Choose a privacy level first (no default)'},400);
    return json(res,{dry_run:true,note:'No live post sent. Live needs connected account + approved scope + audit for public.',payload:directPostPayload(b)});}
  if(u.pathname==='/api/comments') return json(res,{note:'Comment read/reply is NOT in Login Kit/Content Posting API. It needs separate TikTok API for Business Accounts API access (comment.list / comment.list.manage scopes, business_id). Inbox UI below is ready for that integration.',comments:store.comments});
  // TikTok URL-property signature file: drop the downloaded tiktok*.txt into public/
  // and it is served at the site root under its exact downloaded filename.
  if(/^\/tiktok[A-Za-z0-9]+\.txt$/.test(u.pathname)){
    const file=path.join(ROOT,'public',path.basename(u.pathname));
    if(fs.existsSync(file)){res.writeHead(200,{'Content-Type':'text/plain'});return res.end(fs.readFileSync(file));}
    return json(res,{error:'signature file not added yet'},404);
  }
  const pages={'/':'index.html','/index.html':'index.html','/privacy':'privacy.html','/privacy.html':'privacy.html','/terms':'terms.html','/terms.html':'terms.html'};
  if(pages[u.pathname]){res.writeHead(200,{'Content-Type':'text/html'});return res.end(fs.readFileSync(path.join(ROOT,'public',pages[u.pathname])))}
  json(res,{error:'not found'},404);
});
if(require.main===module) server.listen(PORT,()=>console.log('TikTok Manager http://localhost:'+PORT+' channels='+channels.length));
module.exports=server;module.exports.GROUPS=GROUPS;module.exports.storage=storage;module.exports.authUrl=authUrl;module.exports.directPostPayload=directPostPayload;module.exports.channels=channels;
