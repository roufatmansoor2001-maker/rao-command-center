/* RAO local settlement workspace — browser-only; no network calls. */
(() => {
"use strict";
const host=document.querySelector("#rao .section.two");
if(!host||document.getElementById("raoSettlement"))return;
const KEY="rao_settlement_local_v1";
const euro=n=>new Intl.NumberFormat("el-GR",{style:"currency",currency:"EUR"}).format(Number.isFinite(n)?n:0);
const num=v=>{const s=String(v??"").trim().replace(/\s/g,"").replace(",",".");const n=Number(s);return Number.isFinite(n)&&n>=0?n:0};
let rows=[];
try{const saved=JSON.parse(localStorage.getItem(KEY)||"[]");if(Array.isArray(saved))rows=saved.filter(x=>x&&typeof x.name==="string").slice(0,1000)}catch(_){rows=[]}
const style=document.createElement("style");
style.textContent=[
"#raoSettlement{margin-top:22px}#raoSettlement .rs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}",
"#raoSettlement label{display:block;font-size:.88rem;margin:10px 0 5px}#raoSettlement input,#raoSettlement select{width:100%;min-width:0}",
"#raoSettlement .rs-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#raoSettlement .rs-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px;margin:16px 0}",
"#raoSettlement .rs-stat{padding:12px;border:1px solid var(--line,#334155);border-radius:12px;background:var(--panel2,rgba(255,255,255,.03))}",
"#raoSettlement .rs-stat small{display:block;color:var(--muted,#94a3b8)}#raoSettlement .rs-stat strong{display:block;margin-top:5px;font-size:1.08rem}",
"#raoSettlement .rs-table-wrap{overflow:auto;margin-top:12px}#raoSettlement table{width:100%;border-collapse:collapse;min-width:780px}",
"#raoSettlement th,#raoSettlement td{text-align:left;padding:9px;border-bottom:1px solid var(--line,#334155);font-size:.88rem}",
"#raoSettlement .rs-warning{padding:12px;border:1px solid #b7791f;border-radius:10px;margin:12px 0}",
"#raoSettlement .rs-muted{color:var(--muted,#94a3b8);font-size:.85rem}",
"@media print{body *{visibility:hidden!important}#raoSettlement,#raoSettlement *{visibility:visible!important}#raoSettlement{position:absolute;left:0;top:0;width:100%;color:#111;background:#fff}#raoSettlement button,#raoSettlement input[type=file],#raoSettlement form{display:none!important}#raoSettlement .panel{border:0!important}}"
].join("");
document.head.appendChild(style);
const section=document.createElement("section");section.id="raoSettlement";section.className="section panel";
section.innerHTML=[
'<div class="eyebrow">PRIVATE · LOCAL CALCULATION</div><h2>Εκκαθάριση διανομέων</h2>',
'<p class="rs-muted">Το εργαλείο υπολογίζει το ποσό εκκαθάρισης και το αποτέλεσμα της προμήθειας. Δεν εκτελεί πληρωμές και δεν στέλνει στοιχεία σε AI ή εξωτερικό server.</p>',
'<div class="rs-warning"><strong>Ασφάλεια & λογιστική:</strong> Τα στοιχεία μένουν στον browser της συσκευής, αλλά η τοπική αποθήκευση δεν είναι κρυπτογραφημένη ούτε αποτελεί αντίγραφο ασφαλείας. Μη χρησιμοποιείς κοινόχρηστη συσκευή. Η φορολογητέα βάση και ο χειρισμός ΦΠΑ πρέπει να επιβεβαιώνονται από τον λογιστή· οι κρατήσεις δεν μειώνουν αυτόματα τη φορολογητέα αξία.</div>',
'<div class="rs-grid"><div><label for="rsTurnBasis">Ο τζίρος που εισάγω είναι</label><select id="rsTurnBasis"><option value="gross">Μικτός — περιλαμβάνει ΦΠΑ</option><option value="net">Καθαρός — χωρίς ΦΠΑ</option></select></div>',
'<div><label for="rsTurnVat">ΦΠΑ τζίρου (%)</label><input id="rsTurnVat" type="number" min="0" max="100" step=".01" value="24"></div>',
'<div><label for="rsFeeBasis">Η προμήθεια RAO υπολογίζεται επί</label><select id="rsFeeBasis"><option value="net">Καθαρού τζίρου</option><option value="gross">Μικτού τζίρου</option></select></div>',
'<div><label for="rsFeeVat">ΦΠΑ τιμολογίου προμήθειας (%)</label><input id="rsFeeVat" type="number" min="0" max="100" step=".01" value="24"></div></div><hr><h3>Νέα εκκαθάριση</h3>',
'<form id="rsForm"><div class="rs-grid">',
'<div><label for="rsName">Όνομα / κωδικός διανομέα</label><input id="rsName" maxlength="150" required placeholder="π.χ. RIDER-001"></div>',
'<div><label for="rsTurn">Τζίρος (€)</label><input id="rsTurn" type="number" min="0" step=".01" required></div>',
'<div><label for="rsRate">Προμήθεια RAO (%)</label><input id="rsRate" type="number" min="0" max="100" step=".01" value="15" required></div>',
'<div><label for="rsDebt">Οφειλή / προκαταβολή (€)</label><input id="rsDebt" type="number" min="0" step=".01" value="0"></div>',
'<div><label for="rsTips">Tips (€) — χωριστά</label><input id="rsTips" type="number" min="0" step=".01" value="0"></div>',
'<div><label for="rsExpense">Έξοδα RAO καθαρά (€)</label><input id="rsExpense" type="number" min="0" step=".01" value="0"></div>',
'<div><label for="rsExpenseVat">ΦΠΑ εξόδων (%)</label><input id="rsExpenseVat" type="number" min="0" max="100" step=".01" value="24"></div>',
'<div><label for="rsPeriod">Περίοδος</label><input id="rsPeriod" maxlength="80" placeholder="π.χ. 1–15/12/2026"></div></div>',
'<div class="rs-actions"><button class="primary" type="submit">Υπολογισμός & προσθήκη</button><button type="button" id="rsClearForm">Καθαρισμός πεδίων</button></div></form><hr>',
'<h3>Μαζική εισαγωγή CSV</h3><p class="rs-muted">Εισήγαγε CSV από Excel/Google Sheets με στήλες: name, turnover, rate, debt, tips, expense. Η εισαγωγή προσθέτει εγγραφές και δεν αντικαθιστά τις υπάρχουσες.</p>',
'<label for="rsCsv">Αρχείο CSV</label><input id="rsCsv" type="file" accept=".csv,text/csv">',
'<div class="rs-actions"><button type="button" id="rsTemplate">Λήψη προτύπου CSV</button><button type="button" id="rsExport">Εξαγωγή αποτελεσμάτων CSV</button><button type="button" id="rsPrint">Εκτύπωση / αποθήκευση PDF</button></div>',
'<div id="rsTotals" class="rs-summary" aria-live="polite"></div><div id="rsRows" class="rs-table-wrap"></div>',
'<p class="rs-muted">Υπολογισμός: ο ΦΠΑ τζίρου εμφανίζεται πληροφοριακά. Η προμήθεια RAO υπολογίζεται με τη βάση που επιλέγεις και ο ΦΠΑ της εμφανίζεται χωριστά. Εκτιμώμενο ποσό διανομέα = μικτός τζίρος − προμήθεια με ΦΠΑ − οφειλή + tips. Τα έξοδα RAO αφαιρούνται μόνο από το αποτέλεσμα της εταιρείας, όχι από την εκκαθάριση του διανομέα.</p>'
].join("");
host.insertAdjacentElement("afterend",section);
const $=id=>document.getElementById(id);
const val=id=>num($(id).value);
const settings=()=>({turnBasis:$("rsTurnBasis").value,turnVat:val("rsTurnVat")/100,feeBasis:$("rsFeeBasis").value,feeVat:val("rsFeeVat")/100});
const calc=r=>{
const s=settings(),input=num(r.turnover);
const netTurn=s.turnBasis==="gross"?input/(1+s.turnVat):input;
const grossTurn=s.turnBasis==="gross"?input:input*(1+s.turnVat);
const turnoverVat=grossTurn-netTurn,feeBase=s.feeBasis==="gross"?grossTurn:netTurn;
const feeNet=feeBase*num(r.rate)/100,feeVat=feeNet*s.feeVat,feeGross=feeNet+feeVat;
const debt=num(r.debt),tips=num(r.tips),expenseNet=num(r.expense),expenseVat=expenseNet*num(r.expenseVat??24)/100;
return {netTurn,grossTurn,turnoverVat,feeBase,feeNet,feeVat,feeGross,debt,tips,expenseNet,expenseVat,riderPayout:grossTurn-feeGross-debt+tips,companyResult:feeNet-expenseNet,companyVatBalanceEstimate:feeVat-expenseVat};
};
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(rows));return true}catch(_){alert("Δεν ήταν δυνατή η τοπική αποθήκευση. Εξήγαγε τα αποτελέσματα CSV.");return false}};
const money=n=>euro(n);
const stat=(label,value)=>'<div class="rs-stat"><small>'+label+'</small><strong>'+money(value)+'</strong></div>';
const render=()=>{
const cs=rows.map(r=>({r,c:calc(r)})),sum=k=>cs.reduce((a,x)=>a+x.c[k],0);
$("rsTotals").innerHTML=stat("Μικτός τζίρος",sum("grossTurn"))+stat("ΦΠΑ τζίρου · πληροφοριακά",sum("turnoverVat"))+stat("Προμήθεια RAO καθαρή",sum("feeNet"))+stat("ΦΠΑ προμήθειας",sum("feeVat"))+stat("Σύνολο προς διανομείς",sum("riderPayout"))+stat("Έξοδα RAO καθαρά",sum("expenseNet"))+stat("Αποτέλεσμα RAO προ φόρων",sum("companyResult"))+stat("Εκτίμηση ΦΠΑ προμήθειας μείον ΦΠΑ εξόδων",sum("companyVatBalanceEstimate"));
const wrap=$("rsRows");wrap.replaceChildren();if(!cs.length){wrap.textContent="Δεν υπάρχουν ακόμη εκκαθαρίσεις.";return}
const table=document.createElement("table");table.innerHTML="<thead><tr><th>Διανομέας</th><th>Μικτός τζίρος</th><th>Προμήθεια + ΦΠΑ</th><th>Οφειλή</th><th>Tips</th><th>Πληρωτέο</th><th>Αποτέλεσμα RAO</th><th></th></tr></thead>";
const body=document.createElement("tbody");
cs.forEach(({r,c},i)=>{const tr=document.createElement("tr");[r.name,money(c.grossTurn),money(c.feeGross),money(c.debt),money(c.tips),money(c.riderPayout),money(c.companyResult)].forEach(v=>{const td=document.createElement("td");td.textContent=String(v);tr.appendChild(td)});const td=document.createElement("td"),btn=document.createElement("button");btn.type="button";btn.textContent="Αφαίρεση";btn.dataset.remove=String(i);td.appendChild(btn);tr.appendChild(td);body.appendChild(tr)});
table.appendChild(body);wrap.appendChild(table);
};
$("rsForm").addEventListener("submit",e=>{e.preventDefault();const r={id:crypto.randomUUID?.()||String(Date.now()),name:$("rsName").value.trim(),turnover:val("rsTurn"),rate:val("rsRate"),debt:val("rsDebt"),tips:val("rsTips"),expense:val("rsExpense"),expenseVat:val("rsExpenseVat"),period:$("rsPeriod").value.trim()};if(!r.name||r.rate>100)return alert("Έλεγξε το όνομα και το ποσοστό προμήθειας.");rows.push(r);persist();render();$("rsForm").reset();$("rsRate").value="15";$("rsExpenseVat").value="24"});
$("rsClearForm").addEventListener("click",()=>$("rsForm").reset());
$("rsRows").addEventListener("click",e=>{const i=e.target?.dataset?.remove;if(i===undefined)return;rows.splice(Number(i),1);persist();render()});
["rsTurnBasis","rsTurnVat","rsFeeBasis","rsFeeVat"].forEach(id=>$(id).addEventListener("change",render));
const parseCsv=text=>{
const first=text.split(/\r?\n/).find(x=>x.trim())||"",delim=(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?";":",";
const out=[];let row=[],cell="",quote=false;
for(let i=0;i<text.length;i++){const ch=text[i];if(ch==='"'){if(quote&&text[i+1]==='"'){cell+='"';i++}else quote=!quote}else if(ch===delim&&!quote){row.push(cell);cell=""}else if((ch==="\n"||ch==="\r")&&!quote){if(ch==="\r"&&text[i+1]==="\n")i++;row.push(cell);if(row.some(x=>x.trim()))out.push(row);row=[];cell=""}else cell+=ch}
row.push(cell);if(row.some(x=>x.trim()))out.push(row);return out;
};
$("rsCsv").addEventListener("change",async e=>{
const file=e.target.files?.[0];if(!file)return;
try{
const data=parseCsv((await file.text()).replace(/^\uFEFF/,""));if(data.length<2)throw new Error("Το CSV δεν έχει γραμμές δεδομένων.");
const headers=data.shift().map(x=>x.trim().toLowerCase().replace(/^\uFEFF/,""));
const find=names=>headers.findIndex(h=>names.includes(h));
const ix={name:find(["name","διανομεας","διανομέας","ονομα","όνομα","code","κωδικος","κωδικός"]),turnover:find(["turnover","τζιρος","τζίρος","gross","amount"]),rate:find(["rate","commission","προμηθεια","προμήθεια","ποσοστο","ποσοστό"]),debt:find(["debt","οφειλη","οφειλή","advance","προκαταβολη","προκαταβολή"]),tips:find(["tips","tip","φιλοδωρηματα","φιλοδωρήματα"]),expense:find(["expense","expenses","εξοδα","έξοδα"])};
if(ix.name<0||ix.turnover<0)throw new Error("Απαιτούνται στήλες name και turnover.");
let count=0;data.forEach(line=>{const get=k=>ix[k]<0?"":line[ix[k]],name=String(get("name")||"").trim();if(!name)return;rows.push({id:crypto.randomUUID?.()||String(Date.now()+count),name,turnover:num(get("turnover")),rate:ix.rate<0?15:num(get("rate")),debt:num(get("debt")),tips:num(get("tips")),expense:num(get("expense")),expenseVat:24,period:"CSV import"});count++});
persist();render();alert("Προστέθηκαν "+count+" εγγραφές. Έλεγξε τα αποτελέσματα πριν τα χρησιμοποιήσεις.");
}catch(err){alert("Αποτυχία εισαγωγής: "+err.message)}e.target.value="";
});
const download=(name,text,type)=>{const blob=new Blob(["\uFEFF",text],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)};
$("rsTemplate").addEventListener("click",()=>download("rao-settlement-template.csv","name,turnover,rate,debt,tips,expense\nRIDER-001,1000,15,0,10,0\n","text/csv;charset=utf-8"));
$("rsExport").addEventListener("click",()=>{const lines=[["name","period","gross_turnover","turnover_vat_info","commission_net","commission_vat","debt","tips","rider_payout","rao_expenses_net","rao_result_before_tax"]];rows.forEach(r=>{const c=calc(r);lines.push([r.name,r.period,c.grossTurn,c.turnoverVat,c.feeNet,c.feeVat,c.debt,c.tips,c.riderPayout,c.expenseNet,c.companyResult])});const csv=lines.map(line=>line.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");download("rao-settlements.csv",csv,"text/csv;charset=utf-8")});
$("rsPrint").addEventListener("click",()=>window.print());
render();
})();