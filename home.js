/* home.js: grounded ShopNip homepage. Live shops and listings only.
   Products appear on first load; postcode refines distance, nearby shops and sort. */
(()=>{
const SU=h=>window.SELLER_URL?SELLER_URL(h):'seller.html'+(h?'#'+h:'');
const live=()=>S.products.filter(p=>!p.demo&&(p.listing_id||p.offers?.length)&&p.images?.length);
const shops=()=>S.shops.filter(s=>!s.demo);
const sids=p=>p.offers?.length?p.offers.map(o=>o.shop_id):[p.shop_id];
const shopOf=id=>S.shops.find(s=>String(s.id)===String(id));
const catName=p=>(window.canonCat?canonCat(p.category):p.category)||'';
const fmi=d=>d==null?'':(d<0.1?'Under 0.1 mi':d.toFixed(1)+' mi');
const outcode=pc=>String(pc||'').trim().split(/\s+/)[0]||'';
const inStock=p=>p.stock==null||p.stock>0;
const PAGE=24;
const HF={cat:'',shop:'',max:'',sort:'',shown:PAGE,pcErr:'',store:'',stype:''};
const BAD=new Set();

const distOf=s=>S.me&&s&&s.lat!=null&&s.lng!=null?miles(S.me,s):null;
const prodDist=p=>{
  if(p.dist!=null&&p.dist<1e8)return p.dist;
  const s=shopOf(p.shop_id);return distOf(s);
};
function areaOf(s){
  const addr=String(s.address||'').trim();
  if(addr){
    const parts=addr.split(',').map(x=>x.trim()).filter(Boolean);
    const last=parts[parts.length-1]||'';
    if(last&&!/^[A-Z]{1,2}\d/i.test(last))return last;
  }
  return s.postcode||'';
}
function shopTypes(s){
  if(/suman/i.test(s.name||''))return new Set(['stat']);
  const types=new Set();
  const hay=String([s.name,s.category,s.shop_type,s.store_type].filter(Boolean).join(' ')).toLowerCase();
  if(s.alcohol_enabled||/off[\s-]?licen|wine merchant|beer shop/.test(hay))types.add('off');
  if(/stationer|post office|newsagent|card shop/.test(hay))types.add('stat');
  if(/convenien|corner shop|mini.?mart|express/.test(hay))types.add('conv');
  const rows=(S.L||[]).filter(l=>String(l.shop_id)===String(s.id));
  const cats=new Set(rows.map(l=>l.master_category_slug||(window.MasterCats?MasterCats.resolve(l).cat:'')));
  const any=list=>list.some(c=>cats.has(c));
  if(any(['beer-cider','wine','spirits']))types.add('off');
  if(any(['stationery-office','packaging-post','arts-crafts','cards-gifts-party']))types.add('stat');
  if(any(['food-cupboard','soft-drinks','crisps-snacks','chocolate-sweets','milk-dairy-eggs','bakery','frozen','food-to-go','fruit-veg']))types.add('conv');
  return types;
}
function listShops(){
  const q=String(HF.store||'').trim().toLowerCase();
  const typ=HF.stype||'',rad=+S.radius||5;
  return shops().map(s=>({...s,dist:distOf(s),_st:shopStatus(s),_types:shopTypes(s)}))
    .filter(s=>!S.me||(s.dist!=null&&s.dist<=rad))
    .filter(s=>!q||String(s.name||'').toLowerCase().includes(q)||String(s.postcode||'').toLowerCase().includes(q)||String(s.address||'').toLowerCase().includes(q))
    .filter(s=>!typ||s._types.has(typ))
    .sort(S.me?(a,b)=>(a.dist??1e9)-(b.dist??1e9):(a,b)=>String(a.name).localeCompare(b.name,'en-GB'));
}
function shopCount(id){
  const rows=S.L||[];
  if(rows.length)return rows.filter(x=>String(x.shop_id)===String(id)&&(+x.stock||0)>0).length;
  return live().filter(p=>sids(p).some(x=>String(x)===String(id))&&inStock(p)).length;
}
function stocked(){const R=+S.radius||5;return live().filter(p=>inStock(p)&&!BAD.has(p.sku)&&(!S.me||(prodDist(p)!=null&&prodDist(p)<=R)))}
function mixCats(L,n){
  const by={};L.forEach(p=>{const c=catName(p)||'Other';(by[c]=by[c]||[]).push(p)});
  const g=Object.values(by).sort((a,b)=>b.length-a.length),out=[];
  for(let i=0;out.length<n&&g.some(x=>x[i]);i++)g.forEach(x=>{if(x[i]&&out.length<n)out.push(x[i])});
  return out;
}
function catsLive(){
  const n={};stocked().forEach(p=>{const c=catName(p);if(c)n[c]=(n[c]||0)+1});
  return Object.keys(n).sort((a,b)=>n[b]-n[a]||a.localeCompare(b,'en-GB'));
}
function shopName(p){return shopOf(p.shop_id)?.name||''}
function paintPc(){
  const e=document.getElementById('pc');
  if(e)e.textContent=S.pc?S.pc+' · Change':'Enter postcode';
}

function pcardHome(p,opts){
  const showDist=opts&&opts.dist,shop=shopName(p),d=prodDist(p);
  const meta=[shop,showDist&&d!=null?fmi(d):''].filter(Boolean).join(' · ');
  const load=opts&&opts.eager?'eager':'lazy';
  return `<article class="pc sn-pc" data-psku="${esc(p.sku)}" data-lid="${esc(p.listing_id||'')}">
    <div class="pim"><img loading="${load}" decoding="async" src="${esc(p.images[0])}" alt="${esc(p.name)}" data-fb></div>
    <div class="pb">
      <div class="pn">${esc(p.name)}</div>
      <div class="pf"><span class="pr">${gbp(p.price)}</span>${qtyBtn(p)}</div>
      ${meta?`<div class="pmeta">${esc(meta)}</div>`:''}
    </div>
  </article>`;
}

function locStrip(){
  const pills=[['','All Stores'],['conv','Convenience'],['stat','Stationery & Post Office'],['off','Off-Licence']];
  return `<section class="sn-find" aria-label="Browse store types">
    <div class="sn-find-in">
      <div class="sn-types" role="tablist" aria-label="Store type">
        ${pills.map(([k,l])=>`<button type="button" class="sn-type${(HF.stype||'')===k?' on':''}" data-stype="${k}">${l}</button>`).join('')}
      </div>
    </div>
  </section>`;
}
function catThumb(c){
  const p=stocked().find(x=>x.category===c&&x.images&&x.images[0]);
  return p?`<img loading="lazy" decoding="async" src="${esc(p.images[0])}" alt="" data-fbhide>`:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
}
function catPills(){
  const cats=catsLive().slice().sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}));
  if(!cats.length)return '';
  return `<div class="sn-catwrap">
    <button type="button" class="sn-catnav" data-cat-dir="-1" aria-label="Scroll categories left">&#8249;</button>
    <div class="sn-pills" id="sn-cat-rail" role="tablist" aria-label="Product categories">
      <button type="button" class="sn-pill${HF.cat?'':' on'}" data-sncat="">
        <span class="sn-pimg sn-pimg-all" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg></span>
        <span>All Products</span>
      </button>
      ${cats.map(c=>`<button type="button" class="sn-pill${HF.cat===c?' on':''}" data-sncat="${esc(c)}"><span class="sn-pimg" aria-hidden="true">${catThumb(c)}</span><span>${esc(c)}</span></button>`).join('')}
    </div>
    <button type="button" class="sn-catnav" data-cat-dir="1" aria-label="Scroll categories right">&#8250;</button>
  </div>`;
}
function syncHeroTop(){
  const hdr=document.querySelector('header.top');
  const onHome=(!cur||cur[0]==='home')&&!!document.querySelector('.sn-hero');
  if(hdr&&onHome)document.documentElement.style.setProperty('--hdr-h',hdr.offsetHeight+'px');
  document.body.classList.toggle('sn-home-top',onHome&&window.scrollY<36);
}
function paintCats(){
  const hdr=document.querySelector('header.top');
  if(!hdr)return;
  let bar=document.getElementById('sn-catbar');
  const onHome=false;
  const html=onHome?catPills():'';
  if(!html){if(bar)bar.remove();syncHeroTop();return}
  if(!bar){bar=document.createElement('div');bar.id='sn-catbar';bar.className='sn-catbar';hdr.appendChild(bar)}
  bar.innerHTML=html;
  requestAnimationFrame(syncHeroTop);
}

function featured(){
  const L=mixCats(stocked(),16);
  if(!L.length)return '';
  return `<section class="sn-sec sn-full" id="todays-deals" aria-label="Deals near you">
    <div class="sn-h">
      <h2 class="sn-ht"><svg class="sn-hic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg><span>Deals near you</span></h2>
      <a class="sn-more" href="#all-products">View all &rarr;</a>
    </div>
    <div class="sn-row-wrap">
      <button type="button" class="sn-rnav sn-rprev" data-rail="sn-deals-rail" data-dir="-1" aria-label="Previous deals">&#8249;</button>
      <div class="sn-row" id="sn-deals-rail">${L.map(p=>pcardHome(p,{eager:true})).join('')}</div>
      <button type="button" class="sn-rnav sn-rnext" data-rail="sn-deals-rail" data-dir="1" aria-label="Next deals">&#8250;</button>
    </div>
  </section>`;
}


function collectionsGrid(){
  const all=stocked();
  const byCat=new Map();
  all.forEach(p=>{const c=catName(p);if(!c||!p.images||!p.images[0])return;if(!byCat.has(c))byCat.set(c,[]);byCat.get(c).push(p)});
  const picked=[...byCat.entries()].filter(([,arr])=>arr.length>=4).sort((a,b)=>b[1].length-a[1].length).slice(0,4);
  if(picked.length<2)return '';
  return `<section class="sn-sec sn-full" id="collections" aria-label="Shop by collection">
    <div class="sn-cols">${picked.map(([cat,arr])=>`<div class="sn-col-card">
      <div class="sn-col-h"><h3>${esc(cat)}</h3><span class="sn-col-n">${arr.length} items</span></div>
      <div class="sn-col-grid">${arr.slice(0,4).map(p=>`<a class="sn-col-it" href="/p/${esc(p.sku)}" title="${esc(p.name)}"><img loading="lazy" decoding="async" src="${esc(p.images[0])}" alt="${esc(p.name)}" data-fbhide></a>`).join('')}</div>
      <a class="sn-col-more" href="#all-products" data-sn-cat="${esc(cat)}">See all ${esc(cat)} &rarr;</a>
    </div>`).join('')}</div>
  </section>`;
}

function promoBanner(){
  const L=mixCats(stocked(),5);
  if(L.length<3)return '';
  return `<section class="sn-sec sn-full" id="featured-banner" aria-label="Featured Products">
    <div class="sn-promo">
      <div class="sn-promo-copy">
        <span class="sn-promo-eyebrow">Curated from local shops</span>
        <h2>Featured Essentials</h2>
        <p>Popular stationery, gifts &amp; everyday picks in stock near you for pickup or delivery.</p>
        <a class="sn-promo-btn" href="#all-products">Explore collection &rarr;</a>
      </div>
      <div class="sn-promo-items">
        ${L.map(p=>`<a class="sn-promo-it" href="/p/${esc(p.sku)}" title="${esc(p.name)}"><span class="sn-promo-img"><img loading="lazy" decoding="async" src="${esc(p.images[0])}" alt="${esc(p.name)}" data-fbhide></span><span class="sn-promo-meta"><strong class="sn-promo-nm">${esc(p.name)}</strong><em class="sn-promo-pr">&pound;${Number(p.price||0).toFixed(2)}</em></span></a>`).join('')}
      </div>
    </div>
  </section>`;
}
function fmt12(t){if(!t||!/^\d{2}:\d{2}/.test(t))return t||'';const [hh,mm]=t.split(':').map(Number);const ap=hh>=12?'pm':'am';const h12=hh%12||12;return mm?h12+':'+String(mm).padStart(2,'0')+ap:h12+ap}
function shopCard(s,mode){
  const L=live().filter(p=>sids(p).some(id=>String(id)===String(s.id)));
  const img=/suman\s*bros/i.test(s.name||'')?'/img/suman-bros-logo.jpg':((s&&/suman\s*bros/i.test(s.name||'')?'/img/suman-bros-logo.jpg':s.logo_url)||s.cover_url||L[0]?.images?.[0]||'');
  const st=s._st||shopStatus(s);
  const d=s.delivery_options||{};
  const n=shopCount(s.id);
  const isClosed=!st.unknown&&!st.open;
  const col=shopCollects(s),del=shopDelivers(s);
  const isDel=mode==='delivery'&&del;
  const fee=d.delivery_fee??d.fee??s.delivery_fee;
  const feeNum=fee!=null&&!isNaN(+fee)?+fee:null;
  const freeOver=d.free_delivery_over!=null&&+d.free_delivery_over>0?+d.free_delivery_over:null;
  const minOrd=d.min_order!=null&&+d.min_order>0?+d.min_order:null;
  let eta='Ready in 30 mins';
  if(isClosed){const lb=String(st.label||'').trim();eta=lb&&!/^closed$/i.test(lb)&&!/not set/i.test(lb)?lb.replace(/^Opens at /i,'Opens ').replace(/\b(am|pm)\b/gi,x=>x.toUpperCase()):'Closed'}
  if(isDel){
    if(d.delivery_start&&d.delivery_end)eta=fmt12(d.delivery_start)+'–'+fmt12(d.delivery_end);
    else if(d.order_cutoff)eta='Order by '+fmt12(d.order_cutoff);
    else if(d.prep_minutes)eta=d.prep_minutes+'–'+(+d.prep_minutes+20)+' mins';
    else eta='Same-day delivery';
  }else if(d.prep_minutes){eta='Collect in '+d.prep_minutes+' mins';}
  const distTxt=s.dist!=null?fmi(s.dist):(areaOf(s)||'Local');
  const minTxt=isDel?(minOrd?'Min £'+minOrd.toFixed(0):'No min order'):'No min order';
  const feeTxt=isDel?(feeNum===0?'Free delivery':feeNum!=null?'£'+feeNum.toFixed(2)+' delivery':'Local delivery'):'Free pickup';
  const cta=isClosed?'View Store':(isDel?'Shop Delivery':'Click & Collect');
  const promo=(isDel&&freeOver?'Free delivery over £'+freeOver.toFixed(0):(isDel&&d.order_cutoff?'Order by '+fmt12(d.order_cutoff)+' for today':(n?n+' live item'+(n===1?'':'s')+' in stock':'')));
  const icoDel='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>';
  const icoCol='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>';
  const ctaBtn=(ico,label,alt)=>`<span class="sn-v2-cta${alt?' is-alt':''}">${ico}<span>${label}</span>${alt?'':'<em aria-hidden="true">→</em>'}</span>`;
  const colBtn=alt=>ctaBtn(icoCol,'Click &amp; Collect',alt),delBtn=alt=>ctaBtn(icoDel,'Deliver to me',alt);
  const ctaHtml=isClosed?`<span class="sn-v2-cta is-ghost">${icoCol}<span>View store</span><em aria-hidden="true">→</em></span>`
    :col&&del?`<div class="sn-v2-ctas">${isDel?delBtn(false)+colBtn(true):colBtn(false)+delBtn(true)}</div>`
    :del?delBtn(false):colBtn(false);
  const hrsTxt=shopHoursText(s,st);
  const pillHtml=!st.unknown
    ?`<span class="sn-lpill ${st.open?'is-open':'is-off'}"><i></i>${st.open?'Open':'Closed'}</span>`
    :'';
  return `<a class="sn-shop sn-scard sn-v2${isClosed?' is-closed':''}" href="/shop/${esc(s.id)}" data-shop="${esc(s.id)}">
    <div class="sn-v2-left">
      <span class="sn-shop-ph">${img?`<img loading="lazy" decoding="async" src="${esc(img)}" alt="${esc(s.name)}">`:`<b>${esc((s.name||'?')[0])}</b>`}</span>
      ${pillHtml}
    </div>
    <div class="sn-v2-right">
      <div class="sn-v2-head">
        <strong>${esc(s.name)}</strong>
        ${areaOf(s)?`<small>${esc(areaOf(s))}</small>`:''}
      </div>
      <div class="sn-v2-meta">
        <span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>${esc(eta)}</span>
        <span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>${esc(distTxt)}</span>
        <span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg>${esc(minTxt)}</span>
        <span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>${esc(feeTxt)}</span>
        ${hrsTxt?`<span class="sn-v2-hrs"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>${esc(hrsTxt)}</span>`:''}
      </div>
      ${ctaHtml}
      ${promo?`<span class="sn-v2-perk"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>${esc(promo)}</span>`:''}
    </div>
  </a>`;
}
function h24(t){const m=String(t||'').trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);if(!m)return /midnight/i.test(t)?'00:00':String(t||'');let h=+m[1];const ap=(m[3]||'').toLowerCase();if(ap==='pm'&&h<12)h+=12;if(ap==='am'&&h===12)h=0;return String(h).padStart(2,'0')+':'+(m[2]||'00')}
function shopHoursText(s,st){
  const d=s.delivery_options||{};
  if(d.closed_perm)return 'Permanently closed';
  if(d.paused||d.busy||s.paused)return 'Temporarily closed';
  if(!st||st.unknown)return '';
  if(st.open){
    try{const H=window.ShopHours,p=H.parse(s.opening_hours),L=H.london(H.now()),sch=H.daySchedule(p,L.iso);
      if(sch&&sch.all)return 'Open today 24 hours';
      if(sch){const z=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');return 'Open today '+z(sch.start)+'\u2013'+z(sch.end)}}
    catch(_){}
    return st.closesAt?'Open today \u00b7 closes '+h24(st.closesAt):'Open today';
  }
  const lb=String(st.label||'').trim();
  if(!lb||/^closed$/i.test(lb))return 'Closed today';
  return lb.replace(/^Opens at /i,'Opens today at ').replace(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/gi,x=>h24(x));
}
function exampleCard(name,mode,closed,eta,dist,minTxt,feeTxt,letter){
  const isDel=mode==='delivery';
  return '<div class="sn-shop sn-scard sn-example'+(closed?' is-closed':'')+'" aria-label="'+esc(name)+' (example)">'
    +'<div class="sn-sc-top"><span class="sn-shop-ph"><b>'+letter+'</b></span><div class="sn-sc-head">'
    +'<div class="sn-sc-row"><strong>'+esc(name)+'</strong><span class="sn-tag '+(closed?'off':'ok')+'">'+(closed?'Closed':'Open')+'</span><span class="sn-expill">Example · Coming soon</span></div>'
    +'<small class="sn-sc-area">Example shop preview</small>'
    +'<div class="sn-sc-grid">'
    +'<span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'+esc(eta)+'</span>'
    +'<span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>'+esc(dist)+'</span>'
    +'<span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg>'+esc(minTxt)+'</span>'
    +'<span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>'+esc(feeTxt)+'</span>'
    +'</div></div></div>'
    +'<div class="sn-sc-foot"><span class="sn-sc-btn ghost">'+(closed?'View Store':isDel?'Shop Delivery':'Click & Collect')+' &rarr;</span><span class="sn-sc-promo">Local shops joining soon</span></div>'
    +'</div>';
}
function exampleShopsSec(){
  const title=S.pc?'Local shops near '+esc(S.pc):'Local shops on ShopNip';
  const g=(label,c,html)=>'<div class="sn-sgrp"><h3 class="sn-sgrp-h '+c+'">'+label+' <span>(1)</span></h3><div class="sn-shops">'+html+'</div></div>';
  return '<section class="sn-sec sn-shops-sec" id="shops" aria-label="'+title+'">'
    +'<div class="sn-h sn-h-stack"><h2>'+title+'</h2><p class="sn-h-sub">No local shops are listed here yet. These example cards show how shops will appear.</p></div>'
    +g('Stores for delivery','is-del',exampleCard('Shop A','delivery',false,'9:30am–6pm','0.8 mi','Min £10','£2.99 delivery','A'))
    +g('Stores for click &amp; collect','is-col',exampleCard('Shop B','collect',false,'Collect in 30 mins','1.2 mi','No min order','Free pickup','B'))
    +g('Closed right now','is-cls',exampleCard('Shop C','collect',true,'Opens 9:30 AM','1.6 mi','No min order','Free pickup','C'))
    +'</section>';
}

function shopsSec(){
  const list=listShops(),rad=+S.radius||5;
  if(!list.length&&(HF.store||HF.stype))return `<section class="sn-sec sn-shops-sec" id="shops" aria-label="Nearby stores"><div class="sn-h sn-h-stack"><h2>Nearby stores</h2><p class="sn-h-sub">No stores match this search.</p></div></section>`;
  if(!list.length&&S.me)return `<section class="sn-sec sn-shops-sec" id="shops" aria-label="Local shops near ${esc(S.pc||'you')}"><div class="sn-h sn-h-stack"><h2>No registered shops near ${esc(S.pc||'you')} yet</h2><p class="sn-h-sub">There are no registered shops within ${rad} miles of ${esc(S.pc||'your location')}. ${rad<10?`<button type="button" class="btn sm" data-r="10" style="margin-left:6px">Try within 10 miles</button>`:''} <button type="button" class="btn ghost sm" id="setpc2" style="margin-left:6px">Change postcode</button> · <a href="/seller" style="color:#0f766e;font-weight:600">Own a shop here? List it on ShopNip →</a></p></div></section>`;
  if(!list.length)return exampleShopsSec();
  const title=S.pc?`Local shops near ${esc(S.pc)}`:'Local shops on ShopNip';
  const del=[],col=[],cls=[];
  list.forEach(s=>{
    const st=s._st||shopStatus(s);
    const d=s.delivery_options||{};
    if(!st.unknown&&!st.open){cls.push(s);return}
    const delRad=+d.delivery_radius_miles||0;
    const dv=shopDelivers(s)&&(!S.me||!delRad||(s.dist!=null&&s.dist<=delRad)),cc=shopCollects(s);
    if(dv)del.push(s);
    if(cc||!dv)col.push(s);
  });
  const grp=(label,clsName,items,mode,always)=>(items.length||always)?`<div class="sn-sgrp"><h3 class="sn-sgrp-h ${clsName}">${label} <span>(${items.length})</span></h3>${items.length?`<div class="sn-shops">${items.map(s=>shopCard(s,mode)).join('')}</div>`:`<p class="sn-sgrp-empty">${mode==='delivery'?'No delivery shops around here yet':'No shops registered yet'}</p>`}</div>`:'';
  return `<section class="sn-sec sn-shops-sec" id="shops" aria-label="${title}">
    <div class="sn-h sn-h-stack"><h2>${title}</h2><p class="sn-h-sub">Order direct from independent local shops.</p></div>
    ${grp('Stores for delivery','is-del',del,'delivery',true)}
    ${grp('Stores for click &amp; collect','is-col',col,'collect',true)}
    ${grp('Closed right now','is-cls',cls,'collect',false)}
  </section>`;
}

function nearby(){
  let L=stocked().slice();
  if(S.me){const rad=+S.radius||5;L=L.filter(p=>{const d=prodDist(p);return d!=null&&d<=rad}).sort((a,b)=>(prodDist(a)??1e9)-(prodDist(b)??1e9)||a.price-b.price)}
  else L.sort((a,b)=>String(b.updated||'').localeCompare(String(a.updated||'')));
  L=L.slice(0,16);
  if(!L.length)return '';
  return `<section class="sn-sec sn-full" id="nearby" aria-label="In stock near you">
    <div class="sn-h">
      <h2 class="sn-ht"><svg class="sn-hic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg><span>In stock near you</span></h2>
      <a class="sn-more" href="#all-products" data-snall>View all nearby &rarr;</a>
    </div>
    <div class="sn-row-wrap">
      <button type="button" class="sn-rnav sn-rprev" data-rail="sn-nearby-rail" data-dir="-1" aria-label="Previous nearby items">&#8249;</button>
      <div class="sn-row" id="sn-nearby-rail">${L.map(p=>pcardHome(p,{dist:true})).join('')}</div>
      <button type="button" class="sn-rnav sn-rnext" data-rail="sn-nearby-rail" data-dir="1" aria-label="Next nearby items">&#8250;</button>
    </div>
  </section>`;
}

function catalogueItems(){
  let L=stocked().filter(p=>{
    if(HF.cat&&catName(p)!==HF.cat)return false;
    if(HF.shop&&!sids(p).some(id=>String(id)===String(HF.shop)))return false;
    if(HF.max!==''&&p.price>+HF.max)return false;
    return true;
  });
  const sort=HF.sort||(S.me?'nearest':'newest');
  if(sort==='price')L.sort((a,b)=>a.price-b.price||a.name.localeCompare(b.name,'en-GB'));
  else if(sort==='newest')L.sort((a,b)=>String(b.updated||'').localeCompare(String(a.updated||'')));
  else L.sort((a,b)=>(prodDist(a)??1e9)-(prodDist(b)??1e9)||a.price-b.price);
  return L;
}
function catalogue(){
  const L=catalogueItems(),shown=L.slice(0,HF.shown);
  const shopOpts=shops().filter(s=>shopCount(s.id)>0);
  const cats=catsLive();
  const sort=HF.sort||(S.me?'nearest':'newest');
  return `<section class="sn-sec sn-full" id="all-products" aria-label="All products">
    <div class="sn-h"><h2>All products</h2><span class="sn-count">${L.length} item${L.length===1?'':'s'}</span></div>
    <div class="sn-filters">
      <label>Category
        <select data-snf="cat"><option value="">All</option>${cats.map(c=>`<option value="${esc(c)}"${HF.cat===c?' selected':''}>${esc(c)}</option>`).join('')}</select>
      </label>
      <label>Shop
        <select data-snf="shop"><option value="">All shops</option>${shopOpts.map(s=>`<option value="${esc(s.id)}"${String(HF.shop)===String(s.id)?' selected':''}>${esc(s.name)}</option>`).join('')}</select>
      </label>
      <div class="sn-chips" role="group" aria-label="Price">
        <button type="button" class="sn-chip${HF.max==='5'?' on':''}" data-snmax="5">Under £5</button>
        <button type="button" class="sn-chip${HF.max==='10'?' on':''}" data-snmax="10">Under £10</button>
      </div>
      <label>Sort
        <select data-snf="sort">
          <option value="nearest"${sort==='nearest'?' selected':''}>Nearest</option>
          <option value="price"${sort==='price'?' selected':''}>Price: low to high</option>
          <option value="newest"${sort==='newest'?' selected':''}>Newest</option>
        </select>
      </label>
    </div>
    ${shown.length?`<div class="sn-row-wrap"><button type="button" class="sn-rnav sn-rprev" data-rail="sn-all-rail" data-dir="-1" aria-label="Previous products">&#8249;</button><div class="sn-row" id="sn-all-rail">${shown.map(p=>pcardHome(p,{dist:true})).join('')}</div><button type="button" class="sn-rnav sn-rnext" data-rail="sn-all-rail" data-dir="1" aria-label="Next products">&#8250;</button></div>`:`<p class="sn-empty">No products match these filters.</p>`}
    ${L.length>shown.length?`<div class="sn-morewrap"><button type="button" class="sn-morebtn" data-snmore>Load more</button></div>`:''}
  </section>`;
}

function bestSellers(){
  const all=stocked();
  if(!all.length)return '';
  const dealsIds=new Set(mixCats(all,16).slice(0,7).map(p=>p.sku));
  const rest=all.filter(p=>!dealsIds.has(p.sku));
  const L=mixCats(rest.length>=7?rest:all,16);
  if(!L.length)return '';
  return `<section class="sn-sec sn-full" id="best-sellers" aria-label="Best Sellers">
    <div class="sn-h">
      <h2 class="sn-ht"><svg class="sn-hic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg><span>Best Sellers</span></h2>
      <a class="sn-more" href="#all-products">View all &rarr;</a>
    </div>
    <div class="sn-row-wrap">
      <button type="button" class="sn-rnav sn-rprev" data-rail="sn-best-rail" data-dir="-1" aria-label="Previous best sellers">&#8249;</button>
      <div class="sn-row" id="sn-best-rail">${L.map(p=>pcardHome(p)).join('')}</div>
      <button type="button" class="sn-rnav sn-rnext" data-rail="sn-best-rail" data-dir="1" aria-label="Next best sellers">&#8250;</button>
    </div>
  </section>`;
}

function sellBanner(){
  return `<section class="sn-sec sn-full" id="sell-banner" aria-label="Sell on ShopNip">
    <div class="sn-sellband">
      <div class="sn-sell-glow" aria-hidden="true"></div>
      <div class="sn-sell-l">
        <span class="sn-sell-eyebrow"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>For UK Independent Shops</span>
        <h2>Own a local shop? Sell on ShopNip</h2>
        <p>Turn your in-store stock into a local online storefront and reach nearby customers for same-day pickup and local delivery.</p>
        <div class="sn-sell-perks">
          <span>&#10003; Same-day pickup &amp; local delivery</span>
          <span>&#10003; Live stock updates</span>
          <span>&#10003; Direct Stripe payouts</span>
        </div>
      </div>
      <div class="sn-sell-cta">
        <a class="sn-sell-btn" href="${SU('register')}" data-sell>List your shop &rarr;</a>
        <small>Built for UK high-street &amp; independent retailers</small>
      </div>
    </div>
  </section>`;
}

function trustStrip(){
  return `<section class="sn-sec sn-full" aria-label="Why ShopNip">
    <div class="sn-trust">
      <div class="sn-ti"><span class="sn-tic" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg></span><div><strong>Fast Local Pickup</strong><small>Collect direct from nearby shops</small></div></div>
      <div class="sn-ti"><span class="sn-tic" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13" rx="1"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg></span><div><strong>Local Delivery</strong><small>Straight from your high street</small></div></div>
      <div class="sn-ti"><span class="sn-tic" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg></span><div><strong>Secure Card Payments</strong><small>Protected checkout via Stripe</small></div></div>
      <div class="sn-ti"><span class="sn-tic" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></span><div><strong>Support UK Local Shops</strong><small>Every order backs a local business</small></div></div>
    </div>
  </section>`;
}

function newsletterBar(){
  return `<section class="sn-sec sn-full" aria-label="Newsletter signup">
    <div class="sn-news">
      <div class="sn-news-l">
        <span class="sn-news-ic" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg></span>
        <div>
          <h2>Sign up for our newsletter</h2>
          <p>Be the first to hear about new local shops, fresh stock, and seasonal deals.</p>
        </div>
      </div>
      <form class="sn-news-f" id="sn-news-f">
        <label class="vh" for="sn-news-em">Email address</label>
        <input id="sn-news-em" type="email" required placeholder="Enter your email address" autocomplete="email">
        <input id="sn-news-website" name="website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-10000px;width:1px;height:1px;opacity:0">
        <button type="submit">Sign Up</button>
      </form>
      <p class="sn-news-msg" id="sn-news-msg" role="status" aria-live="polite"></p>
    </div>
  </section>`;
}

function snFooter(){
  return `<footer class="sn-foot" aria-label="Site footer">
    <div class="sn-foot-in">
      <div class="sn-foot-brand">
        <a class="sn-fb-logo" href="/" data-t="home">Shop<b>Nip</b></a>
        <p>Your local UK high street, online. Discover real in-store stock from independent shops near you for pickup or local delivery.</p>
      </div>
      <div class="sn-foot-col">
        <h3>Shop</h3>
        <a href="/shops">Nearby stores</a>
        <a href="/search">Search products</a>
        <a href="/products">All products</a>
      </div>
      <div class="sn-foot-col">
        <h3>Local Shops</h3>
        <a href="#shops">Browse Shops</a>
        <a href="${SU('register')}" data-sell>List Your Shop</a>
        <a href="${SU('')}" data-sell>Seller Portal</a>
      </div>
      <div class="sn-foot-col">
        <h3>Help &amp; Info</h3>
        <a href="#sn-pcf">Find Shops by Postcode</a>
        <a href="/privacy" data-t="privacy">Privacy Policy</a>
        <a href="/terms" data-t="terms">Terms of Use</a>
      </div>
    </div>
    ${window.NBBadges?NBBadges.html({where:'footer'}):''}
    <div class="sn-foot-bot">
      <span>&copy; ${new Date().getFullYear()} ShopNip &middot; Supporting UK independent local shops</span>
      <span>Secure payments powered by Stripe</span>
    </div>
  </footer>`;
}
const how=()=>`<section class="sn-how" id="how-it-works">
  <ol>
    <li><b>1. Enter your postcode</b></li>
    <li><b>2. Order from local shops</b></li>
    <li><b>3. Collect in store or get local delivery</b></li>
  </ol>
  <a class="sn-sell" href="${SU('register')}" data-sell>Run a local shop? List your products on ShopNip →</a>
</section>`;

function dealItems(){
  return live().filter(p=>p.cmp>p.price&&inStock(p)).sort((a,b)=>b.cmp/b.price-a.cmp/a.price);
}
V.deals=function(){
  const D=dealItems();
  return `<div class="sn"><section class="sn-sec"><div class="sn-h"><h1>Today’s deals</h1></div>
    ${D.length?`<div class="sn-grid">${D.map(p=>pcardHome(p,{dist:true})).join('')}</div>`:`<p class="sn-empty">No price drops from local shops right now.</p>`}
  </section></div>${foot()}`;
};

V.home=function(){
  paintPc();
  paintCats();
  /* /shops: header + nearby-stores hero + shop listing + footer only */
  return `<div class="sn sn-shops-only"><h1 class="sr">Search stores nearby you</h1>
    ${locStrip()}${shopsSec()}</div>${snFooter()}`;
};

async function applyPostcode(v){
  HF.pcErr='';
  try{
    const r=await lookupPostcode(v);
    setMe({lat:r.lat,lng:r.lng},r.pc);requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'smooth'}));
  }catch(err){
    HF.pcErr='Sorry, we could not find that postcode.';
    if(cur&&(cur[0]==='home'||cur[0]==='shops'))render();
  }
}
function useLocation(){
  HF.pcErr='';
  if(!navigator.geolocation){askPostcode();return}
  navigator.geolocation.getCurrentPosition(async p=>{
    const me={lat:p.coords.latitude,lng:p.coords.longitude};
    setMe(me,await reversePc(me.lat,me.lng));
  },()=>{HF.pcErr='We could not get your location. Please type your postcode.';if(cur&&(cur[0]==='home'||cur[0]==='shops'))render()});
}

document.addEventListener('submit',e=>{
  if(e.target.id!=='sn-pcf')return;
  e.preventDefault();
  HF.store=(document.getElementById('sn-store')?.value||'').trim();
  const v=(document.getElementById('sn-pc')?.value||'').trim();
  if(!v){if(HF.store){render();return}HF.pcErr='Enter a UK postcode.';render();return}
  applyPostcode(v);
});
document.addEventListener('input',e=>{
  if(!e.target||e.target.id!=='sn-store')return;
  HF.store=e.target.value;
  clearTimeout(HF._st);
  HF._st=setTimeout(()=>{const y=scrollY;render();scrollTo(0,y);const i=document.getElementById('sn-store');if(i){i.focus();try{i.setSelectionRange(i.value.length,i.value.length)}catch(_){}}},180);
});
document.addEventListener('click',e=>{
  if(e.target.closest('[data-sn-geo]')){e.preventDefault();useLocation();return}
  const st=e.target.closest('[data-stype]');if(st){e.preventDefault();HF.stype=st.dataset.stype||'';render();return}
  const cBtn=e.target.closest('[data-sn-cat]');if(cBtn){e.preventDefault();HF.cat=cBtn.dataset.snCat||'';HF.shown=16;paint();const el=document.getElementById('all-products');if(el)el.scrollIntoView({behavior:'smooth'});return}
  const rnav=e.target.closest('[data-rail]');if(rnav){const r=document.getElementById(rnav.dataset.rail);if(r)r.scrollBy({left:Number(rnav.dataset.dir)*Math.max(260,r.clientWidth*0.75),behavior:'smooth'});return}
  const cnav=e.target.closest('[data-cat-dir]');if(cnav){const rail=document.getElementById('sn-cat-rail');if(rail)rail.scrollBy({left:Number(cnav.dataset.catDir)*260,behavior:'smooth'});return}
  const cat=e.target.closest('[data-sncat]');
  if(cat){e.preventDefault();HF.cat=cat.dataset.sncat||'';HF.shown=PAGE;render();document.getElementById('all-products')?.scrollIntoView({block:'start'});return}
  const mx=e.target.closest('[data-snmax]');
  if(mx){e.preventDefault();HF.max=HF.max===mx.dataset.snmax?'':mx.dataset.snmax;HF.shown=PAGE;render();return}
  if(e.target.closest('[data-snmore]')){e.preventDefault();HF.shown+=PAGE;render();return}
  if(e.target.closest('[data-snall]')){e.preventDefault();document.getElementById('all-products')?.scrollIntoView({behavior:'smooth',block:'start'});return}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t.dataset||!t.dataset.snf)return;
  HF[t.dataset.snf]=t.value;HF.shown=PAGE;render();
});

const _render=render;
render=function(){_render();paintPc();paintCats();paintStuck();if(window.syncSteppers)syncSteppers()};
const _route=route;
route=function(t){if(t==='home'){const q=document.getElementById('q');if(q)q.value=''}const r=_route.apply(this,arguments);paintPc();paintCats();paintStuck();return r};
function paintStuck(){const h=document.querySelector('header.top');if(h)h.classList.toggle('is-stuck',scrollY>4)}
addEventListener('scroll',paintStuck,{passive:true});
function swapBroken(card){
  const sku=card&&card.dataset.psku;if(!sku||BAD.has(sku))return;
  BAD.add(sku);
  const used=new Set([...document.querySelectorAll('.sn-pc[data-psku]')].map(c=>c.dataset.psku));
  const next=stocked().find(p=>!used.has(p.sku));
  if(next)card.outerHTML=pcardHome(next,{dist:!!card.closest('#nearby,#all-products')});
  else card.remove();
}
document.addEventListener('error',e=>{
  const img=e.target;if(!img||img.tagName!=='IMG')return;
  const card=img.closest('.sn-pc[data-psku]');if(card){swapBroken(card);return}
  const pit=img.closest('.sn-promo-it');if(pit){const used=new Set([...document.querySelectorAll('.sn-promo-it')].map(a=>a.getAttribute('href')));const alt=stocked().find(p=>p.images&&p.images[0]&&!used.has('/p/'+p.sku)&&!BAD.has(p.sku));if(alt){BAD.add((pit.getAttribute('href')||'').replace('/p/',''));pit.href='/p/'+esc(alt.sku);pit.title=alt.name;img.src=alt.images[0];img.alt=alt.name;img.style.display='';const nm=pit.querySelector('.sn-promo-nm');if(nm)nm.textContent=alt.name;const pr=pit.querySelector('.sn-promo-pr');if(pr)pr.textContent='\u00a3'+Number(alt.price||0).toFixed(2)}else pit.remove();return}
  const thumb=img.closest('.sn-hero-pics span');if(thumb)thumb.remove();
},true);
addEventListener('nb:auth',paintPc);

let css=`
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
html,body{overflow-x:clip}
body{background:#f5f6f7}
#view.wrap{max-width:1200px}
.sn{display:grid;gap:20px;padding:0 0 8px}
header.top{transition:background .25s ease,box-shadow .25s ease,border-color .25s ease}
body.sn-home-top header.top{background:linear-gradient(180deg,rgba(11,19,36,.78) 0%,rgba(11,19,36,.44) 68%,rgba(11,19,36,0) 100%)!important;border-bottom-color:transparent!important;box-shadow:none!important}
body.sn-home-top header.top .brand{background:transparent!important;padding:0;box-shadow:none!important}
body.sn-home-top header.top .brand .word{color:#fff!important;text-shadow:0 2px 12px rgba(0,0,0,.45);letter-spacing:-.02em}
body.sn-home-top header.top #sf.search{background:rgba(15,23,42,.42)!important;backdrop-filter:blur(16px) saturate(140%);-webkit-backdrop-filter:blur(16px) saturate(140%);border:1px solid rgba(255,255,255,.28)!important;border-radius:999px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 6px 20px rgba(0,0,0,.18)!important;transition:background .2s ease,border-color .2s ease,box-shadow .2s ease}
body.sn-home-top header.top #sf.search:focus-within{background:rgba(15,23,42,.62)!important;border-color:rgba(255,255,255,.55)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 8px 24px rgba(0,0,0,.28)!important}
body.sn-home-top header.top #sf.search svg{stroke:rgba(255,255,255,.88)!important;color:rgba(255,255,255,.88)!important}
body.sn-home-top header.top #sf.search input{color:#fff!important}
body.sn-home-top header.top #sf.search input::placeholder{color:rgba(255,255,255,.78)!important}
body.sn-home-top header.top .loc,body.sn-home-top header.top .hbtn,body.sn-home-top header.top .acct,body.sn-home-top header.top .top-in button:not(.sn-pill):not(.sn-catnav),body.sn-home-top header.top .top-in a:not(.brand){background:rgba(15,23,42,.40)!important;backdrop-filter:blur(14px) saturate(140%);-webkit-backdrop-filter:blur(14px) saturate(140%);border:1px solid rgba(255,255,255,.26)!important;border-radius:999px!important;color:#fff!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 4px 14px rgba(0,0,0,.16)!important;text-shadow:none!important;transition:background .18s ease,border-color .18s ease,transform .15s ease}
body.sn-home-top header.top .loc:hover,body.sn-home-top header.top .hbtn:hover,body.sn-home-top header.top .acct:hover,body.sn-home-top header.top .top-in button:not(.sn-pill):not(.sn-catnav):hover,body.sn-home-top header.top .top-in a:not(.brand):hover{background:rgba(255,255,255,.18)!important;border-color:rgba(255,255,255,.48)!important;transform:translateY(-1px)}
body.sn-home-top header.top .loc svg,body.sn-home-top header.top .hbtn svg,body.sn-home-top header.top .acct svg,body.sn-home-top header.top .top-in button:not(.sn-pill):not(.sn-catnav) svg,body.sn-home-top header.top .top-in a:not(.brand) svg{stroke:#fff!important;color:#fff!important}
body.sn-home-top header.top .loc b{color:#fff!important}
body.sn-home-top header.top .acm button,body.sn-home-top header.top .acm a{background:transparent!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;border:0!important;border-radius:10px!important;box-shadow:none!important;color:#0f172a!important;transform:none!important}
body.sn-home-top header.top .acm button:hover,body.sn-home-top header.top .acm a:hover{background:#f4f6f8!important;transform:none!important}
body.sn-home-top header.top .acm a.p29sw{color:#0f766e!important}
body.sn-home-top header.top .acm button.so{color:#e11d48!important}
body.sn-home-top .sn-catbar{background:rgba(11,19,36,.46);backdrop-filter:blur(18px) saturate(145%);-webkit-backdrop-filter:blur(18px) saturate(145%);border-top:1px solid rgba(255,255,255,.12);border-bottom:1px solid rgba(255,255,255,.14);box-shadow:0 10px 30px rgba(0,0,0,.18)}
body.sn-home-top .sn-pill{background:transparent;border-color:transparent;color:rgba(255,255,255,.92);box-shadow:none}
body.sn-home-top .sn-pill:hover{background:rgba(255,255,255,.11);border-color:rgba(255,255,255,.16);color:#fff}
body.sn-home-top .sn-pill.on{background:rgba(255,255,255,.15);border-color:rgba(255,255,255,.28);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}
body.sn-home-top .sn-pill.on .sn-pimg{background:linear-gradient(135deg,#ff6b4a 0%,#f43f5e 100%);color:#fff;border-color:transparent;box-shadow:0 4px 16px rgba(255,107,74,.48)}
body.sn-home-top .sn-pimg{background:rgba(255,255,255,.96);border-color:rgba(255,255,255,.35);box-shadow:0 4px 14px rgba(0,0,0,.24),0 0 0 2px rgba(255,255,255,.16)}
body.sn-home-top .sn-catnav{background:rgba(15,23,42,.56);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-color:rgba(255,255,255,.26);color:#fff;box-shadow:0 4px 12px rgba(0,0,0,.22)}
body.sn-home-top .sn-catnav:hover{background:rgba(255,255,255,.2);border-color:rgba(255,255,255,.5)}
.sn-hero{position:relative;width:100vw;margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw);margin-top:calc(var(--hdr-h,164px) * -1);padding-top:var(--hdr-h,164px);border-radius:0;min-height:600px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,rgba(11,19,36,.34) 0%,rgba(11,19,36,.28) 54%,rgba(11,19,36,.46) 100%),url('hero-highstreet-v2.jpg') center 48%/cover no-repeat;color:#fff;overflow:hidden}
.sn-hero-in{width:100%;max-width:760px;margin:0 auto;padding:52px 20px 56px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:24px}
.sn-hero-t{margin:0;font-size:clamp(32px,4.5vw,54px);line-height:1.1;font-weight:800;letter-spacing:-.025em;color:#fff;text-shadow:0 4px 24px rgba(0,0,0,.45)}
.sn-hero-t u{text-decoration:underline;text-decoration-thickness:4px;text-underline-offset:6px}
.sn-hero-card{width:100%;max-width:580px;background:rgba(11,19,36,.52);backdrop-filter:blur(22px) saturate(150%);-webkit-backdrop-filter:blur(22px) saturate(150%);border:1px solid rgba(255,255,255,.24);color:#fff;border-radius:18px;padding:24px 28px 20px;box-shadow:0 24px 60px rgba(0,0,0,.38),inset 0 1px 0 rgba(255,255,255,.16);text-align:left;box-sizing:border-box}
.sn-hc-t{margin:0 0 5px;font-size:22px;font-weight:800;letter-spacing:-.02em;color:#fff}
.sn-hc-sub{margin:0 0 16px;font-size:14px;color:rgba(255,255,255,.82)}
.sn-pcf{display:flex;gap:10px;align-items:center}
.sn-pcf input{flex:1 1 auto;min-width:0;height:48px;border:1px solid rgba(255,255,255,.28);border-radius:12px;padding:0 16px;font:inherit;font-size:15px;font-weight:600;text-transform:uppercase;background:rgba(255,255,255,.14);color:#fff;transition:background .18s,border-color .18s}
.sn-pcf input::placeholder{text-transform:none;color:rgba(255,255,255,.68);font-weight:400}
.sn-pcf input:focus{outline:none;background:rgba(255,255,255,.22);border-color:rgba(255,255,255,.62)}
.sn-pcf button[type=submit]{flex:none;height:48px;padding:0 28px;border:0;border-radius:12px;background:linear-gradient(135deg,#ff6b4a 0%,#ff5533 100%);color:#fff;font:700 14.5px inherit;cursor:pointer;box-shadow:0 8px 22px rgba(255,107,74,.38);transition:transform .15s,box-shadow .15s,filter .15s}
.sn-pcf button[type=submit]:hover{transform:translateY(-1px);box-shadow:0 10px 26px rgba(255,107,74,.48);filter:brightness(1.05)}
.sn-hero-act{margin:13px 0 0;display:flex;align-items:center}
.sn-geo{padding:0;border:0;background:transparent;color:#5eead4;font:600 13.5px inherit;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.sn-geo:hover{color:#99f6e4;text-decoration:underline}
.sn-err{margin:10px 0 0;color:#dc2626;font-size:13px;font-weight:600}
@media(max-width:640px){.sn-hero{min-height:380px}.sn-hero-in{padding:36px 14px 40px;gap:18px}.sn-hero-card{padding:18px 18px 16px}.sn-pcf{flex-direction:column;align-items:stretch}.sn-pcf button[type=submit]{width:100%}}
header.top #sf.search{flex:0 1 520px;width:100%;max-width:520px;margin:0 auto}
.sn-catbar{width:100%;border-top:1px solid #eef0f2;border-bottom:1px solid #eef0f2;background:rgba(255,255,255,.96);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);transition:background .25s ease,border-color .25s ease}
.sn-catwrap{width:100%;max-width:none;margin:0;padding:8px 20px;display:flex;align-items:center;gap:10px;box-sizing:border-box}
.sn-catnav{flex:none;width:34px;height:34px;border:1px solid #e5e7eb;border-radius:999px;background:#fff;color:#374151;font:700 20px/1 inherit;display:grid;place-items:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.07);transition:background .15s,transform .15s,border-color .15s}
.sn-catnav:hover{background:#f3f4f6;color:#111827;transform:scale(1.05)}
.sn-pills{flex:1;min-width:0;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;scroll-behavior:smooth;padding:2px 2px}
.sn-pills::-webkit-scrollbar{display:none}
.sn-pill{flex:none;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-width:92px;padding:7px 12px;border:1px solid transparent;border-radius:14px;background:transparent;color:#1e293b;font:600 12px/1.2 inherit;letter-spacing:-.01em;cursor:pointer;white-space:nowrap;transition:background .18s ease,border-color .18s ease,transform .16s ease,color .18s ease}
.sn-pill:hover{background:#f1f5f9;transform:translateY(-2px)}
.sn-pill.on{background:#f1f5f9;border-color:#e2e8f0;color:#0f172a;font-weight:700}
.sn-pimg{width:44px;height:44px;border-radius:999px;background:#fff;display:grid;place-items:center;overflow:hidden;flex:none;border:1px solid rgba(15,23,42,.08);color:#0f766e;box-shadow:0 2px 8px rgba(15,23,42,.07);transition:transform .18s ease,box-shadow .18s ease}
.sn-pill:hover .sn-pimg{transform:scale(1.06)}
.sn-pimg img{width:100%;height:100%;object-fit:contain;padding:5px;box-sizing:border-box}
.sn-pill.on .sn-pimg-all{background:linear-gradient(135deg,#ff6b4a 0%,#f43f5e 100%);color:#fff;border-color:transparent;box-shadow:0 4px 12px rgba(255,107,74,.38)}
@media(max-width:640px){.sn-catnav{display:none}.sn-catwrap{padding:6px 10px}.sn-pill{min-width:80px;padding:6px 8px;font-size:11.5px}.sn-pimg{width:38px;height:38px}}
.sn-sec{scroll-margin-top:172px}
.sn-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 0 12px}
.sn-h h1,.sn-h h2{margin:0;font-size:22px;letter-spacing:-.02em;color:#111827}
.sn-count,.sn-more{font-size:14px;color:#4b5563}
.sn-more{font-weight:700;color:#0f766e;text-decoration:none}
.sn-more:hover{text-decoration:underline}
.sn-ht{display:inline-flex;align-items:center;gap:8px}
.sn-hic{color:#ff6b4a;flex:none}
.sn-full{width:100vw;margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw);padding:0 32px;box-sizing:border-box}
.sn-row-wrap{position:relative}
.sn-row{display:flex;gap:12px;overflow-x:auto;scroll-behavior:smooth;scroll-snap-type:x proximity;scrollbar-width:thin;scrollbar-color:#cbd5e1 transparent;padding:4px 2px 12px;-webkit-overflow-scrolling:touch}
.sn-row::-webkit-scrollbar{height:6px}
.sn-row::-webkit-scrollbar-track{background:transparent}
.sn-row::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:999px}
.sn-row .sn-pc{flex:0 0 calc((100% - 72px)/7);min-width:168px;scroll-snap-align:start;border-radius:10px;box-shadow:0 1px 6px rgba(15,23,42,.05);transition:transform .15s,box-shadow .15s}
.sn-row .sn-pc:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(15,23,42,.09)}
.sn-row .sn-pc{padding:0!important;height:auto!important}
.sn-row .sn-pc .pim{position:relative!important;aspect-ratio:auto!important;height:124px!important;min-height:0!important;padding:0!important;background:#fff!important;display:flex!important;align-items:center!important;justify-content:center!important;overflow:hidden!important}
.sn-row .sn-pc .pim img{position:static!important;width:100%!important;height:100%!important;max-width:100%!important;max-height:100%!important;padding:10px!important;object-fit:contain!important;box-sizing:border-box!important;display:block!important}
.sn-row .sn-pc .pb{padding:6px 10px 9px!important;gap:3px!important;flex:0 0 auto!important}
.sn-row .sn-pc .pn{font-size:12.5px;line-height:1.28;min-height:2.56em;font-weight:600}
.sn-row .sn-pc .pr{font-size:14.5px;color:#0f172a}
.sn-row .sn-pc .pmeta{font-size:11px}
.sn-row .sn-pc .add{height:26px;min-width:42px;font-size:11.5px;padding:0 8px}
.sn-rnav{position:absolute;top:46%;transform:translateY(-50%);z-index:3;width:34px;height:34px;border:1px solid #e5e7eb;border-radius:999px;background:rgba(255,255,255,.95);color:#111827;font:700 20px/1 inherit;display:grid;place-items:center;cursor:pointer;box-shadow:0 4px 12px rgba(15,23,42,.14);transition:background .15s}
.sn-rnav:hover{background:#fff}
.sn-rprev{left:6px}
.sn-rnext{right:6px}
@media(max-width:760px){.sn-full{padding:0 12px}.sn-rnav{display:none}.sn-row .sn-pc{flex:0 0 156px;min-width:156px}.sn-row .sn-pc .pim{height:118px}}
.sn-promo{position:relative;background:radial-gradient(circle at 82% 24%,rgba(20,184,166,.26),transparent 52%),radial-gradient(circle at 12% 88%,rgba(255,107,74,.20),transparent 48%),linear-gradient(115deg,#0b1929 0%,#102a3c 55%,#0e3838 100%);border-radius:20px;padding:34px 36px;display:grid;grid-template-columns:minmax(240px,330px) minmax(0,1fr);gap:32px;align-items:center;overflow:hidden;box-shadow:0 16px 40px rgba(11,25,41,.18)}
.sn-promo-eyebrow{display:inline-block;margin:0 0 10px;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);color:#5eead4;font:700 11px/1.2 inherit;letter-spacing:.08em;text-transform:uppercase}
.sn-promo-copy h2{margin:0 0 10px;font-size:clamp(24px,2.5vw,32px);font-weight:800;letter-spacing:-.03em;color:#fff;line-height:1.12}
.sn-promo-copy p{margin:0 0 22px;font-size:14.5px;line-height:1.5;color:rgba(255,255,255,.78)}
.sn-promo-btn{display:inline-flex;align-items:center;gap:6px;height:42px;padding:0 22px;border-radius:999px;background:#fff;color:#0f172a;font:700 13.5px inherit;text-decoration:none;box-shadow:0 8px 20px rgba(0,0,0,.22);transition:background .15s,transform .15s}
.sn-promo-btn:hover{background:#ff6b4a;color:#fff;transform:translateY(-1px)}
.sn-promo-items{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px;align-items:stretch}
.sn-promo-it{display:flex;flex-direction:column;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.15);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-radius:14px;padding:10px;text-decoration:none;color:#fff;box-shadow:0 10px 24px rgba(0,0,0,.18);transition:transform .2s ease,background .2s ease,border-color .2s ease;min-width:0}
.sn-promo-it:hover{transform:translateY(-4px);background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.32)}
.sn-promo-img{height:106px;display:flex;align-items:center;justify-content:center;padding:6px;overflow:hidden;border-radius:10px}
.sn-promo-img img{max-width:100%;max-height:100%;object-fit:contain;display:block;border-radius:8px;filter:drop-shadow(0 8px 14px rgba(0,0,0,.35))}
.sn-promo-meta{display:flex;flex-direction:column;gap:3px;padding-top:8px;border-top:1px solid rgba(255,255,255,.12);margin-top:6px}
.sn-promo-nm{font-size:12px;font-weight:600;line-height:1.25;color:rgba(255,255,255,.92);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sn-promo-pr{font-style:normal;font-size:13.5px;font-weight:800;color:#5eead4}
@media(max-width:960px){.sn-promo{grid-template-columns:1fr;padding:26px 20px;gap:20px;text-align:center}.sn-promo-items{grid-template-columns:repeat(3,minmax(0,1fr))}.sn-promo-it:nth-child(n+4){display:none}}
@media(max-width:560px){.sn-promo-items{grid-template-columns:repeat(2,minmax(0,1fr))}.sn-promo-it:nth-child(n+3){display:none}}
.sn-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.sn-pc{display:flex;flex-direction:column;background:#fff;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;min-width:0;cursor:pointer}
.sn-pc .pim{aspect-ratio:1;background:#f3f4f6;display:grid;place-items:center}
.sn-pc .pim img{width:100%;height:100%;object-fit:contain;padding:10px}
.sn-pc .pb{display:flex;flex-direction:column;gap:6px;padding:10px 10px 12px;flex:1}
.sn-pc .pn{order:0;font-size:14px;line-height:1.3;color:#111827;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.6em}
.sn-pc .pb>.pf{order:1;display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0;padding-top:0}
.sn-pc .pmeta{order:2}
.sn-pc .pr{font-size:16px;font-weight:800;color:#111827}
.sn-pc .pmeta{font-size:12px;color:#6b7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sn-pc .add{width:auto;min-width:52px;height:32px;padding:0 10px;border:1px solid #0f766e;border-radius:6px;background:#fff;color:#0f766e;font:700 13px inherit;box-shadow:none;display:inline-flex;align-items:center;justify-content:center}
.sn-pc .add svg{display:none}
.sn-pc .add:after{content:"Add"}
.sn-pc .step{height:32px}
.sn-shops{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}
.sn-shop{display:grid;grid-template-columns:88px minmax(0,1fr);gap:12px;align-items:center;background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:10px;color:inherit;text-decoration:none}
.sn-shop:hover{border-color:#9ca3af}
.sn-shop-ph{width:88px;height:88px;border-radius:6px;background:#f3f4f6;display:grid;place-items:center;overflow:hidden}
.sn-shop-ph img{width:100%;height:100%;object-fit:cover}
.sn-shop-ph b{font-size:28px;color:#0f766e}
.sn-shop-b{display:grid;gap:4px;min-width:0}
.sn-shop-b strong{font-size:15px;color:#111827}
.sn-shop-b small,.sn-shop-b em{font-size:13px;color:#6b7280;font-style:normal}
.sn-tags{display:flex;flex-wrap:wrap;gap:6px}
.sn-tag{font-size:11px;font-weight:700;border:1px solid #e5e7eb;border-radius:999px;padding:2px 8px;color:#374151;background:#f9fafb}
.sn-tag.ok{color:#146c36;border-color:#bbf7d0;background:#f0fdf4}
.sn-tag.off{color:#b42318;border-color:#fecaca;background:#fef2f2}
.sn-filters{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin:0 0 14px}
.sn-filters label{display:grid;gap:4px;font-size:12px;font-weight:700;color:#4b5563}
.sn-filters select{height:38px;border:1px solid #d1d5db;border-radius:6px;padding:0 10px;font:inherit;font-size:14px;background:#fff;color:#111827;min-width:140px}
.sn-chips{display:flex;gap:8px;align-items:center;padding-bottom:1px}
.sn-chip{height:38px;padding:0 12px;border:1px solid #d1d5db;border-radius:999px;background:#fff;font:600 13px inherit;cursor:pointer}
.sn-chip.on{background:#111827;border-color:#111827;color:#fff}
.sn-empty{margin:0;padding:20px;background:#fff;border:1px solid #e5e7eb;border-radius:8px;color:#4b5563}
.sn-morewrap{text-align:center;margin-top:16px}
.sn-morebtn{height:42px;padding:0 20px;border:1px solid #d1d5db;border-radius:6px;background:#fff;font:700 14px inherit;cursor:pointer}
.sn-how{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 20px;background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:14px 72px 14px 16px}
.sn-how ol{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px 18px}
.sn-how li b{font-size:14px;font-weight:600;color:#111827}
.sn-sell{font-size:14px;font-weight:700;color:#0f766e;text-decoration:none}
.sn-sell:hover{text-decoration:underline}
@media(max-width:900px){.sn-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}
@media(max-width:900px){.sn-hero-pics{display:none}}
@media(max-width:640px){
  .sn{gap:16px}
  .sn-hero-in{padding:14px 16px}
  .sn-h h2{font-size:19px}
  .sn-pcf{display:grid;grid-template-columns:1fr auto}
  .sn-pcf input{grid-column:1/-1}
  .sn-geo{justify-self:stretch;text-align:center}
  .sn-how{align-items:flex-start}
  .sn-how ol{flex-direction:column;gap:6px}
}
.sn-sellband{position:relative;overflow:hidden;width:100%;min-height:212px;background:radial-gradient(circle at 86% 18%,rgba(20,184,166,.26) 0%,transparent 48%),radial-gradient(circle at 12% 88%,rgba(255,107,74,.20) 0%,transparent 46%),linear-gradient(125deg,#0b1324 0%,#111e38 52%,#0f2933 100%);border:1px solid rgba(255,255,255,.12);border-radius:20px;padding:42px 48px;display:flex;align-items:center;justify-content:space-between;gap:32px;flex-wrap:wrap;box-sizing:border-box;box-shadow:0 18px 44px rgba(11,19,36,.18)}
.sn-sell-glow{position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.06) 0%,transparent 45%);pointer-events:none}
.sn-sell-l{position:relative;z-index:1;max-width:680px;display:flex;flex-direction:column;gap:10px}
.sn-sell-eyebrow{display:inline-flex;align-items:center;gap:7px;align-self:flex-start;padding:5px 12px;border-radius:999px;background:rgba(20,184,166,.16);border:1px solid rgba(45,212,191,.35);color:#5eead4;font-size:12px;font-weight:700;letter-spacing:.03em;text-transform:uppercase}
.sn-sellband h2{margin:0;font-size:30px;font-weight:800;color:#fff;letter-spacing:-.03em;line-height:1.15}
.sn-sellband p{margin:0;font-size:15.5px;color:#cbd5e1;line-height:1.5;max-width:600px}
.sn-sell-perks{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
.sn-sell-perks span{font-size:12.5px;font-weight:600;color:#e2e8f0;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:5px 12px;backdrop-filter:blur(8px)}
.sn-sell-cta{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:22px 28px;backdrop-filter:blur(10px);min-width:250px}
.sn-sell-cta small{font-size:12px;color:#94a3b8;text-align:center}
.sn-sell-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:linear-gradient(135deg,#ff6b4a 0%,#ff5533 100%);color:#fff;font-weight:700;font-size:15.5px;padding:14px 32px;border-radius:999px;text-decoration:none;white-space:nowrap;box-shadow:0 8px 24px rgba(255,107,74,.38);transition:transform .16s ease,box-shadow .16s ease,filter .16s ease}
.sn-sell-btn:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(255,107,74,.48);filter:brightness(1.04)}
.sn-trust{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.sn-ti{background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:16px 18px;display:flex;align-items:center;gap:14px}
.sn-tic{width:42px;height:42px;border-radius:12px;background:#f0fdfa;color:#0f766e;display:grid;place-items:center;flex:none}
.sn-ti strong{display:block;font-size:14px;font-weight:700;color:#0f172a;margin-bottom:2px}
.sn-ti small{display:block;font-size:12.5px;color:#64748b;line-height:1.35}
.sn-news{background:linear-gradient(110deg,#0f1f3d 0%,#162c54 60%,#1c3663 100%);border-radius:18px;padding:28px 32px;display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap;color:#fff}
.sn-news-l{display:flex;align-items:center;gap:16px;flex:1 1 300px;min-width:0}
.sn-news-ic{width:46px;height:46px;border-radius:12px;background:rgba(255,255,255,.12);color:#fff;display:grid;place-items:center;flex:none}
.sn-news h2{margin:0 0 4px;font-size:20px;font-weight:800;color:#fff;letter-spacing:-.02em}
.sn-news p{margin:0;font-size:14px;color:rgba(255,255,255,.78)}
.sn-news-f{display:flex;align-items:center;background:#fff;border-radius:999px;padding:5px 5px 5px 18px;flex:1 1 320px;max-width:440px;box-shadow:0 10px 24px rgba(0,0,0,.22)}
.sn-news-f input{flex:1 1 auto;min-width:0;height:38px;border:0;background:transparent;font:inherit;font-size:14px;color:#111827}
.sn-news-f input:focus{outline:none}
.sn-news-f button{flex:none;height:38px;padding:0 22px;border:0;border-radius:999px;background:#ff5a43;color:#fff;font:700 13.5px inherit;cursor:pointer;transition:background .15s}
.sn-news-f button:hover{background:#e54832}
.sn-news-msg{width:100%;margin:0;font-size:13px;color:#5eead4;font-weight:600}
.sn-news-msg:empty{display:none}
.sn-foot{width:100vw;margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw);margin-top:24px;background:#0b1324;color:rgba(255,255,255,.78);border-top:1px solid rgba(255,255,255,.08)}
.sn-foot-in{max-width:1360px;margin:0 auto;padding:42px 28px 32px;display:grid;grid-template-columns:minmax(220px,1.5fr) repeat(3,minmax(140px,1fr));gap:28px}
.sn-fb-logo{display:inline-block;font-size:22px;font-weight:800;color:#fff;text-decoration:none;letter-spacing:-.02em;margin-bottom:10px}
.sn-fb-logo b{color:#ff6b4a}
.sn-foot-brand p{margin:0;font-size:13.5px;line-height:1.6;color:rgba(255,255,255,.68);max-width:320px}
.sn-foot-col{display:flex;flex-direction:column;gap:8px}
.sn-foot-col h3{margin:0 0 6px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#fff}
.sn-foot-col a{font-size:13.5px;color:rgba(255,255,255,.72);text-decoration:none;transition:color .15s}
.sn-foot-col a:hover{color:#fff}
.sn-foot-bot{max-width:1360px;margin:0 auto;padding:16px 28px 24px;border-top:1px solid rgba(255,255,255,.08);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:12.5px;color:rgba(255,255,255,.55)}
@media(max-width:900px){.sn-trust{grid-template-columns:repeat(2,minmax(0,1fr))}.sn-foot-in{grid-template-columns:1fr 1fr}}
@media(max-width:560px){.sn-trust{grid-template-columns:1fr}.sn-sellband,.sn-news{padding:20px 18px}.sn-foot-in{grid-template-columns:1fr;padding:30px 18px 22px}.sn-foot-bot{padding:14px 18px 20px}}

.sn-h-stack{flex-direction:column;align-items:flex-start;gap:3px}
.sn-h-sub{margin:0;font-size:13.5px;color:#475569}
.sn-cols{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.sn-col-card{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:12px;box-shadow:0 2px 10px rgba(15,23,42,.04);transition:transform .16s ease,box-shadow .16s ease}
.sn-col-card:hover{transform:translateY(-2px);box-shadow:0 10px 24px rgba(15,23,42,.08)}
.sn-col-h{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.sn-col-h h3{margin:0;font-size:16px;font-weight:800;color:#0f172a;letter-spacing:-.015em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sn-col-n{font-size:12px;color:#64748b;flex:none}
.sn-col-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.sn-col-it{aspect-ratio:1/1;background:#f8fafc;border:1px solid #f1f5f9;border-radius:10px;display:flex;align-items:center;justify-content:center;padding:8px;overflow:hidden;transition:border-color .15s}
.sn-col-it:hover{border-color:#cbd5e1}
.sn-col-it img{width:100%;height:100%;object-fit:contain;display:block}
.sn-col-more{font-size:13px;font-weight:700;color:#0f766e;text-decoration:none;margin-top:auto}
.sn-col-more:hover{text-decoration:underline}
@media(max-width:1024px){.sn-cols{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){.sn-cols{grid-template-columns:1fr}}
/* --- ShopNip v107 UI & colour polish (crisp light header + emerald/coral hero) --- */
body{background:#f8fafc}
body.sn-home-top header.top{background:#ffffff!important;border-bottom:1px solid #e6edf0!important;box-shadow:0 1px 10px rgba(15,23,42,.04)!important}
body.sn-home-top header.top .brand .word{color:#0f172a!important;text-shadow:none!important}
body.sn-home-top header.top #sf.search{background:#f3f6f8!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;border:1.5px solid #dce5ea!important;box-shadow:none!important}
body.sn-home-top header.top #sf.search:focus-within{background:#ffffff!important;border-color:#0f766e!important;box-shadow:0 0 0 3px rgba(15,118,110,.14)!important}
body.sn-home-top header.top #sf.search svg{stroke:#475569!important;color:#475569!important}
body.sn-home-top header.top #sf.search input{color:#0f172a!important}
body.sn-home-top header.top #sf.search input::placeholder{color:#64748b!important}
body.sn-home-top header.top .loc,body.sn-home-top header.top .hbtn,body.sn-home-top header.top .acct,body.sn-home-top header.top .top-in button:not(.sn-pill):not(.sn-catnav),body.sn-home-top header.top .top-in a:not(.brand){background:#f3f6f8!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;border:1px solid #dce5ea!important;color:#0f172a!important;box-shadow:none!important}
body.sn-home-top header.top .loc:hover,body.sn-home-top header.top .hbtn:hover,body.sn-home-top header.top .acct:hover{background:#e8f5f3!important;border-color:#99d5cc!important}
body.sn-home-top header.top .loc svg,body.sn-home-top header.top .hbtn svg,body.sn-home-top header.top .acct svg,body.sn-home-top header.top .top-in button:not(.sn-pill):not(.sn-catnav) svg,body.sn-home-top header.top .top-in a:not(.brand) svg{stroke:#0f766e!important;color:#0f766e!important}
body.sn-home-top header.top .loc b{color:#0f172a!important}
body.sn-home-top .sn-catbar{background:#ffffff!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;border-top:1px solid #eef2f5!important;border-bottom:1px solid #e6edf0!important}
body.sn-home-top .sn-pill{color:#1e293b!important}
body.sn-home-top .sn-pill:hover{background:#f0fdfa!important;color:#0f766e!important}
body.sn-home-top .sn-pill.on{background:#e6f7f5!important;border-color:#99d5cc!important;color:#0f766e!important}
body.sn-home-top .sn-catnav{background:#ffffff!important;color:#0f766e!important;border:1px solid #dce5ea!important}
/* Hero: clean emerald teal band below header, crisp white postcode bar, punchy coral CTA */
.sn-hero{margin-top:0!important;padding-top:0!important;min-height:0!important;background:radial-gradient(60% 110% at 92% 10%,rgba(255,107,74,.26) 0%,transparent 58%),linear-gradient(135deg,#094a45 0%,#0f766e 56%,#115e59 100%)!important}
.sn-hero::before,.sn-hero::after{display:none!important}
.sn-hero-in{padding:36px 20px 40px!important;gap:14px!important;max-width:700px!important}
.sn-hero-badge{display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:999px;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.26);color:#ecfdf5;font:700 12.5px/1.1 inherit;letter-spacing:.01em}
.sn-hero-t{font-size:clamp(28px,4.8vw,46px)!important;color:#ffffff!important;text-shadow:none!important;margin:2px 0 0!important}
.sn-hero-t u{text-decoration-color:#ff6b4a!important;text-underline-offset:5px!important;white-space:nowrap}
.sn-hero-sub{margin:0;max-width:540px;color:rgba(236,253,245,.92);font-size:15px;line-height:1.45}
.sn-hero-card{margin-top:6px;width:100%;max-width:580px;background:#ffffff!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;border:1px solid rgba(255,255,255,.9)!important;border-radius:18px!important;padding:12px!important;box-shadow:0 16px 38px rgba(7,46,43,.28)!important;color:#0f172a!important}
.sn-pcf{display:flex;align-items:center;gap:8px;margin:0!important}
.sn-pc-wrap{display:flex;align-items:center;gap:6px;flex:1;min-width:0;width:100%}
.sn-pc-ic{display:inline-flex;align-items:center;justify-content:center;color:#0f766e;padding-left:8px;flex:none}
.sn-pcf input{flex:1;min-width:0;height:48px;border:0!important;background:transparent!important;color:#0f172a!important;font:600 15.5px/1.2 inherit!important;padding:0 6px!important;box-shadow:none!important;outline:none!important}
.sn-pcf input::placeholder{color:#64748b!important;font-weight:500}
.sn-pcf button[type=submit]{height:48px;padding:0 22px;border:0;border-radius:12px;background:#ff6b4a!important;color:#ffffff!important;font:800 15px/1 inherit;letter-spacing:-.01em;cursor:pointer;white-space:nowrap;box-shadow:0 6px 16px rgba(255,107,74,.32);transition:background .15s,transform .12s}
.sn-pcf button[type=submit]:hover{background:#ea5536!important;transform:translateY(-1px)}
.sn-hero-act{margin:8px 0 0!important;padding:6px 8px 2px;border-top:1px solid #eef2f5;display:flex;justify-content:center}
.sn-geo{color:#0f766e!important;background:transparent!important;border:0!important;font:700 13px/1.2 inherit!important;padding:4px 8px!important;display:inline-flex;align-items:center;gap:6px;cursor:pointer}
.sn-geo:hover{color:#094a45!important;text-decoration:underline}
.sn-err{margin:8px 8px 2px!important;color:#dc2626!important;font-size:13px!important;font-weight:600}
/* Grouped local shop cards (Snappy-beating 2x2 grid, clean ShopNip teal/mint) */
.sn-shops-sec{margin-top:10px}
.sn-sgrp{margin-top:14px}.sn-sgrp:first-of-type{margin-top:8px}
.sn-sgrp-h{margin:0 0 10px;font-size:15px;font-weight:800;color:#0f172a;display:flex;align-items:center;gap:6px}
.sn-sgrp-h span{font-weight:600;color:#64748b;font-size:13px}
.sn-sgrp-h.is-del{color:#0f766e}.sn-sgrp-h.is-cls{color:#b91c1c}
.sn-shops{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
.sn-scard{display:flex!important;flex-direction:column!important;gap:12px!important;padding:14px!important;background:#ffffff!important;border:1px solid #e2eaee!important;border-radius:16px!important;box-shadow:0 2px 10px rgba(15,23,42,.04);text-decoration:none;color:#0f172a;transition:transform .15s,box-shadow .15s,border-color .15s}
.sn-scard:hover{transform:translateY(-2px);box-shadow:0 10px 24px rgba(15,23,42,.08);border-color:#99d5cc!important}
.sn-scard.is-closed{opacity:.78}
.sn-sc-top{display:flex;gap:12px;align-items:flex-start}
.sn-scard .sn-shop-ph{width:64px!important;height:64px!important;border-radius:14px!important;flex:none;background:#f0fdfa;border:1px solid #d5eee9;display:grid;place-items:center;overflow:hidden}
.sn-scard .sn-shop-ph img{width:100%;height:100%;object-fit:cover}
.sn-scard .sn-shop-ph b{font-size:24px;color:#0f766e}
.sn-sc-head{flex:1;min-width:0}
.sn-sc-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.sn-sc-row strong{font-size:16px;font-weight:800;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sn-sc-area{display:block;font-size:12.5px;color:#64748b;margin-top:2px}
.sn-sc-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;margin-top:10px}
.sn-sc-grid span{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:600;color:#334155;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sn-sc-grid svg{flex:none;color:#0f766e}
.sn-sc-foot{display:flex;flex-direction:column;gap:6px;margin-top:auto}
.sn-sc-btn{display:flex;align-items:center;justify-content:center;height:40px;border-radius:11px;background:#0f766e;color:#ffffff;font:700 13.5px/1 inherit;letter-spacing:-.01em}
.sn-sc-btn.ghost{background:#f1f5f9;color:#334155}
.sn-sc-promo{text-align:center;font-size:12px;font-weight:700;color:#047857;background:#ecfdf5;padding:5px 8px;border-radius:8px}
.sn-hero-sell{margin-top:8px;color:rgba(236,253,245,.9);font:600 13.5px/1.3 inherit;text-decoration:none;border-bottom:1px solid rgba(236,253,245,.35);padding-bottom:2px}
.sn-hero-sell:hover{color:#ffffff;border-bottom-color:#ffffff}
/* Refined product card CTA & surface contrast */
.sn-pc{border-color:#e6edf0!important;border-radius:12px!important}
.sn-pc .add{border:1.5px solid #0f766e!important;background:#ffffff!important;color:#0f766e!important;border-radius:8px!important;transition:background .15s,color .15s}
.sn-pc .add:hover{background:#0f766e!important;color:#ffffff!important}
.sn-find{background:#fff;border-bottom:1px solid #E5E7EB;margin:0 -16px 8px;padding:12px 16px}
.sn-find-in{max-width:1200px;margin:0 auto}
.sn-find-t{margin:0 0 10px;font-size:18px;font-weight:700;letter-spacing:-.02em;color:#0f172a}
.sn-find-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.sn-find-row input{height:40px;border:1px solid #E5E7EB;border-radius:10px;padding:0 12px;font:inherit;font-size:14px;background:#fff;color:#0f172a;min-width:0}
.sn-find-row #sn-pc{width:140px;text-transform:uppercase;font-weight:600}
.sn-find-row #sn-store{flex:1 1 180px}
.sn-find-gps,.sn-find-go{height:40px;border-radius:10px;padding:0 14px;font:700 13px inherit;cursor:pointer}
.sn-find-gps{border:1px solid #E5E7EB;background:#fff;color:#0f766e}
.sn-find-go{border:0;background:#0f766e;color:#fff}
.sn-types{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.sn-type{border:1px solid #E5E7EB;background:#fff;color:#334155;border-radius:999px;padding:6px 12px;font:600 13px inherit;cursor:pointer}
.sn-type.on{border-color:#0f766e;color:#0f766e;background:#f8fffe}
.sn-shops-only{gap:12px;padding-bottom:24px}
@media(max-width:640px){.sn-find-row #sn-pc{flex:1 1 120px;width:auto}.sn-find-row #sn-store{flex:1 1 100%}}
`;
css+='\n.sn-expill{font-size:10.5px;font-weight:700;color:#92400e;background:#fef3c7;border:1px solid #fde68a;border-radius:999px;padding:2px 8px;white-space:nowrap}.sn-scard.sn-example{cursor:default}.sn-scard.sn-example:hover{transform:none;box-shadow:none}';
const st=document.createElement('style');st.id='sncss';st.textContent=css;st.textContent+="\n.sn-sgrp-empty{margin:4px 0 12px;padding:16px 18px;border:1px dashed #d1d5db;border-radius:12px;background:#fff;color:#64748b;font-size:13.5px}\n.sn-shop-ph img{object-fit:contain!important;background:#fff;padding:4px}\n.sn-sc-grid span{white-space:nowrap;overflow:visible!important}\n";
st.textContent+="\n.sn-shops{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:16px!important}\n@media(max-width:860px){.sn-shops{grid-template-columns:1fr!important}}\n.sn-scard.sn-v2{display:grid!important;grid-template-columns:104px minmax(0,1fr)!important;gap:16px!important;align-items:start!important;padding:16px!important;border-radius:16px!important;border:1px solid #e6ebf1!important;background:#fff!important;box-shadow:0 2px 8px rgba(15,23,42,.04)!important;text-decoration:none!important;color:#0f172a!important;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease!important}\n.sn-scard.sn-v2:hover{transform:translateY(-2px);border-color:#0f766e!important;box-shadow:0 12px 28px -10px rgba(15,23,42,.12)!important}\n.sn-v2-left{position:relative;display:flex;flex-direction:column;align-items:center}\n.sn-v2-left .sn-shop-ph{width:104px!important;height:104px!important;border-radius:14px!important;border:1px solid #edf2f7!important;background:#fff!important;box-shadow:0 1px 3px rgba(15,23,42,.05)!important;overflow:hidden;display:flex!important;align-items:center!important;justify-content:center!important;padding:6px!important}\n.sn-v2-left .sn-shop-ph img{width:100%!important;height:100%!important;object-fit:contain!important;display:block}\n.sn-lpill{margin-top:-11px;z-index:1;display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;background:#fff;border:1px solid #e2e8f0;box-shadow:0 2px 6px rgba(15,23,42,.08);font-size:11.5px;font-weight:700;color:#0f172a}\n.sn-lpill i{width:7px;height:7px;border-radius:999px;display:inline-block}\n.sn-lpill.is-open i{background:#10b981}\n.sn-lpill.is-off{color:#64748b}\n.sn-lpill.is-off i{background:#94a3b8}\n.sn-v2-right{display:flex;flex-direction:column;gap:10px;min-width:0}\n.sn-v2-head{display:flex;flex-direction:column;gap:2px}\n.sn-v2-head strong{font-size:17px;font-weight:700;letter-spacing:-.015em;color:#0f172a;line-height:1.25}\n.sn-v2-head small{font-size:12.5px;color:#64748b;font-weight:500}\n.sn-v2-meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 14px}\n.sn-v2-meta span{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:500;color:#334155;font-variant-numeric:tabular-nums;min-width:0}\n.sn-v2-meta svg{flex:none;color:#0f766e}\n.sn-v2-cta{display:flex;align-items:center;justify-content:center;gap:8px;height:40px;border-radius:10px;background:#0f766e;color:#fff;font-size:13.5px;font-weight:700;letter-spacing:.01em;transition:background .16s ease}\n.sn-v2-cta em{font-style:normal;opacity:.85;transition:transform .16s ease}\n.sn-scard.sn-v2:hover .sn-v2-cta{background:#0d655e}\n.sn-scard.sn-v2:hover .sn-v2-cta em{transform:translateX(3px)}\n.sn-v2-cta.is-ghost{background:#f1f5f9;color:#334155}\n.sn-v2-ctas{display:grid;grid-template-columns:1fr 1fr;gap:8px}\n.sn-v2-ctas .sn-v2-cta{min-width:0;padding:0 8px;white-space:nowrap}\n.sn-v2-cta.is-alt,.sn-scard.sn-v2:hover .sn-v2-cta.is-alt{background:#fff;color:#0f766e;box-shadow:inset 0 0 0 1.5px #0f766e}\n.sn-v2-perk{display:flex;align-items:center;justify-content:center;gap:6px;padding:7px 10px;border-radius:9px;background:#f0fdfa;border:1px solid #ccfbf1;color:#0f766e;font-size:12.5px;font-weight:600}\n@media(max-width:480px){\n  .sn-scard.sn-v2{grid-template-columns:82px minmax(0,1fr)!important;gap:12px!important;padding:14px!important}\n  .sn-v2-left .sn-shop-ph{width:82px!important;height:82px!important}\n  .sn-v2-meta{grid-template-columns:1fr;gap:5px}\n}\n";
document.head.appendChild(st);
document.addEventListener('submit',async e=>{if(!e.target||e.target.id!=='sn-news-f')return;e.preventDefault();const inp=e.target.querySelector('#sn-news-em'),btn=e.target.querySelector('button'),msg=document.getElementById('sn-news-msg');const email=(inp&&inp.value||'').trim().toLowerCase();const honey=(e.target.querySelector('#sn-news-website')||{}).value||'';if(!email||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){if(msg)msg.textContent='Please enter a valid email address.';return}if(btn){btn.disabled=true;btn.textContent='Saving...'}try{if(typeof sb==='undefined'||!sb){if(msg)msg.textContent='Newsletter signup is temporarily unavailable.';return}let {error}=await sb.from('newsletter_subscribers').insert({email,postcode:(typeof S!=='undefined'&&S.pc)?S.pc:null,source:'homepage-newsletter',website:honey||null});if(error&&/website|column/i.test(error.message||''))({error}=await sb.from('newsletter_subscribers').insert({email,postcode:(typeof S!=='undefined'&&S.pc)?S.pc:null,source:'homepage-newsletter'}));if(error){if(error.code==='23505'){if(msg)msg.textContent='You are already subscribed — thanks!';if(inp)inp.value=''}else{if(msg)msg.textContent='Could not save right now. Please try again.'}}else{if(msg)msg.textContent='Subscribed! Watch your inbox for local ShopNip updates.';if(inp)inp.value=''}}catch(_){if(msg)msg.textContent='Could not save right now. Please try again.'}finally{if(btn){btn.disabled=false;btn.textContent='Sign Up'}}});
paintPc();
paintCats();
paintStuck();
window.addEventListener('scroll',syncHeroTop,{passive:true});
window.addEventListener('resize',syncHeroTop,{passive:true});
if(location.hash==='#shops')requestAnimationFrame(()=>document.getElementById('shops')?.scrollIntoView({block:'start'}));
if(cur&&cur[0]==='home')render();
})();
