/* welcome.js: clean ShopNip welcome screen at / (every visit). "Search Local Shops" goes to /shops (local shops home). */
(()=>{
const A='/assets/welcome/';
const SU=h=>window.SELLER_URL?SELLER_URL(h):'seller.html'+(h?'#'+h:'');
const fmtPc=v=>{v=String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7);return v.length>3?v.slice(0,-3)+' '+v.slice(-3):v};
function prettyOpen(label){
  let s=String(label||'Closed').replace(/^Opens at /i,'Opens ').replace(/\bat\b/ig,'').replace(/\s+/g,' ').trim()||'Closed';
  if(/tomorrow/i.test(s)){
    const d=new Date(Date.now()+864e5);
    const day=d.toLocaleDateString('en-GB',{weekday:'short',timeZone:'Europe/London'});
    s=s.replace(/tomorrow/ig,day);
  }
  return s;
}
const escA=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let WERR='',BUSY=false;

/* /shops = the previous local-shops home (shops grouped: delivery, click & collect, closed) */
const homeFull=V.home;
V.shops=function(...a){return homeFull.apply(this,a)};
V.home=function(){
  const pc=S.pc&&S.pc!=='Current location'?fmtPc(S.pc):'';
  const Z={notebook:26,giftbag:22,balloons:36,stationery:18,'parcel-box':30,'mailing-bag':20,candles:14,disposables:24,'art-craft':28};
  const img=(n,cls,d)=>'<span class="wl-p '+cls+'" style="--z:'+Z[n]+'"><img src="'+A+n+'.webp" style="--d:'+d+'s" alt="" decoding="async" draggable="false"></span>';
  const words=(ws,i0)=>ws.map((w,i)=>'<span class="wl-w"><span style="--i:'+(i0+i)+'">'+w+'</span></span>').join(' ');
  const mark='<svg viewBox="-6 -6 76 76" aria-hidden="true"><g transform="translate(3 0)"><path class="wl-bag" d="M22 24h34l-2.8 29.5a4 4 0 0 1-4 3.5H28.8a4 4 0 0 1-4-3.5Z"/><g fill="none" stroke="#ff6b4a" stroke-width="6" stroke-linecap="round"><path class="wl-handle" d="M31 24v-4a8 8 0 0 1 16 0v4"/><path class="wl-speed wl-s1" d="M5 34h13"/><path class="wl-speed wl-s2" d="M9 46h11"/></g></g></svg>';
  const catsAll=[['Stationery','stationery-office','stationery-office'],['Cards & Party','cards-gifts-party','cards-gifts-party'],['Household','household-cleaning','household-cleaning'],['Snacks','food-cupboard','groceries-snacks'],['Drinks','soft-drinks','drinks-chilled'],['Hardware','hardware-diy','hardware-diy'],['Health & Beauty','health-beauty','health-beauty'],['Pets & Baby','pet-supplies','pet-baby']];
  const listed=(typeof S!=='undefined'&&Array.isArray(S.L)?S.L:[]).filter(x=>x&&x.active!==false);
  const cats=catsAll.filter(([,slug])=>listed.some(x=>String(x.master_category_slug||'')===slug||String(x.category||'').toLowerCase().includes(slug.split('-')[0])));
  const tile=(hide)=>([l,s,a])=>'<a class="wl-tile" href="/products?cat='+s+'" data-wl-go="/products?cat='+s+'"'+(hide?' tabindex="-1" aria-hidden="true"':'')+'><img src="/img/cats/'+a+'.webp" alt="" loading="lazy" decoding="async"><span>'+escA(l)+'</span></a>';
  const shops=((typeof S!=='undefined'&&S.shops)||[]).filter(s=>!s.demo).slice(0,4);
  const products=((typeof S!=='undefined'&&S.products)||[]).filter(p=>p.images&&p.images.length).slice(0,6);
  const shopCards=shops.map(s=>{
    const st=window.shopStatus?shopStatus(s):{open:true,label:''};
    const open=st.unknown||st.open;
    const when=open?'Open now':prettyOpen(st.label);

    const logo=/suman\s*bros/i.test(s.name||'')?'/img/suman-bros-logo.jpg':(s.logo_url||'');
    return '<a class="wl-shop" href="/shop/'+escA(s.id)+'" data-wl-go="/shop/'+escA(s.id)+'"><span class="wl-shop-logo">'+(logo?'<img src="'+escA(logo)+'" alt="">':escA((s.name||'?')[0]))+'</span><span><b>'+escA(s.name)+'</b><small>'+escA(when)+(s.postcode?' · '+escA(s.postcode):'')+'</small></span></a>';
  }).join('');
  const prodCards=products.map(p=>'<a class="wl-prod" href="/shop/'+escA(p.shop_id)+'" data-wl-go="/shop/'+escA(p.shop_id)+'"><img src="'+escA(p.images[0])+'" alt=""><b>'+escA(p.name)+'</b><span>£'+(+p.price||0).toFixed(2)+'</span></a>').join('');
  const nearby=(shopCards||prodCards)?'<section class="wl-near" aria-label="Shops and products near you"><div class="wl-near-h"><h2>'+(pc?'Near '+escA(pc):'Shops on ShopNip')+'</h2><a href="/shops" data-wl-shops>See all</a></div>'+(shopCards?'<div class="wl-shops">'+shopCards+'</div>':'')+(prodCards?'<div class="wl-prods">'+prodCards+'</div>':'')+'</section>':'';
  const tick='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  return '<section class="wl" aria-label="Welcome to ShopNip"><div class="wl-stage">'
   +'<div class="wl-aurora" aria-hidden="true"><i></i><i></i><i></i></div>'
   +'<div class="wl-props" aria-hidden="true">'
   +img('notebook','wl-notebook',.15)+img('giftbag','wl-giftbag',.25)+img('balloons','wl-balloons',.35)
   +img('stationery','wl-stationery',.45)+img('parcel-box','wl-parcel',.3)+img('mailing-bag','wl-mailer',.5)+img('candles','wl-candles',.4)+img('disposables','wl-disposables',.55)+img('art-craft','wl-art',.6)
   +'</div>'
   +(cats.length?'<div class="wl-band wl-band-top"><div class="wl-mq"><div class="wl-mq-t">'+cats.map(tile(false)).join('')+(cats.length>3?cats.map(tile(true)).join(''):'')+'</div></div></div>':'')
   +'<div class="wl-in">'
   +'<div class="wl-lock"><span class="wl-icon">'+mark+'</span><span class="wl-name">Shop<b>Nip</b></span></div>'
   +'<h1 class="wl-h" aria-label="Local shops to your door"><span class="wl-ln" aria-hidden="true">'+words(['Local','shops'],0)+'</span><span class="wl-ln wl-em" aria-hidden="true">'+words(['to','your','door'],2)+'</span></h1>'
   +'<form class="wl-form" id="wl-form" autocomplete="on" novalidate>'
   +'<div class="wl-bar">'
   +'<div class="wl-field"><button type="button" class="wl-geo" id="wl-geo" aria-label="Use my current location" title="Use my current location"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3"/></svg></button>'
   +'<label class="vh" for="wl-pc">UK postcode</label><input id="wl-pc" name="postcode" type="text" inputmode="text" autocomplete="postal-code" spellcheck="false" maxlength="8" placeholder="Your postcode" value="'+escA(pc)+'"></div>'
   +'<button type="submit" class="wl-go" id="wl-go"><span>Find shops</span><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>'
   +'</div>'
   +(WERR?'<p class="wl-err" role="alert">'+escA(WERR)+'</p>':'')
   +'</form>'
   +'<ul class="wl-trust" aria-label="Why ShopNip"><li>'+tick+'30-min collect</li><li>'+tick+'Same-day delivery</li><li>'+tick+'Local prices</li></ul>'
   +nearby
   +'</div>'
   +'<a class="wl-cue" href="#wl-more" aria-label="See more"><span></span></a>'
   +'</div>'
   
   +'<section class="wl-brand wl-rv" id="wl-more" aria-label="ShopNip">'
   +'<div class="wl-word" aria-hidden="true">Shop<b>Nip</b></div>'
   +'<p class="wl-tag">Shop local. <b>Nip in.</b></p>'
   +'<div class="wl-ctas"><a class="wl-cta1" href="/shops" data-wl-shops>Browse shops</a><a class="wl-cta2" href="'+SU('register')+'">Sell on ShopNip</a></div>'
   +(window.NBBadges?NBBadges.html({where:'footer'}):'')
   +'</section></section>';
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
  if(isWelcome)wlFx();
}
const RM=matchMedia('(prefers-reduced-motion: reduce)');
let IO=null;
function wlFx(){
  const rv=document.querySelectorAll('.wl-rv:not(.in)');
  if(!rv.length)return;
  if(RM.matches||!('IntersectionObserver' in window)){rv.forEach(e=>e.classList.add('in'));return}
  IO=IO||new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');IO.unobserve(x.target)}}),{threshold:.2});
  rv.forEach(e=>IO.observe(e));
}
let PX=0;
addEventListener('pointermove',e=>{
  if(RM.matches||e.pointerType!=='mouse'||PX)return;
  PX=requestAnimationFrame(()=>{PX=0;const st=document.querySelector('.wl-stage');if(!st)return;
    const r=st.getBoundingClientRect();
    st.style.setProperty('--sx',(e.clientX-r.left).toFixed(0)+'px');st.style.setProperty('--sy',(e.clientY-r.top).toFixed(0)+'px');
  });
},{passive:true});

/* opening brand intro: once per session, skippable, never with reduced motion */
function intro(force){
  let seen=false;try{seen=sessionStorage.getItem('nb_intro')==='1';sessionStorage.setItem('nb_intro','1')}catch(e){}
  if((seen&&!force)||RM.matches||!document.documentElement.classList.contains('is-welcome')||document.getElementById('wl-intro'))return;
  const H=document.documentElement,o=document.createElement('div');
  o.id='wl-intro';o.setAttribute('aria-hidden','true');
  o.innerHTML='<div class="wi-in"><span class="wi-tile"><svg viewBox="-6 -6 76 76"><g transform="translate(3 0)"><path class="wi-bag" d="M22 24h34l-2.8 29.5a4 4 0 0 1-4 3.5H28.8a4 4 0 0 1-4-3.5Z"/><g fill="none" stroke="#ff6b4a" stroke-width="6" stroke-linecap="round"><path class="wi-handle" pathLength="1" d="M31 24v-4a8 8 0 0 1 16 0v4"/><path class="wi-sp wi-s1" pathLength="1" d="M5 34h13"/><path class="wi-sp wi-s2" pathLength="1" d="M9 46h11"/></g></g></svg></span>'
   +'<span class="wi-word">'+[...'Shop'].map((c,i)=>'<i style="--i:'+i+'">'+c+'</i>').join('')+'<b>'+[...'Nip'].map((c,i)=>'<i style="--i:'+(i+4)+'">'+c+'</i>').join('')+'</b></span>'
   +'<span class="wi-tag">Your high street, delivered</span></div>';
  H.classList.add('wl-intro');document.body.appendChild(o);
  let done=false;
  const reveal=()=>{if(done)return;done=true;o.classList.add('out');H.classList.remove('wl-intro');setTimeout(()=>o.remove(),900)};
  const t=setTimeout(reveal,2000);
  o.addEventListener('click',()=>{clearTimeout(t);reveal()});
  addEventListener('keydown',function k(){clearTimeout(t);reveal();removeEventListener('keydown',k)});
}
intro();
window.wlIntro=()=>intro(true);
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
  if(e.target.closest('[data-wl-shops]')){e.preventDefault();route('shops');return}
  if(e.target.closest('.wl-cue')){e.preventDefault();document.getElementById('wl-more')?.scrollIntoView({behavior:RM.matches?'auto':'smooth'});return}
  const g=e.target.closest('[data-wl-go]');
  if(g){e.preventDefault();const path=g.dataset.wlGo;closeDrawer();
    location.href=path;return}
  if(e.target.closest('#wl-drawer .brand')){e.preventDefault();closeDrawer();route('home');return}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()});

syncShell();hashFix();
if(cur&&cur[0]==='home'&&document.body.classList.contains('nb-ready'))render();
})();
