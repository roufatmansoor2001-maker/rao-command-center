/* RAO JARVIS Agent Constellation — original RAO visual layer.
   Preserves the existing agent IDs and local-first behavior. No simulated agent execution. */
(() => {
  "use strict";
  if (window.__raoAgentConstellationV1) return;
  window.__raoAgentConstellationV1 = true;

  const agents = [
    { id:"JARVIS", name:"JARVIS", role:"Κεντρικός συντονιστής και τελική σύνθεση", color:"#72e8ff", glow:"rgba(83,220,255,.42)", mark:"J" },
    { id:"STRATEGOS", name:"STRATEGOS", role:"Στρατηγική, επιλογές και πλάνο εκτέλεσης", color:"#9b8cff", glow:"rgba(155,140,255,.4)", mark:"S" },
    { id:"DEVILS_ADVOCATE", name:"DEVIL’S ADVOCATE", role:"Αντίλογος, παραδοχές και νομικοί κίνδυνοι", color:"#ff8c9e", glow:"rgba(255,140,158,.38)", mark:"D" },
    { id:"TAX_EATER", name:"TAX EATER", role:"Φορολογία και ασφαλιστικές υποχρεώσεις", color:"#ffbd72", glow:"rgba(255,189,114,.38)", mark:"T" },
    { id:"MONEY_MANAGER", name:"MONEY MANAGER", role:"Ρευστότητα, ταμείο και καταγεγραμμένες οφειλές", color:"#74dfb4", glow:"rgba(116,223,180,.38)", mark:"M" },
    { id:"PROFIT_HUNTER", name:"PROFIT HUNTER", role:"Κόστος, προμήθειες και περιθώρια κέρδους", color:"#65baff", glow:"rgba(101,186,255,.4)", mark:"P" },
    { id:"SECURITY", name:"SECURITY", role:"Ιδιωτικότητα, πρόσβαση, εγκρίσεις και κίνδυνοι", color:"#e4a5ff", glow:"rgba(228,165,255,.38)", mark:"S" }
  ];

  const style = document.createElement("style");
  style.textContent = `
    #rao-agent-constellation{margin:18px 0 22px;padding:18px;border:1px solid rgba(91,227,255,.2);border-radius:18px;background:linear-gradient(145deg,rgba(13,29,48,.96),rgba(7,15,27,.98));position:relative;overflow:hidden}
    #rao-agent-constellation:after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 0%,rgba(75,157,205,.10),transparent 65%)}
    #rao-agent-constellation .rac-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;position:relative;z-index:1}
    #rao-agent-constellation .rac-kicker{font-size:10px;font-weight:800;letter-spacing:.18em;color:#75dff5}
    #rao-agent-constellation .rac-sub{font-size:12px;color:#91a9bf;margin-top:4px}
    #rao-agent-constellation .rac-state{font-size:10px;border:1px solid rgba(255,190,115,.3);color:#ffc783;border-radius:20px;padding:5px 9px;white-space:nowrap}
    #rao-agent-constellation .rac-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:17px;position:relative;z-index:1}
    #rao-agent-constellation .rac-agent{min-width:0;display:flex;flex-direction:column;align-items:center;text-align:center;gap:7px;padding:12px 7px 10px;border:1px solid rgba(119,186,255,.13);border-radius:14px;background:rgba(5,16,29,.48);color:#e9f4ff;cursor:pointer;transition:border-color .2s,background .2s,transform .2s}
    #rao-agent-constellation .rac-agent:hover,#rao-agent-constellation .rac-agent[aria-pressed="true"]{border-color:var(--agent-color);background:rgba(17,39,59,.82);transform:translateY(-2px)}
    #rao-agent-constellation .rac-agent:focus-visible{outline:2px solid var(--agent-color);outline-offset:3px}
    #rao-agent-constellation .rac-orb{width:68px;height:68px;display:grid;place-items:center;position:relative;filter:drop-shadow(0 0 8px var(--agent-glow))}
    #rao-agent-constellation .rac-orb svg{width:100%;height:100%;overflow:visible}
    #rao-agent-constellation .rac-ring{transform-origin:36px 36px;animation:rac-rotate 18s linear infinite}
    #rao-agent-constellation .rac-ring.inner{animation-duration:12s;animation-direction:reverse}
    #rao-agent-constellation .rac-agent[aria-pressed="true"] .rac-orb{filter:drop-shadow(0 0 16px var(--agent-glow))}
    #rao-agent-constellation .rac-mark{position:absolute;font-size:15px;font-weight:800;color:var(--agent-color);text-shadow:0 0 12px var(--agent-glow)}
    #rao-agent-constellation .rac-name{font-size:10px;line-height:1.3;font-weight:800;letter-spacing:.045em;overflow-wrap:anywhere}
    #rao-agent-constellation .rac-status{font-size:9px;color:#839bb2;letter-spacing:.12em}
    #rao-agent-constellation .rac-detail{position:relative;z-index:1;margin-top:12px;padding:11px 13px;border-left:2px solid #5be3ff;background:rgba(10,26,42,.75);color:#b4c8da;font-size:12px;min-height:42px}
    #rao-agent-constellation .rac-detail strong{color:#e9f4ff}
    #rao-agent-constellation .rac-foot{position:relative;z-index:1;color:#718da7;font-size:10px;margin-top:10px}

    #rao-agent-constellation .rac-agent[data-status="running"] .rac-orb,#rao-agent-constellation .rac-agent[data-status="queued"] .rac-orb{filter:drop-shadow(0 0 18px var(--agent-glow));animation:rac-pulse 1.15s ease-in-out infinite alternate}
    #rao-agent-constellation .rac-agent[data-status="completed"]{border-color:var(--agent-color)}
    #rao-agent-constellation .rac-agent[data-status="error"]{border-color:#ff8c9e}
    @keyframes rac-pulse{from{transform:scale(1)}to{transform:scale(1.09)}}

    @keyframes rac-rotate{to{transform:rotate(360deg)}}
    @media(max-width:650px){#rao-agent-constellation{padding:14px}#rao-agent-constellation .rac-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#rao-agent-constellation .rac-agent{padding:10px 6px}#rao-agent-constellation .rac-orb{width:62px;height:62px}}
    @media(prefers-reduced-motion:reduce){#rao-agent-constellation .rac-ring{animation:none!important}#rao-agent-constellation .rac-agent{transition:none}}
  `;
  document.head.appendChild(style);

  const hero = document.getElementById("hero");
  if (!hero) return;
  const panel = document.createElement("section");
  panel.id = "rao-agent-constellation";
  panel.setAttribute("aria-label","Ομάδα JARVIS");
  panel.innerHTML = `
    <div class="rac-head">
      <div><div class="rac-kicker">RAO · AGENT CONSTELLATION</div><div class="rac-sub">Οι επτά εξειδικευμένοι πυρήνες της ομάδας</div></div>
      <span class="rac-state" id="rac-runtime-state">RUNTIME ΜΗ ΣΥΝΔΕΔΕΜΕΝΟ</span>
    </div>
    <div class="rac-grid" id="rac-agent-grid"></div>
    <div class="rac-detail" id="rac-agent-detail" aria-live="polite"><strong>JARVIS</strong> · Κεντρικός συντονιστής. Επίλεξε έναν πυρήνα για να δεις την αποστολή του.</div>
    <div class="rac-foot">Οι πυρήνες δείχνουν την ταυτότητα και τον ρόλο κάθε Agent. Δεν εμφανίζεται ψεύτικη δραστηριότητα· η πραγματική εκτέλεση απαιτεί συνδεδεμένο runtime.</div>
  `;
  hero.insertAdjacentElement("afterend", panel);

  const grid = panel.querySelector("#rac-agent-grid");
  const detail = panel.querySelector("#rac-agent-detail");
  function orb(agent) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 72 72");
    svg.setAttribute("aria-hidden","true");
    svg.innerHTML = `
      <defs><radialGradient id="rac-${agent.id}"><stop offset="0" stop-color="${agent.color}" stop-opacity=".85"/><stop offset=".28" stop-color="${agent.color}" stop-opacity=".32"/><stop offset="1" stop-color="#081625" stop-opacity=".12"/></radialGradient></defs>
      <circle cx="36" cy="36" r="25" fill="url(#rac-${agent.id})" stroke="${agent.color}" stroke-opacity=".7"/>
      <circle cx="36" cy="36" r="30" fill="none" stroke="${agent.color}" stroke-opacity=".35" stroke-dasharray="2 5"/>
      <g class="rac-ring" fill="none" stroke="${agent.color}" stroke-width="1.2"><ellipse cx="36" cy="36" rx="33" ry="13"/><circle cx="69" cy="36" r="2" fill="${agent.color}"/></g>
      <g class="rac-ring inner" fill="none" stroke="${agent.color}" stroke-opacity=".72" stroke-width="1"><ellipse cx="36" cy="36" rx="14" ry="32"/><circle cx="36" cy="4" r="1.8" fill="${agent.color}"/></g>
      <circle cx="36" cy="36" r="5" fill="${agent.color}" opacity=".95"/>
    `;
    return svg;
  }
  for (const agent of agents) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "rac-agent";
    button.style.setProperty("--agent-color",agent.color);
    button.style.setProperty("--agent-glow",agent.glow);
    button.setAttribute("aria-pressed",String(agent.id==="JARVIS"));
    const visual = document.createElement("span");
    visual.className = "rac-orb";
    visual.append(orb(agent));
    const mark = document.createElement("span");
    mark.className = "rac-mark";
    mark.textContent = agent.mark;
    visual.append(mark);
    const name = document.createElement("span");
    name.className = "rac-name";
    name.textContent = agent.name;
    const status = document.createElement("span");
    status.className = "rac-status";
    status.textContent = agent.id==="JARVIS" ? "MASTER CORE" : "STANDBY";
    button.append(visual,name,status);
    button.addEventListener("click",() => {
      grid.querySelectorAll(".rac-agent").forEach(x=>x.setAttribute("aria-pressed","false"));
      button.setAttribute("aria-pressed","true");
      detail.replaceChildren();
      const strong=document.createElement("strong");
      strong.textContent=agent.name;
      detail.append(strong,document.createTextNode(" · "+agent.role));
      if (agent.id!=="JARVIS") {
        const roleSelect=document.getElementById("role");
        if (roleSelect) {
          const option=[...roleSelect.options].find(o=>o.value===agent.name);
          if(option) roleSelect.value=agent.name;
        }
      }
      const nav=document.querySelector('#nav [data-go="council"]');
      if(nav) nav.click();
      const mission=document.getElementById("mission");
      if(mission) mission.focus({preventScroll:true});
    });
    grid.append(button);
  }

  const coreState=document.getElementById("coreState");
  const heroState=()=> {
    const state=coreState?.textContent?.trim()||"Standby";
    const master=grid.querySelector(".rac-agent");
    const status=master?.querySelector(".rac-status");
    if(status) status.textContent=state==="Listening"?"LISTENING":state==="Processing"?"THINKING":state==="Responding"?"SPEAKING":"MASTER CORE";
  };
  if(coreState && "MutationObserver" in window) {
    new MutationObserver(heroState).observe(coreState,{childList:true,characterData:true,subtree:true});
  }
  heroState();

  window.addEventListener("rao:agent-events", event => {
    const latest = new Map();
    for (const item of (event.detail?.events || [])) latest.set(item.agent_id, item.status);
    for (const item of (event.detail?.results || [])) latest.set(item.agent_id, "completed");
    for (const agent of agents) {
      const button = [...grid.querySelectorAll(".rac-agent")].find(el => el.querySelector(".rac-name")?.textContent === agent.name);
      if (!button) continue;
      const status = latest.get(agent.id);
      if (!status) continue;
      button.dataset.status = status;
      const label = button.querySelector(".rac-status");
      if (label) label.textContent = ({queued:"QUEUED",running:"WORKING",reviewing:"REVIEWING",speaking:"SPEAKING",completed:"COMPLETED",error:"ERROR",blocked:"BLOCKED"})[status] || "STANDBY";
    }
    const runtime = panel.querySelector("#rac-runtime-state");
    if (runtime && latest.size) runtime.textContent = "REAL RUN · "+latest.size+" AGENT(S)";
  });
})();
