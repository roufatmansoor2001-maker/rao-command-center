/* RAO Collaborator Office — room-based interface, existing engine preserved. */
(function(){
"use strict";
if(window.__raoCollaboratorOfficeV1)return;window.__raoCollaboratorOfficeV1=true;
const $=id=>document.getElementById(id);
const team=[
{id:"JARVIS",name:"JARVIS",role:"JARVIS",title:"Master Coordinator",desc:"Συντονίζει την ομάδα και εκδίδει την τελική σύνθεση.",color:"#7cecff",skin:"#bd8b72",hair:"#18283d",coat:"#173b56",tag:"MASTER",n:0},
{id:"STRATEGOS",name:"STRATEGOS",role:"STRATEGOS",title:"Strategy & Growth",desc:"Στρατηγική, ανάπτυξη, συνεργασίες και εκτέλεση.",color:"#a99aff",skin:"#d29b79",hair:"#30243d",coat:"#3a315f",tag:"STRATEGY",n:1},
{id:"DEVILS_ADVOCATE",name:"DEVIL’S ADVOCATE",role:"DEVIL’S ADVOCATE",title:"Risk & Counterpoint",desc:"Αντίλογος, παραδοχές και νομικοί κίνδυνοι.",color:"#ff91a4",skin:"#9d6c55",hair:"#171a27",coat:"#492b3c",tag:"CHALLENGER",n:2},
{id:"TAX_EATER",name:"TAX EATER",role:"TAX EATER",title:"Tax & Compliance",desc:"Φορολογία, ΦΠΑ και ασφαλιστικές υποχρεώσεις.",color:"#ffc47d",skin:"#e0ad88",hair:"#4a3027",coat:"#60412c",tag:"COMPLIANCE",n:3},
{id:"MONEY_MANAGER",name:"MONEY MANAGER",role:"MONEY MANAGER",title:"Treasury & Cashflow",desc:"Ρευστότητα, ταμείο, οφειλές και εισπράξεις.",color:"#77e2bb",skin:"#b97d60",hair:"#202a2d",coat:"#204b43",tag:"TREASURY",n:4},
{id:"PROFIT_HUNTER",name:"PROFIT HUNTER",role:"PROFIT HUNTER",title:"Margins & Performance",desc:"Κόστος, προμήθειες, αποδοτικότητα και κέρδος.",color:"#75bdff",skin:"#e0b28f",hair:"#42342c",coat:"#24466b",tag:"PERFORMANCE",n:5},
{id:"SECURITY",name:"SECURITY",role:"SECURITY",title:"Privacy & Control",desc:"Ιδιωτικότητα, πρόσβαση, εγκρίσεις και ασφάλεια.",color:"#e5a6ff",skin:"#c88f73",hair:"#20202f",coat:"#443052",tag:"SECURITY",n:6}
];
const css=[
"#home .hero,#rao-agent-constellation{display:none!important}",
"#rao-office{display:grid;gap:18px}",
"#rao-agent-private-room{margin:14px 0;padding:18px;border:1px solid rgba(112,190,229,.25);border-radius:18px;background:linear-gradient(145deg,#102239,#091725)}#rao-agent-private-room[hidden]{display:none}#rao-agent-private-room textarea{width:100%;min-height:120px}#privateRoomOutput{white-space:pre-wrap;line-height:1.55;margin-top:12px}",
".office-voice-controls{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px}.office-voice-controls #voiceLanguage{max-width:180px}.office-voice-controls .statusline{flex-basis:100%;font-size:11px}",
".office-top{display:flex;justify-content:space-between;align-items:center;gap:12px}",
".office-kicker{font-size:10px;letter-spacing:.2em;color:#82dff5;font-weight:800}",
".office-sub{color:#9db1c7;font-size:13px;margin-top:4px}",
".office-scene{position:relative;overflow:hidden;border:1px solid rgba(112,190,229,.23);border-radius:24px;padding:clamp(16px,3vw,30px);background:radial-gradient(ellipse at 50% 35%,rgba(34,89,125,.3),transparent 46%),linear-gradient(145deg,#10253b,#091522 76%);min-height:290px}",
".office-scene:before{content:'';position:absolute;inset:0;pointer-events:none;opacity:.22;background-image:linear-gradient(90deg,transparent 49.8%,rgba(111,194,230,.12) 50%,transparent 50.2%),linear-gradient(transparent 49.8%,rgba(111,194,230,.1) 50%,transparent 50.2%);background-size:46px 46px;mask-image:radial-gradient(ellipse at center,#000,transparent 82%)}",
".office-scene-inner{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(190px,260px);align-items:center;gap:18px}",
".office-master{display:flex;align-items:center;gap:18px;min-width:0}.office-master-copy h1{font-size:clamp(28px,4vw,46px);margin:7px 0}.office-master-copy p{color:#b4c8da;max-width:520px;font-size:14px}",
".office-master-portrait{width:clamp(118px,18vw,178px);flex:none}.office-master-portrait .portrait{width:100%;aspect-ratio:1}.office-master-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}.office-master-actions button{border-radius:999px}",
".office-orbit{width:100%;max-width:250px;justify-self:center;position:relative;aspect-ratio:1;border:1px solid rgba(110,220,255,.2);border-radius:50%;background:radial-gradient(circle,rgba(49,135,174,.22),transparent 62%)}",
".office-orbit:before,.office-orbit:after{content:'';position:absolute;inset:13%;border:1px solid rgba(111,218,247,.22);border-radius:50%;transform:rotate(38deg) scaleX(.55)}.office-orbit:after{transform:rotate(-38deg) scaleX(.55)}",
".office-orbit-core{position:absolute;inset:27%;border-radius:50%;display:grid;place-items:center;box-shadow:0 0 42px rgba(89,220,255,.16);background:radial-gradient(circle,#2c7898 0,#102a42 70%)}.office-orbit-core .portrait{width:100%}.office-orbit-core .core-control{width:100%;height:100%;max-width:none;aspect-ratio:1}",
".office-team{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}",
".office-person{position:relative;display:flex;align-items:center;gap:12px;text-align:left;width:100%;min-width:0;padding:13px;border:1px solid rgba(143,190,224,.18);border-radius:18px;background:linear-gradient(145deg,rgba(17,37,58,.94),rgba(8,19,32,.96));transition:transform .18s,border-color .18s,background .18s}",
".office-person:hover,.office-person:focus-visible{transform:translateY(-2px);border-color:var(--person-color);background:linear-gradient(145deg,rgba(27,54,78,.98),rgba(9,22,36,.98))}.office-person:focus-visible{outline:2px solid var(--person-color);outline-offset:3px}",
".office-person .portrait{width:66px;flex:none}.office-person-copy{min-width:0}.office-person-name{font-size:11px;font-weight:850;letter-spacing:.04em;line-height:1.35;overflow-wrap:anywhere}.office-person-title{font-size:11px;color:var(--person-color);margin-top:3px}.office-person-desc{font-size:10px;color:#9db1c7;margin-top:4px;line-height:1.4}.office-person-tag{position:absolute;right:9px;top:8px;font-size:8px;letter-spacing:.12em;color:var(--person-color);opacity:.85}",
".portrait{display:block;filter:drop-shadow(0 5px 13px rgba(0,0,0,.24))}",
".office-lower{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(250px,.7fr);gap:14px}.office-room-card{border:1px solid rgba(143,190,224,.18);border-radius:20px;padding:18px;background:linear-gradient(145deg,#102239,#0b1726)}.office-room-card h2{margin:4px 0 6px}",
".office-quicklinks{display:grid;gap:9px}.office-quicklink{display:flex;justify-content:space-between;align-items:center;gap:12px;text-align:left;width:100%;padding:12px;border:1px solid rgba(143,190,224,.18);border-radius:13px;background:#0b1a2a}.office-quicklink strong{font-size:12px}.office-quicklink small{display:block;color:#9db1c7;font-size:10px;margin-top:2px}",
"#council .office-council-head{display:flex;align-items:center;gap:15px;margin-bottom:16px}#council .office-council-head .portrait{width:82px;flex:none}#council .office-council-head h1{font-size:clamp(26px,4vw,38px)}#council #agents{display:none!important}#council .panel{border-radius:19px}#council #councilOutput{white-space:pre-wrap;line-height:1.65;padding:14px;border:1px solid rgba(143,190,224,.18);border-radius:12px;background:#081523;min-height:64px}#council #mission{min-height:110px}",
".office-room-label{display:flex;align-items:center;gap:9px;margin:12px 0;color:#9db1c7;font-size:11px}.office-room-label:before{content:'';width:7px;height:7px;border-radius:50%;background:#79e3bd;box-shadow:0 0 10px #79e3bd}",
"@media(max-width:850px){.office-team{grid-template-columns:repeat(2,minmax(0,1fr))}.office-lower{grid-template-columns:1fr}}",
"@media(max-width:560px){.office-scene{padding:15px;min-height:0}.office-scene-inner{grid-template-columns:1fr;gap:8px}.office-master{gap:12px}.office-master-portrait{width:100px}.office-master-copy h1{font-size:26px}.office-master-copy p{font-size:12px}.office-orbit{display:none}.office-team{grid-template-columns:1fr 1fr;gap:8px}.office-person{display:block;padding:10px 8px;min-height:155px}.office-person .portrait{width:62px;margin:0 auto 6px}.office-person-copy{text-align:center}.office-person-name,.office-person-title,.office-person-desc{font-size:9px}.office-person-tag{font-size:7px}.office-room-card{padding:14px}#council .office-council-head .portrait{width:64px}}",
"@media(prefers-reduced-motion:reduce){.office-person{transition:none}}"
].join("\n");
const st=document.createElement("style");st.textContent=css;document.head.append(st);

function portrait(a){
const n=a.n,beard=(n===2||n===5)?'<path d="M37 57Q51 72 65 57Q63 72 51 74Q39 71 37 57Z" fill="'+a.hair+'" opacity=".82"/>':"";
const glasses=(n===2||n===6)?'<g fill="none" stroke="'+a.color+'" stroke-width="2"><rect x="36" y="44" width="12" height="8" rx="3"/><rect x="54" y="44" width="12" height="8" rx="3"/><path d="M48 48H54"/></g>':"";
const fringe=n===1?'<path d="M25 42Q23 12 51 10Q79 12 76 44L69 34Q64 18 48 22Q34 22 29 45Z" fill="'+a.hair+'"/><path d="M62 15Q77 22 76 47L70 39Z" fill="'+a.hair+'"/>':
n===2?'<path d="M25 45Q20 11 50 10Q80 11 76 47L69 35Q53 28 31 39Z" fill="'+a.hair+'"/><path d="M25 34Q17 49 28 58L31 42Z" fill="'+a.hair+'"/>':
n===6?'<path d="M25 44Q22 12 50 10Q79 12 76 44L70 34Q54 24 31 37Z" fill="'+a.hair+'"/><path d="M67 28Q82 35 73 58L67 49Z" fill="'+a.hair+'"/>':
'<path d="M25 42Q22 12 50 10Q78 10 76 43L70 32Q55 23 37 34L29 48Z" fill="'+a.hair+'"/>';
return '<svg class="portrait" viewBox="0 0 100 112" role="img" aria-label="'+a.name+' portrait"><defs><linearGradient id="portrait-bg-'+a.id+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+a.color+'" stop-opacity=".38"/><stop offset="1" stop-color="#0b1727" stop-opacity=".05"/></linearGradient></defs><path d="M50 3C78 3 97 24 97 53S78 105 50 105 3 82 3 53 22 3 50 3Z" fill="url(#portrait-bg-'+a.id+')" stroke="'+a.color+'" stroke-opacity=".55"/><path d="M12 108Q14 79 35 73L50 81 65 73Q86 79 88 108Z" fill="'+a.coat+'" stroke="'+a.color+'" stroke-opacity=".65"/><path d="M43 69L50 83 58 69" fill="none" stroke="'+a.skin+'" stroke-width="7"/><path d="M42 79L50 91 58 79" fill="none" stroke="'+a.color+'" stroke-width="2" opacity=".8"/><path d="M34 41Q34 32 43 32H58Q67 32 67 42V54Q65 68 51 70Q37 68 34 54Z" fill="'+a.skin+'"/>'+fringe+'<path d="M40 49h5M57 49h5" stroke="#1b2633" stroke-width="2.5" stroke-linecap="round"/><path d="M49 49l-2 8 5 1" stroke="#7b5144" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M45 62Q51 66 57 62" stroke="#713f3b" stroke-width="1.8" fill="none" stroke-linecap="round"/>'+glasses+beard+'<path d="M19 97Q50 85 81 97" fill="none" stroke="'+a.color+'" stroke-opacity=".45"/><circle cx="82" cy="19" r="3" fill="'+a.color+'"/></svg>';
}
function openRoom(a){
if(a.id==="JARVIS"){openCouncilHall();return;}
const nav=document.querySelector('#nav [data-go="council"]');if(nav)nav.click();
const sel=$("role");if(sel){const o=[...sel.options].find(x=>x.value===a.role);if(o)sel.value=a.role}
const title=$("councilRoomTitle"),desc=$("councilRoomDesc"),face=$("councilRoomFace");
if(title)title.textContent=a.name+" · PRIVATE ROOM";if(desc)desc.textContent=a.desc;if(face)face.innerHTML=portrait(a);
const room=$("rao-agent-private-room"),form=$("councilForm");
if(room){room.hidden=false;room.dataset.agentId=a.id;$("privateRoomName").textContent=a.name;$("privateRoomRole").textContent=a.title;$("privateRoomDesc").textContent=a.desc;$("privateRoomMission").value="";$("privateRoomMission").placeholder="Η αποστολή σου προς "+a.name+"…";$("privateRoomOutput").textContent="Ο χώρος είναι έτοιμος. Επίλεξε τοπική ανάλυση ή πραγματική εκτέλεση μέσω backend.";}
if(form)form.hidden=true;
if($("privateRoomMission"))$("privateRoomMission").focus({preventScroll:true});
}
function openCouncilHall(){
const nav=document.querySelector('#nav [data-go="council"]');if(nav)nav.click();
const room=$("rao-agent-private-room"),form=$("councilForm");if(room)room.hidden=true;if(form)form.hidden=false;
const title=$("councilRoomTitle"),desc=$("councilRoomDesc"),face=$("councilRoomFace");
if(title)title.textContent="JARVIS · COUNCIL HALL";if(desc)desc.textContent="Παράλληλη ανάλυση ειδικών και τελική σύνθεση JARVIS.";if(face)face.innerHTML=portrait(team[0]);
}
function person(a){
const b=document.createElement("button");b.type="button";b.className="office-person";b.style.setProperty("--person-color",a.color);b.setAttribute("aria-label","Άνοιγμα χώρου "+a.name);
b.innerHTML=portrait(a)+'<span class="office-person-tag">'+a.tag+'</span><span class="office-person-copy"><span class="office-person-name">'+a.name+'</span><span class="office-person-title">'+a.title+'</span><span class="office-person-desc">'+a.desc+'</span></span>';
b.addEventListener("click",()=>openRoom(a));return b;
}
const home=$("home");
if(home){
const oldChat=$("chat"),command=$("commandForm"),liveCore=$("coreControl"),mic=$("mic"),speakToggle=$("speakToggle"),wakeToggle=$("wakeToggle"),help=$("help"),installSpeech=$("installSpeech"),voiceLanguage=$("voiceLanguage"),wakeStatus=$("wakeStatus"),voiceStatus=$("voiceStatus");
const office=document.createElement("div");office.id="rao-office";
office.innerHTML='<div class="office-top"><div><div class="office-kicker">RAO LOGISTICS · PRIVATE AI OFFICE</div><div class="office-sub">Το γραφείο συνεργατών σου. Κάθε ειδικός έχει δικό του ρόλο και χώρο.</div></div><span class="pill"><span class="dot"></span>LOCAL-FIRST</span></div><section class="office-scene"><div class="office-scene-inner"><div class="office-master"><div class="office-master-portrait" id="office-master-face"></div><div class="office-master-copy"><div class="office-kicker">MASTER COORDINATOR</div><h1>JARVIS</h1><p>Κεντρικός συντονιστής. Συγκεντρώνει τις απόψεις της ομάδας, ελέγχει τις διαφωνίες και σου παρουσιάζει καθαρό συμπέρασμα.</p><div class="office-master-actions"><button class="primary" id="office-talk">Μίλησε με JARVIS</button><button id="office-council">Σύγκληση Συμβουλίου</button></div></div></div><div class="office-orbit"><div class="office-orbit-core" id="office-orbit-face"></div></div></div></section><div class="office-top"><div><div class="office-kicker">THE SPECIALIST TEAM</div><h2>Οι συνεργάτες σου</h2></div><span class="muted">Επίλεξε πρόσωπο για ιδιωτικό χώρο</span></div><section class="office-team" id="office-team"></section><section class="office-lower"><div class="office-room-card"><div class="office-kicker">JARVIS · PRIVATE CHANNEL</div><h2>Κεντρική επικοινωνία</h2><p class="muted">Γράψε ή μίλησε απευθείας στον JARVIS. Οι τοπικές εντολές λειτουργούν χωρίς συνδρομή μοντέλου.</p><div id="office-chat-slot"></div><div id="office-command-slot"></div><div id="office-voice-slot"></div></div><div class="office-room-card"><div class="office-kicker">COMMAND ROOMS</div><h2>Χώροι εργασίας</h2><div class="office-quicklinks"><button class="office-quicklink" data-room="council"><span><strong>Council Hall</strong><small>Παράλληλη ανάλυση και Master Verdict</small></span><span>↗</span></button><button class="office-quicklink" data-go="work"><span><strong>Workbench</strong><small>Εργασίες, ραντεβού και σημειώσεις</small></span><span>↗</span></button><button class="office-quicklink" data-go="rao"><span><strong>RAO Logistics</strong><small>Οικονομικές εγγραφές και διανομείς</small></span><span>↗</span></button><button class="office-quicklink" data-go="approvals"><span><strong>Approvals</strong><small>Ο τελικός έλεγχος παραμένει σε εσένα</small></span><span>↗</span></button></div></div></section>';
home.replaceChildren(office);$("office-master-face").innerHTML=portrait(team[0]);if(liveCore)$("office-orbit-face").append(liveCore);else $("office-orbit-face").innerHTML=portrait(team[0]);team.slice(1).forEach(a=>$("office-team").append(person(a)));
if(oldChat)$("office-chat-slot").append(oldChat);if(command)$("office-command-slot").append(command);
const voice=document.createElement("div");voice.className="office-voice-controls";[mic,speakToggle,wakeToggle,help,installSpeech,voiceLanguage,wakeStatus,voiceStatus].forEach(node=>{if(node)voice.append(node)});$("office-voice-slot").append(voice);
$("office-talk").addEventListener("click",()=>$("command")?.focus());$("office-council").addEventListener("click",openCouncilHall);
}
const council=$("council");
if(council){
const head=document.createElement("div");head.className="office-council-head";head.innerHTML='<div id="councilRoomFace">'+portrait(team[0])+'</div><div><div class="office-kicker">PRIVATE WORKSPACE</div><h1 id="councilRoomTitle">JARVIS · COUNCIL HALL</h1><p id="councilRoomDesc" class="muted">Επίλεξε ειδικό για ατομική ανάλυση ή συγκέντρωσε όλη την ομάδα.</p></div>';council.insertBefore(head,council.firstChild);
const privateRoom=document.createElement("section");privateRoom.id="rao-agent-private-room";privateRoom.className="office-room-card";privateRoom.hidden=true;privateRoom.innerHTML='<div class="office-kicker">PRIVATE AGENT CHANNEL</div><h2 id="privateRoomName">AGENT</h2><div class="office-room-label" id="privateRoomRole"></div><p class="muted" id="privateRoomDesc"></p><label for="privateRoomMission">Αποστολή</label><textarea id="privateRoomMission" maxlength="6000" rows="5" placeholder="Γράψε την αποστολή για τον ειδικό…"></textarea><div class="office-master-actions"><button type="button" class="primary" id="privateRoomLocal">Τοπική ανάλυση</button><button type="button" id="privateRoomLive">Πραγματική εκτέλεση Agent</button><button type="button" id="privateRoomCouncil">Επιστροφή στο Council Hall</button></div><div class="rr-state" id="privateRoomOutput" aria-live="polite">Ο χώρος είναι έτοιμος.</div>';head.insertAdjacentElement("afterend",privateRoom);
$("privateRoomLocal").addEventListener("click",()=>{const a=team.find(x=>x.id===privateRoom.dataset.agentId);if(!a)return;const topic=$("privateRoomMission").value.trim();if(!topic){$("privateRoomOutput").textContent="Γράψε πρώτα την αποστολή.";return;}const sel=$("role");if(sel)sel.value=a.role;$("mission").value=topic;$("privateRoomOutput").textContent="Η τοπική ανάλυση εκτελείται…";$("councilForm").requestSubmit();});
$("privateRoomLive").addEventListener("click",()=>{const a=team.find(x=>x.id===privateRoom.dataset.agentId);const topic=$("privateRoomMission").value.trim();if(!a||!topic){$("privateRoomOutput").textContent="Συμπλήρωσε την αποστολή.";return;}$("mission").value=topic;$("privateRoomOutput").textContent="Αποστολή στο ιδιωτικό backend…";window.dispatchEvent(new CustomEvent("rao:private-agent-run",{detail:{agentId:a.id}}));$("rao-runtime-panel")?.scrollIntoView({behavior:"smooth",block:"nearest"});});
$("privateRoomCouncil").addEventListener("click",openCouncilHall);
if("MutationObserver" in window)new MutationObserver(()=>{if(!$("rao-agent-private-room").hidden)$("privateRoomOutput").textContent=$("councilOutput").textContent;}).observe($("councilOutput"),{childList:true,characterData:true,subtree:true});
const h=[...council.querySelectorAll("h1")].find(x=>x!==head.querySelector("h1"));if(h)h.hidden=true;
const note=council.querySelector(".notice");if(note){note.textContent="Κατάσταση runtime: η πραγματική ανάλυση μοντέλου απαιτεί σύνδεση μοντέλου. Χωρίς σύνδεση, οι απαντήσεις είναι τοπικοί κανόνες — όχι ανεξάρτητοι AI agents.";note.classList.add("office-room-label")}
const tb=$("teamRun");if(tb)tb.textContent="Τοπική ανάλυση ομάδας";
const submit=$("councilForm")?.querySelector('button[type="submit"],button:not([type])');if(submit)submit.textContent="Ατομική ανάλυση";
const label=document.createElement("div");label.className="office-room-label";label.textContent="COUNCIL HALL · Τοπική ανάλυση ειδικών. Για πραγματικό backend runtime χρησιμοποίησε το Live Agent Runtime παρακάτω.";const agents=$("agents");if(agents)agents.insertAdjacentElement("afterend",label);
}
document.addEventListener("click",e=>{if(e.target.closest("[data-room='council']"))openCouncilHall()});
})();