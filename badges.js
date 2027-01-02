/* ShopNip store badges. Hidden inside the native apps. */
(()=>{
const SHOW_APP_STORE=true;
const PLAY_URL='https://play.google.com/store/apps/details?id=uk.co.shopnip.app';
const APP_STORE_URL='https://apps.apple.com/gb/app/id6853146053';

function nativeApp(){
  try{
    if(/ShopNipApp/i.test(navigator.userAgent||''))return true;
    const cap=window.Capacitor;
    if(cap&&typeof cap.isNativePlatform==='function'&&cap.isNativePlatform())return true;
  }catch(_){}
  return false;
}

function badge(store,href,src,alt,cls){
  return '<a class="nb-badge '+cls+'" href="'+href+'" target="_blank" rel="noopener noreferrer" data-nb-badge="'+store+'">'
    +'<img src="'+src+'" alt="'+alt+'" width="'+(cls==='nb-badge-play'?'155':'120')+'" height="40" decoding="async">'
    +'</a>';
}

function html(opts){
  if(nativeApp())return '';
  const where=(opts&&opts.where)||'footer';
  const play=badge('Google Play',PLAY_URL,'/assets/badges/google-play.png','Get it on Google Play','nb-badge-play');
  const apple=SHOW_APP_STORE?badge('App Store',APP_STORE_URL,'/assets/badges/app-store.svg','Download on the App Store','nb-badge-apple'):'';
  if(!play&&!apple)return '';
  const title=where==='home'?'<h2>Get the app</h2><p>Order from local shops on your phone.</p>':'<p class="nb-badges-label">Get the ShopNip app</p>';
  return '<div class="nb-badges nb-badges-'+where+'" data-nb-badges="'+where+'">'+title+'<div class="nb-badges-row">'+play+apple+'</div></div>';
}

const css=document.createElement('style');
css.textContent=
'.nb-badges{margin:18px 0 0;text-align:center}'
+'.nb-badges h2{margin:0 0 6px;font:800 22px/1.2 Inter,system-ui,sans-serif;color:#0f172a}'
+'.nb-badges p{margin:0 0 12px;color:#475569;font:500 14px/1.4 Inter,system-ui,sans-serif}'
+'.nb-badges-label{margin:0 0 10px!important;font-weight:700!important;color:inherit!important}'
+'.nb-badges-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px 12px}'
+'.nb-badge{display:inline-flex;align-items:center;line-height:0;text-decoration:none}'
+'.nb-badge img{display:block;height:36px;width:auto}'
+'.nb-badge-play img{height:52px;margin:-8px -7px}'
+'.nb-badges-header{margin:0;display:flex;align-items:center;justify-content:center;gap:8px 10px;flex-wrap:wrap}'
+'.nb-badges-header .nb-badges-label{margin:0!important;font:700 11px/1 Inter,system-ui,sans-serif!important;color:#fff!important;white-space:nowrap}'
+'.nb-badges-header .nb-badge img{height:26px}'
+'.nb-badges-header .nb-badge-play img{height:38px;margin:-6px -5px}'
+'.nb-badges-home{margin:14px auto 0;max-width:360px}'
+'.nb-badges-home h2{font-size:16px}'
+'.nb-badges-home p{font-size:13px}'
+'.nb-badges-home h2,.nb-badges-home p{color:#fff;text-shadow:0 1px 12px rgba(4,47,46,.35)}'
+'.nb-badges-home p{color:rgba(255,255,255,.88)}'
+'.sf .nb-badges{margin:8px auto 0;padding:0 16px 8px;max-width:1200px;text-align:left}'
+'.sf .nb-badges-row{justify-content:flex-start}'
+'.sf .nb-badges-label{color:#111827!important}'
+'.sn-foot .nb-badges{max-width:1360px;margin:0 auto;padding:0 28px 18px;text-align:left}'
+'.sn-foot .nb-badges-row{justify-content:flex-start}'
+'.sn-foot .nb-badges-label{color:rgba(255,255,255,.82)!important}'
+'@media(max-width:560px){.sn-foot .nb-badges{padding:0 18px 16px}.sf .nb-badges{text-align:center}.sf .nb-badges-row{justify-content:center}}';
document.documentElement.appendChild(css);

document.addEventListener('click',e=>{
  const a=e.target.closest&&e.target.closest('[data-nb-badge]');
  if(!a)return;
  try{
    if(typeof window.gtag==='function')window.gtag('event','app_badge_click',{store:a.getAttribute('data-nb-badge')});
  }catch(_){}
});

window.NBBadges={html,nativeApp,showAppStore:SHOW_APP_STORE};
})();
