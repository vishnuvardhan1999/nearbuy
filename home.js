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
const HF={cat:'',shop:'',max:'',sort:'',shown:PAGE,pcErr:''};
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
function listShops(){
  return shops().map(s=>({...s,dist:distOf(s),_st:shopStatus(s)}))
    .sort(S.me?(a,b)=>(a.dist??1e9)-(b.dist??1e9):(a,b)=>String(a.name).localeCompare(b.name,'en-GB'));
}
function shopCount(id){
  const rows=S.L||[];
  if(rows.length)return rows.filter(x=>String(x.shop_id)===String(id)&&(+x.stock||0)>0).length;
  return live().filter(p=>sids(p).some(x=>String(x)===String(id))&&inStock(p)).length;
}
function stocked(){return live().filter(p=>inStock(p)&&!BAD.has(p.sku))}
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

function heroPics(){
  const pics=mixCats(stocked(),4);
  if(pics.length<3)return '';
  return `<div class="sn-hero-pics" aria-hidden="true">${pics.map(p=>`<span><img loading="eager" decoding="async" src="${esc(p.images[0])}" alt="" data-fbhide></span>`).join('')}</div>`;
}
function locStrip(){
  const set=!!S.pc;
  return `<section class="sn-hero" aria-label="Find shops near you">
    <div class="sn-hero-in">
      <div class="sn-hero-copy">
        <p class="sn-lead">${set?`Showing shops near <b>${esc(S.pc)}</b>`:'Order from local shops for pickup or local delivery.'}</p>
        <form class="sn-pcf" id="sn-pcf" autocomplete="on">
          <label class="vh" for="sn-pc">UK postcode</label>
          <input id="sn-pc" name="postcode" type="text" inputmode="text" autocomplete="postal-code" spellcheck="false" placeholder="e.g. WD25 8HL" maxlength="8" value="${esc(S.pc||'')}">
          <button type="submit">${set?'Change':'Find nearby'}</button>
          <button type="button" class="sn-geo" data-sn-geo>Use my location</button>
        </form>
        ${HF.pcErr?`<p class="sn-err" role="alert">${esc(HF.pcErr)}</p>`:''}
      </div>
      ${heroPics()}
    </div>
  </section>`;
}
function catPills(){
  const cats=catsLive();
  if(!cats.length)return '';
  return `<div class="sn-pills" role="tablist" aria-label="Product categories">
    <button type="button" class="sn-pill${HF.cat?'':' on'}" data-sncat="">All</button>
    ${cats.map(c=>`<button type="button" class="sn-pill${HF.cat===c?' on':''}" data-sncat="${esc(c)}">${esc(c)}</button>`).join('')}
  </div>`;
}

function featured(){
  const L=mixCats(stocked(),8);
  if(!L.length)return '';
  return `<section class="sn-sec" id="featured" aria-label="Featured products">
    <div class="sn-h"><h2>Featured products</h2></div>
    <div class="sn-grid">${L.map(p=>pcardHome(p,{eager:true})).join('')}</div>
  </section>`;
}

function shopCard(s){
  const L=live().filter(p=>sids(p).some(id=>String(id)===String(s.id)));
  const img=s.cover_url||s.logo_url||L[0]?.images?.[0]||'';
  const st=s._st||shopStatus(s);
  const d=s.delivery_options||{};
  const n=shopCount(s.id);
  const tags=[];
  if(!st.unknown)tags.push(`<span class="sn-tag ${st.open?'ok':'off'}">${esc(st.open?'Open':'Closed')}</span>`);
  if(d.collect!==false)tags.push('<span class="sn-tag">Pickup</span>');
  if(d.delivery)tags.push('<span class="sn-tag">Delivery</span>');
  const place=[areaOf(s),s.dist!=null?fmi(s.dist):''].filter(Boolean).join(' · ');
  return `<a class="sn-shop" href="/shop/${esc(s.id)}" data-shop="${esc(s.id)}">
    <span class="sn-shop-ph">${img?`<img loading="lazy" decoding="async" src="${esc(img)}" alt="">`:`<b>${esc((s.name||'?')[0])}</b>`}</span>
    <span class="sn-shop-b">
      <strong>${esc(s.name)}</strong>
      ${place?`<small>${esc(place)}</small>`:''}
      <span class="sn-tags">${tags.join('')}</span>
      <em>${n} item${n===1?'':'s'}</em>
    </span>
  </a>`;
}
function shopsSec(){
  const list=listShops();
  if(!list.length)return '';
  const title=S.pc?`Shops near ${esc(outcode(S.pc))}`:'Local shops on ShopNip';
  return `<section class="sn-sec" id="shops" aria-label="${title}">
    <div class="sn-h"><h2>${title}</h2></div>
    <div class="sn-shops">${list.map(shopCard).join('')}</div>
  </section>`;
}

function nearby(){
  let L=stocked().slice();
  if(S.me)L.sort((a,b)=>(prodDist(a)??1e9)-(prodDist(b)??1e9)||a.price-b.price);
  else L.sort((a,b)=>String(b.updated||'').localeCompare(String(a.updated||'')));
  L=L.slice(0,8);
  if(!L.length)return '';
  return `<section class="sn-sec" id="nearby" aria-label="In stock near you">
    <div class="sn-h"><h2>In stock near you</h2><a class="sn-more" href="#all-products" data-snall>View all nearby</a></div>
    <div class="sn-grid">${L.map(p=>pcardHome(p,{dist:true})).join('')}</div>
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
  return `<section class="sn-sec" id="all-products" aria-label="All products">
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
    ${shown.length?`<div class="sn-grid">${shown.map(p=>pcardHome(p,{dist:true})).join('')}</div>`:`<p class="sn-empty">No products match these filters.</p>`}
    ${L.length>shown.length?`<div class="sn-morewrap"><button type="button" class="sn-morebtn" data-snmore>Load more</button></div>`:''}
  </section>`;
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
  return `<div class="sn"><h1 class="sr">ShopNip: order from local shops for pickup or local delivery</h1>
    ${locStrip()}${catPills()}${featured()}${shopsSec()}${nearby()}${catalogue()}${how()}</div>${foot()}`;
};

async function applyPostcode(v){
  HF.pcErr='';
  try{
    const r=await lookupPostcode(v);
    setMe({lat:r.lat,lng:r.lng},r.pc);
  }catch(err){
    HF.pcErr='Sorry, we could not find that postcode.';
    if(cur&&cur[0]==='home')render();
  }
}
function useLocation(){
  HF.pcErr='';
  if(!navigator.geolocation){askPostcode();return}
  navigator.geolocation.getCurrentPosition(async p=>{
    const me={lat:p.coords.latitude,lng:p.coords.longitude};
    setMe(me,await reversePc(me.lat,me.lng));
  },()=>{HF.pcErr='We could not get your location. Please type your postcode.';if(cur&&cur[0]==='home')render()});
}

document.addEventListener('submit',e=>{
  if(e.target.id!=='sn-pcf')return;
  e.preventDefault();
  const v=(e.target.querySelector('input')?.value||'').trim();
  if(!v){HF.pcErr='Enter a UK postcode.';render();return}
  applyPostcode(v);
});
document.addEventListener('click',e=>{
  if(e.target.closest('[data-sn-geo]')){e.preventDefault();useLocation();return}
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
render=function(){_render();paintPc();paintStuck();if(window.syncSteppers)syncSteppers()};
const _route=route;
route=function(t){if(t==='home'){const q=document.getElementById('q');if(q)q.value=''}const r=_route.apply(this,arguments);paintPc();paintStuck();return r};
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
  const card=img.closest('.sn-pc[data-psku]');if(card)swapBroken(card);
},true);
addEventListener('nb:auth',paintPc);

const css=`
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
html,body{overflow-x:clip}
body{background:#f5f6f7}
#view.wrap{max-width:1200px}
.sn{display:grid;gap:20px;padding:0 0 8px}
.sn-hero{width:100vw;margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw);background:#0f766e;color:#fff}
.sn-hero-in{max-width:1200px;margin:0 auto;padding:18px 16px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:18px;align-items:center}
.sn-hero-copy{min-width:0}
.sn-lead{margin:0 0 10px;font-size:16px;line-height:1.35;color:#fff}
.sn-lead b{font-weight:800}
.sn-pcf{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.sn-pcf input{flex:1 1 180px;min-width:0;height:42px;border:1px solid #d1d5db;border-radius:6px;padding:0 12px;font:inherit;font-size:15px;text-transform:uppercase;background:#fff;color:#111827}
.sn-pcf input::placeholder{text-transform:none;color:#6b7280}
.sn-pcf input:focus{outline:2px solid #fff;outline-offset:1px;border-color:#fff}
.sn-pcf button[type=submit]{height:42px;padding:0 16px;border:0;border-radius:6px;background:#ff6b4a;color:#fff;font:700 14px inherit;cursor:pointer}
.sn-geo{height:42px;padding:0 12px;border:1px solid rgba(255,255,255,.7);border-radius:6px;background:transparent;color:#fff;font:700 14px inherit;cursor:pointer}
.sn-geo:hover{background:rgba(255,255,255,.1)}
.sn-err{margin:8px 0 0;color:#ffe4dc;font-size:13px}
.sn-hero-pics{display:flex;gap:8px}
.sn-hero-pics span{width:72px;height:72px;background:#fff;border-radius:8px;display:grid;place-items:center;overflow:hidden}
.sn-hero-pics img{width:86%;height:86%;object-fit:contain}
.sn-pills{display:flex;gap:8px;overflow-x:auto;padding:2px 0 4px;scrollbar-width:none}
.sn-pills::-webkit-scrollbar{display:none}
.sn-pill{flex:none;height:36px;padding:0 14px;border:1px solid #d1d5db;border-radius:999px;background:#fff;color:#111827;font:600 13px inherit;cursor:pointer;white-space:nowrap}
.sn-pill.on{background:#111827;border-color:#111827;color:#fff}
.sn-sec{scroll-margin-top:88px}
.sn-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 0 12px}
.sn-h h1,.sn-h h2{margin:0;font-size:22px;letter-spacing:-.02em;color:#111827}
.sn-count,.sn-more{font-size:14px;color:#4b5563}
.sn-more{font-weight:700;color:#0f766e;text-decoration:none}
.sn-more:hover{text-decoration:underline}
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
`;
const st=document.createElement('style');st.id='sncss';st.textContent=css;document.head.appendChild(st);
paintPc();
paintStuck();
if(location.hash==='#shops')requestAnimationFrame(()=>document.getElementById('shops')?.scrollIntoView({block:'start'}));
if(cur&&cur[0]==='home')render();
})();
