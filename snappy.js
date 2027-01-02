/* ShopNip · Snappy-inspired seller tools + master category / licence UI.
   Loaded after lp.js. Degrades if the master-category migration has not been applied. */
(()=>{
const MC=window.MasterCats;if(!MC)return;
const CFG=window.APP_CONFIG||{};
const SUMAN=CFG.SUMAN_BROS_SHOP_ID||'c4d4152c-ee20-4cac-a513-5a709f692b5d';
const DECL='I confirm this shop holds every UK licence required for the age-restricted goods it lists, including a premises licence where alcohol is sold. The shop is solely responsible for Challenge 25 age verification on collection and delivery.';

function addCss(){if(document.getElementById('snp-css'))return;const s=document.createElement('style');s.id='snp-css';s.textContent=`
.snp-scan{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}
.snp-scan .btn{min-height:44px}
.snp-cam{position:relative;background:#0f172a;border-radius:14px;overflow:hidden;margin:0 0 10px}
.snp-cam video{width:100%;max-height:240px;object-fit:cover;display:block}
.snp-cam p{margin:0;padding:8px 10px;color:#fff;font-size:13px}
.snp-shelf{display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin:0 0 10px}
.snp-oos{border:1px solid #cbd5e1;background:#fff;border-radius:999px;font:700 11px/1 inherit;padding:5px 8px;cursor:pointer;min-height:28px}
.snp-oos.on{background:#7f1d1d;border-color:#7f1d1d;color:#fff}
.snp-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}
.snp-tabs button{border:1px solid #d7dde4;background:#fff;border-radius:999px;padding:8px 12px;font:700 13px inherit;cursor:pointer}
.snp-tabs button.on{background:#0f766e;border-color:#0f766e;color:#fff}
.snp-badge{display:inline-block;border-radius:999px;font-size:11px;font-weight:800;padding:3px 8px;background:#ecfdf5;color:#065f46}
.snp-badge.del{background:#eff6ff;color:#1d4ed8}
.snp-card{border:1px solid #e2e8f0;border-radius:14px;padding:12px;margin:0 0 10px;background:#fff}
.snp-card .acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.snp-c25{background:#fef2f2;border:1px solid #fecaca;color:#7f1d1d;border-radius:12px;padding:10px 12px;margin:0 0 10px;font-weight:700}
.snp-imp{max-height:360px;overflow:auto;display:grid;gap:8px}
.snp-imp label{display:grid;grid-template-columns:22px 48px 1fr auto;gap:8px;align-items:center;border:1px solid #e2e8f0;border-radius:12px;padding:8px}
.snp-imp img{width:48px;height:48px;object-fit:contain;border-radius:8px;background:#f8fafc}
.snp-decl{background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:10px 12px;font-size:13.5px;color:#78350f}
.snp-miss{font-size:13px;color:#64748b}
`;document.head.appendChild(s)}
addCss();

function missing(e){return /master_|shop_shelves|alcohol_enabled|tobacco_vapes|premises_licence|licence_|column|schema cache|does not exist/i.test((e&&e.message)||'')}
function digits(v){return String(v||'').replace(/\D/g,'')}

async function offLookup(code){
  try{
    const r=await fetch('https://world.openfoodfacts.org/api/v2/product/'+encodeURIComponent(code)+'.json?fields=product_name,product_name_en,brands,quantity,categories_tags,image_front_url,image_url',{headers:{Accept:'application/json'}});
    if(!r.ok)return null;const j=await r.json();if(j.status!==1||!j.product)return null;const p=j.product;
    const name=String(p.product_name_en||p.product_name||'').trim();if(!name)return null;
    const brand=String(p.brands||'').split(',')[0].trim();
    const qty=String(p.quantity||'').trim();
    const title=[brand&&!name.toLowerCase().includes(brand.toLowerCase())?brand:'',name,qty].filter(Boolean).join(' ').replace(/\s+/g,' ').slice(0,120);
    const tags=(p.categories_tags||[]).join(' ').replace(/en:|-/g,' ');
    const cat=MC.guessCat(title+' '+tags),sub=MC.guessSub(cat,title+' '+tags);
    return {barcode:code,title,brand,image_url:p.image_front_url||p.image_url||null,master_category_slug:cat,subcategory_slug:sub,source:'openfoodfacts'};
  }catch(_){return null}
}

if(window.NBSeller)seller();else customer();

function seller(){
const NB=window.NBSeller,{D,API,PAGES,MOCK,sb,esc,svg,toast,gbp}=NB,rr=()=>NB.rerender();
const day=t=>t?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
let SHELVES=[],SUMAN_ROWS=null,SCAN=null;

async function saveShop(ch){const s=await API.saveShop({id:D.shop.id,...ch});D.shop={...D.shop,...(s||{}),...(MOCK?ch:{})};return D.shop}
async function loadShelves(){
  if(!D.shop)return [];
  if(MOCK){SHELVES=D.shop._shelves||(D.shop._shelves=[]);return SHELVES}
  if(!sb)return [];
  try{const {data,error}=await sb.from('shop_shelves').select('*').eq('shop_id',D.shop.id).order('sort').order('name');
    if(error)throw error;SHELVES=data||[]}catch(e){if(!missing(e))console.warn(e);SHELVES=[]}
  return SHELVES;
}

function declared(s){return !!(s&&(s.licence_declaration_accepted||s.licence_declaration_accepted_at||s.alcohol_licence_confirmed_at))}
function complianceCard(){
  const s=D.shop||{};
  const ok=declared(s);
  return `<div class="card fs" id="snp-lic"><div class="chd"><h3>Age-restricted goods &amp; premises licence</h3></div><div class="cb">
    <p class="snp-decl">${esc(DECL)}</p>
    <label class="tg"><span><b>Sell alcohol (18+)</b><small>Needs a premises licence. Off until you enable it.</small></span><span class="sw"><input type="checkbox" id="snp_alc" ${s.alcohol_enabled||s.alcohol_licence_confirmed_at?'checked':''}><i></i></span></label>
    <label class="tg"><span><b>Sell tobacco &amp; vapes (18+)</b><small>You must follow Challenge 25 on every handover.</small></span><span class="sw"><input type="checkbox" id="snp_tob" ${s.tobacco_vapes_enabled?'checked':''}><i></i></span></label>
    <label class="fld"><span>Premises licence number</span><input id="snp_licno" maxlength="80" value="${esc(s.premises_licence_number||s.alcohol_licence_number||'')}" placeholder="e.g. WAT/PL/0123"></label>
    <label class="fld"><span>Licensing authority (local council)</span><input id="snp_auth" maxlength="120" value="${esc(s.licensing_authority||'')}" placeholder="e.g. Watford Borough Council"></label>
    <label class="lp-agree"><input type="checkbox" id="snp_decl" ${ok?'checked':''}> <span>${esc(DECL)}</span></label>
    <p class="mut" style="margin:0 0 10px">${ok?`Declaration accepted${s.licence_declaration_accepted_at?' on '+day(s.licence_declaration_accepted_at):''}. `:''}${s.licence_verified_by_admin?'ShopNip has verified this licence.':'ShopNip may verify the licence before restricted products go live.'}</p>
    <button class="btn sm" data-snp="savelic">Save licence details</button>
    <p class="snp-miss">If Save says a column is missing, run <code>supabase/migrations/20261220180000_master_categories_compliance.sql</code> in the Supabase SQL editor.</p>
  </div></div>`;
}
function shelvesCard(){
  return `<div class="card fs" id="snp-shelves"><div class="chd"><h3>Shop shelves</h3></div><div class="cb">
    <p class="mut" style="margin:0 0 10px">Optional sections that appear only on your shop page, such as Weekend Deals. They never show in global search.</p>
    <div class="snp-shelf"><label class="fld" style="flex:1"><span>New shelf name</span><input id="snp_shelf" maxlength="40" placeholder="e.g. School Term Essentials"></label>
    <button class="btn sm" data-snp="addshelf">Add shelf</button></div>
    ${SHELVES.length?`<ul style="margin:0;padding-left:18px">${SHELVES.map(sh=>`<li>${esc(sh.name)} <button type="button" class="btn ghost sm" data-snp="delshelf" data-id="${esc(sh.id)}">Remove</button></li>`).join('')}</ul>`:'<p class="mut" style="margin:0">No custom shelves yet.</p>'}
  </div></div>`;
}

const _set=PAGES.settings;
PAGES.settings=function(...a){
  loadShelves();
  let h=_set.apply(this,a);
  h=h.replace(/<div class="cards" style="margin-top:16px"><div class="card fs lp-lic">[\s\S]*?<\/div><\/div>/,'');
  return h+`<div class="cards" style="margin-top:16px">${complianceCard()}${shelvesCard()}</div>`;
};

function catFields(cat,sub){
  const defCat=(MC.catsForShop&&D.shop&&MC.catsForShop(D.shop).primary[0]?.slug)||'other';
  const c=cat||defCat,s=sub||MC.catBySlug(c).subs[0][0];
  return `<div class="row2"><label class="fld"><span>Category</span><select name="master_category" id="lp_mcat">${MC.optionsHTML(c,D.shop)}</select></label>
    <label class="fld"><span>Subcategory</span><select name="subcategory" id="lp_msub">${MC.subOptionsHTML(c,s)}</select></label></div>
    <label class="fld"><span>Shop shelf <small class="mut">(optional)</small></span><select name="shelf_id" id="lp_shelf"><option value="">None</option>${SHELVES.map(sh=>`<option value="${esc(sh.id)}">${esc(sh.name)}</option>`).join('')}</select></label>`;
}
function fillMaster(cat,sub){
  const mc=document.getElementById('lp_mcat'),ms=document.getElementById('lp_msub');if(!mc)return;
  if(cat)mc.value=cat;ms.innerHTML=MC.subOptionsHTML(mc.value,sub||'');
  const age=document.getElementById('lp_age');if(age&&MC.isAgeRestrictedCat(mc.value)){age.checked=true;age.dispatchEvent(new Event('change',{bubbles:true}))}
}
async function lookupBarcode(code){
  code=digits(code);if(code.length<6)return null;
  if(!MOCK&&sb){
    try{const {data,error}=await sb.from('master_products').select('*').eq('barcode',code).maybeSingle();
      if(!error&&data)return data}catch(_){}
  }
  return offLookup(code);
}
function applyHit(hit){
  if(!hit)return;
  const n=document.getElementById('lp_name');if(n&&hit.title)n.value=hit.title;
  const bc=document.getElementById('lp_bc');if(bc&&hit.barcode)bc.value=hit.barcode;
  fillMaster(hit.master_category_slug,hit.subcategory_slug);
  if(hit.image_url){const p=document.getElementById('lp_prev');if(p){p.src=hit.image_url;p.hidden=false}window._snpPhoto=hit.image_url}
  const msg=document.getElementById('lp_msg');if(msg)msg.textContent='Matched '+hit.title+'. Enter price and stock, then save.';
}
function stopScan(){if(!SCAN)return;try{SCAN.stream.getTracks().forEach(t=>t.stop())}catch(_){}SCAN=null;const box=document.getElementById('snp_cam');if(box)box.remove()}
async function startScan(){
  stopScan();
  const host=document.querySelector('#lpmod .lp-own');if(!host)return;
  const box=document.createElement('div');box.id='snp_cam';box.className='snp-cam';
  box.innerHTML='<video id="snp_vid" playsinline muted></video><p>Point the camera at the barcode. You can also type the numbers below.</p>';
  host.insertBefore(box,host.firstChild);
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast('Camera is not available. Type the barcode instead.');return}
  try{
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    const vid=document.getElementById('snp_vid');vid.srcObject=stream;await vid.play();
    SCAN={stream,timer:null};
    const tick=async()=>{
      if(!SCAN)return;
      try{
        if('BarcodeDetector' in window){
          const det=SCAN.det||(SCAN.det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128']}));
          const found=await det.detect(vid);const raw=found&&found[0]&&found[0].rawValue;
          if(raw){const code=digits(raw);document.getElementById('lp_bc').value=code;stopScan();
            const hit=await lookupBarcode(code);if(hit)applyHit(hit);else toast('Barcode not in the catalogue yet. Add the title, then save.');return}
        }
      }catch(_){}
      SCAN.timer=setTimeout(tick,350);
    };
    tick();
  }catch(e){toast('Could not open the camera. Type the barcode instead.');stopScan()}
}

function enhanceOwnModal(){
  const form=document.getElementById('lpownf');if(!form||form.dataset.snpDone)return;
  form.dataset.snpDone='1';
  loadShelves().then(()=>{
    const cat=document.getElementById('lp_cat');
    if(cat){const wrap=cat.closest('label');if(wrap)wrap.outerHTML=catFields()}
    const bar=document.createElement('div');bar.className='snp-scan';
    bar.innerHTML=`<button type="button" class="btn" data-snp="scan">Scan barcode</button><button type="button" class="btn ghost" data-snp="lookup">Look up barcode</button>`;
    const more=document.querySelector('#lp_more .lp-own');if(more)more.insertBefore(bar,more.firstChild);else form.insertBefore(bar,form.firstChild);
  });
}

async function saveMasterProduct(row){
  if(MOCK||!sb||!row.barcode)return;
  try{await sb.rpc('upsert_master_product',{p_barcode:row.barcode,p_title:row.name,p_brand:row.brand||null,p_image:row.image||null,p_category:row.master_category_slug,p_subcategory:row.subcategory_slug,p_source:row.source||'shop'})}
  catch(_){try{await sb.from('master_products').upsert({barcode:row.barcode,title:row.name,image_url:row.image,master_category_slug:row.master_category_slug,subcategory_slug:row.subcategory_slug,source:'shop',created_by_shop_id:D.shop.id})}catch(__){}}
}

async function importSuman(){
  const have=new Set(D.L.map(l=>l.sku));
  let rows=[];
  if(MOCK)rows=(NB.M.L||[]).filter(l=>l.shop_id==='s1');
  else if(sb){
    const {data,error}=await sb.from('shop_listings').select('id,sku,name,image,category,retail_price,master_category_slug,subcategory_slug,barcode').eq('shop_id',SUMAN).eq('active',true).gt('retail_price',0).limit(400);
    if(error)throw error;rows=data||[];
    try{const t=await sb.rpc('my_trade_prices');if(!t.error&&Array.isArray(t.data)){const m=Object.fromEntries(t.data.map(x=>[x.listing_id,x.trade_price]));rows.forEach(r=>{if(m[r.id]!=null)r.trade_price=m[r.id]})}}catch(_){}
  }
  SUMAN_ROWS=rows.filter(r=>!have.has(r.sku));
  closeImp();
  const m=document.createElement('div');m.id='snpmod';m.className='mod on';
  m.innerHTML=`<div class="bg" data-snp="close"></div><div class="box" role="dialog" aria-label="Import from Suman Bros"><div class="dh"><h3 style="flex:1">Suman Bros catalogue</h3><button class="ib" data-snp="close" aria-label="Close">${svg('x')}</button></div>
    <div class="db"><p class="mut">Tick the items you stock. Photos, categories and RRP come across; you can change prices after import.</p>
    <div class="snp-imp">${SUMAN_ROWS.length?SUMAN_ROWS.map(r=>`<label><input type="checkbox" data-snp-sku="${esc(r.sku)}"><img src="${esc(r.image||'icon-192.png')}" alt=""><span><b>${esc(r.name)}</b><small class="mut" style="display:block">${esc(MC.displayName(r))} · RRP ${gbp(r.retail_price)}</small></span></label>`).join(''):'<p class="mut">Every Suman Bros item is already in your shop, or the catalogue is empty.</p>'}</div>
    <button class="btn coral lg" data-snp="doimport" style="width:100%;margin-top:12px">Import ticked items</button></div></div>`;
  document.body.appendChild(m);
}
function closeImp(){const m=document.getElementById('snpmod');if(m)m.remove();stopScan()}
async function doImport(){
  const skus=[...document.querySelectorAll('[data-snp-sku]:checked')].map(i=>i.dataset.snpSku);
  if(!skus.length)return toast('Tick at least one product');
  let n=0;
  for(const sku of skus){
    const r=SUMAN_ROWS.find(x=>x.sku===sku);if(!r)continue;
    const mapped=MC.resolve(r);
    const row={shop_id:D.shop.id,sku:r.sku,name:r.name,image:r.image||null,category:MC.catName(mapped.cat),trade_price:r.trade_price,retail_price:r.retail_price,stock:0,active:false,source:'manual',master_category_slug:mapped.cat,subcategory_slug:mapped.sub,barcode:r.barcode||null};
    try{const l=await API.addListing(row);D.L.unshift({...row,...l});n++}
    catch(e){if(missing(e)){const slim={...row};delete slim.master_category_slug;delete slim.subcategory_slug;delete slim.barcode;const l=await API.addListing(slim);D.L.unshift({...slim,...l});n++}else toast(e.message)}
  }
  closeImp();toast(n+' product'+(n===1?'':'s')+' imported. Set stock, then switch live.');rr();
}

const _prod=PAGES.products;
PAGES.products=function(...a){
  let h=_prod.apply(this,a);
  return h.replace('Add from catalogue</button>','Add from catalogue</button><button class="btn sm ghost" data-snp="suman">Import from Suman Bros</button>');
};
function paintOos(){
  document.querySelectorAll('tr[data-l-id]').forEach(tr=>{
    if(tr.querySelector('[data-snp="oos"]'))return;
    const l=D.L.find(x=>String(x.id)===String(tr.dataset.lId));if(!l)return;
    const oos=(+l.stock||0)<=0;
    const td=document.createElement('td');td.dataset.l='Out of stock';
    td.innerHTML=`<button type="button" class="snp-oos ${oos?'on':''}" data-snp="oos" data-id="${esc(l.id)}">${oos?'Back in stock':'Out of stock'}</button>`;
    const live=tr.querySelector('td[data-l="Live"]');if(live)tr.insertBefore(td,live);else tr.appendChild(td);
  });
  const head=document.querySelector('table.prod thead tr');
  if(head&&!head.querySelector('[data-snp-oos-h]')){const th=document.createElement('th');th.dataset.snpOosH='1';th.textContent='Out of stock';const live=[...head.children].find(x=>x.textContent==='Live');if(live)head.insertBefore(th,live);else head.appendChild(th)}
}

function isOpen(o){return ['placed','accepted','picking','ready','out_for_delivery'].includes(o.status)}
function isDone(o){return ['completed','cancelled','rejected'].includes(o.status)}
function isScheduled(o){
  if(!isOpen(o))return false;
  const w=String(o.delivery_window||o.note||'');
  if(/tomorrow/i.test(w))return true;
  const today=new Date().toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
  if(w&&!/today/i.test(w)&&/[A-Z][a-z]{2} \d/.test(w)&&!w.includes(today.split(' ')[0]))return true;
  if(o.promised_at){const d=new Date(o.promised_at),end=new Date();end.setHours(23,59,59,999);if(d>end)return true}
  return false;
}
function needsC25(o){return !!(o&&(o.age_check_required||(o.order_items||[]).some(i=>i.age_restricted)))}
function fulBadge(o){return o.fulfilment==='delivery'?'<span class="snp-badge del">Delivery</span>':'<span class="snp-badge">Click &amp; collect</span>'}
function oneTap(o){
  if(o.status==='placed')return `<button class="btn" data-st="accepted" data-id="${esc(o.id)}">Accept</button><button class="btn ghost danger" data-st="rejected" data-id="${esc(o.id)}">Reject</button>`;
  if(o.status==='accepted'&&o.fulfilment!=='delivery')return `<button class="btn" data-st="ready" data-id="${esc(o.id)}">Ready</button>`;
  if(o.status==='ready')return `<button class="btn" data-st="completed" data-id="${esc(o.id)}">Completed</button>`;
  if(o.status==='accepted'&&o.fulfilment==='delivery')return `<button class="btn" data-st="picking" data-id="${esc(o.id)}">Start picking</button>`;
  if(o.status==='picking')return `<button class="btn" data-st="out_for_delivery" data-id="${esc(o.id)}">Out for delivery</button>`;
  if(o.status==='out_for_delivery')return `<button class="btn" data-st="completed" data-id="${esc(o.id)}">Completed</button>`;
  return '';
}
if(!D.ui.snpOf)D.ui.snpOf='current';
const _orders=PAGES.orders;
PAGES.orders=function(...a){
  const base=_orders.apply(this,a);
  const tab=D.ui.snpOf||'current';
  const list=D.O.filter(o=>tab==='completed'?isDone(o):tab==='scheduled'?isScheduled(o):isOpen(o)&&!isScheduled(o));
  const cards=list.map(o=>`<article class="snp-card" data-o="${esc(o.id)}">
    ${needsC25(o)&&!o.id_checked_at?'<div class="snp-c25">Challenge 25 — Check ID on handover</div>':''}
    <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${esc(o.order_number)}</b>${fulBadge(o)}</div>
    <div class="mut">${esc(o.customer_name||'')} · ${gbp(o.total)} · ${esc(o.status)}</div>
    ${o.delivery_window?`<div class="mut">${esc(o.delivery_window)}</div>`:''}
    <div class="acts">${oneTap(o)}</div></article>`).join('')||`<div class="empty">${svg('orders')}<b>No ${tab==='scheduled'?'scheduled':tab} orders</b></div>`;
  const tabs=`<div class="snp-tabs" role="tablist">
    <button type="button" data-snpof="current" class="${tab==='current'?'on':''}">Current / Pending Orders</button>
    <button type="button" data-snpof="scheduled" class="${tab==='scheduled'?'on':''}">Future / Scheduled</button>
    <button type="button" data-snpof="completed" class="${tab==='completed'?'on':''}">Completed</button></div>`;
  return tabs+`<div class="snp-order-cards">${cards}</div>`+base;
};

async function toggleOos(id){
  const l=D.L.find(x=>String(x.id)===String(id));if(!l)return;
  const oos=(+l.stock||0)<=0;
  const ch=oos?{stock:l._prevStock>0?l._prevStock:1}:{stock:0};
  if(!oos)l._prevStock=+l.stock||1;
  try{await API.updListing(l.id,ch);Object.assign(l,ch);toast(oos?'Back in stock':'Marked out of stock and hidden');rr()}
  catch(e){toast(e.message||'Could not update stock')}
}

async function saveLicence(){
  const alc=!!document.getElementById('snp_alc')?.checked,tob=!!document.getElementById('snp_tob')?.checked;
  const no=(document.getElementById('snp_licno')?.value||'').trim(),auth=(document.getElementById('snp_auth')?.value||'').trim();
  const tick=!!document.getElementById('snp_decl')?.checked;
  if((alc||tob)&&!tick)return toast('Tick the declaration before enabling age-restricted goods');
  if(alc&&no.length<3)return toast('Enter your premises licence number');
  const ch={alcohol_enabled:alc,tobacco_vapes_enabled:tob,premises_licence_number:no||null,licensing_authority:auth||null,
    licence_declaration_accepted:tick,alcohol_licence_number:no||null};
  if(tick)ch.licence_declaration_accepted_at=new Date().toISOString();
  try{await saveShop(ch);toast('Licence details saved');rr()}
  catch(e){toast(missing(e)?'This needs the latest database update (master categories migration).':(e.message||'Could not save'))}
}
async function addShelf(){
  const name=(document.getElementById('snp_shelf')?.value||'').trim();if(name.length<2)return toast('Enter a shelf name');
  try{
    if(MOCK){SHELVES.push({id:'sh'+Date.now(),shop_id:D.shop.id,name,sort:SHELVES.length});D.shop._shelves=SHELVES}
    else{const {error}=await sb.from('shop_shelves').insert({shop_id:D.shop.id,name,sort:SHELVES.length});if(error)throw error;await loadShelves()}
    toast('Shelf added');rr();
  }catch(e){toast(missing(e)?'This needs the latest database update.':(e.message||'Could not add shelf'))}
}
async function delShelf(id){
  try{
    if(MOCK){SHELVES=SHELVES.filter(s=>String(s.id)!==String(id));D.shop._shelves=SHELVES}
    else{const {error}=await sb.from('shop_shelves').delete().eq('id',id);if(error)throw error;await loadShelves()}
    toast('Shelf removed');rr();
  }catch(e){toast(e.message||'Could not remove shelf')}
}

addEventListener('click',async e=>{
  const tab=e.target.closest('[data-snpof]');if(tab){e.preventDefault();D.ui.snpOf=tab.dataset.snpof;rr();return}
  const t=e.target.closest('[data-snp]');if(!t)return;
  e.preventDefault();e.stopPropagation();
  const a=t.dataset.snp;
  if(a==='close'){closeImp();return}
  if(a==='scan'||a==='scanopen'){if(a==='scanopen'){const b=document.querySelector('[data-a="lp-own"]');if(b)b.click();setTimeout(()=>{enhanceOwnModal();startScan()},80)}else{enhanceOwnModal();startScan()}return}
  if(a==='lookup'){const code=digits(document.getElementById('lp_bc')?.value);if(code.length<6)return toast('Enter the barcode numbers first');const hit=await lookupBarcode(code);if(hit)applyHit(hit);else toast('No match yet. Type the title and category, then save.');return}
  if(a==='suman'){try{await importSuman()}catch(er){toast(er.message||'Could not load the Suman Bros catalogue')}return}
  if(a==='doimport'){doImport();return}
  if(a==='oos'){toggleOos(t.dataset.id);return}
  if(a==='savelic'){saveLicence();return}
  if(a==='addshelf'){addShelf();return}
  if(a==='delshelf'){delShelf(t.dataset.id);return}
},true);

addEventListener('change',e=>{
  if(e.target.id==='lp_mcat'){e.target.dataset.touched='1';fillMaster(e.target.value);return}
  if(e.target.id==='lp_msub'){const mc=document.getElementById('lp_mcat');if(mc)mc.dataset.touched='1';return}
  if(e.target.id==='lp_bc'){const v=digits(e.target.value);if(v.length>=8)lookupBarcode(v).then(hit=>{if(hit)applyHit(hit)})}
},true);

addEventListener('submit',e=>{
  if(e.target.id!=='lpownf')return;
  const cat=document.getElementById('lp_mcat')?.value,gate=MC.shopCanList(D.shop,cat);
  if(cat&&!gate.ok){e.preventDefault();e.stopImmediatePropagation();toast(gate.reason);return}
  const sub=document.getElementById('lp_msub')?.value,shelf=document.getElementById('lp_shelf')?.value||null;
  const name=document.getElementById('lp_name')?.value,bc=digits(document.getElementById('lp_bc')?.value);
  setTimeout(()=>{
    const l=D.L.find(x=>x.name===name&&(!bc||x.barcode===bc||x.sku));
    if(!l)return;
    const ch={master_category_slug:cat,subcategory_slug:sub,shelf_id:shelf||null,category:MC.catName(cat)};
    API.updListing(l.id,ch).then(()=>Object.assign(l,ch)).catch(()=>{});
    if(bc)saveMasterProduct({barcode:bc,name:l.name,image:l.image||window._snpPhoto,master_category_slug:cat,subcategory_slug:sub});
  },400);
},true);

addEventListener('click',e=>{if(e.target.closest('[data-a="lp-own"]'))setTimeout(enhanceOwnModal,40)},true);
addEventListener('input',e=>{if(e.target.id!=='lp_name')return;const mc=document.getElementById('lp_mcat');if(!mc||mc.dataset.touched||!MC.resolve)return;const nm=String(e.target.value||'').trim();if(!nm)return;const r=MC.resolve({name:nm});if(r&&r.cat&&r.cat!=='other')fillMaster(r.cat,r.sub)},true);
new MutationObserver(()=>{if(document.getElementById('lpownf'))enhanceOwnModal();paintOos()}).observe(document.body,{childList:true,subtree:true});

if(MOCK&&D.shop){
  D.shop.alcohol_enabled=D.shop.alcohol_enabled||false;
  D.shop.tobacco_vapes_enabled=D.shop.tobacco_vapes_enabled||false;
}
}

function customer(){
if(typeof S==='undefined')return;
function remap(){
  (S.L||[]).forEach(l=>MC.applyToListing(l));
  (S.products||[]).forEach(p=>{
    const l=(S.L||[]).find(x=>String(x.id)===String(p.listing_id)||x.sku===p.sku);
    if(l){p.master_category_slug=l.master_category_slug;p.subcategory_slug=l.subcategory_slug;p.category=l.category;p.age_restricted=l.age_restricted||p.age_restricted}
    else MC.applyToListing(p);
  });
}
remap();
const wait=()=>{if(document.body.classList.contains('nb-ready')){remap();if(window.P4&&P4.regroup)try{P4.regroup()}catch(_){}}else setTimeout(wait,80)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wait);else wait();

async function shelvesFor(shopId){
  window.SHOP_SHELVES=window.SHOP_SHELVES||{};
  if(window.SHOP_SHELVES[shopId])return window.SHOP_SHELVES[shopId];
  const sb=window.sb||(window.P2&&P2.sb);if(!sb){window.SHOP_SHELVES[shopId]=[];return []}
  try{const {data,error}=await sb.from('shop_shelves').select('*').eq('shop_id',shopId).order('sort');
    window.SHOP_SHELVES[shopId]=error?[]:(data||[])}catch(_){window.SHOP_SHELVES[shopId]=[]}
  return window.SHOP_SHELVES[shopId];
}
if(typeof V!=='undefined'&&V.shop){
  const _shop=V.shop;
  V.shop=function(id){
    const A=window.P2&&P2.A;
    if(A&&A.viewL)A.viewL.forEach(l=>MC.applyToListing(l));
    const sid=(A&&A.view&&A.view.id)||id;
    let html=_shop.apply(this,arguments);
    try{
      const sh=A&&A.view;
      if(typeof S!=='undefined'&&S.me&&typeof miles==='function'&&sh&&sh.lat!=null&&sh.lng!=null){
        const mi=miles(S.me,sh),rad=+S.radius||5;
        if(mi>rad){
          const d=mi>=10?Math.round(mi):mi.toFixed(1);
          const ban=`<div class="far-ban" style="max-width:1120px;margin:0 auto 14px;padding:12px 16px;border-radius:12px;background:#fef3c7;border:1px solid #f59e0b;color:#78350f;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-size:14px"><div><b>Outside your area</b> &middot; This shop is <b>${d} miles</b> away (your area is ${rad} miles). Delivery and collection aren&rsquo;t available here.</div><a href="#/shops" style="background:#78350f;color:#fff;padding:7px 14px;border-radius:8px;text-decoration:none;font-weight:600;white-space:nowrap">See shops near you</a></div>`;
          html=ban+html;
        }
      }
    }catch(_){}
    const had=window.SHOP_SHELVES&&window.SHOP_SHELVES[sid];
    if(!had)shelvesFor(sid).then(rows=>{if(rows&&rows.length&&A&&A.view&&typeof route==='function')route('shop',A.view.id)});
    return html;
  };
}
}
})();
