/* RAO JARVIS integrated HUD · additive layer, no external APIs */
(() => {
  "use strict";
  if (window.__raoJarvisIntegratedV1) return;
  window.__raoJarvisIntegratedV1 = true;
  const $ = id => document.getElementById(id);
  const safeText = (id, fallback) => {
    const node = $(id);
    return node ? (node.textContent || "").trim() || fallback : fallback;
  };
  const countItems = id => {
    const node = $(id);
    return node ? node.children.length : 0;
  };
  const style = document.createElement("style");
  style.textContent = [
    "#rao-jarvis-hud{margin:18px 0 22px;padding:16px;border:1px solid rgba(91,227,255,.22);border-radius:18px;background:linear-gradient(135deg,rgba(13,31,51,.96),rgba(6,15,27,.96));box-shadow:0 12px 38px rgba(0,0,0,.2);position:relative;overflow:hidden}",
    "#rao-jarvis-hud:before{content:'';position:absolute;inset:0 auto 0 0;width:2px;background:linear-gradient(transparent,#5be3ff,transparent);opacity:.85}",
    "#rao-jarvis-hud .rj-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}",
    "#rao-jarvis-hud .rj-label{font-size:10px;letter-spacing:.18em;color:#78dff5;font-weight:800}",
    "#rao-jarvis-hud .rj-clock{font:600 13px ui-monospace,monospace;color:#d9f6ff}",
    "#rao-jarvis-hud .rj-state{display:flex;align-items:center;gap:8px;color:#c9e8f4;font-size:12px}",
    "#rao-jarvis-hud .rj-led{width:7px;height:7px;border-radius:50%;background:#73e2c4;box-shadow:0 0 12px #73e2c4}",
    "#rao-jarvis-hud[data-state='Listening'] .rj-led,#rao-jarvis-hud[data-state='Processing'] .rj-led{background:#5be3ff;box-shadow:0 0 14px #5be3ff;animation:rj-pulse 1s infinite}",
    "#rao-jarvis-hud[data-state='Error'] .rj-led{background:#ff9caa;box-shadow:0 0 12px #ff9caa}",
    "#rao-jarvis-hud .rj-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:14px}",
    "#rao-jarvis-hud .rj-stat{padding:10px 11px;border:1px solid rgba(119,186,255,.13);border-radius:12px;background:rgba(5,16,29,.48);min-width:0}",
    "#rao-jarvis-hud .rj-stat b{display:block;font:700 21px/1.2 ui-monospace,monospace;color:#e5f8ff}",
    "#rao-jarvis-hud .rj-stat span{display:block;margin-top:4px;color:#91a9bf;font-size:10px;letter-spacing:.08em;text-transform:uppercase}",
    "#rao-jarvis-hud .rj-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:13px}",
    "#rao-jarvis-hud .rj-actions button{font-size:12px;padding:8px 11px;border-radius:10px;background:#10243a;border-color:#29445c}",
    "#rao-jarvis-hud .rj-actions button:focus-visible{outline:2px solid #5be3ff;outline-offset:2px}",
    "#rao-jarvis-hud .rj-foot{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px;color:#718da7;font-size:10px}",
    "@keyframes rj-pulse{50%{opacity:.35;transform:scale(.82)}}",
    "@media(max-width:540px){#rao-jarvis-hud{padding:13px;margin:14px 0}#rao-jarvis-hud .rj-grid{gap:6px}#rao-jarvis-hud .rj-stat{padding:9px 7px}#rao-jarvis-hud .rj-stat b{font-size:18px}#rao-jarvis-hud .rj-stat span{font-size:9px}}",
    "@media(prefers-reduced-motion:reduce){#rao-jarvis-hud *{animation:none!important;transition:none!important}}"
  ].join("");
  document.head.appendChild(style);
  const hero = $("hero");
  if (!hero) return;
  const hud = document.createElement("section");
  hud.id = "rao-jarvis-hud";
  hud.setAttribute("aria-label", "JARVIS live operations HUD");
  hud.innerHTML = [
    '<div class="rj-top"><div><div class="rj-label">JARVIS · LIVE OPERATIONS</div><div class="rj-state"><i class="rj-led"></i><span id="rj-state">Standby</span><span>· LOCAL-FIRST</span></div></div><time class="rj-clock" id="rj-clock">--:--:--</time></div>',
    '<div class="rj-grid"><div class="rj-stat"><b id="rj-tasks">0</b><span>Εργασίες</span></div><div class="rj-stat"><b id="rj-events">0</b><span>Ραντεβού</span></div><div class="rj-stat"><b id="rj-approvals">0</b><span>Εγκρίσεις</span></div></div>',
    '<div class="rj-actions" aria-label="Γρήγορη πλοήγηση"><button type="button" data-rj-go="work">Εργασίες / Workbench</button><button type="button" data-rj-go="rao">RAO Logistics</button><button type="button" data-rj-go="approvals">Εγκρίσεις</button><button type="button" data-rj-go="settings">Ρυθμίσεις συσκευής</button></div>',
    '<div class="rj-foot"><span>SECURE SESSION · DATA STORED ON THIS DEVICE</span><span id="rj-date"></span></div>'
  ].join("");
  hero.insertAdjacentElement("afterend", hud);
  const update = () => {
    const state = safeText("coreState", "Standby");
    hud.dataset.state = state;
    $("rj-state").textContent = state;
    $("rj-tasks").textContent = String(countItems("taskList"));
    $("rj-events").textContent = String(countItems("eventList"));
    $("rj-approvals").textContent = String(countItems("approvalList"));
    const now = new Date();
    $("rj-clock").textContent = new Intl.DateTimeFormat("el-GR", {
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
    }).format(now);
    $("rj-date").textContent = new Intl.DateTimeFormat("el-GR", {
      weekday: "short", day: "2-digit", month: "short", year: "numeric"
    }).format(now);
  };
  hud.addEventListener("click", event => {
    const button = event.target.closest("[data-rj-go]");
    if (!button) return;
    const target = button.dataset.rjGo;
    if (typeof window.go === "function") window.go(target);
    else {
      const nav = document.querySelector('#nav [data-go="' + target + '"]');
      if (nav) nav.click();
    }
  });
  document.addEventListener("keydown", event => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
    const target = event.target;
    if (target && /INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
    event.preventDefault();
    const command = $("command");
    if (command) {
      const details = command.closest("details");
      if (details) details.open = true;
      command.focus();
    }
  });
  const observer = new MutationObserver(update);
  ["coreState", "taskList", "eventList", "approvalList"].forEach(id => {
    const node = $(id);
    if (node) observer.observe(node, { childList: true, subtree: true, characterData: true });
  });
  update();
  window.setInterval(update, 1000);
  window.addEventListener("pageshow", update);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) update(); });
})();