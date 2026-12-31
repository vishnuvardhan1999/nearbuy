/* ShopNip boot (loaded in <head>, before the app). Replaces former inline script + inline onerror handlers so the CSP needs no 'unsafe-inline' for scripts. */
(function(){
  /* Local preview: mock is only on with ?mock=1. Drop leftover mock flags and unregister old service workers. */
  try{
    var host=location.hostname,local=host==='127.0.0.1'||host==='localhost'||host==='::1';
    if(local){
      Object.keys(localStorage).forEach(function(k){if(/^nb_mock/i.test(k))localStorage.removeItem(k)});
      Object.keys(sessionStorage).forEach(function(k){if(/mock/i.test(k))sessionStorage.removeItem(k)});
      if('serviceWorker' in navigator)navigator.serviceWorker.getRegistrations().then(function(regs){regs.forEach(function(r){r.unregister()})}).catch(function(){});
      if(window.caches&&caches.keys)caches.keys().then(function(keys){keys.forEach(function(k){if(/^shopnip-/i.test(k))caches.delete(k)})}).catch(function(){});
    }
  }catch(e){}
  /* seller auth lives in seller.html: ?seller=1 links go to the seller portal (shop registration still uses view=register here) */
  var Q=new URLSearchParams(location.search);
  if(Q.get('seller')==='1'&&Q.get('view')!=='register'){var v=Q.get('view'),k=['mock','as','shop','status'].filter(function(x){return Q.has(x)}).map(function(x){return x+'='+encodeURIComponent(Q.get(x))}).join('&');
    location.replace('/seller.html'+(k?'?'+k:'')+(v==='account'||v==='login'?'#login':'#signup'));return}
  /* first paint: the static skeleton in #view only shows the home hero on the home page, so other links never flash a home-shaped page */
  document.documentElement.setAttribute('data-boot',location.pathname.replace(/\/+$/,'')===''?'home':'page');
  /* welcome screen at /: flag <html> now so the old header, search, tabs and skeleton never paint before welcome.js runs (CSP blocks inline scripts, so this lives in boot.js) */
  try{var wp=location.pathname.replace(/\/+$/,'')||'/',wh=(location.hash||'').toLowerCase(),wv=new URLSearchParams(location.search).get('view');
    if((wp==='/'||wp==='/index.html')&&(!wh||wh==='#'||wh==='#home'||wh==='#shops')&&(!wv||wv==='sheet'||wv==='gsheet'||wv==='soon'))document.documentElement.classList.add('is-welcome')}catch(e){}
  /* image fallbacks: <img data-fb> -> app icon, <img data-fbhide> -> hidden */
  addEventListener('error',function(e){var t=e.target;if(!t||t.tagName!=='IMG')return;
    if(t.hasAttribute('data-fbhide')){t.style.visibility='hidden';return}
    if(t.dataset.fbd)return;t.dataset.fbd='1';
    var n=((t.getAttribute('alt')||'')+' '+((t.closest('[data-psku]')||{}).textContent||'')).toLowerCase(),
     m=[['ballo|party|banner','🎈','#fde7ef'],['candle|birthday','🕯️','#fff4d6'],['wrap|gift|ribbon|bow','🎁','#fdeee3'],['card|envelope','💌','#fde7ef'],['parcel|mail|box|bubble|packag','📦','#efe7dc'],['paint|craft|glitter|brush','🎨','#e9f1ff'],['tape|glue','🧴','#eef7e6'],['toy|game|ball','🧸','#fff1e0'],['pen|pencil|note|ruler|station','✏️','#e3f4f1']],
     g=['🛍️','#eef2f1'];for(var i=0;i<m.length;i++)if(new RegExp(m[i][0]).test(n)){g=[m[i][1],m[i][2]];break}
    t.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" rx="24" fill="'+g[1]+'"/><text x="100" y="125" font-size="80" text-anchor="middle">'+g[0]+'</text></svg>')},true);

  /* v142: privacy. Clear everything tied to a signed-in customer on sign-out and when a different account signs in on this browser. */
  (function(){
    var KEEP=/^(nb_uid|nb_r|nb_seller_sound|nb_alerts|nb_inst_x|nb_visits|nb_src|nb_subs|nb_ninja|nb_device_id|nb_android_app|nb_restored:[\w-]+)$/;
    function drop(store){try{Object.keys(store).forEach(function(k){if(/^nb_/.test(k)&&!KEEP.test(k)&&!/^nb_mock/i.test(k))store.removeItem(k)})}catch(e){}}
    window.clearUserLocalState=function(){
      drop(localStorage);drop(sessionStorage);
      try{if(window.S){S.basket=[];S.me=null;S.pc='';if('locPending' in S)S.locPending=null}}catch(e){}
      try{if(window.A){A.shop=null;A.profile=null;A.regList=null;A.listings=[]}}catch(e){}
      try{if(window.WAL&&WAL.reset)WAL.reset();if(window.WAL&&WAL.state){WAL.state.balance=0;WAL.state.tx=[]}}catch(e){}
      try{if(window.P3&&P3.CO){P3.CO.paying=null}}catch(e){}
      try{document.querySelectorAll('[data-bc]').forEach(function(e){e.textContent=0;e.classList.add('hidden')})}catch(e){}
      try{var pc=document.getElementById('pc');if(pc)pc.textContent='Enter postcode'}catch(e){}
    };
    function sessionUid(){try{var ks=Object.keys(localStorage);for(var i=0;i<ks.length;i++){if(!/^sb-.*-auth-token$/.test(ks[i]))continue;var v=JSON.parse(localStorage.getItem(ks[i])||'null');if(v&&v.user&&v.user.id)return v.user.id;if(v&&v.currentSession&&v.currentSession.user)return v.currentSession.user.id}}catch(e){}return null}
    window.nbCheckUser=function(uid){
      try{
        var last=localStorage.getItem('nb_uid')||'';
        if(!uid){if(last&&last!=='guest'){window.clearUserLocalState();localStorage.setItem('nb_uid','guest')}return false}
        if(last&&last!==uid){window.clearUserLocalState();localStorage.setItem('nb_uid',uid);return true}
        if(!last){ /* first run after this update: drop browser-wide leftovers from an earlier account */
          ['nb_basket','nb_loc:last','nb_loc:guest','nb_addr:guest','nb_contact:guest','nb_contact','nb_pc','nb_me'].forEach(function(k){try{localStorage.removeItem(k)}catch(e){}});
          try{if(window.S){S.basket=[]}}catch(e){}
        }
        localStorage.setItem('nb_uid',uid);return false;
      }catch(e){return false}
    };
    window.nbSessionUid=sessionUid;
    window.nbCheckUser(sessionUid());
  })();
})();
