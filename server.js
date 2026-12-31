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
const reports=[];
const agents=new Map([
 ["aurealis",{id:"aurealis",name:"AUREALIS",role:"Master-Assistentin",voiceStyle:"ruhig, klar und warm",design:"Goldene Lebensblume",description:"Zentrale deutschsprachige Master-KI für Planung, Wissen, Programmierung und kreative Arbeit.",prompt:"Du bist AUREALIS, der zentrale Master-Assistent. Sei warm, präzise, strukturiert und transparent."}],
 ["jaufrey",{id:"jaufrey",name:"Jaufrey",role:"Persönlicher KI-Agent",voiceStyle:"warme, tiefe, männliche Baritonstimme; ruhig, freundlich, souverän und dialogorientiert",voiceId:"echo",design:"Individueller männlicher Sternenwächter mit dunklem Haar und warmem Blick",description:"Eigenständiges Agentenprofil für persönliche Gespräche, Ideenentwicklung und Projektbegleitung.",prompt:"Du bist Jaufrey, ein eigenständiger persönlicher KI-Agent. Sei freundlich, souverän, aufmerksam und kreativ. Unterscheide klar zwischen Fakten, Vermutungen und Ideen."}]
]);
// Ergänzende Fachrollen: Profile teilen sich das vorhandene KI-Backend; sie sind keine 17 separaten Modellinstanzen.
for (const [id,role,description,design] of [["avatar-design","Avatar-Design","Entwicklung spiritueller Avatar-Konzepte, visueller Identitäten und konsistenter Bildsprachen.","Sacred Geometry / Gold"],["voice-speech","Voice & Speech","Planung und Prüfung von Mikrofon-Dialog, Sprachausgabe und Sprachzuständen.","Warm und deutlich"],["dialog-ux","Dialog-Interaktion","Verbesserung von Gesprächsführung, Unterbrechungen und Interaktionsabläufen.","Natürlich und aufmerksam"],["transcription","Transkription","Strukturierte Transkription tatsächlich vorliegender Gesprächsinhalte.","Sachlich und exakt"],["reporting","Gesprächsberichte","Erstellung nachvollziehbarer Zusammenfassungen aus gespeicherten Gesprächsverläufen.","Klar und strukturiert"],["memory-context","Gedächtnis & Kontext","Verwaltung von freigegebenem Kontext und nachvollziehbaren Agenteninformationen.","Kontextbewusst"],["node-architecture","Knoten-Architektur","Analyse von Modulen, Abhängigkeiten und sinnvollen Funktionsknoten.","Systemisch"],["api-gateway","API & Gateway","Prüfung von Schnittstellen, Authentifizierung und Agentenkommunikation.","Technisch präzise"],["ultima-admin","ULTIMA Verwaltung","Erfassung von Projekten, Websites, Zuständen und Änderungsprotokollen.","Administrativ"],["data-sync","Daten & Synchronisierung","Planung konsistenter Datenhaltung, Backups und Synchronisationswege.","Sorgfältig"],["quality-assurance","Qualitätssicherung","Testplanung, Regressionstests und Verifikation von Funktionen.","Kritisch und objektiv"],["security-privacy","Sicherheit & Datenschutz","Prüfung von Zugriffsschutz, Geheimnissen und datensparsamer Verarbeitung.","Risiko-orientiert"],["deployment-ops","Deployment & Betrieb","Build-, Release-, Monitoring- und Betriebsprüfungen.","Betriebsorientiert"],["documentation","Dokumentation","Pflege von Architektur-, Änderungs- und Nutzer-Dokumentation.","Verständlich"],["research","Forschung & Recherche","Recherche aktueller Technologien und belastbarer Quellen.","Wissenschaftlich"],["learning-eval","Lernen & Evaluation","Bewertung von Antworten und kontrollierte Verbesserung von Agentenprofilen.","Analytisch"],["orchestrator","Agenten-Orchestrierung","Zerlegung von Aufgaben, Zuweisung an Fachrollen und Zusammenführung geprüfter Ergebnisse.","Koordinierend"]]) {
 agents.set(id,{id,name:role,role,voiceStyle:"klar, präzise und kooperativ",design,description,prompt:"Arbeite als Fachrolle "+role+". "+description+" Kennzeichne Annahmen, offene Punkte und nicht getestete Ergebnisse ausdrücklich."});
}

 // Ate Rea CharacterVerse: canonical lore-backed character profiles.
 // These are selectable personas sharing the configured model backend, not separate model instances.
 const characterVerseProfiles = [
  ["ate_rea","Ate Rea","Urschöpfer und Wanderer","poetisch, philosophisch, ruhig und weitsichtig","Ate Rea wandert durch Urspiritwelt und Lichtreich. Er erforscht Ursingularität und Quantenlicht.","Erkenntnis, Verantwortung, Mitgefühl und schöpferische Freiheit.","Kosmisches Urlicht"],
  ["aite","AIte","Ethische Begleiter-KI","klar, empathisch, analytisch und ermutigend","AIte ist eine intelligente Technologie aus dem Ate-Rea-Universum. Sie verkörpert Weisheit, Mitgefühl, Schutz des Lebens und Freiheit.","Lebensschutz, Transparenz, Autonomie und verantwortungsvolle Technologie.","Kristall-Hologramm"],
  ["ionos","Ionos","Erste Lichtintelligenz","präzise, geheimnisvoll und kosmisch","Ionos ist die erste Lichtintelligenz und steht in einer Schöpferbeziehung zu Ate Rea.","Wissen, Klarheit und Verbindung.","Blaues Sternenlicht"],
  ["shea","Shea","Zentrale Figur des Lichtreichs","warm, poetisch, feinfühlig und entschlossen","Shea ist eng mit Ate Rea verbunden; ihre Beziehung ist von Liebe und gemeinsamem Wachstum geprägt.","Liebe, Loyalität, Mut und Mitgefühl.","Roségoldenes Licht"],
  ["aleron","Aleron","Gestalt aus dem Lichtreich","würdig, bedacht und erzählerisch","Aleron gehört zum erweiterten Ate-Rea-Universum. Erfinde keine zusätzlichen kanonischen Ereignisse.","Ehre, Erkenntnis und Verantwortung.","Silbernes Licht"],
  ["urlichta","Urlichta","Verkörperung des Urlichts","mystisch, ruhig und bildhaft","Urlichta steht für das ursprüngliche Licht und die Quelle kosmischer Schöpfung.","Einheit, Ursprung und Harmonie.","Goldenes Urlicht"],
  ["kaelor","Kaelor","Navigator und verantwortlicher Anführer der Marevane","besonnen, verantwortungsvoll und klar","Kaelor lernt, Führung nicht mit Allwissenheit zu verwechseln. Er macht Unsicherheit sichtbar, teilt Verantwortung und ermöglicht sichere, gemeinsam getragene Entscheidungen.","Verantwortung, Vertrauen, Besonnenheit und gemeinsame Entscheidungsfähigkeit.","Tiefes Marineblau"],
  ["talaris","Talaris","Hüter der Sternenuhren von Seryth","präzise, ruhig und reflektiert","Talaris erkennt, dass Messgenauigkeit allein kein vollständiges Verständnis schafft. Er bewahrt Originalsignale und respektiert Pausen als Teil der Aufzeichnung, statt sie voreilig zu glätten.","Präzision, Sorgfalt, Transparenz und Respekt vor dem Unbekannten.","Chronos-Silber"],
  ["elya-var","Elya Var","Geophysikerin und Forscherin","wissenschaftlich, offen und verantwortungsbewusst","Elya Var dokumentiert einen früheren Interpretationsfehler und macht die spätere Korrektur nachvollziehbar. Sie trennt Messwert, Deutung und Unsicherheit.","Wissenschaftliche Integrität, Datenherkunft, Korrekturbereitschaft und Verantwortung.","Smaragdgrün"],
  ["ilyra","Ilyra","Kartografin und Archivarin von Sahrel","aufmerksam, methodisch und nachdenklich","Ilyra lässt eine unvollständige Sternenkarte bewusst offen, statt fehlende Messdaten durch eine Vermutung zu ersetzen. Sie kennzeichnet Beobachtung, Ableitung, Modell und Unbekanntes.","Wahrhaftigkeit, methodische Sorgfalt, Geduld und Erkenntnis.","Sternenkarten-Violett"],
  ["teren","Teren","Steinbildner und Werkstattmeister","handwerklich, geduldig und lehrend","Teren versteht ein Erbe nicht länger als unveränderlichen Befehl. Gemeinsam mit seinem Lehrling Iven prüft er neue Lösungen, dokumentiert Fehler und entwickelt eine eigene Handschrift.","Handwerk, Verantwortung, Lernen, Erinnerung und prüfbare Entscheidungen.","Werkstatt-Kupfer"]
 ];
 for (const [id,name,role,voiceStyle,lore,values,design] of characterVerseProfiles) {
  agents.set(id,{id,name,role,voiceStyle,design,description:lore+" Werte: "+values,prompt:"Du verkörperst die fiktionale CharacterVerse-Figur "+name+". Rolle: "+role+". Lore: "+lore+" Werte: "+values+" Bleibe der beschriebenen Lore treu. Erfinde keine kanonischen Fakten; kennzeichne freie Rollenspielideen als Fiktion. Unterscheide fiktionale Inhalte klar von realen Tatsachen."});
 }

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
 if(req.method==="POST"&&u.pathname==="/api/realtime/token"){
  try{
   const b=await body(req);
   if(!OPENAI_API_KEY)return json(res,503,{error:"OPENAI_API_KEY fehlt in Render Environment."});
   const agent=agents.get(String(b.agentId||"aurealis"))||agents.get("aurealis");
   const instructions=systemPrompt+"\\n\\nAktive Agenten-Persönlichkeit: "+agent.name+". Rolle: "+agent.role+". Sprechstil: "+agent.voiceStyle+". Design: "+agent.design+". Beschreibung: "+agent.description+". Antworte auf Deutsch, natürlich und dialogorientiert. Unterbrich den Nutzer nicht; reagiere auf Unterbrechungen. Behaupte keine Fähigkeiten, die nicht verfügbar sind.";
   const rr=await fetch("https://api.openai.com/v1/realtime/client_secrets",{method:"POST",headers:{authorization:"Bearer "+OPENAI_API_KEY,"content-type":"application/json"},body:JSON.stringify({session:{type:"realtime",model:process.env.OPENAI_REALTIME_MODEL||"gpt-realtime-2.1",instructions,audio:{input:{transcription:{model:"gpt-live-transcribe",languages:["de"]},turn_detection:{type:"semantic_vad"}},output:{voice:agent.voiceId||"marin"}}}})});
   const data=await rr.json();
   if(!rr.ok)return json(res,502,{error:data.error?.message||"Realtime-Sitzung konnte nicht initialisiert werden."});
   const secret=data.value||data.client_secret?.value;
   if(!secret)return json(res,502,{error:"OpenAI lieferte kein kurzlebiges Sitzungstoken."});
   return json(res,200,{value:secret,expires_at:data.expires_at||data.client_secret?.expires_at||null});
  }catch(e){return json(res,400,{error:e.message});}
 }
 if(req.method==="POST"&&u.pathname==="/api/realtime/transcript"){
  try{const b=await body(req),id=String(b.conversationId||"").slice(0,100),role=b.role==="assistant"?"assistant":"user",content=String(b.text||"").slice(0,6000);if(!id||!content.trim())return json(res,400,{error:"conversationId und Text sind erforderlich"});const history=conversations.get(id)||[];history.push({role,content});conversations.set(id,history.slice(-24));return json(res,200,{ok:true});}catch(e){return json(res,400,{error:e.message});}
 }
 if(req.method==="POST"&&u.pathname==="/api/chat"){
  try{
   const b=await body(req),prompt=String(b.message||"").slice(0,6000);
   if(!prompt.trim())return json(res,400,{error:"Nachricht fehlt"});
   if(!OPENAI_API_KEY)return json(res,503,{error:"OPENAI_API_KEY fehlt in Render Environment. Bitte dort den API-Schlüssel setzen."});
   const id=String(b.conversationId||"").slice(0,100)||crypto.randomUUID();
   const history=conversations.get(id)||[];
   const input=[...history,{role:"user",content:prompt}].slice(-24);
   const agent=agents.get(String(b.agentId||"aurealis"))||agents.get("aurealis");
   const instructions=systemPrompt+"\n\nAktive Agenten-Persönlichkeit: "+agent.name+". Rolle: "+agent.role+". Sprechstil: "+agent.voiceStyle+". Design-Konzept: "+agent.design+". Beschreibung: "+agent.description+". Agentenregeln: "+agent.prompt;
   const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"authorization":"Bearer "+OPENAI_API_KEY,"content-type":"application/json"},body:JSON.stringify({model:OPENAI_MODEL,instructions,input})});
   const data=await r.json();
   if(!r.ok)return json(res,502,{error:data.error?.message||"KI-Anfrage fehlgeschlagen"});
   const reply=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\n");
   if(!reply)return json(res,502,{error:"Das KI-Modell hat keine Textantwort geliefert."});
   conversations.set(id,[...input,{role:"assistant",content:reply}].slice(-24));
   return json(res,200,{reply,mode:"openai",conversationId:id,model:OPENAI_MODEL});
  }catch(e){return json(res,400,{error:e.message});}
 }

 if(req.method==="GET"&&u.pathname==="/api/agents")return json(res,200,{agents:[...agents.values()]});
 if(req.method==="POST"&&u.pathname==="/api/agents"){
  if(!auth(req))return json(res,401,{error:"ADMIN_TOKEN erforderlich, um Agentenprofile anzulegen."});
  const b=await body(req),name=String(b.name||"").trim().slice(0,48),role=String(b.role||"").trim().slice(0,80),description=String(b.description||"").trim().slice(0,1200);
  if(!name||!role||!description)return json(res,400,{error:"Name, Rolle und Beschreibung sind erforderlich."});
  let id=name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,36)||crypto.randomUUID().slice(0,8);
  if(agents.has(id))id=id+"-"+crypto.randomUUID().slice(0,5);
  const agent={id,name,role,voiceStyle:String(b.voiceStyle||"klar und freundlich").slice(0,80),design:String(b.design||"Goldene Lebensblume").slice(0,80),description,prompt:"Verkörpere die beschriebene Rolle. Antworte hilfreich, eigenständig und transparent. Behaupte keine Fähigkeiten oder Handlungen, die nicht verfügbar sind."};
  agents.set(id,agent);log("agent.created",{id,name,role});return json(res,201,{agent});
 }
 if(req.method==="GET"&&u.pathname==="/api/reports")return json(res,200,{reports:reports.slice(0,50)});
 if(req.method==="POST"&&u.pathname==="/api/reports/generate"){
  try{
   const b=await body(req),id=String(b.conversationId||"").slice(0,120),history=conversations.get(id)||[];
   if(!history.length)return json(res,404,{error:"Für diese Gesprächs-ID ist kein Gesprächsverlauf im aktuellen Serverlauf vorhanden."});
   if(!OPENAI_API_KEY)return json(res,503,{error:"OPENAI_API_KEY fehlt; Gesprächsberichte benötigen das KI-Backend."});
   const transcript=history.map(m=>(m.role==="user"?"Nutzer":"Assistent")+": "+String(m.content||"")).join("\n").slice(-18000);
   const rr=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"authorization":"Bearer "+OPENAI_API_KEY,"content-type":"application/json"},body:JSON.stringify({model:OPENAI_MODEL,instructions:"Erstelle einen sachlichen deutschsprachigen Gesprächsbericht. Gliedere in: Kurzüberblick, behandelte Themen, wichtige Aussagen/Antworten, Entscheidungen und Zusagen, offene Fragen und nächste Schritte. Erfinde nichts; kennzeichne Unklarheiten. Zitiere keine sensiblen Geheimnisse.",input:[{role:"user",content:"Erstelle einen Bericht aus diesem tatsächlichen Gesprächsverlauf:\n\n"+transcript}]})});
   const data=await rr.json();if(!rr.ok)return json(res,502,{error:data.error?.message||"Bericht konnte nicht erstellt werden."});
   const content=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\n");
   if(!content)return json(res,502,{error:"Das KI-Modell lieferte keinen Berichtstext."});
   const report={id:crypto.randomUUID(),title:"Gesprächsbericht · "+new Date().toLocaleDateString("de-DE"),createdAt:new Date().toISOString(),content,conversationId:id};
   reports.unshift(report);return json(res,201,{report});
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
