/* ShopNip in-app update banner. Detects a new deploy via version.json and the service worker.
   Never auto-reloads. The user taps Update. Dismiss hides it for this launch only. */
(()=>{
const CURRENT='195';
const POLL_MS=3*60*1000;
const DISMISS_KEY='nb_upd_dismissed';
let waiting=null,remote=null,shown=false,applying=false;

function nativeApp(){
  try{
    const cap=window.Capacitor;
    return !!(cap&&typeof cap.isNativePlatform==='function'&&cap.isNativePlatform());
  }catch(_){return false}
}
function canShowBanner(){
  return nativeApp()&&!!(remote&&remote.major===true);
}

function dismissed(ver){
  try{return sessionStorage.getItem(DISMISS_KEY)===String(ver||'')}catch(_){return false}
}
function checkoutOpen(){
  try{
    const page=(typeof cur!=='undefined'&&cur&&cur[0])||document.body.dataset.page||'';
    return page==='checkout'||/^\/checkout\/?$/.test(location.pathname);
  }catch(_){return false}
}
function notesText(){
  const n=remote&&remote.notes?String(remote.notes).trim():'';
  return n;
}
function newerThanCurrent(info){
  if(!info||info.version==null)return false;
  return String(info.version)!==String(CURRENT);
}

async function fetchVersion(){
  try{
    const r=await fetch('/version.json?_='+Date.now(),{cache:'no-store',headers:{accept:'application/json'}});
    if(!r.ok)return null;
    const j=await r.json();
    if(!j||j.version==null)return null;
    return {version:String(j.version),notes:j.notes?String(j.notes):'',major:j.major===true};
  }catch(_){return null}
}

function ensureCss(){
  if(document.getElementById('nb-upd-css'))return;
  const st=document.createElement('style');
  st.id='nb-upd-css';
  st.textContent=`
#nb-upd{position:fixed;left:12px;right:12px;top:calc(72px + env(safe-area-inset-top));z-index:90;max-width:460px;margin:0 auto;background:#e8f2ff;border:1px solid #c5dbff;border-radius:18px;padding:12px 12px 12px 16px;display:flex;gap:10px;align-items:center;box-shadow:0 12px 32px rgba(15,23,42,.14);color:#1d4ed8}
#nb-upd .nb-upd-copy{flex:1;min-width:0}
#nb-upd b{display:block;font-size:15px;font-weight:800;line-height:1.25;color:#1d4ed8}
#nb-upd small{display:block;margin-top:3px;font-size:12.5px;line-height:1.35;color:#3b6fd8;font-weight:500}
#nb-upd .nb-upd-go{border:0;border-radius:999px;padding:9px 16px;font:inherit;font-weight:800;background:#2563eb;color:#fff;cursor:pointer;flex:none}
#nb-upd .nb-upd-x{border:0;background:transparent;color:#1d4ed8;font:inherit;font-size:20px;line-height:1;cursor:pointer;padding:4px 6px;flex:none}
#nb-upd-ico{display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:50%;background:#2563eb;color:#fff;cursor:pointer;flex:none;padding:0}
#nb-upd-ico svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
html.is-welcome #nb-upd{top:calc(78px + env(safe-area-inset-top))}
@media(min-width:900px){#nb-upd{left:auto;right:20px;margin:0}}
`;
  document.head.appendChild(st);
}

function cloudSvg(){
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.6-1.5A3.8 3.8 0 0 1 18 18H7z"/><path d="M12 11v6"/><path d="m9.5 14.5 2.5 2.5 2.5-2.5"/></svg>';
}

function placeIcon(){
  let btn=document.getElementById('nb-upd-ico');
  if(!btn){
    btn=document.createElement('button');
    btn.id='nb-upd-ico';
    btn.type='button';
    btn.setAttribute('aria-label','New update available');
    btn.innerHTML=cloudSvg();
    btn.addEventListener('click',()=>applyUpdate());
  }
  const host=document.querySelector('header.top .hx')||document.querySelector('header.top .top-in')||document.body;
  if(btn.parentNode!==host)host.appendChild(btn);
}

function hideBanner(){
  document.getElementById('nb-upd')?.remove();
  shown=false;
}

function showBanner(){
  if(!canShowBanner()){
    hideBanner();
    document.getElementById('nb-upd-ico')?.remove();
    return;
  }
  const ver=(remote&&remote.version)||CURRENT;
  if(dismissed(ver)){
    hideBanner();
    placeIcon();
    document.getElementById('nb-upd-ico')?.remove();
    return;
  }
  ensureCss();
  placeIcon();
  let el=document.getElementById('nb-upd');
  if(!el){
    el=document.createElement('div');
    el.id='nb-upd';
    el.setAttribute('role','status');
    el.setAttribute('aria-live','polite');
    document.body.appendChild(el);
  }
  const note=notesText();
  el.innerHTML=`<div class="nb-upd-copy"><b>New update available</b>${note?`<small>${note.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</small>`:''}</div><button class="nb-upd-go" type="button">Update</button><button class="nb-upd-x" type="button" aria-label="Dismiss update notice">×</button>`;
  el.querySelector('.nb-upd-go').onclick=()=>applyUpdate();
  el.querySelector('.nb-upd-x').onclick=()=>{
    try{sessionStorage.setItem(DISMISS_KEY,String(ver))}catch(_){}
    hideBanner();
    document.getElementById('nb-upd-ico')?.remove();
  };
  shown=true;
}

function markWaiting(reg){
  if(reg&&reg.waiting)waiting=reg.waiting;
}

async function watchSw(){
  if(!('serviceWorker' in navigator))return;
  try{
    const reg=await navigator.serviceWorker.getRegistration();
    if(!reg)return;
    markWaiting(reg);
    if(reg.waiting&&navigator.serviceWorker.controller){
      if(!remote)remote={version:CURRENT+'+sw',notes:''};
      showBanner();
    }
    reg.addEventListener('updatefound',()=>{
      const sw=reg.installing;
      if(!sw)return;
      sw.addEventListener('statechange',()=>{
        if(sw.state==='installed'&&navigator.serviceWorker.controller){
          waiting=reg.waiting||sw;
          showBanner();
        }
      });
    });
    await reg.update().catch(()=>{});
    markWaiting(reg);
    if(reg.waiting&&navigator.serviceWorker.controller){
      if(!remote)remote={version:CURRENT+'+sw',notes:''};
      showBanner();
    }
  }catch(_){}
}

async function check(){
  const info=await fetchVersion();
  if(info){
    remote=info;
    if(newerThanCurrent(info))showBanner();
  }
  await watchSw();
}

async function applyUpdate(){
  if(applying)return;
  applying=true;
  try{
    if('serviceWorker' in navigator){
      const reg=await navigator.serviceWorker.getRegistration();
      const sw=(reg&&reg.waiting)||waiting;
      if(sw){
        const changed=new Promise(resolve=>{
          const t=setTimeout(resolve,2500);
          navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(t);resolve()},{once:true});
        });
        sw.postMessage({type:'SKIP_WAITING'});
        await changed;
      }
    }
  }catch(_){}
  location.reload();
}

function start(){
  if(!nativeApp())return;
  check().catch(()=>{});
  setInterval(()=>check().catch(()=>{}),POLL_MS);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check().catch(()=>{})});
  addEventListener('pageshow',()=>check().catch(()=>{}));
  addEventListener('focus',()=>check().catch(()=>{}));
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();

window.NBUpdate={check,applyUpdate,checkoutOpen,current:CURRENT};
})();
