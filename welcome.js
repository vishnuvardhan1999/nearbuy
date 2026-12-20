/* welcome.js: clean ShopNip welcome screen at / (every visit). "Search Local Shops" goes to /shops (local shops home). */
(()=>{
const A='/assets/welcome/';
const SU=h=>window.SELLER_URL?SELLER_URL(h):'seller.html'+(h?'#'+h:'');
const fmtPc=v=>{v=String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7);return v.length>3?v.slice(0,-3)+' '+v.slice(-3):v};
const escA=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let WERR='',BUSY=false;

/* /shops = the previous local-shops home (shops grouped: delivery, click & collect, closed) */
const homeFull=V.home;
V.shops=function(...a){return homeFull.apply(this,a)};
V.home=function(){
  const pc=S.pc&&S.pc!=='Current location'?fmtPc(S.pc):'';
  const img=(n,cls)=>'<img class="wl-p '+cls+'" src="'+A+n+'.webp" alt="" aria-hidden="true" decoding="async" draggable="false">';
  return '<section class="wl" aria-label="Welcome to ShopNip"><div class="wl-stage">'
   +img('notebook','wl-notebook')+img('giftbag','wl-giftbag')+img('balloons','wl-balloons')
   +img('stationery','wl-stationery')+img('parcel-box','wl-parcel')+img('mailing-bag','wl-mailer')+img('candles','wl-candles')+img('disposables','wl-disposables')+img('art-craft','wl-art')
   +'<div class="wl-in"><h1 class="wl-h">Local shops<br>to your door</h1>'
   +'<p class="wl-sub">Same-day pickup &amp; local delivery</p>'
   +'<form class="wl-form" id="wl-form" autocomplete="on" novalidate>'
   +'<div class="wl-field"><button type="button" class="wl-geo" id="wl-geo" aria-label="Use my current location" title="Use my current location"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3"/></svg></button>'
   +'<label class="vh" for="wl-pc">UK postcode</label><input id="wl-pc" name="postcode" type="text" inputmode="text" autocomplete="postal-code" spellcheck="false" maxlength="8" placeholder="Enter your postcode" value="'+escA(pc)+'"></div>'
   +'<button type="submit" class="wl-go" id="wl-go"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg><span>Search Local Shops</span></button>'
   +(WERR?'<p class="wl-err" role="alert">'+escA(WERR)+'</p>':'')
   +'</form></div></div></section>';
};

/* ---------- header extras: mobile hamburger + desktop Basket / Login ---------- */
const top=document.querySelector('header.top'),tin=top&&top.querySelector('.top-in');
if(tin){
  tin.insertAdjacentHTML('beforeend','<button type="button" class="wl-burger" id="wl-burger" aria-label="Open menu" aria-controls="wl-drawer" aria-expanded="false"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>'
   +'<div class="wl-acts"><button type="button" class="wl-act" data-wl-go="/basket"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l1 14H5z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg><span>Basket</span><b class="wl-badge hidden" data-wl-bc>0</b></button>'
   +'<a class="wl-act" href="/seller" style="text-decoration:none"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8h14v-8"/></svg><span>Sell</span></a>'
   +'<button type="button" class="wl-act" data-wl-login><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><span data-wl-login-t>Login</span></button></div>');
}
const brand=top&&top.querySelector('.brand');
const brandHTML=brand?brand.outerHTML.replace(' data-t="home"',''):'<a class="brand" href="/"><span class="mark"></span><span class="word">Shop<b>Nip</b></span></a>';
const chev='<svg class="wl-chev" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
const drawer=document.createElement('div');drawer.id='wl-drawer';drawer.className='wl-drawer';drawer.setAttribute('role','dialog');drawer.setAttribute('aria-modal','true');drawer.setAttribute('aria-label','Menu');drawer.hidden=true;
function catList(){try{return (typeof CATS!=='undefined'?CATS:[]).map((c,i)=>[c[0],i])}catch(e){return []}}
function drawDrawer(){
  const n=S.basket.reduce((a,b)=>a+(+b.qty||0),0),signed=!!(window.P2&&P2.A&&P2.A.user);
  drawer.innerHTML='<div class="wl-dh">'+brandHTML+'<button type="button" class="wl-x" data-wl-close aria-label="Close menu"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>'
   +'<nav class="wl-dl" aria-label="Main menu">'
   +'<a class="wl-dr" href="/shops" data-wl-go="/shops"><span>Local Shops</span>'+chev+'</a>'
   +'<details class="wl-acc"><summary class="wl-dr"><span>Categories</span><svg class="wl-chev wl-down" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div class="wl-subl">'
   +'<a href="/products" data-wl-go="/products">All products</a>'+catList().map(([l])=>'<a href="/products?cat='+encodeURIComponent(l)+'" data-wl-go="/products?cat='+encodeURIComponent(l)+'">'+escA(l)+'</a>').join('')+'</div></details>'
   +'<a class="wl-dr" href="/about" data-wl-go="/about"><span>About Us</span>'+chev+'</a>'
   +'<a class="wl-dr" href="'+SU('register')+'" data-wl-ext><span>Sell on ShopNip</span>'+chev+'</a>'
   +'<a class="wl-dr" href="/basket" data-wl-go="/basket"><span>Basket</span><span class="wl-bic"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l1 14H5z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>'+(n?'<b class="wl-badge">'+n+'</b>':'')+'</span></a>'
   +'<a class="wl-dr wl-dr-login" href="/account" data-wl-go="/account"><span>'+(signed?'My Account':'Log\u2060in')+'</span><svg class="wl-chev" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></a>'
   +'</nav>';
}
function openDrawer(){drawDrawer();drawer.hidden=false;requestAnimationFrame(()=>drawer.classList.add('on'));document.body.classList.add('wl-drawer-open');document.getElementById('wl-burger')?.setAttribute('aria-expanded','true');setTimeout(()=>drawer.querySelector('.wl-x')?.focus(),60)}
function closeDrawer(){if(drawer.hidden)return;drawer.classList.remove('on');document.body.classList.remove('wl-drawer-open');document.getElementById('wl-burger')?.setAttribute('aria-expanded','false');setTimeout(()=>{drawer.hidden=true},220)}
document.body.appendChild(drawer);

/* ---------- shell state ---------- */
function syncShell(){
  /* before boot routes, cur is still the default ['home']; trust boot.js's <html> flag until then (e.g. /?view=login opens account) */
  const isWelcome=!!cur&&cur[0]==='home'&&(document.body.classList.contains('nb-ready')||document.documentElement.classList.contains('is-welcome'));
  document.documentElement.classList.toggle('is-welcome',isWelcome);
  if(isWelcome){const hd=document.querySelector('header.top');if(hd)document.documentElement.style.setProperty('--wl-hh',hd.offsetHeight+'px')}
  if(!isWelcome)closeDrawer();
  const n=S.basket.reduce((a,b)=>a+(+b.qty||0),0);
  document.querySelectorAll('[data-wl-bc]').forEach(e=>{e.textContent=n;e.classList.toggle('hidden',!n)});
  const signed=!!(window.P2&&P2.A&&P2.A.user),t=document.querySelector('[data-wl-login-t]');
  if(t)t.textContent=signed?'Account':'Log\u2060in';
}
const _route=route;window.route=route=function(...a){const r=_route.apply(this,a);syncShell();return r};
const _render=render;render=function(...a){const r=_render.apply(this,a);syncShell();return r};
addEventListener('nb:auth',syncShell);
addEventListener('resize',syncShell);

/* old in-page #shops / #home links */
function hashFix(){const h=location.hash;if(/^#shops$/i.test(h)&&(location.pathname.replace(/\/+$/,'')||'/')==='/'){history.replaceState(history.state,'','/shops'+location.search);route('shops')}}
addEventListener('hashchange',hashFix);

/* ---------- postcode actions ---------- */
async function go(v){
  v=String(v||'').trim();
  if(!v){WERR='Enter your postcode.';render();document.getElementById('wl-pc')?.focus();return}
  if(BUSY)return;BUSY=true;const b=document.getElementById('wl-go');if(b)b.classList.add('busy');
  try{
    const same=S.pc&&S.me&&fmtPc(S.pc)===fmtPc(v);
    if(!same){const r=await lookupPostcode(v);S.me={lat:r.lat,lng:r.lng};S.pc=r.pc;try{window.LOC&&LOC.set&&LOC.set(S.me,r.pc)}catch(e){}if(window.P4&&P4.regroup)P4.regroup()}
    WERR='';BUSY=false;route('shops');
  }catch(e){BUSY=false;WERR='Sorry, we could not find that postcode.';if(cur[0]==='home'){render();const i=document.getElementById('wl-pc');if(i){i.value=fmtPc(v);i.focus()}}}
}
function geo(){
  const btn=document.getElementById('wl-geo');
  if(!navigator.geolocation){WERR='Location is not available. Please type your postcode.';render();return}
  btn&&btn.classList.add('busy');
  navigator.geolocation.getCurrentPosition(async p=>{
    let pc=null;try{pc=await reversePc(p.coords.latitude,p.coords.longitude)}catch(e){}
    btn&&btn.classList.remove('busy');
    if(!pc||pc==='Current location'){WERR='We could not match a UK postcode there. Please type your postcode.';if(cur[0]==='home')render();return}
    WERR='';const i=document.getElementById('wl-pc');if(i){i.value=fmtPc(pc)}
    window._wlGeo={lat:p.coords.latitude,lng:p.coords.longitude,pc};
  },()=>{btn&&btn.classList.remove('busy');WERR='We could not get your location. Please type your postcode.';if(cur[0]==='home')render()},{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
}

document.addEventListener('submit',e=>{if(!e.target||e.target.id!=='wl-form')return;e.preventDefault();e.stopPropagation();go(e.target.querySelector('input')?.value)},true);
document.addEventListener('input',e=>{if(e.target&&e.target.id==='wl-pc'){const p=e.target.selectionStart===e.target.value.length;e.target.value=e.target.value.toUpperCase();if(WERR){WERR='';const er=document.querySelector('.wl-err');if(er)er.remove()}}});
document.addEventListener('blur',e=>{if(e.target&&e.target.id==='wl-pc'&&e.target.value.trim())e.target.value=fmtPc(e.target.value)},true);
document.addEventListener('click',e=>{
  if(e.target.closest('#wl-geo')){e.preventDefault();geo();return}
  if(e.target.closest('#wl-burger')){e.preventDefault();openDrawer();return}
  if(e.target.closest('[data-wl-close]')){e.preventDefault();closeDrawer();return}
  if(e.target.closest('[data-wl-login]')){e.preventDefault();const signed=!!(window.P2&&P2.A&&P2.A.user);if(!signed&&window.P2){P2.A.authPage=true;P2.A.tab='login'}route('account');return}
  const g=e.target.closest('[data-wl-go]');
  if(g){e.preventDefault();const path=g.dataset.wlGo;closeDrawer();
    location.href=path;return}
  if(e.target.closest('#wl-drawer .brand')){e.preventDefault();closeDrawer();route('home');return}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()});

syncShell();hashFix();
if(cur&&cur[0]==='home'&&document.body.classList.contains('nb-ready'))render();
})();
