/* ShopNip install and usage tracking. Never blocks or breaks startup. */
(()=>{
const KEY='nb_device_id';
const APP_VERSION='186';
let opened=false;

function deviceId(){
  try{
    let id=localStorage.getItem(KEY);
    if(id&&/^[A-Za-z0-9_-]{16,80}$/.test(id))return id;
    id=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():('d'+Date.now().toString(36)+Math.random().toString(36).slice(2,12)+Math.random().toString(36).slice(2,12));
    localStorage.setItem(KEY,id);
    return id;
  }catch(_){return null}
}

function platform(){
  try{
    const cap=window.Capacitor;
    if(cap&&typeof cap.isNativePlatform==='function'&&cap.isNativePlatform()){
      const p=typeof cap.getPlatform==='function'?String(cap.getPlatform()||''):'';
      if(p==='ios')return 'ios';
      if(p==='android')return 'android';
    }
  }catch(_){}
  const ua=navigator.userAgent||'';
  if(/ShopNipApp/i.test(ua))return /Android/i.test(ua)?'android':'ios';
  try{
    const ref=String(document.referrer||'');
    if(/^android-app:\/\//i.test(ref)){
      try{localStorage.nb_android_app='1'}catch(_){}
      return 'android';
    }
    const standalone=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||!!navigator.standalone;
    if(localStorage.nb_android_app==='1'&&/Android/i.test(ua)&&standalone)return 'android';
  }catch(_){}
  return 'web';
}

function ga(name,params){
  try{if(typeof window.gtag==='function')window.gtag('event',name,params||{})}catch(_){}
}

window.nbTrackSignUp=function(){
  try{
    if(sessionStorage.getItem('nb_ga_signup')==='1')return;
    sessionStorage.setItem('nb_ga_signup','1');
  }catch(_){}
  ga('sign_up',{method:'email'});
};

async function rpc(name,args){
  const sb=window.sb;
  if(!sb||typeof sb.rpc!=='function')return false;
  try{
    const {error}=await sb.rpc(name,args);
    return !error;
  }catch(_){return false}
}

async function waitForSb(){
  if(window.sb&&typeof window.sb.rpc==='function')return window.sb;
  for(let i=0;i<20;i++){
    await new Promise(r=>setTimeout(r,150));
    if(window.sb&&typeof window.sb.rpc==='function')return window.sb;
  }
  return null;
}

async function openOnce(){
  if(opened)return;
  opened=true;
  const plat=platform();
  ga('app_open',{platform:plat});
  const id=deviceId();
  if(!id)return;
  await waitForSb();
  await rpc('track_app_open',{p_device_id:id,p_platform:plat,p_app_version:APP_VERSION});
}

async function attachUser(){
  try{
    const sb=await waitForSb();
    if(!sb||!sb.auth)return;
    const session=(await sb.auth.getSession()).data.session;
    if(!session||!session.user)return;
    const id=deviceId();
    if(!id)return;
    await rpc('track_app_user',{p_device_id:id});
  }catch(_){}
}

let openPromise=null;
function start(){
  openPromise=openOnce().catch(()=>{});
  openPromise.then(()=>attachUser()).catch(()=>{});
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
addEventListener('nb:auth',()=>{(openPromise||Promise.resolve()).then(()=>attachUser()).catch(()=>{})});
waitForSb().then(sb=>{
  try{
    if(sb&&sb.auth&&typeof sb.auth.onAuthStateChange==='function'){
      sb.auth.onAuthStateChange(ev=>{
        if(ev==='SIGNED_IN'||ev==='USER_UPDATED'||ev==='TOKEN_REFRESHED')attachUser().catch(()=>{});
      });
    }
  }catch(_){}
}).catch(()=>{});
})();
