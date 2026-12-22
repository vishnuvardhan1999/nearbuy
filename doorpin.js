// ShopNip · "Pin your exact door" at checkout. The map moves under a fixed centre pin; the confirmed spot replaces the
// postcode-centre coordinates sent with the order (delivery_lat/lng), and is remembered per postcode + house number.
(function(){
  const LJS='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js',LJS_SRI='sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH';
  const LCSS='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css',LCSS_SRI='sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H';
  let loading=null,map=null;
  const val=id=>(document.getElementById(id)?.value||'').trim();
  const normPc=pc=>window.NBAddr?NBAddr.normPc(pc):String(pc||'').toUpperCase().trim();
  const keyFor=()=>{const pc=normPc(val('c_pc'));if(!pc)return '';return 'nb_doorpin:'+pc.replace(/\s/g,'')+':'+val('c_house').toLowerCase().replace(/\s+/g,' ')};
  const saved=()=>{try{const k=keyFor();return k?JSON.parse(localStorage[k]||'null'):null}catch(_){return null}};

  function leaflet(){
    if(window.L&&L.map)return Promise.resolve();
    if(loading)return loading;
    loading=new Promise((ok,bad)=>{
      const css=document.createElement('link');css.rel='stylesheet';css.href=LCSS;css.integrity=LCSS_SRI;css.crossOrigin='anonymous';document.head.appendChild(css);
      const s=document.createElement('script');s.src=LJS;s.integrity=LJS_SRI;s.crossOrigin='anonymous';s.onload=()=>ok();s.onerror=()=>{loading=null;bad(new Error('map'))};document.head.appendChild(s);
    });
    return loading;
  }
  async function start(){
    const h=window.P3&&P3.here&&P3.here(),pc=normPc(val('c_pc'));
    if(h&&h.lat!=null&&(!pc||!h.pc||normPc(h.pc)===pc))return {lat:h.lat,lng:h.lng,exact:h.src==='pin'};
    const sv=saved();if(sv)return {lat:sv.lat,lng:sv.lng,exact:true};
    if(pc&&typeof lookupPostcode==='function'){try{const g=await lookupPostcode(pc);return {lat:g.lat,lng:g.lng}}catch(_){}}
    if(window.S&&S.me&&S.me.lat!=null)return {lat:S.me.lat,lng:S.me.lng};
    return null;
  }
  function close(){map&&map.remove();map=null;document.getElementById('nb-pin')?.remove();document.documentElement.classList.remove('nb-pin-open')}
  async function open(){
    const at=await start();
    if(!at){window.toast&&toast('Enter your postcode first, then pin your door.');return}
    const addr=[val('c_house'),val('c_street'),normPc(val('c_pc'))].filter(Boolean).join(', ');
    document.body.insertAdjacentHTML('beforeend',`<div id="nb-pin" role="dialog" aria-modal="true" aria-label="Pin your exact door">
      <div class="nbp-card">
        <div class="nbp-h"><div><b>Pin your exact door</b><small>${(window.esc||String)(addr||'Your delivery address')}</small></div><button type="button" class="nbp-x" data-pinclose aria-label="Close">×</button></div>
        <div class="nbp-map"><div id="nbp-m"></div><span class="nbp-pin" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/></svg></span><span class="nbp-tip">Move the map so the pin sits on the door the driver should come to</span></div>
        <div class="nbp-f"><small>For flats, pin the entrance you use and add the gate or door code in delivery notes.</small><button type="button" class="btn" data-pinok>Use this door</button></div>
      </div></div>`);
    document.documentElement.classList.add('nb-pin-open');
    try{await leaflet()}catch(_){close();window.toast&&toast('The map could not load. Your postcode location will be used.');return}
    map=L.map('nbp-m',{zoomControl:true,attributionControl:true}).setView([at.lat,at.lng],at.exact?19:18);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
    setTimeout(()=>map&&map.invalidateSize(),60);
  }
  function confirm(){
    if(!map)return;
    const c=map.getCenter(),pc=normPc(val('c_pc'));
    const h={lat:+c.lat.toFixed(6),lng:+c.lng.toFixed(6),pc:pc||(window.P3&&P3.here&&P3.here()?.pc)||'',src:'pin'};
    try{const k=keyFor();if(k)localStorage[k]=JSON.stringify({lat:h.lat,lng:h.lng,at:Date.now()})}catch(_){}
    close();
    window.P3&&P3.setHere&&P3.setHere(h);
    window.toast&&toast('Door pinned. The driver will come straight to it.');
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-pin]')){e.preventDefault();open();return}
    if(e.target.closest('[data-pinok]')){e.preventDefault();confirm();return}
    if(e.target.closest('[data-pinclose]')||e.target.id==='nb-pin'){e.preventDefault();close()}
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('nb-pin'))close()});
  // A door pinned on an earlier order for the same postcode + house is reused automatically.
  document.addEventListener('submit',e=>{
    const f=e.target&&e.target.closest&&e.target.closest('[data-form="order"]');if(!f||!window.P3||!P3.here)return;
    const h=P3.here();if(h&&h.src==='pin')return;
    const sv=saved(),pc=normPc(val('c_pc'));if(sv&&pc)P3.setHere({lat:sv.lat,lng:sv.lng,pc,src:'pin'},true);
  },true);

  const st=document.createElement('style');
  st.textContent=`#nb-pin{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.55);display:grid;place-items:center;padding:16px}
.nb-pin-open{overflow:hidden}
#nb-pin .nbp-card{width:min(640px,100%);background:#fff;border-radius:20px;overflow:hidden;display:flex;flex-direction:column;max-height:calc(100svh - 32px)}
#nb-pin .nbp-h{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;padding:16px 18px 12px}
#nb-pin .nbp-h b{display:block;font-size:17px;color:#0f172a}#nb-pin .nbp-h small{display:block;color:#64748b;font-size:13px;margin-top:2px}
#nb-pin .nbp-x{border:0;background:#f1f5f9;width:34px;height:34px;border-radius:50%;font-size:20px;line-height:1;cursor:pointer}
#nb-pin .nbp-map{position:relative;height:min(58svh,460px);background:#e5e7eb}
#nb-pin #nbp-m{position:absolute;inset:0}
#nb-pin .nbp-pin{position:absolute;left:50%;top:50%;width:44px;height:44px;transform:translate(-50%,-100%);z-index:500;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(0,0,0,.35))}
#nb-pin .nbp-pin svg{width:100%;height:100%;fill:#ff5a36;stroke:#fff;stroke-width:1.4}#nb-pin .nbp-pin circle{fill:#fff;stroke:none}
#nb-pin .nbp-tip{position:absolute;left:12px;right:12px;bottom:28px;z-index:500;background:rgba(15,23,42,.82);color:#fff;font-size:13px;font-weight:600;padding:8px 12px;border-radius:10px;text-align:center;pointer-events:none}
#nb-pin .nbp-f{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px}
#nb-pin .nbp-f small{color:#64748b;font-size:12.5px}
#nb-pin .nbp-f .btn{flex:none}
@media(max-width:560px){#nb-pin{padding:0;place-items:end stretch}#nb-pin .nbp-card{border-radius:20px 20px 0 0;max-height:100svh}#nb-pin .nbp-f{flex-direction:column;align-items:stretch}}`;
  document.head.appendChild(st);
  window.NBPin={open,close};
})();
