/* ShopNip native iOS helpers. Runs only inside the Capacitor app.
   Website and Android TWA stay unchanged: every call is guarded. */
(function(){
  function isNative(){
    try{return !!(window.Capacitor&&typeof Capacitor.isNativePlatform==='function'&&Capacitor.isNativePlatform())}catch(e){return false}
  }
  if(!isNative())return;

  var plugins=(window.Capacitor&&Capacitor.Plugins)||{};
  document.documentElement.classList.add('nb-native');

  function plugin(name){return plugins[name]||null}

  try{
    var StatusBar=plugin('StatusBar');
    if(StatusBar&&StatusBar.setStyle)StatusBar.setStyle({style:'LIGHT'}).catch(function(){});
    if(StatusBar&&StatusBar.setOverlaysWebView)StatusBar.setOverlaysWebView({overlay:true}).catch(function(){});
  }catch(e){}

  try{
    var Splash=plugin('SplashScreen');
    if(Splash&&Splash.hide)Splash.hide().catch(function(){});
  }catch(e){}

  function haptic(kind){
    try{
      var H=plugin('Haptics');
      if(!H)return;
      if(kind==='success'&&H.notification)H.notification({type:'SUCCESS'}).catch(function(){});
      else if(H.impact)H.impact({style:'LIGHT'}).catch(function(){});
    }catch(e){}
  }

  window.nbNativeShare=function(opts){
    var Share=plugin('Share');
    if(!Share||!Share.share)return Promise.resolve(false);
    return Share.share({
      title:opts&&opts.title||'ShopNip',
      text:opts&&opts.text||'',
      url:opts&&opts.url||location.href,
      dialogTitle:opts&&opts.dialogTitle||'Share'
    }).then(function(){return true}).catch(function(){return false});
  };

  if(navigator.share){
    var origShare=navigator.share.bind(navigator);
    navigator.share=function(data){
      return window.nbNativeShare(data||{}).then(function(ok){if(ok)return;return origShare(data)});
    };
  }

  var ALLOW=/(^|\.)shopnip\.co\.uk$|(^|\.)stripe\.com$|(^|\.)supabase\.co$/i;

  document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest&&e.target.closest('a[href]');
    if(!a)return;
    var href=a.getAttribute('href')||'';
    if(!href||href.charAt(0)==='#'||href.indexOf('mailto:')===0||href.indexOf('tel:')===0)return;
    var url;
    try{url=new URL(href,location.href)}catch(_){return}
    if(url.protocol!=='http:'&&url.protocol!=='https:')return;
    var same=url.origin===location.origin;
    if(same&&a.target==='_blank'){
      e.preventDefault();
      location.href=url.href;
      return;
    }
    if(same||ALLOW.test(url.hostname))return;
    e.preventDefault();
    window.open(url.href,'_blank');
  },true);

  document.addEventListener('click',function(e){
    var t=e.target&&e.target.closest&&e.target.closest('[data-sku],[data-t],.tabs button,[data-spshare],#checkout');
    if(!t)return;
    haptic(t.hasAttribute('data-sku')?'success':'light');
  },true);
})();
