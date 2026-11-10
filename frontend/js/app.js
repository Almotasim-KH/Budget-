"use strict";
/* ============================================================
   Budgettr — Personal Finance, English/Arabic, no deps.
   Data lives in MySQL per logged-in user (via /api/data).
   ============================================================ */

const CONFIG = { currency: "SAR" };

/* ============================================================
   i18n — English / Arabic
   ============================================================ */
const STR = { en: window.LANG_EN, ar: window.LANG_AR };
let currentUser = "";
function curLang(){ return (state && state.settings && state.settings.lang) || "ar"; }
function isRTL(){ return curLang() === "ar"; }
function t(k, p){
  const L = curLang();
  let s = (STR[L] && STR[L][k] != null) ? STR[L][k] : (STR.en[k] != null ? STR.en[k] : k);
  if(p) for(const key in p) s = s.split("{"+key+"}").join(p[key]);
  return s;
}
// Pinned to the Gregorian calendar: some phones resolve plain "ar" to a regional
// locale whose default calendar is Hijri, which made month names and weekday
// labels disagree with the (Gregorian) day numbers in the grid.
function dateLocale(){ return isRTL() ? "ar-u-ca-gregory-nu-latn" : "en-GB-u-ca-gregory"; }
function applyLang(){
  const L = curLang();
  document.documentElement.lang = L;
  document.documentElement.dir = L === "ar" ? "rtl" : "ltr";
}
function langBtnLabel(){ return isRTL() ? "English" : "العربية"; }
function applyStaticLang(){
  applyLang();
  document.querySelectorAll(".brand-name").forEach(e=>e.textContent=t("brand_name"));
  document.querySelectorAll(".brand-sub").forEach(e=>e.textContent=t("brand_sub"));
  const lt=document.getElementById("lang-btn-top"); if(lt) lt.textContent=langBtnLabel();
  const lo=document.getElementById("logout-btn");
  if(lo){
    lo.textContent = currentUser ? t("log_out") : t("sign_in");
    // Guest: make "Sign in" a prominent accent button. Signed in: keep "Log out" subtle.
    lo.classList.toggle("btn-primary", !currentUser);
    lo.classList.toggle("btn-ghost", !!currentUser);
  }
  const gl=document.getElementById("auth-guest-link"); if(gl) gl.textContent=t("continue_guest");
  const rb=document.getElementById("reset-month-btn"); if(rb) rb.textContent=t("reset_month");
  const cm=document.getElementById("contact-label"); if(cm) cm.textContent=t("contact_me");
  const fab=document.getElementById("fab-add"); if(fab) fab.setAttribute("aria-label",t("add_expense"));
  renderThemeIcons();
  applyAuthLang();
}
function applyAuthLang(){
  const ul=document.getElementById("auth-username-label"); if(ul) ul.textContent=t("username");
  const pl=document.getElementById("auth-password-label"); if(pl) pl.textContent=t("password");
  const ui_=document.getElementById("auth-username"); if(ui_) ui_.placeholder=t("enter_username");
  const pi=document.getElementById("auth-password"); if(pi) pi.placeholder=t("enter_password");
  const tl=document.getElementById("tab-login"); if(tl) tl.textContent=t("login");
  const ts=document.getElementById("tab-signup"); if(ts) ts.textContent=t("tab_signup");
  if(typeof authMode!=="undefined" && document.getElementById("auth-title")) setAuthMode(authMode);
}
function setLang(l){
  state.settings.lang = l;
  applyStaticLang();
  const loggedIn = document.getElementById("auth-overlay").hasAttribute("hidden");
  if(loggedIn){ render(); save(); }
}

/* ---------- ICONS (inline SVG) ---------- */
const I = {
  dash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>',
  tx:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M3 12h18M3 18h12"/></svg>',
  budget:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 14l3-3 3 2 4-5"/></svg>',
  bills:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  goals:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4v16h16v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>',
  trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  sun:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
  inbox:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/></svg>'
};

const PALETTE = ["#3b82f6","#ef4444","#22c55e","#f0b429","#a855f7","#06b6d4","#ec4899","#f97316","#14b8a6","#8b5cf6","#84cc16","#e11d48"];

/* ---------- DEFAULT DATA ---------- */
function defaultData(){
  return {
    version:1,
    settings:{ theme:"dark", lang:"ar", monthlyBudget:0, categoryBudgets:{} },
    categories:[
      {id:"c_salary",  name:"Salary",        type:"income",  color:"#22c55e"},
      {id:"c_free",    name:"Freelance",     type:"income",  color:"#14b8a6"},
      {id:"c_other_in",name:"Other Income",  type:"income",  color:"#84cc16"},
      {id:"c_rent",    name:"Rent",          type:"expense", color:"#ef4444"},
      {id:"c_groc",    name:"Groceries",     type:"expense", color:"#f97316"},
      {id:"c_trans",   name:"Transport",     type:"expense", color:"#3b82f6"},
      {id:"c_ent",     name:"Entertainment", type:"expense", color:"#a855f7"},
      {id:"c_util",    name:"Utilities",     type:"expense", color:"#06b6d4"},
      {id:"c_dine",    name:"Dining",        type:"expense", color:"#ec4899"},
      {id:"c_health",  name:"Health",        type:"expense", color:"#8b5cf6"},
      {id:"c_shop",    name:"Shopping",      type:"expense", color:"#f0b429"},
      {id:"c_bills",   name:"Bills",         type:"expense", color:"#e11d48"}
    ],
    transactions:[],
    bills:[],
    goals:[]
  };
}

/* ---------- STATE ---------- */
let state = defaultData();
let ui = {
  view:"dashboard",
  dashMonth: monthKey(todayISO()),
  budgetMonth: monthKey(todayISO()),
  txMonth: monthKey(todayISO()), // a "YYYY-MM" key, or "all"
  txFilter:"all",                // "all" | "income" | an expense category id
  qaCat:null,
  calY: new Date().getFullYear(), calM: new Date().getMonth()
};

/* Normalize a state object loaded from the server (fill in any missing parts). */
function normalize(d){
  if(!d||!Array.isArray(d.categories)||!Array.isArray(d.transactions)) return defaultData();
  d.settings = Object.assign({theme:"dark",lang:"ar",monthlyBudget:0,categoryBudgets:{}}, d.settings||{});
  d.bills = d.bills||[]; d.goals = d.goals||[];
  return d;
}

/* Debounced save to the server. Rapid edits collapse into one PUT. */
let _saveTimer=null, _savePending=false;
function save(){
  if(!currentUser) return; // guest: data lives in memory only, never persisted
  _savePending=true;
  if(_saveTimer) clearTimeout(_saveTimer);
  _saveTimer=setTimeout(flushSave, 600);
}
async function flushSave(){
  _saveTimer=null;
  if(!_savePending) return;
  _savePending=false;
  try{
    const res=await fetch("/api/data",{
      method:"PUT",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify(state)
    });
    if(res.status===401){ showAuth(); }
  }catch(e){
    _savePending=true; // network hiccup — keep dirty, next edit retries
  }
}
// Best-effort flush of any pending save when leaving the page.
window.addEventListener("beforeunload",()=>{
  if(_savePending){
    fetch("/api/data",{method:"PUT",headers:{"Content-Type":"application/json"},
      body:JSON.stringify(state),keepalive:true});
  }
});
function commit(){ save(); render(); }

/* Wipe the current calendar month's entered data: transactions, goal
   contributions, and bill payment history dated in that month. Budgets,
   categories, and the bills/goals themselves are left untouched. */
function resetCurrentMonth(){
  const mk = monthKey(todayISO());
  if(!confirm(t("c_reset_month", {month: monthLabel(mk)}))) return;
  state.transactions = state.transactions.filter(x => monthKey(x.date) !== mk);
  state.goals.forEach(g => {
    if(Array.isArray(g.contributions))
      g.contributions = g.contributions.filter(c => monthKey(c.date) !== mk);
  });
  state.bills.forEach(b => {
    if(Array.isArray(b.history))
      b.history = b.history.filter(h => monthKey(h.paidOn) !== mk);
  });
  commit();
  toast(t("t_month_reset", {month: monthLabel(mk)}));
}

/* ---------- UTIL ---------- */
function uid(p){ return (p||"id")+"_"+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function fmt(n){
  const v = Number(n)||0;
  return CONFIG.currency+" "+v.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
}
function fmtShort(n){
  const v=Math.abs(Number(n)||0);
  if(v>=1000000) return CONFIG.currency+" "+(v/1000000).toFixed(1)+"M";
  if(v>=10000) return CONFIG.currency+" "+(v/1000).toFixed(1)+"k";
  return fmt(n);
}
function todayISO(){ return localISO(new Date()); }
function localISO(d){ const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,"0"),day=String(d.getDate()).padStart(2,"0"); return `${y}-${m}-${day}`; }
function parseISO(iso){ const [y,m,d]=iso.split("-").map(Number); return new Date(y,m-1,d); }
function monthKey(iso){ return iso.slice(0,7); }
function fmtDate(iso){ return parseISO(iso).toLocaleDateString(dateLocale(),{day:"2-digit",month:"short",year:"numeric"}); }
function monthLabel(mk){ const [y,m]=mk.split("-").map(Number); return new Date(y,m-1).toLocaleDateString(dateLocale(),{month:"long",year:"numeric"}); }
function daysUntil(iso){
  const a=parseISO(todayISO()).getTime(), b=parseISO(iso).getTime();
  return Math.round((b-a)/86400000);
}
function clampDay(y,m,day){ const last=new Date(y,m+1,0).getDate(); return Math.min(day,last); }
function stepDate(d,freq,dir){
  const y=d.getFullYear(),m=d.getMonth(),day=d.getDate();
  if(freq==="weekly") return new Date(y,m,day+7*dir);
  if(freq==="yearly") return new Date(y+dir,m,clampDay(y+dir,m,day));
  // monthly
  const nm=m+dir; return new Date(y,nm,clampDay(y,nm,day));
}
function addPeriod(iso,freq){ return localISO(stepDate(parseISO(iso),freq,1)); }
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function catById(id){ return state.categories.find(c=>c.id===id); }
// Display name for a category: built-in categories (stable ids) translate with
// the language; custom categories show their stored name as typed.
function catName(c){ if(!c) return ""; const k="cat_"+c.id, tr=t(k); return tr===k ? (c.name||"") : tr; }
function ratioClass(r){ return r<0.75?"g":(r<=1?"y":"r"); }

// Append a same-day expense from the quick-entry surfaces. Returns true on success.
function quickAddTx(amount, categoryId, note){
  if(isNaN(amount)||amount<=0){ toast(t("t_enter_amount")); return false; }
  if(!categoryId){ toast(t("t_pick_category")); return false; }
  state.transactions.push({ id:uid("t"), type:"expense", amount, categoryId, date:todayISO(), note:(note||"").trim() });
  toast(t("t_tx_added")); commit(); return true;
}
// Read the Quick-Add Bar inputs, add the transaction, and refocus the amount
// field so the user can keep entering. Shared by the click and Enter handlers.
function submitQuickAdd(){
  if(quickAddTx(getNum("qa-amount"), val("qa-cat"), val("qa-note"))){
    const i=document.getElementById("qa-amount"); if(i) i.focus();
  }
}
// First expense category id, used as the Quick-Add Bar's default selection.
function firstExpenseCat(){ const c=state.categories.find(x=>x.type==="expense"); return c?c.id:null; }

/* ---------- DERIVED ---------- */
function txInMonth(mk){ return state.transactions.filter(t=>monthKey(t.date)===mk); }
function monthIncome(mk){ return txInMonth(mk).filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0); }
function monthExpense(mk){ return txInMonth(mk).filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0); }
function catSpend(catId,mk){ return txInMonth(mk).filter(t=>t.type==="expense"&&t.categoryId===catId).reduce((s,t)=>s+t.amount,0); }
function totalSaved(){ return state.goals.reduce((s,g)=>s+goalSaved(g),0); }
// Sums are rounded to cents so 0.7 + 0.4 compares equal to a 1.1 target.
function cents(n){ return Math.round(n*100)/100; }
function goalSaved(g){ return cents((g.contributions||[]).reduce((s,c)=>s+c.amount,0)); }
function goalSavedInMonth(g,mk){ return cents((g.contributions||[]).filter(c=>monthKey(c.date)===mk).reduce((s,c)=>s+c.amount,0)); }

/* ---------- GOAL PLANNING (recommendation + pace tracking) ---------- */
// Month keys for the current month and the n-1 months before it.
function recentMonthKeys(n){
  const d=new Date(), out=[];
  for(let i=0;i<n;i++) out.push(localISO(new Date(d.getFullYear(), d.getMonth()-i, 1)).slice(0,7));
  return out;
}
// Typical monthly income: averaged over the recent months (current + previous 3)
// that recorded any income. 0 when no income has been entered.
function monthlyIncome(){
  const months=recentMonthKeys(4).filter(mk=>monthIncome(mk)>0);
  if(!months.length) return 0;
  return months.reduce((s,mk)=>s+monthIncome(mk),0)/months.length;
}
// Calendar months of saving from this month up to the target date's month
// (Nov 2026 → Nov 2027 = 12). Min 1 while the date is still ahead, 0 once it
// has passed, null when there is no date.
function monthsLeft(deadline){
  if(!deadline) return null;
  if(daysUntil(deadline)<0) return 0;
  const now=new Date(), d=parseISO(deadline);
  return Math.max(1, (d.getFullYear()-now.getFullYear())*12 + (d.getMonth()-now.getMonth()));
}
function addMonthsISO(iso,n){
  const d=parseISO(iso), y=d.getFullYear(), m=d.getMonth()+n;
  return localISO(new Date(y, m, clampDay(y, m, d.getDate())));
}
// Saved before the current month began.
function goalSavedBefore(g){ return g ? cents(goalSaved(g)-goalSavedInMonth(g, monthKey(todayISO()))) : 0; }
// Amount requested for THIS month: what was still needed when the month began,
// split evenly over the months left (24,000 over 12 months = 2,000).
// Rounded up to the cent so the goal is reached on time. 0 when the goal is
// reached, has no date, or its date has passed.
function monthlyFor(target, savedBefore, deadline){
  const remaining=Math.max(0, cents(target-savedBefore));
  const months=monthsLeft(deadline);
  if(!(target>0) || remaining<=0 || !months) return 0;
  return Math.ceil(remaining/months*100)/100;
}
// Monthly saving for a goal.
//   requested = this month's amount (fixed from the start-of-month balance)
//   monthly   = amount to pay per month from now on. Once something has been
//               paid this month, it is recalculated: what is still needed is
//               spread over the months after this one. Paying less than
//               requested therefore raises the amount for the coming months
//               (24,000 / 12 = 2,000; pay 1,500 → 22,500 / 11 = 2,045.46).
function recommendContribution(target, saved, savedBefore, deadline){
  if(!(target>0)) return {state:"notarget"};
  const remaining=cents(target-saved);
  if(remaining<=0) return {state:"done"};
  const months=monthsLeft(deadline);
  if(months===null) return {state:"nodate"};
  if(months===0) return {state:"overdue"};
  const requested=monthlyFor(target, savedBefore, deadline);
  const paidNow=cents(saved-savedBefore);
  const monthly = paidNow>0 ? Math.ceil(remaining/Math.max(1,months-1)*100)/100 : requested;
  return {state:"ok", months, deadline, requested, paidNow, monthly,
    underpaid: paidNow>0 && paidNow<requested, income:monthlyIncome()};
}
function goalRec(g){ return recommendContribution(g.target, goalSaved(g), goalSavedBefore(g), g.deadline); }
// This month's requested amount for a goal (what the monthly budget plans for).
function goalMonthly(g){
  if(goalSaved(g)>=g.target) return 0; // reached
  return monthlyFor(g.target, goalSavedBefore(g), g.deadline);
}
// Total requested this month across all active goals (optionally excluding one).
function plannedSavings(excludeId){
  return cents(state.goals.filter(g=>g.id!==excludeId).reduce((s,g)=>s+goalMonthly(g),0));
}
// When the goal effectively started: its creation date or earliest contribution.
function goalStart(g){
  const ds=(g.contributions||[]).map(c=>c.date).filter(Boolean);
  if(g.createdAt) ds.push(g.createdAt);
  const today=todayISO();
  const first=ds.length ? ds.sort()[0] : today;
  return first<today ? first : today; // never in the future (future-dated contributions)
}
// Compare actual contributions to a straight-line pace from start to deadline.
// key: reached | none (no deadline) | ahead | on_track | behind (overdue flag when past due)
function goalStatus(g){
  const saved=goalSaved(g);
  if(g.target>0 && saved>=g.target) return {key:"reached"};
  if(!g.deadline || !(g.target>0)) return {key:"none"};
  if(daysUntil(g.deadline)<0) return {key:"behind", overdue:true};
  const start=parseISO(goalStart(g)).getTime(), end=parseISO(g.deadline).getTime();
  const now=parseISO(todayISO()).getTime(), span=end-start;
  const frac=span>0 ? Math.min(1, Math.max(0, (now-start)/span)) : 1;
  const expected=g.target*frac, diff=saved-expected, tol=g.target*0.05;
  const key=diff>tol ? "ahead" : (diff<-tol ? "behind" : "on_track");
  return {key, expected, diff, frac};
}
function statusPill(st){
  if(st.key==="reached")  return `<span class="pill pill-g">${t('reached')}</span>`;
  if(st.key==="ahead")    return `<span class="pill pill-a">${t('st_ahead')}</span>`;
  if(st.key==="on_track") return `<span class="pill pill-g">${t('st_on_track')}</span>`;
  if(st.key==="behind")   return st.overdue ? `<span class="pill pill-r">${t('st_past_due')}</span>`
                                            : `<span class="pill pill-y">${t('st_behind')}</span>`;
  return "";
}

function billStatus(b){
  // returns {state:'paid'|'overdue'|'soon'|'later', days}
  if(b.recurring==="none" && b.paid) return {state:"paid",days:null};
  const d = daysUntil(b.dueDate);
  if(d<0) return {state:"overdue",days:d};
  if(d<=7) return {state:"soon",days:d};
  return {state:"later",days:d};
}
function upcomingBills(){ // overdue + due within 7 days, active
  return state.bills.filter(b=>{ const s=billStatus(b); return s.state==="overdue"||s.state==="soon"; });
}

/* ============================================================
   RENDER
   ============================================================ */
const NAV = [
  {id:"dashboard",label:"Dashboard",icon:I.dash},
  {id:"transactions",label:"Transactions",icon:I.tx},
  {id:"budget",label:"Budget",icon:I.budget},
  {id:"bills",label:"Bills",icon:I.bills},
  {id:"goals",label:"Goals",icon:I.goals}
];

function renderNav(){
  const nBadge = upcomingBills().length;
  document.getElementById("nav").innerHTML = NAV.map(n=>{
    const active = ui.view===n.id?"active":"";
    const badge = (n.id==="bills"&&nBadge)?`<span class="nav-badge">${nBadge}</span>`:"";
    return `<button class="nav-btn ${active}" data-action="nav" data-view="${n.id}">${n.icon}<span class="lbl">${t('nav_'+n.id)}</span>${badge}</button>`;
  }).join("");
}

function renderThemeIcons(){
  const dark = state.settings.theme==="dark";
  const ic = dark?I.sun:I.moon;
  const sideIc = document.getElementById("theme-icon");
  if(sideIc){ sideIc.innerHTML = `<span style="width:16px;height:16px;display:inline-block">${ic}</span>`; }
  const lbl = document.getElementById("theme-label");
  if(lbl) lbl.textContent = dark?t("light_mode"):t("dark_mode");
  const top = document.getElementById("theme-icon-top");
  if(top) top.innerHTML = ic;
}

/* ---------- DASHBOARD FX (count-up + drifting particles) ---------- */
let _dashRAF=null,_dashCleanup=null;
function prefersReduce(){ return !!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
function fmtCount(v,kind){ return kind==="int"?String(Math.round(v)):fmt(v); }
function runCountUps(){
  const reduce=prefersReduce();
  document.querySelectorAll("#view [data-count]").forEach(el=>{
    const target=parseFloat(el.dataset.count), kind=el.dataset.kind||"money";
    if(isNaN(target)) return;
    if(reduce){ el.textContent=fmtCount(target,kind); return; }
    const dur=700,t0=performance.now();
    (function tick(now){
      const t=Math.min(1,(now-t0)/dur), e=1-Math.pow(1-t,3);
      el.textContent=fmtCount(target*e,kind);
      if(t<1) requestAnimationFrame(tick);
    })(t0);
  });
}
function stopDashFX(){
  if(_dashRAF){ cancelAnimationFrame(_dashRAF); _dashRAF=null; }
  if(_dashCleanup){ _dashCleanup(); _dashCleanup=null; }
}
function mountDashFX(){
  stopDashFX();
  runCountUps();
  if(prefersReduce()) return;
  const cv=document.querySelector(".hero-canvas"); if(!cv) return;
  const ctx=cv.getContext("2d"), dpr=Math.min(window.devicePixelRatio||1,2);
  let w=1,h=1;
  function resize(){ const r=cv.getBoundingClientRect(); w=Math.max(1,r.width); h=Math.max(1,r.height); cv.width=w*dpr; cv.height=h*dpr; ctx.setTransform(dpr,0,0,dpr,0,0); }
  resize();
  const onResize=()=>resize(); window.addEventListener("resize",onResize);
  const N=Math.max(16,Math.min(44,Math.round(w/28)));
  const accent=(getComputedStyle(document.documentElement).getPropertyValue("--accent")||"#3b82f6").trim();
  const parts=Array.from({length:N},()=>({x:Math.random()*w,y:Math.random()*h,r:1+Math.random()*2.4,s:.2+Math.random()*.55,sway:Math.random()*Math.PI*2,sw:.4+Math.random()*0.5}));
  function loop(){
    ctx.clearRect(0,0,w,h);
    for(const p of parts){
      p.y+=p.s; p.sway+=0.012; p.x+=Math.sin(p.sway)*p.sw*0.6;
      if(p.y>h+5){ p.y=-5; p.x=Math.random()*w; }
      ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,6.2832);
      ctx.fillStyle=accent; ctx.globalAlpha=0.08+(p.r/3.4)*0.16; ctx.fill();
    }
    ctx.globalAlpha=1;
    _dashRAF=requestAnimationFrame(loop);
  }
  loop();
  _dashCleanup=()=>window.removeEventListener("resize",onResize);
}

function render(){
  document.documentElement.setAttribute("data-theme", state.settings.theme);
  applyLang();
  renderNav();
  renderThemeIcons();
  document.getElementById("page-title").textContent = t('nav_'+ui.view);
  const v = document.getElementById("view");
  if(ui.view==="dashboard") v.innerHTML = viewDashboard();
  else if(ui.view==="transactions") v.innerHTML = viewTransactions();
  else if(ui.view==="budget") v.innerHTML = viewBudget();
  else if(ui.view==="bills") v.innerHTML = viewBills();
  else if(ui.view==="goals") v.innerHTML = viewGoals();

  if(ui.view==="dashboard") mountDashFX(); else stopDashFX();
  // The dashboard is for income only, so the floating "add expense" button hides there.
  const fab=document.getElementById("fab-add"); if(fab) fab.hidden = ui.view==="dashboard";
}

/* ---------------- QUICK ADD ---------------- */
function quickAddBar(){
  const cats=state.categories.filter(c=>c.type==="expense");
  if(!ui.qaCat||!cats.some(c=>c.id===ui.qaCat)) ui.qaCat=firstExpenseCat();
  const opts=cats.map(c=>`<option value="${c.id}"${c.id===ui.qaCat?" selected":""}>${esc(catName(c))}</option>`).join("");
  return `<div class="qadd qadd-desktop">
      <span class="qadd-cur">${CONFIG.currency}</span>
      <input id="qa-amount" class="input qadd-amt" type="text" inputmode="decimal"
        placeholder="0.00" autocomplete="off">
      <select id="qa-cat" class="input qadd-cat" data-action="qa-cat">${opts}</select>
      <input id="qa-note" class="input qadd-note" type="text" maxlength="120" autocomplete="off"
        placeholder="${t('note_optional')}">
      <button class="btn btn-primary" data-action="qadd">${I.plus} ${t('add')}</button>
    </div>
    <button class="btn btn-primary qadd-mobile" data-action="add-expense">${I.plus} ${t('add_expense')}</button>`;
}

/* One-screen entry sheet, used to add an expense, add income, and edit either.
   Everything sits on a single screen in the order it is filled in: amount
   (focused, with the Add button beside it so it stays above the phone
   keyboard), category chips, then the optional note and date. The type is
   fixed by how the sheet was opened, so there is no expense/income switch. */
function entrySheet(o){
  o=o||{};
  const tx=o.tx||null, type=tx?tx.type:(o.type||"expense");
  const cats=state.categories.filter(c=>c.type===type);
  let sel=tx?tx.categoryId:(type==="expense"?ui.qaCat:null);
  if(!cats.some(c=>c.id===sel)) sel=cats[0]?cats[0].id:"";
  const date=tx?tx.date:todayISO();
  const chips=cats.map(c=>`<button type="button" class="chip cat-chip${c.id===sel?" on":""}" style="--c:${esc(c.color)}"
      data-action="en-cat" data-id="${c.id}" aria-pressed="${c.id===sel}"><span class="dot"></span>${esc(catName(c))}</button>`).join("");
  const title=tx?`${t('edit')} ${t('transaction')}`:(type==="income"?t('add_income'):t('add_expense'));
  showModal(`<form class="modal entry" data-action="save-entry" data-id="${tx?tx.id:""}" novalidate>
    <div class="modal-head"><h2>${title}</h2><button type="button" class="icon-btn" data-action="close">${I.x}</button></div>
    <div class="modal-body">
      <input type="hidden" id="en-type" value="${type}">
      <input type="hidden" id="en-cat" value="${sel}">
      <div class="entry-amt">
        <label class="entry-amt-box" for="en-amount"><span class="entry-cur">${CONFIG.currency}</span>
          <input id="en-amount" class="entry-amt-input" type="text" inputmode="decimal" autocomplete="off"
            enterkeyhint="done" placeholder="0.00" value="${tx?tx.amount:""}" autofocus></label>
        <button type="submit" class="btn btn-primary entry-go">${tx?t('save'):I.plus+" "+t('add')}</button>
      </div>
      ${type==="income"?"":`${cats.length?`<div class="chips entry-cats">${chips}</div>`:""}
      <input id="en-note" class="input" type="text" maxlength="120" autocomplete="off" enterkeyhint="done"
        value="${tx?esc(tx.note||""):""}" placeholder="${t('note_optional')}" aria-label="${t('note_optional')}">`}
      <div class="entry-date">
        <button type="button" class="chip" data-action="en-day" data-day="0">${t('today_btn')}</button>
        <button type="button" class="chip" data-action="en-day" data-day="-1">${t('yesterday')}</button>
        <input id="en-date" class="input" type="date" value="${date}" data-action="en-date" aria-label="${t('date')}">
      </div>
    </div>
  </form>`);
  syncEntryDayChips();
}
function dayOffsetISO(n){ const d=new Date(); return localISO(new Date(d.getFullYear(),d.getMonth(),d.getDate()+n)); }
// Light up the Today / Yesterday chip that matches the date field.
function syncEntryDayChips(){
  const v=val("en-date");
  document.querySelectorAll('[data-action="en-day"]').forEach(b=>
    b.classList.toggle("on", dayOffsetISO(Number(b.dataset.day))===v));
}

/* ---------------- BUDGET SNAPSHOT ---------------- */
function budgetSnapshot(mk){
  const budget=state.settings.monthlyBudget||0;
  const cb=state.settings.categoryBudgets||{};
  const rows=state.categories.filter(c=>c.type==="expense"&&cb[c.id]>0).map(c=>{
    const spent=catSpend(c.id,mk), b=cb[c.id], r=b>0?spent/b:0, cls=ratioClass(r);
    return {c,spent,b,r,cls};
  }).sort((a,b)=>b.r-a.r);

  if(!budget && rows.length===0){
    return `<div class="card mt16"><div class="card-title">${t('budget_snapshot')}</div>
      <div class="snap-empty"><p class="muted">${t('snap_empty')}</p>
      <button class="btn btn-primary mt8" data-action="edit-budgets">${t('set_budgets')}</button></div></div>`;
  }
  const spentTotal=monthExpense(mk), left=budget-spentTotal;
  const big = budget
    ? `<div class="snap-big ${left<0?'txt-r':'txt-g'}">${fmt(left)}</div>
       <div class="small faint">${t('left_to_spend',{x:fmt(budget)})}</div>`
    : `<div class="snap-big faint">${fmtShort(spentTotal)}</div><div class="small faint">${t('spent_this_month')}</div>`;
  const bars = rows.length ? rows.map(r=>`<div class="snap-row">
      <div class="between small"><span class="fw7"><span class="dot" style="background:${r.c.color}"></span> ${esc(catName(r.c))}</span>
        <span class="tnum muted">${fmt(r.spent)} / ${fmt(r.b)}</span></div>
      <div class="bar mt8"><div class="bar-fill fill-${r.cls}" style="width:${(Math.min(r.r,1)*100).toFixed(1)}%"></div></div>
    </div>`).join("")
    : `<div class="snap-empty"><p class="muted">${t('snap_no_cats')}</p>
       <button class="btn btn-sm btn-primary mt8" data-action="edit-budgets">${t('set_budgets')}</button></div>`;
  return `<div class="card mt16"><div class="card-title">${t('budget_snapshot')}
      <span class="faint" style="text-transform:none;font-weight:600">${monthLabel(mk)}</span></div>
      <div class="mb16">${big}</div>${bars}</div>`;
}

/* ---------------- DASHBOARD ---------------- */
function viewDashboard(){
  const mk = ui.dashMonth;
  const inc = monthIncome(mk), exp = monthExpense(mk);
  const budget = state.settings.monthlyBudget||0;
  const remainingAmt = inc - exp; // money left = income earned minus what was spent
  const up = upcomingBills();
  const overdue = up.filter(b=>billStatus(b).state==="overdue");
  const soon = up.filter(b=>billStatus(b).state==="soon");

  // summary cards
  const cards = `
    <div class="summary-grid grid">
      <div class="stat anim-in" style="animation-delay:.05s"><div class="stat-accent" style="background:var(--green)"></div>
        <div class="stat-label">${t('income')}</div>
        <div class="stat-value txt-g" data-count="${inc}" data-kind="money">${fmt(inc)}</div>
        <div class="stat-sub">${monthLabel(mk)}</div></div>
      <div class="stat anim-in" style="animation-delay:.12s"><div class="stat-accent" style="background:var(--red)"></div>
        <div class="stat-label">${t('expenses')}</div>
        <div class="stat-value txt-r" data-count="${exp}" data-kind="money">${fmt(exp)}</div>
        <div class="stat-sub">${monthLabel(mk)}</div></div>
      <div class="stat anim-in" style="animation-delay:.19s"><div class="stat-accent" style="background:${remainingAmt<0?'var(--red)':'var(--green)'}"></div>
        <div class="stat-label">${t('remaining_amount')}</div>
        <div class="stat-value ${remainingAmt<0?'txt-r':'txt-g'}" data-count="${remainingAmt}" data-kind="money">${fmt(remainingAmt)}</div>
        <div class="stat-sub">${t('inc_minus_exp')}</div></div>
      <div class="stat anim-in" style="animation-delay:.26s"><div class="stat-accent" style="background:${up.length?'var(--yellow)':'var(--border-2)'}"></div>
        <div class="stat-label">${t('upcoming_bills')}</div>
        <div class="stat-value" data-count="${up.length}" data-kind="int">${up.length}</div>
        <div class="stat-sub">${t('due_overdue_7')}</div></div>
    </div>`;

  // alerts
  let alerts="";
  if(up.length){
    const items = [...overdue,...soon].map(b=>{
      const s=billStatus(b);
      const cls = s.state==="overdue"?"pill-r":"pill-y";
      const txt = s.state==="overdue"? t('d_overdue',{n:Math.abs(s.days)}) : (s.days===0?t('due_today'):t('in_nd',{n:s.days}));
      return `<div class="between" style="padding:9px 0;border-bottom:1px solid var(--border)">
        <div class="flex"><span class="pill ${cls}">${txt}</span>
          <div><div class="fw7">${esc(b.name)}</div><div class="small faint">${fmtDate(b.dueDate)}</div></div></div>
        <div class="flex"><span class="tnum fw7">${fmt(b.amount)}</span>
          <button class="btn btn-sm btn-primary" data-action="pay-bill" data-id="${b.id}">${I.check}${t('pay')}</button></div>
      </div>`;
    }).join("");
    alerts = `<div class="card mt16 anim-in" style="animation-delay:.30s"><div class="card-title"><span class="card-title-l">${I.alert} ${t('bill_reminders')}</span></div>${items}</div>`;
  }

  // charts row
  const dash = `
    <div class="dash-grid grid mt16">
      <div class="card anim-in" style="animation-delay:.33s">
        <div class="card-title">${t('spending_by_cat')} <span class="faint" style="text-transform:none;font-weight:600">${monthLabel(mk)}</span></div>
        ${donutChart(mk)}
      </div>
      <div class="card anim-in" style="animation-delay:.40s">
        <div class="card-title">${t('inc_vs_exp')} <span class="faint" style="text-transform:none;font-weight:600">${t('last_6_months')}</span></div>
        ${barChart()}
      </div>
    </div>`;

  // savings overview (goals reflected on dashboard)
  let savings="";
  if(state.goals.length){
    const rows = state.goals.map(g=>{
      const saved=goalSaved(g), pct=g.target>0?Math.min(saved/g.target,1):0;
      return `<div style="margin-bottom:12px">
        <div class="between small"><span class="flex" style="gap:8px;min-width:0"><span class="fw7">${esc(g.name)}</span>${statusPill(goalStatus(g))}</span>
          <span class="tnum muted">${fmt(saved)} / ${fmt(g.target)}</span></div>
        <div class="bar mt8"><div class="bar-fill fill-g" style="width:${(pct*100).toFixed(1)}%"></div></div>
      </div>`;
    }).join("");
    savings = `<div class="card mt16 anim-in" style="animation-delay:.46s"><div class="card-title">${t('savings_goals')}
      <span class="faint" style="text-transform:none;font-weight:600">${t('saved_total',{x:fmt(totalSaved())})}</span></div>${rows}</div>`;
  }

  const net=inc-exp;
  const hh=new Date().getHours();
  const greet=t(hh<12?"good_morning":(hh<18?"good_afternoon":"good_evening"));
  const greetName=currentUser?esc(currentUser):t('guest');
  const todayLong=new Date().toLocaleDateString(dateLocale(),{weekday:"long",day:"numeric",month:"long"});
  const upA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  const dnA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg>';
  const WAVE='M0,34 Q75,17 150,34 T300,34 T450,34 T600,34 T750,34 T900,34 T1050,34 T1200,34 V60 H0 Z';
  const hero=`
    <div class="hero anim-in">
      <div class="hero-aurora"></div>
      <canvas class="hero-canvas"></canvas>
      <div class="hero-wave">
        <svg class="wave-b" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="${WAVE}"/></svg>
        <svg class="wave-a" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="${WAVE}"/></svg>
      </div>
      <div class="hero-content between wrap" style="gap:16px">
        <div>
          <div class="hero-greet">${greet}, ${greetName} · ${todayLong}</div>
          <div class="hero-title">${t('heres_your_money',{m:monthLabel(mk)})}</div>
          <div class="hero-net ${net>=0?'txt-g':'txt-r'}" data-count="${net}" data-kind="money">${fmt(net)}</div>
          <div class="hero-net-label ${net>=0?'txt-g':'txt-r'}">${net>=0?upA:dnA} ${t('net')}</div>
        </div>
        <div class="flex wrap" style="gap:10px">
          <input type="month" class="input" style="width:auto" value="${mk}" data-action="dash-month">
          <button class="btn btn-primary" data-action="add-income">${I.plus} ${t('add_income')}</button>
        </div>
      </div>
    </div>`;
  return `${hero}${cards}${budgetSnapshot(mk)}${alerts}${dash}${savings}`;
}

/* ---------------- DONUT ---------------- */
function polar(cx,cy,r,deg){ const a=(deg-90)*Math.PI/180; return [cx+r*Math.cos(a),cy+r*Math.sin(a)]; }
function donutSeg(cx,cy,rO,rI,start,end){
  const [x1,y1]=polar(cx,cy,rO,end),[x2,y2]=polar(cx,cy,rO,start);
  const [x3,y3]=polar(cx,cy,rI,start),[x4,y4]=polar(cx,cy,rI,end);
  const large=(end-start)>180?1:0;
  return `M${x1} ${y1} A${rO} ${rO} 0 ${large} 0 ${x2} ${y2} L${x3} ${y3} A${rI} ${rI} 0 ${large} 1 ${x4} ${y4} Z`;
}
function donutChart(mk){
  const data = state.categories
    .filter(c=>c.type==="expense")
    .map(c=>({name:catName(c),color:c.color,val:catSpend(c.id,mk)}))
    .filter(d=>d.val>0)
    .sort((a,b)=>b.val-a.val);
  const total = data.reduce((s,d)=>s+d.val,0);
  if(!total) return `<div class="empty">${I.inbox}<div>${t('no_expenses_month')}</div></div>`;
  const cx=90,cy=90,rO=82,rI=52;
  let segs="";
  if(data.length===1){
    segs = `<circle cx="${cx}" cy="${cy}" r="${(rO+rI)/2}" fill="none" stroke="${data[0].color}" stroke-width="${rO-rI}"/>`;
  } else {
    let ang=0;
    segs = data.map(d=>{
      const sweep=d.val/total*360, end=ang+sweep;
      const p=donutSeg(cx,cy,rO,rI,ang,end-0.6); ang=end;
      return `<path d="${p}" fill="${d.color}"/>`;
    }).join("");
  }
  const legend = data.map(d=>`<div class="legend-row"><span class="dot" style="background:${d.color}"></span>
    <span class="legend-name">${esc(d.name)}</span>
    <span class="legend-val tnum">${fmt(d.val)}</span>
    <span class="faint small tnum" style="width:42px;text-align:right">${(d.val/total*100).toFixed(0)}%</span></div>`).join("");
  return `<div class="flex wrap" style="gap:20px;align-items:center">
    <div style="position:relative;width:180px;height:180px;flex-shrink:0">
      <svg viewBox="0 0 180 180" width="180" height="180">${segs}</svg>
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none">
        <div class="faint small">${t('total')}</div><div class="fw7" style="font-size:16px">${fmtShort(total)}</div></div>
    </div>
    <div class="legend" style="flex:1;min-width:200px">${legend}</div>
  </div>`;
}

/* ---------------- BAR CHART ---------------- */
function barChart(){
  const months=[]; const now=new Date();
  for(let i=5;i>=0;i--){ const d=new Date(now.getFullYear(),now.getMonth()-i,1); months.push(localISO(d).slice(0,7)); }
  const rows = months.map(mk=>({mk,inc:monthIncome(mk),exp:monthExpense(mk)}));
  const max = Math.max(1,...rows.map(r=>Math.max(r.inc,r.exp)));
  const W=440,H=190,pad=26,bw=18,gap=6;
  const colW=(W-pad)/6, chartH=H-34;
  let bars="";
  rows.forEach((r,i)=>{
    const x0=pad+i*colW+colW/2;
    const ih=(r.inc/max)*chartH, eh=(r.exp/max)*chartH;
    const yb=H-22;
    bars+=`<rect x="${x0-bw-gap/2}" y="${yb-ih}" width="${bw}" height="${Math.max(0,ih)}" rx="3" fill="var(--green)"/>`;
    bars+=`<rect x="${x0+gap/2}" y="${yb-eh}" width="${bw}" height="${Math.max(0,eh)}" rx="3" fill="var(--red)"/>`;
    const lbl=parseISO(r.mk+"-01").toLocaleDateString(dateLocale(),{month:"short"}); // local, not UTC
    bars+=`<text x="${x0}" y="${H-6}" text-anchor="middle" font-size="11" fill="var(--text-faint)">${lbl}</text>`;
  });
  const anyData = rows.some(r=>r.inc||r.exp);
  if(!anyData) return `<div class="empty">${I.inbox}<div>${t('no_transactions_yet')}</div></div>`;
  return `<div class="scroll-x"><svg viewBox="0 0 ${W} ${H}" width="100%" style="min-width:320px;display:block">
    <line x1="${pad}" y1="${H-22}" x2="${W}" y2="${H-22}" stroke="var(--border)"/>
    ${bars}</svg></div>
    <div class="flex" style="gap:18px;justify-content:center;margin-top:6px">
      <span class="legend-row"><span class="dot" style="background:var(--green)"></span><span class="small muted">${t('income')}</span></span>
      <span class="legend-row"><span class="dot" style="background:var(--red)"></span><span class="small muted">${t('expenses')}</span></span>
    </div>`;
}

/* ---------------- TRANSACTIONS ---------------- */
function shiftMonth(mk,dir){ const [y,m]=mk.split("-").map(Number); return localISO(new Date(y,m-1+dir,1)).slice(0,7); }
/* Filtering is two taps at most: step the month with the arrows (or switch to
   all months), then tap one chip. Chips are built only from what the chosen
   period actually contains, so every chip leads to a non-empty list. */
function viewTransactions(){
  const nowMk=monthKey(todayISO());
  const allMonths=ui.txMonth==="all";
  const period=allMonths?[...state.transactions]:state.transactions.filter(x=>monthKey(x.date)===ui.txMonth);

  const usedCats=new Set(period.filter(x=>x.type==="expense").map(x=>x.categoryId));
  const chipCats=state.categories.filter(c=>c.type==="expense"&&usedCats.has(c.id));
  const hasIncome=period.some(x=>x.type==="income");
  // A filter left over from another month that has nothing here falls back to All.
  if(ui.txFilter==="income" ? !hasIncome : (ui.txFilter!=="all"&&!chipCats.some(c=>c.id===ui.txFilter))) ui.txFilter="all";

  let list=period;
  if(ui.txFilter==="income") list=period.filter(x=>x.type==="income");
  else if(ui.txFilter!=="all") list=period.filter(x=>x.type==="expense"&&x.categoryId===ui.txFilter);
  list=[...list].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));

  const inc=list.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);
  const exp=list.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);

  const chip=(key,label,color)=>`<button type="button" class="chip${color?" cat-chip":""}${ui.txFilter===key?" on":""}"
      ${color?`style="--c:${esc(color)}"`:""} data-action="tx-filter" data-id="${key}" aria-pressed="${ui.txFilter===key}">${color?'<span class="dot"></span>':""}${label}</button>`;
  const chips = (chipCats.length+(hasIncome?1:0))>1
    ? `<div class="chips mb16">${chip("all",t('all'))}${chipCats.map(c=>chip(c.id,esc(catName(c)),c.color)).join("")}${hasIncome?chip("income",t('income'),"var(--green)"):""}</div>`
    : "";

  const rows = list.length? list.map(tx=>{
    const c=catById(tx.categoryId)||{name:t('uncategorized'),color:"#637385"};
    const sign=tx.type==="income"?"+":"−";
    const cls=tx.type==="income"?"txt-g":"txt-r";
    return `<div class="tx-row">
      <span class="dot" style="background:${c.color}"></span>
      <div class="tx-main">
        <div class="tx-cat">${esc(catName(c))}</div>
        ${tx.note?`<div class="tx-note">${esc(tx.note)}</div>`:""}
      </div>
      <div class="tx-date">${fmtDate(tx.date)}</div>
      <div class="tx-amt ${cls}">${sign} ${fmt(tx.amount)}</div>
      <div class="row-actions">
        <button class="icon-btn" data-action="edit-tx" data-id="${tx.id}" title="${t('edit')}">${I.edit}</button>
        <button class="icon-btn" data-action="del-tx" data-id="${tx.id}" title="${t('delete')}">${I.trash}</button>
      </div>
    </div>`;
  }).join("") : `<div class="empty">${I.inbox}<div>${t('no_tx_match')}</div></div>`;

  return `
    ${quickAddBar()}
    <div class="tx-bar">
      <div class="month-step">
        <button class="icon-btn" data-action="tx-month-prev" aria-label="‹">${isRTL()?'›':'‹'}</button>
        <span class="month-step-lbl">${allMonths?t('all_months'):monthLabel(ui.txMonth)}</span>
        <button class="icon-btn" data-action="tx-month-next" aria-label="›"${!allMonths&&ui.txMonth>=nowMk?" disabled":""}>${isRTL()?'‹':'›'}</button>
      </div>
      <button type="button" class="chip${allMonths?" on":""}" data-action="tx-month-all" aria-pressed="${allMonths}">${t('all_months')}</button>
    </div>
    ${chips}
    <div class="flex wrap mb16" style="gap:6px 18px">
      ${ui.txFilter!=="income"?`<span class="small muted">${t('expenses')} <b class="txt-r tnum">${fmt(exp)}</b></span>`:""}
      ${inc>0?`<span class="small muted">${t('income')} <b class="txt-g tnum">${fmt(inc)}</b></span>`:""}
      <span class="small faint">${t('items_count',{n:list.length})}</span>
      <button class="btn btn-sm tx-bar-end" data-action="manage-cats">${t('categories')}</button>
    </div>
    <div class="card">${rows}</div>`;
}

/* ---------------- BUDGET ---------------- */
function viewBudget(){
  const mk=ui.budgetMonth;
  const budget=state.settings.monthlyBudget||0;
  const exp=monthExpense(mk);
  const ratio=budget>0?exp/budget:0;
  const cls=ratioClass(ratio);
  const oRem=budget-exp;
  const oRemTxt = oRem>=0 ? `<span class="muted">${t('x_left',{x:fmt(oRem)})}</span>` : `<span class="txt-r fw7">${t('x_over',{x:fmt(-oRem)})}</span>`;
  const overallBar = budget>0 ? `
    <div class="between mb8"><span class="muted small fw7">${t('total_budget')}</span>
      <span class="tnum fw7 big">${fmt(budget)}</span></div>
    <div class="bar" style="height:12px"><div class="bar-fill fill-${cls}" style="width:${Math.min(ratio*100,100).toFixed(1)}%"></div></div>
    <div class="between small mt8"><span class="tnum muted">${t('x_spent',{x:fmt(exp)})}</span>
      <span class="tnum">${oRemTxt} · <b class="txt-${cls}">${(ratio*100).toFixed(0)}%</b></span></div>`
    : `<div class="empty" style="padding:18px"><div class="muted">${t('no_overall_budget')}</div></div>`;

  const catRows = state.categories.filter(c=>c.type==="expense").map(c=>{
    const b=state.settings.categoryBudgets[c.id]||0;
    if(!b) return "";
    const s=catSpend(c.id,mk); const r=b>0?s/b:0; const cc=ratioClass(r);
    const rem=b-s;
    const remTxt = rem>=0 ? `<span class="muted">${t('x_left',{x:fmt(rem)})}</span>` : `<span class="txt-r fw7">${t('x_over',{x:fmt(-rem)})}</span>`;
    return `<div style="margin-bottom:18px">
      <div class="between mb8"><span class="flex"><span class="dot" style="background:${c.color}"></span><b>${esc(catName(c))}</b></span>
        <span class="tnum fw7">${fmt(b)}</span></div>
      <div class="bar"><div class="bar-fill fill-${cc}" style="width:${Math.min(r*100,100).toFixed(1)}%"></div></div>
      <div class="between small mt8"><span class="tnum muted">${fmt(s)} spent</span>
        <span class="tnum">${remTxt} · <b class="txt-${cc}">${(r*100).toFixed(0)}%</b></span></div>
    </div>`;
  }).join("");
  const anyCat = state.categories.filter(c=>c.type==="expense").some(c=>state.settings.categoryBudgets[c.id]>0);
  const planned = plannedSavings(null);
  const plannedLine = planned>0
    ? `<div class="small muted mt12 tnum">${t('plus_goal_savings',{x:fmt(planned)})}</div>` : "";

  return `
    <div class="between wrap mb16">
      <div class="flex"><label class="small faint fw7">${t('month')}</label>
        <input type="month" class="input" style="width:auto" value="${mk}" data-action="budget-month"></div>
      <button class="btn btn-primary" data-action="edit-budgets">${I.edit} ${t('edit_budgets')}</button>
    </div>
    <div class="card mb16">
      <div class="card-title">${t('overall_budget')} <span class="faint" style="text-transform:none;font-weight:600">${monthLabel(mk)}</span></div>
      ${overallBar}
      ${plannedLine}
    </div>
    <div class="card">
      <div class="card-title">${t('per_cat_budgets')}</div>
      ${anyCat?catRows:`<div class="empty" style="padding:18px"><div class="muted">${t('no_per_cat')}</div></div>`}
    </div>
    ${goalPlanCard(mk)}`;
}

// Budget page: each active goal's automatic monthly saving, with this
// month's actual contributions against it.
function goalPlanCard(mk){
  if(!state.goals.length) return "";
  const plans=state.goals.map(g=>({g, m:goalMonthly(g)})).filter(x=>x.m>0);
  const head=`<div class="card-title">${t('goal_plan_card')} <span class="faint" style="text-transform:none;font-weight:600">${monthLabel(mk)}</span></div>`;
  if(!plans.length){
    return `<div class="card mt16">${head}<div class="empty" style="padding:18px"><div class="muted">${t('goal_plan_empty')}</div>
      <button class="btn btn-sm btn-primary mt12" data-action="nav" data-view="goals">${I.goals} ${t('go_to_goals')}</button></div></div>`;
  }
  let totPlan=0, totSaved=0;
  const rows=plans.map(({g,m})=>{
    const s=goalSavedInMonth(g,mk), r=s/m;
    totPlan+=m; totSaved+=s;
    return `<div style="margin-bottom:18px">
      <div class="between mb8"><b>${esc(g.name)}</b><span class="tnum fw7">${t('plan_per_month',{x:fmt(m)})}</span></div>
      <div class="bar"><div class="bar-fill fill-g" style="width:${Math.min(r*100,100).toFixed(1)}%"></div></div>
      <div class="between small mt8"><span class="tnum muted">${t('saved_this_month',{a:fmt(s),b:fmt(m)})}</span>
        <b class="tnum ${r>=1?'txt-g':''}">${(r*100).toFixed(0)}%</b></div>
    </div>`;
  }).join("");
  return `<div class="card mt16">${head}${rows}
    <div class="between" style="padding-top:12px;border-top:1px solid var(--border)">
      <span class="muted small fw7">${t('goal_plan_total')}</span>
      <span class="tnum fw7">${t('of_amount',{a:fmt(totSaved),b:fmt(totPlan)})}</span></div></div>`;
}

/* ---------------- BILLS ---------------- */
function occurrencesInMonth(b,y,m){
  // Each occurrence is worked out directly from the bill's own day, never by
  // stepping month to month: stepping through a short month used to pull a bill
  // due on the 29th–31st back to the 28th and leave it there for good.
  const due=parseISO(b.dueDate), last=new Date(y,m+1,0).getDate();
  const res=[];
  if(b.recurring==="weekly"){
    for(let d=1;d<=last;d++){ const c=new Date(y,m,d); if(c.getDay()===due.getDay()) res.push(localISO(c)); }
    return res;
  }
  const day=billDay(b);
  if(b.recurring==="monthly"){ res.push(localISO(new Date(y,m,clampDay(y,m,day)))); return res; }
  if(b.recurring==="yearly"){
    if(m===due.getMonth()) res.push(localISO(new Date(y,m,clampDay(y,m,day))));
    return res;
  }
  if(due.getFullYear()===y&&due.getMonth()===m) res.push(localISO(due));
  return res;
}
// Day of the month a bill is really due on (e.g. 31), kept apart from the next
// due date, which may have been clamped to a shorter month (e.g. 28 Feb).
function billDay(b){ return b.anchorDay||parseISO(b.dueDate).getDate(); }
function viewBills(){
  const y=ui.calY,m=ui.calM;
  // reminders
  const up=upcomingBills();
  const overdue=up.filter(b=>billStatus(b).state==="overdue");
  const soon=up.filter(b=>billStatus(b).state==="soon");
  let reminders="";
  if(up.length){
    const mkPill=(b)=>{ const s=billStatus(b); const cls=s.state==="overdue"?"pill-r":"pill-y";
      const lbl=s.state==="overdue"?t('d_overdue',{n:Math.abs(s.days)}):(s.days===0?t('today_short'):t('in_nd',{n:s.days}));
      return `<span class="pill ${cls}">${lbl} · ${esc(b.name)} ${fmt(b.amount)}</span>`; };
    reminders=`<div class="card mb16"><div class="card-title"><span class="card-title-l">${I.alert} ${t('reminders')}</span></div>
      <div class="flex wrap" style="gap:8px">${[...overdue,...soon].map(mkPill).join("")}</div></div>`;
  }

  // calendar
  const first=new Date(y,m,1).getDay();
  const days=new Date(y,m+1,0).getDate();
  const todayStr=todayISO();
  // Weekday headers come from real dates (4 Jan 2026 is a Sunday), so column i
  // is by construction the weekday that getDay() calls i.
  const dow=Array.from({length:7},(_,i)=>
    `<div class="cal-dow">${new Date(2026,0,4+i).toLocaleDateString(dateLocale(),{weekday:"short"})}</div>`).join("");
  const todayLong=new Date().toLocaleDateString(dateLocale(),{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  // map date -> chips
  const dayMap={};
  state.bills.forEach(b=>{
    occurrencesInMonth(b,y,m).forEach(iso=>{
      const dnum=parseISO(iso).getDate();
      (dayMap[dnum]=dayMap[dnum]||[]).push({b,iso});
    });
  });
  let cells="";
  for(let i=0;i<first;i++) cells+=`<div class="cal-cell blank"></div>`;
  for(let d=1;d<=days;d++){
    const iso=`${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    const isToday=iso===todayStr;
    const chips=(dayMap[d]||[]).map(({b,iso})=>{
      const isCurrent = iso===b.dueDate;
      let cls="chip-future", lbl=b.name;
      if(b.recurring==="none"&&b.paid){ cls="chip-paid"; }
      else if(isCurrent){
        const s=billStatus(b);
        cls = s.state==="overdue"?"chip-over":(s.state==="soon"?"chip-soon":"chip-future");
      }
      return `<div class="cal-chip ${cls}" title="${esc(b.name)} · ${fmt(b.amount)}">${esc(b.name)}</div>`;
    }).join("");
    cells+=`<div class="cal-cell ${isToday?'today':''}"><div class="cal-day">${d}</div>${chips}</div>`;
  }

  // full bill list
  const sorted=[...state.bills].sort((a,b)=>{
    const ap=(a.recurring==="none"&&a.paid)?1:0, bp=(b.recurring==="none"&&b.paid)?1:0;
    if(ap!==bp) return ap-bp;
    return a.dueDate.localeCompare(b.dueDate);
  });
  const billRows = sorted.length? sorted.map(b=>{
    const s=billStatus(b); const c=catById(b.categoryId);
    let pill;
    if(s.state==="paid") pill=`<span class="pill pill-g">${t('paid')}</span>`;
    else if(s.state==="overdue") pill=`<span class="pill pill-r">${t('d_overdue',{n:Math.abs(s.days)})}</span>`;
    else if(s.state==="soon") pill=`<span class="pill pill-y">${s.days===0?t('due_today'):t('in_nd',{n:s.days})}</span>`;
    else pill=`<span class="pill pill-n">${t('in_nd',{n:s.days})}</span>`;
    const rec=b.recurring==="none"?t('one_time'):({weekly:t('weekly'),monthly:t('monthly'),yearly:t('yearly')}[b.recurring]);
    const paidCount=(b.history||[]).length;
    return `<div class="tx-row">
      <div class="tx-main">
        <div class="tx-cat">${esc(b.name)} ${pill}</div>
        <div class="tx-note">${rec} · ${fmtDate(b.dueDate)}${c?` · ${esc(catName(c))}`:""}${paidCount?` · ${t('paid_n_times',{n:paidCount})}`:""}</div>
      </div>
      <div class="tx-amt">${fmt(b.amount)}</div>
      <div class="row-actions">
        ${s.state!=="paid"?`<button class="icon-btn" data-action="pay-bill" data-id="${b.id}" title="${t('mark_paid')}">${I.check}</button>`:""}
        <button class="icon-btn" data-action="edit-bill" data-id="${b.id}" title="${t('edit')}">${I.edit}</button>
        <button class="icon-btn" data-action="del-bill" data-id="${b.id}" title="${t('delete')}">${I.trash}</button>
      </div>
    </div>`;
  }).join("") : `<div class="empty">${I.inbox}<div>${t('no_bills_yet')}</div></div>`;

  return `
    <div class="between wrap mb16">
      <div></div>
      <button class="btn btn-primary" data-action="add-bill">${I.plus} ${t('add_bill')}</button>
    </div>
    ${reminders}
    <div class="card mb16">
      <div class="cal-head">
        <button class="icon-btn" data-action="cal-prev">${isRTL()?'›':'‹'}</button>
        <h3>${new Date(y,m).toLocaleDateString(dateLocale(),{month:"long",year:"numeric"})}</h3>
        <button class="icon-btn" data-action="cal-next">${isRTL()?'‹':'›'}</button>
        <button class="btn btn-sm" data-action="cal-today">${t('today_btn')}</button>
      </div>
      <div class="cal-today-line">${t('today_btn')}: <b>${todayLong}</b></div>
      <div class="cal-grid">${dow}${cells}</div>
    </div>
    <div class="card"><div class="card-title">${t('all_bills')}</div>${billRows}</div>`;
}

/* ---------------- GOALS ---------------- */
function ring(pct,color){
  const r=36,c=2*Math.PI*r,off=c*(1-pct);
  return `<svg viewBox="0 0 84 84" width="84" height="84">
    <circle cx="42" cy="42" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="9"/>
    <circle cx="42" cy="42" r="${r}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 42 42)"/>
  </svg>`;
}

// Body of the automatic monthly saving: amount, how it was calculated
// (amount still needed ÷ months left), and how it compares to income.
// Kept short on purpose: the amount to pay each month, and one line saying it
// is calculated from the user's total income.
function recBodyHTML(r){
  const note = r.income>0 ? t('rec_from_income') : t('rec_no_income');
  // paid less than requested this month → amount was raised; say why in one line
  const recalc = r.underpaid
    ? `<div class="small txt-y tnum">${t('rec_recalc',{a:fmt(r.paidNow),b:fmt(r.requested)})}</div>` : "";
  return `<div class="rec-label">${t('rec_title')}</div>
    <div class="rec-amt tnum">${t('rec_save_x',{x:fmt(r.monthly)})}</div>
    ${recalc}<div class="small muted">${note}</div>`;
}

// Automatic monthly saving block for one goal card.
function goalPlanHTML(g, done){
  if(done) return "";
  const r=goalRec(g);
  if(r.state==="nodate") return `<div class="small faint mt12">${t('rec_need_date')}</div>`;
  if(r.state==="overdue") return `<div class="small txt-y mt12">${t('rec_overdue')}</div>`;
  if(r.state!=="ok") return "";
  return `<div class="rec-box">${recBodyHTML(r)}</div>`;
}

function goalCardHTML(g,i){
  const saved=goalSaved(g), pct=g.target>0?Math.min(saved/g.target,1):0;
  const color=PALETTE[i%PALETTE.length];
  const st=goalStatus(g);
  const done=st.key==="reached";
  const remain=Math.max(0,g.target-saved);
  const pctTxt=done?"100":Math.floor(pct*100);
  let deadline="";
  if(g.deadline){
    const du=daysUntil(g.deadline);
    deadline=`<div class="small mt8 ${du<0&&!done?'txt-r':'faint'}">${du<0?(done?"":t('past_due')+" · "):t('n_days_left',{n:du})+" · "}${fmtDate(g.deadline)}</div>`;
  }
  // progress bar colour follows the pace status
  const fill = done||st.key==="ahead"||st.key==="on_track" ? "var(--green)"
             : st.key==="behind" ? (st.overdue?"var(--red)":"var(--yellow)") : color;
  const marker = (st.frac!=null && !done)
    ? `<span class="pace-mark" style="inset-inline-start:${(st.frac*100).toFixed(1)}%" title="${t('pace_marker')}"></span>` : "";
  // the status pill already says on track / behind / ahead; only hint when there is no date
  const stLine = (st.key==="none" && !done) ? t('st_no_date') : "", stCls="faint";

  return `<div class="card">
    <div class="goal-card">
      <div class="ring-wrap">${ring(pct,done?"var(--green)":color)}<div class="ring-pct">${pctTxt}%</div></div>
      <div style="flex:1;min-width:0">
        <div class="between"><div class="big fw7 goal-name">${esc(g.name)}</div>
          <div class="row-actions">
            <button class="icon-btn" data-action="edit-goal" data-id="${g.id}" title="${t('edit')}">${I.edit}</button>
            <button class="icon-btn" data-action="del-goal" data-id="${g.id}" title="${t('delete')}">${I.trash}</button>
          </div></div>
        ${statusPill(st)?`<div class="mt8">${statusPill(st)}</div>`:""}
        ${deadline}
      </div>
    </div>
    <div class="goal-progress">
      <div class="between small"><span class="muted tnum">${t('of_amount',{a:fmt(saved),b:fmt(g.target)})}</span>
        <b class="tnum">${pctTxt}%</b></div>
      <div class="bar goal-bar mt8"><div class="bar-fill" style="width:${(pct*100).toFixed(1)}%;background:${fill}"></div>${marker}</div>
      ${stLine?`<div class="small mt8 ${stCls}">${stLine}</div>`:""}
      <div class="goal-stats">
        <div class="goal-stat" title="${fmt(saved)}"><div class="lbl">${t('goal_contributed')}</div><div class="v txt-g">${fmtShort(saved)}</div></div>
        <div class="goal-stat" title="${fmt(remain)}"><div class="lbl">${t('goal_remaining')}</div><div class="v">${fmtShort(remain)}</div></div>
        <div class="goal-stat"><div class="lbl">${t('goal_completed')}</div><div class="v">${pctTxt}%</div></div>
      </div>
    </div>
    ${goalPlanHTML(g, done)}
    <button class="btn btn-sm btn-primary mt12" data-action="add-contrib" data-id="${g.id}">${I.plus} ${t('add_contribution')}</button>
    ${(g.contributions&&g.contributions.length)?`<div class="mt16"><div class="small faint fw7 mb8">${t('recent_contributions')}</div>
      ${g.contributions.slice().reverse().slice(0,4).map(c=>`<div class="between small" style="padding:5px 0;border-bottom:1px solid var(--border)">
        <span class="muted">${fmtDate(c.date)}</span><span class="tnum fw7 txt-g">+ ${fmt(c.amount)}</span></div>`).join("")}</div>`:""}
  </div>`;
}

function viewGoals(){
  const cards = state.goals.length? state.goals.map(goalCardHTML).join("")
    : `<div class="card"><div class="empty">${I.goals}<div>${t('no_goals_yet')}</div></div></div>`;
  const planned=plannedSavings(null);
  return `
    <div class="between wrap mb16">
      <div class="flex wrap" style="gap:6px 18px">
        <div class="flex"><span class="muted small">${t('total_saved_goals')}</span>
          <b class="big txt-g tnum">${fmt(totalSaved())}</b></div>
        ${planned>0?`<div class="flex"><span class="muted small">${t('goal_plan_total')}</span>
          <b class="tnum">${t('plan_per_month',{x:fmt(planned)})}</b></div>`:""}
      </div>
      <button class="btn btn-primary" data-action="add-goal">${I.plus} ${t('new_goal')}</button>
    </div>
    <div class="grid goals-grid">${cards}</div>`;
}

/* ============================================================
   MODALS
   ============================================================ */
function showModal(html){
  const root=document.getElementById("modal-root");
  root.innerHTML=`<div class="backdrop" data-action="backdrop">${html}</div>`;
  // Focus now, inside the tap that opened the modal: phones only raise the
  // keyboard for a focus made during a user gesture, and ignore `autofocus`
  // on markup inserted after page load.
  const f=root.querySelector("[autofocus]"); if(f) f.focus();
}
function closeModal(){ document.getElementById("modal-root").innerHTML=""; }
function val(id){ const e=document.getElementById(id); return e?e.value:""; }

/* ---- category manager ---- */
function catManagerModal(){
  const rows=state.categories.map(c=>`<div class="tx-row">
    <span class="dot" style="background:${c.color}"></span>
    <div class="tx-main"><div class="tx-cat">${esc(catName(c))}</div>
      <div class="tx-note">${c.type==="income"?t('income'):t('expense')}</div></div>
    <div class="row-actions">
      <button class="icon-btn" data-action="edit-cat" data-id="${c.id}" title="${t('edit')}">${I.edit}</button>
      <button class="icon-btn" data-action="del-cat" data-id="${c.id}" title="${t('delete')}">${I.trash}</button>
    </div></div>`).join("");
  showModal(`<div class="modal modal-wide">
    <div class="modal-head"><h2>${t('manage_categories')}</h2><button class="icon-btn" data-action="close">${I.x}</button></div>
    <div class="modal-body" style="max-height:60vh;overflow:auto">${rows}</div>
    <div class="modal-foot"><button class="btn btn-primary" data-action="add-cat">${I.plus} ${t('new_category')}</button></div>
  </div>`);
}
function catEditModal(cat){
  const editing=!!cat;
  const type=cat?cat.type:"expense";
  const color=cat?cat.color:PALETTE[state.categories.length%PALETTE.length];
  showModal(`<form class="modal" data-action="save-cat" data-id="${cat?cat.id:""}">
    <div class="modal-head"><h2>${editing?t('edit'):t('new_word')} ${t('category_word')}</h2><button type="button" class="icon-btn" data-action="close">${I.x}</button></div>
    <div class="modal-body">
      <div class="field"><label>${t('name')}</label><input id="cat-name" class="input" type="text" maxlength="40" value="${cat?esc(cat.name):''}" required></div>
      <div class="field"><label>${t('type')}</label>
        <div class="seg ${type}" id="cat-type-seg">
          <button type="button" data-type="expense" class="${type==='expense'?'on':''}" data-action="cat-type-toggle">${t('expense')}</button>
          <button type="button" data-type="income" class="${type==='income'?'on':''}" data-action="cat-type-toggle">${t('income')}</button>
        </div><input type="hidden" id="cat-type" value="${type}"></div>
      <div class="field"><label>${t('color')}</label><input id="cat-color" class="input" type="color" value="${color}"></div>
    </div>
    <div class="modal-foot"><button type="button" class="btn" data-action="close">${t('cancel')}</button>
      <button type="submit" class="btn btn-primary">${editing?t('save'):t('add')}</button></div>
  </form>`);
}

/* ---- bill modal ---- */
function billModal(b){
  const editing=!!b;
  const cats=state.categories.filter(c=>c.type==="expense");
  const catOpts=cats.map(c=>`<option value="${c.id}"${b&&b.categoryId===c.id?" selected":(!b&&c.id==='c_bills'?" selected":"")}>${esc(catName(c))}</option>`).join("");
  const rec=b?b.recurring:"monthly";
  const recOpt=(v,l)=>`<option value="${v}"${rec===v?" selected":""}>${l}</option>`;
  showModal(`<form class="modal" data-action="save-bill" data-id="${b?b.id:""}">
    <div class="modal-head"><h2>${editing?t('edit'):t('add')} ${t('bill_word')}</h2><button type="button" class="icon-btn" data-action="close">${I.x}</button></div>
    <div class="modal-body">
      <div class="field"><label>${t('bill_name')}</label><input id="b-name" class="input" type="text" maxlength="60" value="${b?esc(b.name):''}" placeholder="${t('bill_name_ph')}" required></div>
      <div class="row2">
        <div class="field"><label>${t('amount_cur',{c:CONFIG.currency})}</label><input id="b-amount" class="input" type="number" min="0" step="0.01" value="${b?b.amount:''}" required></div>
        <div class="field"><label>${editing?t('next_due_date'):t('due_date')}</label><input id="b-due" class="input" type="date" value="${b?b.dueDate:todayISO()}" required></div>
      </div>
      <div class="row2">
        <div class="field"><label>${t('recurrence')}</label><select id="b-rec" class="input">
          ${recOpt("none",t('one_time'))}${recOpt("weekly",t('weekly'))}${recOpt("monthly",t('monthly'))}${recOpt("yearly",t('yearly'))}</select></div>
        <div class="field"><label>${t('expense_category')}</label><select id="b-cat" class="input">${catOpts}</select></div>
      </div>
      <div class="small faint">${t('bill_paid_note')}${editing?"":t('bill_paid_note_recur')}.</div>
    </div>
    <div class="modal-foot"><button type="button" class="btn" data-action="close">${t('cancel')}</button>
      <button type="submit" class="btn btn-primary">${editing?t('save'):t('add')}</button></div>
  </form>`);
}

/* ---- goal & contribution modals ---- */
function goalModal(g){
  const editing=!!g;
  showModal(`<form class="modal" data-action="save-goal" data-id="${g?g.id:""}">
    <div class="modal-head"><h2>${editing?t('edit'):t('new_word')} ${t('goal_word')}</h2><button type="button" class="icon-btn" data-action="close">${I.x}</button></div>
    <div class="modal-body">
      <div class="field"><label>${t('goal_name')}</label><input id="g-name" class="input" type="text" maxlength="60" value="${g?esc(g.name):''}" placeholder="${t('goal_name_ph')}" required></div>
      <div class="row2">
        <div class="field"><label>${t('target_amount_cur',{c:CONFIG.currency})}</label><input id="g-target" class="input" type="number" min="0" step="0.01" value="${g?g.target:''}" required></div>
        <div class="field"><label>${t('target_date')}</label><input id="g-deadline" class="input" type="date" value="${g&&g.deadline?g.deadline:addMonthsISO(todayISO(),12)}" required></div>
      </div>
      <div id="g-rec"></div>
    </div>
    <div class="modal-foot"><button type="button" class="btn" data-action="close">${t('cancel')}</button>
      <button type="submit" class="btn btn-primary">${editing?t('save'):t('create')}</button></div>
  </form>`);
  renderGoalModalRec();
}
// Live suggestion inside the goal modal, recalculated as target/date change.
function renderGoalModalRec(){
  const box=document.getElementById("g-rec"); if(!box) return;
  const form=box.closest("form"), id=form?form.dataset.id:"";
  const g=id?state.goals.find(x=>x.id===id):null;
  const target=getNum("g-target"), deadline=val("g-deadline");
  const r=recommendContribution(isNaN(target)?0:target, g?goalSaved(g):0, goalSavedBefore(g), deadline||null);
  let html;
  if(r.state==="ok"){
    html=`<div class="rec-box rec-box-modal">${recBodyHTML(r)}</div>`;
  }
  else if(r.state==="overdue") html=`<div class="rec-hint txt-y">${t('rec_overdue')}</div>`;
  else if(r.state==="done") html=`<div class="rec-hint txt-g">${t('rec_already_done')}</div>`;
  else html=`<div class="rec-hint faint">${t('rec_enter_target')}</div>`;
  box.innerHTML=html;
}
// Suggested contribution: what is left of this month's request, otherwise the
// (possibly recalculated) monthly amount.
function contribPrefill(g){
  const r=goalRec(g);
  if(r.state!=="ok") return 0;
  return r.underpaid ? cents(r.requested-r.paidNow) : r.monthly;
}
function contribModal(g){
  showModal(`<form class="modal" data-action="save-contrib" data-id="${g.id}">
    <div class="modal-head"><h2>${t('add_to_goal',{n:esc(g.name)})}</h2><button type="button" class="icon-btn" data-action="close">${I.x}</button></div>
    <div class="modal-body">
      <div class="muted small mb12">${t('saved_so_far',{a:fmt(goalSaved(g)),b:fmt(g.target)})}</div>
      <div class="row2">
        <div class="field"><label>${t('amount_cur',{c:CONFIG.currency})}</label><input id="ct-amount" class="input" type="number" min="0" step="0.01" value="${contribPrefill(g)||''}" required autofocus></div>
        <div class="field"><label>${t('date')}</label><input id="ct-date" class="input" type="date" value="${todayISO()}" required></div>
      </div>
    </div>
    <div class="modal-foot"><button type="button" class="btn" data-action="close">${t('cancel')}</button>
      <button type="submit" class="btn btn-primary">${t('add')}</button></div>
  </form>`);
}

/* ---- budget editor ---- */
function budgetModal(){
  const b=state.settings.monthlyBudget||0;
  const catRows=state.categories.filter(c=>c.type==="expense").map(c=>{
    const v=state.settings.categoryBudgets[c.id]||"";
    return `<div class="field"><label><span class="dot" style="background:${c.color};display:inline-block;margin-right:6px"></span>${esc(catName(c))}</label>
      <input class="input" type="number" min="0" step="0.01" data-cat-budget="${c.id}" value="${v}" placeholder="0.00"></div>`;
  }).join("");
  showModal(`<form class="modal modal-wide" data-action="save-budgets">
    <div class="modal-head"><h2>${t('edit_budgets_title')}</h2><button type="button" class="icon-btn" data-action="close">${I.x}</button></div>
    <div class="modal-body" style="max-height:62vh;overflow:auto">
      <div class="field"><label>${t('overall_monthly_budget_cur',{c:CONFIG.currency})}</label>
        <input id="ov-budget" class="input" type="number" min="0" step="0.01" value="${b||''}" placeholder="0.00"></div>
      <div class="small faint mb12">${t('per_cat_hint')}</div>
      ${catRows}
    </div>
    <div class="modal-foot"><button type="button" class="btn" data-action="close">${t('cancel')}</button>
      <button type="submit" class="btn btn-primary">${t('save_budgets')}</button></div>
  </form>`);
}

/* ---- data menu / import / reset ---- */
/* ---- toast ---- */
function toast(msg){
  const t=document.createElement("div"); t.className="toast"; t.textContent=msg;
  document.getElementById("toast-root").appendChild(t);
  setTimeout(()=>{ t.style.opacity="0"; t.style.transition="opacity .3s"; setTimeout(()=>t.remove(),300); },2200);
}

/* ============================================================
   ACTIONS
   ============================================================ */
// Read an amount the way people type it on a phone: Arabic-Indic or Persian
// digits, an Arabic or comma decimal mark, thousands separators and stray
// spaces are all accepted. Returns NaN for anything that is not a number.
function parseAmount(raw){
  let s=String(raw==null?"":raw).trim()
    .replace(/[٠-٩]/g,d=>d.charCodeAt(0)-0x0660)
    .replace(/[۰-۹]/g,d=>d.charCodeAt(0)-0x06F0)
    .replace(/[\s٬]/g,"").replace(/٫/g,".");
  if(s.includes(",")) s = s.includes(".") ? s.replace(/,/g,"") : s.replace(",",".");
  if(!/^\d*\.?\d+$/.test(s) && !/^\d+\.$/.test(s)) return NaN;
  return Math.round(parseFloat(s)*100)/100;
}
function getNum(id){ return parseAmount(val(id)); }

document.addEventListener("click",e=>{
  const el=e.target.closest("[data-action]"); if(!el) return;
  const a=el.dataset.action, id=el.dataset.id;

  // backdrop / close
  if(a==="backdrop"&&e.target===el){ closeModal(); return; }
  if(a==="close"){ closeModal(); return; }
  if(a==="account"){ if(currentUser) logout(); else { setAuthMode("login"); showAuth(); } return; }
  if(a==="dismiss-auth"){ hideAuth(); return; }
  if(a==="nudge-create"){ closeModal(); setAuthMode("signup"); showAuth(); return; }
  if(a==="nudge-guest"){ closeModal(); return; }

  // nav & theme
  if(a==="nav"){ ui.view=el.dataset.view; render(); window.scrollTo(0,0); document.querySelectorAll(".sidebar,.topbar").forEach(b=>b.classList.remove("nav-hidden")); return; }
  if(a==="theme"){ state.settings.theme=state.settings.theme==="dark"?"light":"dark"; commit(); return; }
  if(a==="lang"){ setLang(curLang()==="ar"?"en":"ar"); return; }
  if(a==="reset-month"){ resetCurrentMonth(); return; }
  if(a==="auth-mode"){ setAuthMode(el.dataset.mode); return; }

  // quick add
  if(a==="qadd"){ submitQuickAdd(); return; }
  if(a==="add-expense"||a==="add-tx"){ entrySheet({type:"expense"}); return; }
  if(a==="add-income"){ entrySheet({type:"income"}); return; }
  if(a==="edit-tx"){ const x=state.transactions.find(t=>t.id===id); if(x) entrySheet({tx:x}); return; }
  if(a==="en-cat"){
    document.getElementById("en-cat").value=id;
    document.querySelectorAll('[data-action="en-cat"]').forEach(b=>{
      const on=b.dataset.id===id; b.classList.toggle("on",on); b.setAttribute("aria-pressed",on); });
    return;
  }
  if(a==="en-day"){
    document.getElementById("en-date").value=dayOffsetISO(Number(el.dataset.day));
    syncEntryDayChips(); return;
  }

  // transaction filters
  if(a==="tx-filter"){ ui.txFilter=id; render(); return; }
  if(a==="tx-month-all"){ ui.txMonth=ui.txMonth==="all"?monthKey(todayISO()):"all"; render(); return; }
  if(a==="tx-month-prev"||a==="tx-month-next"){
    const nowMk=monthKey(todayISO());
    ui.txMonth = ui.txMonth==="all" ? nowMk : shiftMonth(ui.txMonth, a==="tx-month-prev"?-1:1);
    render(); return;
  }

  if(a==="del-tx"){ if(confirm(t("c_del_tx"))){ state.transactions=state.transactions.filter(x=>x.id!==id); commit(); toast(t("t_tx_deleted")); } return; }

  // categories
  if(a==="manage-cats"){ catManagerModal(); return; }
  if(a==="add-cat"){ catEditModal(null); return; }
  if(a==="edit-cat"){ catEditModal(catById(id)); return; }
  if(a==="del-cat"){ deleteCategory(id); return; }
  if(a==="cat-type-toggle"){
    const type=el.dataset.type; document.getElementById("cat-type").value=type;
    document.querySelectorAll("#cat-type-seg button").forEach(b=>b.classList.toggle("on",b.dataset.type===type));
    document.getElementById("cat-type-seg").className="seg "+type; return;
  }

  // budget
  if(a==="edit-budgets"){ budgetModal(); return; }

  // bills
  if(a==="add-bill"){ billModal(null); return; }
  if(a==="edit-bill"){ billModal(state.bills.find(b=>b.id===id)); return; }
  if(a==="del-bill"){ if(confirm(t("c_del_bill"))){ state.bills=state.bills.filter(b=>b.id!==id); commit(); toast(t("t_bill_deleted")); } return; }
  if(a==="pay-bill"){ payBill(id); return; }
  if(a==="cal-prev"){ ui.calM--; if(ui.calM<0){ui.calM=11;ui.calY--;} render(); return; }
  if(a==="cal-next"){ ui.calM++; if(ui.calM>11){ui.calM=0;ui.calY++;} render(); return; }
  if(a==="cal-today"){ const d=new Date(); ui.calY=d.getFullYear(); ui.calM=d.getMonth(); render(); return; }

  // goals
  if(a==="add-goal"){ goalModal(null); return; }
  if(a==="edit-goal"){ goalModal(state.goals.find(g=>g.id===id)); return; }
  if(a==="del-goal"){ if(confirm(t("c_del_goal"))){ state.goals=state.goals.filter(g=>g.id!==id); commit(); toast(t("t_goal_deleted")); } return; }
  if(a==="add-contrib"){ contribModal(state.goals.find(g=>g.id===id)); return; }

});

/* live recalculation of the goal modal's suggestion */
document.addEventListener("input",e=>{
  const tid=e.target&&e.target.id;
  if(tid==="g-target"||tid==="g-deadline") renderGoalModalRec();
});

/* form submits */
document.addEventListener("submit",e=>{
  const form=e.target.closest("[data-action]"); if(!form) return;
  const a=form.dataset.action, id=form.dataset.id;
  e.preventDefault();

  if(a==="save-entry"){
    const amount=getNum("en-amount");
    if(isNaN(amount)||amount<=0){ toast(t("t_enter_amount")); const i=document.getElementById("en-amount"); if(i) i.focus(); return; }
    const type=val("en-type"), categoryId=val("en-cat");
    if(type==="expense"&&!categoryId){ toast(t("t_pick_category")); return; }
    const txn=id&&state.transactions.find(x=>x.id===id);
    // Income has no note field: keep whatever note an edited entry already had.
    const noteEl=document.getElementById("en-note");
    const note=noteEl?noteEl.value.trim():(txn&&txn.note||"");
    const obj={ type, amount, categoryId, date:val("en-date")||todayISO(), note };
    if(txn){ Object.assign(txn,obj); toast(t("t_tx_updated")); }
    else {
      obj.id=uid("t"); state.transactions.push(obj); toast(t("t_tx_added"));
      if(type==="expense") ui.qaCat=categoryId; // next entry starts on the same category
    }
    closeModal(); commit(); return;
  }

  if(a==="save-cat"){
    const name=val("cat-name").trim(); if(!name){ toast(t("t_enter_name")); return; }
    const obj={ name, type:val("cat-type"), color:val("cat-color") };
    if(id){ Object.assign(catById(id),obj); toast(t("t_cat_updated")); reopenCatManager(); }
    else { obj.id=uid("c"); state.categories.push(obj); toast(t("t_cat_added")); reopenCatManager(); }
    save(); render(); return;
  }

  if(a==="save-bill"){
    const amount=getNum("b-amount");
    if(isNaN(amount)||amount<=0){ toast(t("t_enter_amount")); return; }
    const obj={ name:val("b-name").trim(), amount, dueDate:val("b-due"), recurring:val("b-rec"), categoryId:val("b-cat") };
    if(obj.dueDate) obj.anchorDay=parseISO(obj.dueDate).getDate();
    if(id){ const b=state.bills.find(b=>b.id===id); Object.assign(b,obj); toast(t("t_bill_updated")); }
    else { obj.id=uid("b"); obj.history=[]; obj.paid=false; state.bills.push(obj); toast(t("t_bill_added")); }
    closeModal(); commit(); return;
  }

  if(a==="save-goal"){
    const target=getNum("g-target");
    if(isNaN(target)||target<=0){ toast(t("t_enter_target")); return; }
    const deadline=val("g-deadline");
    if(!deadline){ toast(t("t_enter_date")); return; }
    // The monthly saving is never entered: it is calculated from target and date.
    const obj={ name:val("g-name").trim(), target, deadline };
    if(id){
      const g=state.goals.find(g=>g.id===id);
      if(!g.createdAt) g.createdAt=goalStart(g);
      delete g.monthly; delete g.recDismissed; // drop fields from the old manual plan
      Object.assign(g,obj);
      toast(t("t_goal_updated"));
    }
    else {
      obj.id=uid("g"); obj.contributions=[]; obj.createdAt=todayISO();
      state.goals.push(obj); toast(t("t_goal_created"));
    }
    closeModal(); commit(); return;
  }

  if(a==="save-contrib"){
    const amount=getNum("ct-amount");
    if(isNaN(amount)||amount<=0){ toast(t("t_enter_amount")); return; }
    const g=state.goals.find(g=>g.id===id);
    g.contributions=g.contributions||[];
    g.contributions.push({ id:uid("ct"), amount, date:val("ct-date") });
    closeModal(); commit();
    const r=goalRec(g);
    // paid less than this month's request → tell the user the new monthly amount
    toast(r.state==="ok" && r.underpaid ? t("t_recalc",{x:fmt(r.monthly)}) : t("t_contrib_added"));
    return;
  }

  if(a==="save-budgets"){
    const ov=getNum("ov-budget"); state.settings.monthlyBudget=isNaN(ov)?0:ov;
    const cb={};
    document.querySelectorAll("[data-cat-budget]").forEach(inp=>{
      const v=parseFloat(inp.value); if(!isNaN(v)&&v>0) cb[inp.dataset.catBudget]=v;
    });
    state.settings.categoryBudgets=cb;
    closeModal(); commit(); toast(t("t_budgets_saved")); return;
  }
});

/* change handlers (filters, month pickers, file import) */
document.addEventListener("change",e=>{
  const el=e.target.closest("[data-action]"); if(!el) return;
  const a=el.dataset.action;
  if(a==="dash-month"){ ui.dashMonth=el.value||ui.dashMonth; render(); }
  else if(a==="budget-month"){ ui.budgetMonth=el.value||ui.budgetMonth; render(); }
  else if(a==="en-date"){ syncEntryDayChips(); }
  else if(a==="qa-cat"){ ui.qaCat=el.value; } // remember selection; no re-render needed
});

/* ---------- complex action helpers ---------- */
function reopenCatManager(){ /* after add/edit, return to manager list */ catManagerModal(); }

function deleteCategory(id){
  const used=state.transactions.filter(t=>t.categoryId===id).length
            + state.bills.filter(b=>b.categoryId===id).length;
  const cat=catById(id);
  const msg = used? t('c_cat_used',{name:cat.name,n:used})
                  : t('c_del_cat',{name:cat.name});
  if(!confirm(msg)) return;
  if(used){
    const unc=ensureUncategorized(cat.type);
    state.transactions.forEach(t=>{ if(t.categoryId===id) t.categoryId=unc.id; });
    state.bills.forEach(b=>{ if(b.categoryId===id) b.categoryId=ensureUncategorized("expense").id; });
  }
  // clean budget
  delete state.settings.categoryBudgets[id];
  state.categories=state.categories.filter(c=>c.id!==id);
  save(); render(); catManagerModal(); toast(t("t_cat_deleted"));
}
function ensureUncategorized(type){
  let u=state.categories.find(c=>c.name==="Uncategorized"&&c.type===type);
  if(!u){ u={id:uid("c"),name:"Uncategorized",type:type,color:"#637385"}; state.categories.push(u); }
  return u;
}

function payBill(id){
  const b=state.bills.find(b=>b.id===id); if(!b) return;
  const cat=catById(b.categoryId)||ensureUncategorized("expense");
  // log expense dated on the due date being paid
  state.transactions.push({ id:uid("t"), type:"expense", amount:b.amount, categoryId:cat.id, date:b.dueDate, note:t("bill_prefix")+b.name });
  b.history=b.history||[];
  b.history.push({ due:b.dueDate, paidOn:todayISO(), amount:b.amount });
  if(b.recurring==="none"){ b.paid=true; }
  else if(b.recurring==="weekly"){ b.dueDate=addPeriod(b.dueDate,"weekly"); }
  else {
    // Roll forward, then return to the bill's real day so a 31st that was
    // clamped to 28 Feb goes back to 31 Mar instead of staying on the 28th.
    const day=billDay(b); b.anchorDay=day;
    const n=stepDate(parseISO(b.dueDate),b.recurring,1);
    b.dueDate=localISO(new Date(n.getFullYear(),n.getMonth(),clampDay(n.getFullYear(),n.getMonth(),day)));
  }
  commit(); toast(b.recurring==="none"?t("t_bill_paid_logged"):t("t_paid_rolled",{d:fmtDate(b.dueDate)}));
}

/* ---------- keyboard ---------- */
document.addEventListener("keydown",e=>{
  if(e.key==="Escape") closeModal();
  if(e.key==="Enter" && e.target && e.target.id==="qa-amount"){
    e.preventDefault();
    submitQuickAdd();
  }
});

/* ---------- AUTH ---------- */
let authMode="login"; // "login" | "signup"

const $auth = {
  overlay:()=>document.getElementById("auth-overlay"),
  form:()=>document.getElementById("auth-form"),
  user:()=>document.getElementById("auth-username"),
  pass:()=>document.getElementById("auth-password"),
  err:()=>document.getElementById("auth-error"),
  submit:()=>document.getElementById("auth-submit"),
  title:()=>document.getElementById("auth-title"),
  subtitle:()=>document.getElementById("auth-subtitle")
};

function showAuth(){
  $auth.overlay().removeAttribute("hidden");
  $auth.pass().value="";
  authError("");
  slideAuthTabs(document.querySelector(".auth-tab.on"), false);
  $auth.user().focus();
}
function hideAuth(){ $auth.overlay().setAttribute("hidden",""); }
function authError(msg){
  const el=$auth.err();
  if(!msg){ el.hidden=true; el.textContent=""; return; }
  el.hidden=false; el.textContent=msg;
}
function setAuthMode(mode){
  authMode=mode;
  const login = mode==="login";
  $auth.title().textContent   = login ? t("auth_welcome") : t("auth_create");
  $auth.subtitle().textContent= login ? t("auth_login_sub") : t("auth_signup_sub");
  $auth.submit().textContent  = login ? t("login") : t("signup");
  const tl=document.getElementById("tab-login"), ts=document.getElementById("tab-signup");
  if(tl) tl.classList.toggle("on", login);
  if(ts) ts.classList.toggle("on", !login);
  $auth.pass().setAttribute("autocomplete", login ? "current-password" : "new-password");
  slideAuthTabs(login ? tl : ts, true);
  authError("");
}
// Slide the tab indicator onto the active tab, and (optionally) swipe the
// heading in from the active tab's side so switching feels like a swipe.
function slideAuthTabs(active, animateHeading){
  const ind=document.getElementById("auth-tab-indicator"), tabs=document.querySelector(".auth-tabs");
  if(!ind||!tabs||!active||!active.offsetWidth) return; // overlay hidden -> 0 width, skip
  ind.style.width=active.offsetWidth+"px";
  ind.style.transform="translateX("+active.offsetLeft+"px)";
  if(animateHeading && !prefersReduce()){
    const dir=(active.offsetLeft+active.offsetWidth/2 > tabs.clientWidth/2) ? 1 : -1;
    ["auth-title","auth-subtitle"].forEach(id=>{
      const el=document.getElementById(id);
      if(el) el.animate([{opacity:0,transform:"translateX("+(dir*18)+"px)"},{opacity:1,transform:"none"}],
        {duration:280,easing:"cubic-bezier(.2,.75,.25,1)"});
    });
  }
}

async function submitAuth(e){
  if(e) e.preventDefault();
  const username=$auth.user().value.trim();
  const password=$auth.pass().value;
  if(!username||!password){ authError(t("enter_user_pass")); return; }
  $auth.submit().disabled=true;
  try{
    const res=await fetch("/api/auth/"+authMode,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({username,password})
    });
    const data=await res.json().catch(()=>({}));
    if(!res.ok){ authError(data.error||t("something_wrong")); return; }
    if(authMode==="signup"){ await enterAfterSignup(data.username); }
    else { await enterApp(data.username); }
  }catch(err){
    authError(t("cannot_reach"));
  }finally{
    $auth.submit().disabled=false;
  }
}

async function enterApp(username){
  const res=await fetch("/api/data");
  if(res.status===401){ showAuth(); return; }
  if(!res.ok){ authError(t("could_not_load")); return; }
  state=normalize(await res.json());
  currentUser=username;
  hideAuth();
  applyStaticLang();
  render();
}

// Land a brand-new account on the data the user built up as a guest. The
// in-memory `state` is kept (not reloaded from the server) and pushed up so the
// freshly-seeded default budget is replaced with their actual work.
async function enterAfterSignup(username){
  currentUser=username;
  hideAuth();
  applyStaticLang();
  render();
  save();            // now enabled (currentUser set) — marks the guest state dirty
  await flushSave(); // persist it to the new account immediately
}

// Use the app without an account: data lives only in memory and is gone on
// refresh. Pass showNudge=true to invite the visitor to create an account.
function enterGuest(showNudge){
  state=normalize(defaultData());
  currentUser="";
  hideAuth();
  applyStaticLang();
  render();
  if(showNudge) showSignupNudge();
}

function showSignupNudge(){
  showModal(`<div class="modal">
    <div class="modal-head"><h2>${t('nudge_title')}</h2><button type="button" class="icon-btn" data-action="nudge-guest">${I.x}</button></div>
    <div class="modal-body"><p>${t('nudge_body')}</p></div>
    <div class="modal-foot">
      <button type="button" class="btn" data-action="nudge-guest">${t('nudge_guest')}</button>
      <button type="button" class="btn btn-primary" data-action="nudge-create">${t('nudge_create')}</button>
    </div></div>`);
}

async function logout(){
  if(_savePending) await flushSave();
  try{ await fetch("/api/auth/logout",{method:"POST"}); }catch(e){}
  enterGuest(false); // drop back to a fresh guest session (no nag popup)
}

/* ---------- chrome: hide top bar + bottom nav on scroll down, reveal on up ---------- */
(function(){
  const bars=[document.querySelector(".sidebar"),document.querySelector(".topbar")].filter(Boolean);
  if(!bars.length) return;
  let lastY=window.scrollY||0, ticking=false;
  function setHidden(on){ bars.forEach(b=>b.classList.toggle("nav-hidden",on)); }
  function update(){
    const y=window.scrollY||0, dy=y-lastY;
    if(Math.abs(dy)>6){
      // Hide only while scrolling down past the top; any up-scroll brings it back.
      setHidden(dy>0 && y>64);
      lastY=y;
    }
    ticking=false;
  }
  window.addEventListener("scroll",()=>{
    if(!ticking){ requestAnimationFrame(update); ticking=true; }
  },{passive:true});
})();

/* ---------- keep "today" live ----------
   The page can stay open (or be restored from the phone's back/forward cache)
   across midnight. When the date changes, re-render so the greeting, today's
   calendar cell and due-in-N-days labels are current, and move any view that
   was following the current month on to the new one. */
let _today=todayISO();
function checkDayRollover(){
  const now=todayISO(); if(now===_today) return;
  const oldMk=monthKey(_today), newMk=monthKey(now); _today=now;
  if(newMk!==oldMk){
    ["dashMonth","budgetMonth","txMonth"].forEach(k=>{ if(ui[k]===oldMk) ui[k]=newMk; });
    const [oy,om]=oldMk.split("-").map(Number);
    if(ui.calY===oy&&ui.calM===om-1){ const d=new Date(); ui.calY=d.getFullYear(); ui.calM=d.getMonth(); }
  }
  render();
}
setInterval(checkDayRollover,30000);
document.addEventListener("visibilitychange",()=>{ if(!document.hidden) checkDayRollover(); });
window.addEventListener("focus",checkDayRollover);
window.addEventListener("pageshow",checkDayRollover);

/* ---------- boot ---------- */
(async function init(){
  $auth.form().addEventListener("submit", submitAuth);
  setAuthMode("login");
  applyStaticLang();
  // Lock the tab indicator in place once fonts/layout have settled.
  requestAnimationFrame(()=>slideAuthTabs(document.querySelector(".auth-tab.on"), false));
  window.addEventListener("resize",()=>slideAuthTabs(document.querySelector(".auth-tab.on"), false));
  try{
    const me=await fetch("/api/auth/me");
    if(me.ok){ const u=await me.json(); await enterApp(u.username); }
    else { enterGuest(true); }
  }catch(e){
    enterGuest(true); // server unreachable — still let them use the app as a guest
  }
})();
