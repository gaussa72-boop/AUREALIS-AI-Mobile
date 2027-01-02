const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const addMessage=(text,who)=>{const box=$("#messages");if(!box)return;const d=document.createElement("div");d.className="bubble "+who;d.textContent=text;box.append(d);box.scrollTop=box.scrollHeight;};
let recognition=null,activeMic=null,conversationId=localStorage.getItem("aurealisConversationId")||crypto.randomUUID(),selectedAgentId="aurealis",agentCache=[];
localStorage.setItem("aurealisConversationId",conversationId);
function setAvatarMode(mode){const screen=$("#avatarScreen");if(!screen)return;screen.dataset.mode=mode;const labels={idle:"● STANDBY",listening:"● ICH HÖRE ZU",thinking:"● ICH DENKE",speaking:"● ICH SPRECHE"};const state=$("#avatarState");if(state)state.textContent=labels[mode]||labels.idle;$$(".avatarMode").forEach(b=>b.classList.toggle("active",b.dataset.avatarMode===mode));}
function setAgent(agent){$("#personaAvatarVisual")?.setAttribute("hidden","");const screen=$("#avatarScreen");if(screen)screen.dataset.agent=agent;$("#humanAgent")?.classList.toggle("active",agent==="human");$("#particleAgent")?.classList.toggle("active",agent==="particles");$$(".agentChoice").forEach(b=>b.classList.toggle("active",b.dataset.agent===agent));}
function showTab(tab){const target=$("#"+tab);if(!target)return;$$("nav button").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));$$(".page").forEach(p=>p.classList.toggle("active",p.id===tab));if(tab==="avatar")setAvatarMode($("#avatarScreen")?.dataset.mode||"idle");if(tab==="personalities")loadAgents();if(tab==="reports")loadReports();}
$$("nav button").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
$$(".avatarMode").forEach(b=>b.addEventListener("click",()=>setAvatarMode(b.dataset.avatarMode)));
$$(".agentChoice").forEach(b=>b.addEventListener("click",()=>setAgent(b.dataset.agent)));
async function api(url,opts={}){const token=$("#adminToken")?.value||"";const headers={"content-type":"application/json",...(opts.headers||{})};if(token)headers.authorization="Bearer "+token;const r=await fetch(url,{...opts,headers});let data={};try{data=await r.json();}catch{}if(!r.ok)throw Error(data.error||"API-Fehler "+r.status);return data;}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function speak(text){if(!("speechSynthesis"in window)){setAvatarMode("idle");return;}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="de-DE";u.rate=selectedAgentId==="jaufrey"?.94:1;u.pitch=selectedAgentId==="jaufrey"?.78:1;const voices=speechSynthesis.getVoices();if(selectedAgentId==="jaufrey"){u.voice=voices.find(v=>/de.*(male|markus|conrad|henrik|ralf|stefan|daniel)|\b(male|markus|conrad|henrik|ralf|stefan|daniel)\b/i.test(v.name+" "+v.lang))||voices.find(v=>v.lang.toLowerCase().startsWith("de"))||null;}u.onstart=()=>setAvatarMode("speaking");u.onend=()=>setAvatarMode("idle");u.onerror=()=>setAvatarMode("idle");speechSynthesis.speak(u);}
async function sendToAurealis(message,source="avatar"){const text=message.trim();if(!text)return;const transcript=source==="avatar"?$("#avatarTranscript"):null;if(transcript)transcript.textContent="Du: "+text;addMessage(text,"user");setAvatarMode("thinking");try{const r=await api("/api/chat",{method:"POST",body:JSON.stringify({message:text,conversationId,agentId:selectedAgentId})});const reply=r.reply||"Ich habe keine Textantwort erhalten.";addMessage(reply,"ai");if(transcript)transcript.textContent="AUREALIS: "+reply;speak(reply);}catch(e){const msg="Verbindungsfehler: "+e.message;addMessage(msg,"ai");if(transcript)transcript.textContent=msg;setAvatarMode("idle");}}
function startMic(targetInput,transcriptTarget){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){const msg="Dieser Browser unterstützt keine Web-Spracherkennung. Bitte Chrome verwenden und Mikrofonzugriff erlauben.";if(transcriptTarget)transcriptTarget.textContent=msg;addMessage(msg,"ai");return;}if(recognition){try{recognition.stop();}catch{}recognition=null;}recognition=new SR();activeMic=targetInput;recognition.lang="de-DE";recognition.continuous=false;recognition.interimResults=true;recognition.onstart=()=>{setAvatarMode("listening");if(transcriptTarget)transcriptTarget.textContent="Ich höre zu …";};recognition.onresult=e=>{let interim="",finalText="";for(let i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal)finalText+=e.results[i][0].transcript;else interim+=e.results[i][0].transcript;}if(targetInput)targetInput.value=finalText||interim;if(transcriptTarget)transcriptTarget.textContent=finalText?"Erkannt: "+finalText:"Ich höre: "+interim;if(finalText.trim()){recognition.stop();sendToAurealis(finalText,"avatar");}};recognition.onerror=e=>{setAvatarMode("idle");if(transcriptTarget)transcriptTarget.textContent="Mikrofonfehler: "+e.error;};recognition.onend=()=>{if($("#avatarScreen")?.dataset.mode==="listening")setAvatarMode("idle");};try{recognition.start();}catch(e){setAvatarMode("idle");if(transcriptTarget)transcriptTarget.textContent="Mikrofon konnte nicht gestartet werden."}}
$("#avatarMic")?.addEventListener("click",()=>startMic($("#avatarMessage"),$("#avatarTranscript")));
$("#avatarChatForm")?.addEventListener("submit",e=>{e.preventDefault();const field=$("#avatarMessage");const value=field.value;field.value="";sendToAurealis(value,"avatar");});
$("#chatForm")?.addEventListener("submit",e=>{e.preventDefault();const field=$("#message"),msg=field?.value.trim();if(!msg)return;field.value="";sendToAurealis(msg,"chat");});
$("#mic")?.addEventListener("click",()=>startMic($("#message"),null));
$("#avatarTest")?.addEventListener("click",()=>speak("Guten Abend. Ich bin AUREALIS. Ich bin bereit, dir zu helfen."));
$("#avatarStop")?.addEventListener("click",()=>{if("speechSynthesis"in window)speechSynthesis.cancel();if(recognition)try{recognition.stop();}catch{}setAvatarMode("idle");});
async function refresh(){try{const s=await api("/api/status");const st=$("#statusText");if(st)st.textContent=s.aiConfigured?"KI verbunden · "+s.model:"Backend online · KI-Schlüssel fehlt";const as=$("#apiState");if(as)as.textContent="BACKEND ONLINE";const list=$("#deviceList");if(list)list.innerHTML=(s.devices||[]).map(d=>'<div class="device"><b>▣ '+esc(d.name)+'</b><small>'+esc(d.platform)+' · '+esc(d.status)+'</small><small>Zuletzt: '+esc(d.lastSeen)+'</small></div>').join("")||'<div class="panel">Noch keine Geräte gekoppelt.</div>';}catch(e){if($("#statusText"))$("#statusText").textContent="Backend nicht erreichbar";if($("#apiState"))$("#apiState").textContent="OFFLINE";}}
$("#makeCode")?.addEventListener("click",async()=>{try{const r=await api("/api/pairing",{method:"POST",body:JSON.stringify({name:$("#deviceName").value,platform:$("#platform").value})});$("#pairCode").textContent=r.code;addMessage("Pairing-Code erzeugt. Er ist fünf Minuten gültig und nur für dein Gerät bestimmt.","ai");}catch(e){$("#pairCode").textContent=e.message;}});
$("#refreshAdmin")?.addEventListener("click",async()=>{try{const r=await api("/api/admin/overview");const pending=(r.commands||[]).filter(c=>c.status==="pending");$("#commandList").innerHTML=pending.map(c=>'<div class="command"><span>'+esc(c.action)+' · '+esc(c.deviceId)+'</span><span><button class="approve" data-id="'+esc(c.id)+'" data-action="approve">Freigeben</button> <button class="reject" data-id="'+esc(c.id)+'" data-action="reject">Ablehnen</button></span></div>').join("")||"Keine offenen Freigaben.";$("[data-action]").forEach(b=>b.addEventListener("click",async()=>{try{await api("/api/admin/commands/"+b.dataset.id+"/"+b.dataset.action,{method:"POST",body:"{}"});$("#refreshAdmin").click();}catch(e){alert(e.message);}}));}catch(e){$("#commandList").textContent=e.message;}});

function renderAvatarPicker(){
 const picker=$("#avatarAgentPicker");if(!picker)return;
 picker.innerHTML=agentCache.filter(a=>["aurealis","jaufrey","ate_rea","aite","ionos","shea","aleron","urlichta","kaelor","talaris","elya-var","ilyra","teren"].includes(a.id)).map(a=>'<button type="button" class="avatarPick '+(a.id===selectedAgentId?"active":"")+'" data-avatar-id="'+esc(a.id)+'" style="--agent-color:'+avatarColor(a.id)+'"><span class="avatarPickOrb">'+esc(avatarGlyph(a.id))+'</span><b>'+esc(a.name)+'</b><small>'+esc(a.role)+'</small></button>').join("");
 picker.querySelectorAll("[data-avatar-id]").forEach(b=>b.addEventListener("click",()=>selectAgent(b.dataset.avatarId)));
}
async function loadAgents(){
 try{
  const r=await api("/api/agents");agentCache=r.agents||[];
  const sel=$("#avatarAgentSelect");if(sel){sel.innerHTML=agentCache.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+' · '+esc(a.role)+'</option>').join("");sel.value=selectedAgentId;}
  const list=$("#agentCards");if(list)list.innerHTML=agentCache.map(a=>'<button class="agentCard '+(a.id===selectedAgentId?'selected':'')+'" data-agent-id="'+esc(a.id)+'"><span class="agentPortrait" style="--agent-color:'+avatarColor(a.id)+'"><b>'+esc(avatarGlyph(a.id))+'</b></span><b>'+esc(a.name)+'</b><small>'+esc(a.role)+' · '+esc(a.voiceStyle)+'</small><span>'+esc(a.design||"Spirituelles Avatar-Design")+'</span></button>').join("");
  renderAvatarPicker();
  const detail=agentCache.find(a=>a.id===selectedAgentId);if($("#activeAgentName"))$("#activeAgentName").textContent=detail?detail.name:"AUREALIS";
  if($("#activeAgentDescription"))$("#activeAgentDescription").textContent=detail?detail.description||detail.prompt:"";
  renderPersonaAvatar(detail);
  $("#agentCards [data-agent-id]").forEach(b=>b.addEventListener("click",()=>selectAgent(b.dataset.agentId)));
 }catch(e){if($("#agentCards"))$("#agentCards").textContent="Agenten konnten nicht geladen werden: "+e.message;}
}
function avatarColor(id){return {"aurealis":"#ffad36","jaufrey":"#79baff","ate_rea":"#f4d36a","aite":"#9ce9e1","ionos":"#7daaff","shea":"#f2a0c8","aleron":"#cbd5e1","urlichta":"#f5d36a","kaelor":"#4f8fc9","talaris":"#b6c4d5","elya-var":"#4eaf83","ilyra":"#a78bfa","teren":"#c87945"}[id]||"#d9a441";}
function avatarGlyph(id){return {"aurealis":"✧","jaufrey":"◈","ate_rea":"☼","aite":"◇","ionos":"✦","shea":"❀","aleron":"⬡","urlichta":"☀","kaelor":"⚓","talaris":"◷","elya-var":"⌁","ilyra":"✧","teren":"⚒"}[id]||"✧";}
function renderPersonaAvatar(agent){
 const portrait=$("#avatarPortrait"),visual=$("#personaAvatarVisual"),face=$("#jaufreyFace");
 if(!portrait)return;
 const id=agent?.id||"aurealis";
 if(id==="aurealis"){if(visual)visual.hidden=true;if(face)face.hidden=true;$("#humanAgent")?.classList.add("active");$("#particleAgent")?.classList.remove("active");$("#avatarScreen").dataset.persona="aurealis";return;}
 $("#humanAgent")?.classList.remove("active");$("#particleAgent")?.classList.remove("active");
 if(face)face.hidden=id!=="jaufrey";
 let layer=visual;
 if(!layer){layer=document.createElement("div");layer.id="personaAvatarVisual";layer.className="personaAvatarVisual";portrait.append(layer);}
 const color=avatarColor(id);
 layer.style.setProperty("--agent-color",color);
 layer.dataset.persona=id;
 if(id==="jaufrey"){
   layer.hidden=true;
 }else{
   layer.innerHTML='<div class="personaHoloFrame"><div class="personaOrbit"></div><svg class="personaHoloFigure" viewBox="0 0 360 440" role="img" aria-label="'+esc(agent?.name||"CharacterVerse Avatar")+' Hologramm"><defs><linearGradient id="personaBody" x1="0" x2="1" y1="0" y2="1"><stop stop-color="'+color+'" stop-opacity=".92"/><stop offset="1" stop-color="#101a2b" stop-opacity=".35"/></linearGradient><filter id="personaGlow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#personaGlow)" stroke="'+color+'" stroke-width="2" fill="url(#personaBody)"><path d="M180 48 C130 48 110 86 116 137 C120 174 145 194 180 198 C215 194 240 174 244 137 C250 86 230 48 180 48Z"/><path d="M116 214 Q180 185 244 214 L286 405 Q180 432 74 405Z"/><path d="M122 235 L62 365 M238 235 L298 365" fill="none" stroke-width="15" stroke-linecap="round"/><path d="M142 130 Q180 145 218 130" fill="none" stroke-width="3"/><path d="M151 164 Q180 178 209 164" fill="none" stroke-width="3"/></g><path d="M180 20V420 M30 220H330" stroke="'+color+'" opacity=".22" stroke-dasharray="4 10"/></svg><div class="personaGlyph">'+esc(avatarGlyph(id))+'</div></div><strong>'+esc(agent?.name||"Avatar")+'</strong><small>'+esc(agent?.role||"CharacterVerse Persönlichkeit")+'</small>';
   layer.hidden=false;
 }
 $("#avatarScreen").dataset.persona=id;
 const caption=$("#avatarScreen .avatarCaption");if(caption){caption.querySelector("strong").textContent=agent?.name||"AUREALIS";caption.querySelector("span").textContent=agent?.role||"Dein digitaler Begleiter";}
}

function selectAgent(id){selectedAgentId=id;const a=agentCache.find(x=>x.id===id);if($("#avatarAgentSelect"))$("#avatarAgentSelect").value=id;if($("#activeAgentName"))$("#activeAgentName").textContent=a?.name||"AUREALIS";if($("#activeAgentDescription"))$("#activeAgentDescription").textContent=a?.description||a?.prompt||"";renderPersonaAvatar(a);renderAvatarPicker();loadAgents();}
$("#avatarAgentSelect")?.addEventListener("change",e=>selectAgent(e.target.value));
$("#createAgentForm")?.addEventListener("submit",async e=>{e.preventDefault();const data={name:$("#newAgentName").value,role:$("#newAgentRole").value,voiceStyle:$("#newAgentVoice").value,design:$("#newAgentDesign").value,description:$("#newAgentDescription").value};try{const r=await api("/api/agents",{method:"POST",body:JSON.stringify(data)});$("#agentCreateStatus").textContent="Persönlichkeit angelegt: "+r.agent.name;$("#createAgentForm").reset();await loadAgents();selectAgent(r.agent.id);}catch(err){$("#agentCreateStatus").textContent="Fehler: "+err.message;}});
async function loadReports(){try{const r=await api("/api/reports");const list=$("#reportList");if(list)list.innerHTML=(r.reports||[]).map(x=>'<article class="reportCard"><b>'+esc(x.title)+'</b><small>'+new Date(x.createdAt).toLocaleString("de-DE")+'</small><p>'+esc(x.content)+'</p></article>').join("")||"Noch keine Gesprächsberichte vorhanden.";}catch(e){if($("#reportList"))$("#reportList").textContent=e.message;}}
$("#generateReport")?.addEventListener("click",async()=>{const out=$("#reportStatus");if(out)out.textContent="Bericht wird aus dem aktuellen Gespräch erstellt …";try{const r=await api("/api/reports/generate",{method:"POST",body:JSON.stringify({conversationId})});if(out)out.textContent="Bericht erstellt: "+r.report.title;await loadReports();}catch(e){if(out)out.textContent="Bericht fehlgeschlagen: "+e.message;}});
$("#refreshReports")?.addEventListener("click",loadReports);


let realtimePc=null,realtimeStream=null,realtimeChannel=null,realtimeAudio=null,realtimeActive=false;
async function startRealtime(){
 const button=$("#realtimeToggle");
 try{
  if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)throw Error("WebRTC oder Mikrofon ist in diesem Browser nicht verfügbar.");
  button.disabled=true;button.textContent="Verbinde …";
  const token=await api("/api/realtime/token",{method:"POST",body:JSON.stringify({agentId:selectedAgentId})});
  realtimeStream=await navigator.mediaDevices.getUserMedia({audio:true});
  realtimePc=new RTCPeerConnection();
  realtimeAudio=new Audio();realtimeAudio.autoplay=true;
  realtimePc.ontrack=e=>{realtimeAudio.srcObject=e.streams[0];};
  realtimeStream.getTracks().forEach(track=>realtimePc.addTrack(track,realtimeStream));
  realtimeChannel=realtimePc.createDataChannel("oai-events");
  realtimeChannel.onmessage=async e=>{
   let ev;try{ev=JSON.parse(e.data);}catch{return;}
   if(ev.type==="input_audio_buffer.speech_started"){setAvatarMode("listening");}
   if(ev.type==="response.created"){setAvatarMode("thinking");}
   if(ev.type==="response.output_audio.delta"||ev.type==="response.output_audio_transcript.delta"){setAvatarMode("speaking");}
   if(ev.type==="response.output_audio_transcript.done"&&ev.transcript){const t=ev.transcript;addMessage(t,"ai");$("#avatarTranscript").textContent="AUREALIS: "+t;await api("/api/realtime/transcript",{method:"POST",body:JSON.stringify({conversationId,role:"assistant",text:t})}).catch(()=>{});}
   if(ev.type==="conversation.item.input_audio_transcription.completed"&&ev.transcript){const t=ev.transcript;$("#avatarTranscript").textContent="Du: "+t;addMessage(t,"user");await api("/api/realtime/transcript",{method:"POST",body:JSON.stringify({conversationId,role:"user",text:t})}).catch(()=>{});}
   if(ev.type==="response.done"){setAvatarMode("idle");}
   if(ev.type==="error"){setAvatarMode("idle");$("#avatarTranscript").textContent="Realtime-Fehler: "+(ev.error?.message||"Unbekannter Fehler");}
  };
  const offer=await realtimePc.createOffer();await realtimePc.setLocalDescription(offer);
  await new Promise((resolve,reject)=>{if(realtimePc.iceGatheringState==="complete")return resolve();const timer=setTimeout(()=>reject(Error("ICE-Verbindung dauerte zu lange.")),12000);realtimePc.addEventListener("icegatheringstatechange",()=>{if(realtimePc.iceGatheringState==="complete"){clearTimeout(timer);resolve();}});});
  const response=await fetch("https://api.openai.com/v1/realtime/calls",{method:"POST",headers:{Authorization:"Bearer "+token.value,"Content-Type":"application/sdp"},body:realtimePc.localDescription.sdp});
  if(!response.ok)throw Error("Realtime-Verbindung abgelehnt ("+response.status+").");
  const answer=await response.text();await realtimePc.setRemoteDescription({type:"answer",sdp:answer});
  realtimeActive=true;button.textContent="Echtzeitgespräch beenden";$("#avatarTranscript").textContent="Verbunden. Du kannst jetzt direkt sprechen.";setAvatarMode("listening");
 }catch(e){stopRealtime();$("#avatarTranscript").textContent="Echtzeit nicht verfügbar: "+e.message;button.textContent="Echtzeitgespräch starten";addMessage("Echtzeitverbindung: "+e.message,"ai");}
 finally{button.disabled=false;}
}
function stopRealtime(){
 if(realtimeChannel)try{realtimeChannel.close();}catch{}if(realtimePc)try{realtimePc.close();}catch{}if(realtimeStream)realtimeStream.getTracks().forEach(t=>t.stop());if(realtimeAudio){realtimeAudio.pause();realtimeAudio.srcObject=null;}
 realtimePc=null;realtimeChannel=null;realtimeStream=null;realtimeAudio=null;realtimeActive=false;
 const b=$("#realtimeToggle");if(b){b.textContent="Echtzeitgespräch starten";b.disabled=false;}setAvatarMode("idle");
}
$("#realtimeToggle")?.addEventListener("click",()=>realtimeActive?stopRealtime():startRealtime());

if(location.hash==="#avatar")showTab("avatar");setAgent("human");setAvatarMode("idle");refresh();loadAgents();loadReports();window.setInterval(refresh,15000);