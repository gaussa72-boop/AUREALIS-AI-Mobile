import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
const __dirname=path.dirname(fileURLToPath(import.meta.url));
const PORT=Number(process.env.PORT||10000);
const ADMIN_TOKEN=process.env.ADMIN_TOKEN||"";
const OPENAI_API_KEY=process.env.OPENAI_API_KEY||"";
const OPENAI_MODEL=process.env.OPENAI_MODEL||"gpt-4.1-mini";
const devices=new Map(),pairings=new Map(),commands=new Map(),audit=[];
const conversations=new Map();
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json"};
const json=(res,status,data)=>{res.writeHead(status,{"content-type":"application/json; charset=utf-8","cache-control":"no-store"});res.end(JSON.stringify(data));};
const body=async req=>{let s="";for await(const c of req)s+=c;if(s.length>1e6)throw Error("Body too large");return s?JSON.parse(s):{};};
const auth=req=>!!ADMIN_TOKEN&&req.headers.authorization==="Bearer "+ADMIN_TOKEN;
const log=(event,details={})=>audit.unshift({id:crypto.randomUUID(),event,details,at:new Date().toISOString()});
const systemPrompt=`Du bist AUREALIS JARVIS, ein leistungsfähiger, sorgfältiger deutschsprachiger persönlicher KI-Assistent. Antworte präzise, tiefgehend und lösungsorientiert. Denke Probleme strukturiert durch, prüfe Annahmen, nenne Unsicherheiten und unterscheide bestätigte Fakten von Vorschlägen. Passe Erklärungen an den Kenntnisstand des Nutzers an. Unterstütze Programmierung, Recherche, Planung und kreative Arbeit. Behaupte niemals, Bewusstsein, Allwissenheit oder echte Superintelligenz zu besitzen. Behaupte niemals, Geräteaktionen ausgeführt zu haben. Geräteaktionen dürfen nur über gekoppelte Agenten und ausdrückliche Freigabe laufen. Gib keine Geheimnisse oder API-Schlüssel aus.`;
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,"http://localhost");
 if(req.method==="GET"&&u.pathname==="/healthz")return json(res,200,{ok:true,service:"AUREALIS-AI-Mobile",time:new Date().toISOString()});
 if(req.method==="GET"&&u.pathname==="/api/status")return json(res,200,{ok:true,service:"AUREALIS JARVIS",aiConfigured:!!OPENAI_API_KEY,model:OPENAI_MODEL,devices:[...devices.values()].map(({tokenHash,...d})=>d),pendingCommands:[...commands.values()].filter(c=>c.status==="pending").length});
 if(req.method==="POST"&&u.pathname==="/api/chat"){
  try{
   const b=await body(req),prompt=String(b.message||"").slice(0,6000);
   if(!prompt.trim())return json(res,400,{error:"Nachricht fehlt"});
   if(!OPENAI_API_KEY)return json(res,503,{error:"OPENAI_API_KEY fehlt in Render Environment. Bitte dort den API-Schlüssel setzen."});
   const id=String(b.conversationId||"").slice(0,100)||crypto.randomUUID();
   const history=conversations.get(id)||[];
   const input=[...history,{role:"user",content:prompt}].slice(-24);
   const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"authorization":"Bearer "+OPENAI_API_KEY,"content-type":"application/json"},body:JSON.stringify({model:OPENAI_MODEL,instructions:systemPrompt,input})});
   const data=await r.json();
   if(!r.ok)return json(res,502,{error:data.error?.message||"KI-Anfrage fehlgeschlagen"});
   const reply=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\n");
   if(!reply)return json(res,502,{error:"Das KI-Modell hat keine Textantwort geliefert."});
   conversations.set(id,[...input,{role:"assistant",content:reply}].slice(-24));
   return json(res,200,{reply,mode:"openai",conversationId:id,model:OPENAI_MODEL});
  }catch(e){return json(res,400,{error:e.message});}
 }
 if(req.method==="POST"&&u.pathname==="/api/pairing"){
  if(!auth(req))return json(res,401,{error:"Admin-Freigabe erforderlich. ADMIN_TOKEN in Render setzen."});
  const b=await body(req),code=String(Math.floor(100000+Math.random()*900000));pairings.set(code,{name:String(b.name||"Neues Gerät").slice(0,80),platform:String(b.platform||"unknown").slice(0,40),expires:Date.now()+5*60*1000});return json(res,200,{code,expiresInSeconds:300});
 }
 if(req.method==="POST"&&u.pathname==="/api/devices/enroll"){
  const b=await body(req),p=pairings.get(String(b.code||""));if(!p||p.expires<Date.now())return json(res,401,{error:"Pairing-Code ungültig oder abgelaufen"});pairings.delete(String(b.code));const id=crypto.randomUUID(),token=crypto.randomBytes(32).toString("hex");const d={id,name:p.name,platform:p.platform,status:"online",lastSeen:new Date().toISOString(),tokenHash:crypto.createHash("sha256").update(token).digest("hex")};devices.set(id,d);log("device.enrolled",{id,name:d.name,platform:d.platform});return json(res,201,{deviceId:id,token});
 }
 const deviceMatch=u.pathname.match(/^\/api\/devices\/([^/]+)\/(heartbeat|commands|results)$/);
 if(deviceMatch){const d=devices.get(deviceMatch[1]);const token=(req.headers.authorization||"").replace(/^Bearer /,"");if(!d||!token||crypto.createHash("sha256").update(token).digest("hex")!==d.tokenHash)return json(res,401,{error:"Geräteauthentifizierung fehlgeschlagen"});if(deviceMatch[2]==="heartbeat"&&req.method==="POST"){d.lastSeen=new Date().toISOString();d.status="online";return json(res,200,{ok:true});}if(deviceMatch[2]==="commands"&&req.method==="GET")return json(res,200,{commands:[...commands.values()].filter(c=>c.deviceId===d.id&&c.status==="approved")});if(deviceMatch[2]==="results"&&req.method==="POST"){const b=await body(req),c=commands.get(String(b.commandId));if(!c||c.deviceId!==d.id)return json(res,404,{error:"Befehl nicht gefunden"});c.status="completed";c.result=String(b.result||"").slice(0,1000);c.completedAt=new Date().toISOString();log("command.completed",{commandId:c.id});return json(res,200,{ok:true});}}
 if(req.method==="GET"&&u.pathname==="/api/admin/overview"){if(!auth(req))return json(res,401,{error:"Unauthorized"});return json(res,200,{devices:[...devices.values()].map(({tokenHash,...d})=>d),commands:[...commands.values()],audit:audit.slice(0,50)});}
 if(req.method==="POST"&&u.pathname==="/api/admin/commands"){if(!auth(req))return json(res,401,{error:"Unauthorized"});const b=await body(req),allowed=["get_status","lock_screen","open_url","show_notification"];if(!allowed.includes(b.action))return json(res,400,{error:"Aktion nicht erlaubt"});if(!devices.has(b.deviceId))return json(res,404,{error:"Gerät nicht gefunden"});const c={id:crypto.randomUUID(),deviceId:b.deviceId,action:b.action,args:b.args||{},status:"pending",createdAt:new Date().toISOString()};commands.set(c.id,c);log("command.awaiting_approval",{commandId:c.id,action:c.action});return json(res,201,{command:c,requiresApproval:true});}
 const approve=u.pathname.match(/^\/api\/admin\/commands\/([^/]+)\/(approve|reject)$/);if(req.method==="POST"&&approve){if(!auth(req))return json(res,401,{error:"Unauthorized"});const c=commands.get(approve[1]);if(!c||c.status!=="pending")return json(res,404,{error:"Ausstehender Befehl nicht gefunden"});c.status=approve[2]==="approve"?"approved":"rejected";c.reviewedAt=new Date().toISOString();log("command."+c.status,{commandId:c.id});return json(res,200,{command:c});}
 if(req.method==="POST"&&u.pathname.startsWith("/api/admin/devices/")&&u.pathname.endsWith("/revoke")){if(!auth(req))return json(res,401,{error:"Unauthorized"});const id=u.pathname.split("/")[4],d=devices.get(id);if(!d)return json(res,404,{error:"Gerät nicht gefunden"});devices.delete(id);log("device.revoked",{id});return json(res,200,{ok:true});}
 if(req.method==="GET"){const rel=u.pathname==="/"?"index.html":u.pathname.replace(/^\//,"");const file=path.resolve(__dirname,"public",rel);if(!file.startsWith(path.resolve(__dirname,"public")+path.sep))return json(res,403,{error:"Forbidden"});fs.readFile(file,(err,data)=>{if(err)return json(res,404,{error:"Not found"});res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"});res.end(data);});return;}
 return json(res,404,{error:"Not found"});
});
server.listen(PORT,"0.0.0.0",()=>console.log("AUREALIS listening on "+PORT));
