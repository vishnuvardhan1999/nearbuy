/* ShopNip · p32: shop page. Categories → subcategories → products, with a live order card. */
(()=>{
if(typeof V==='undefined'||!V.shop||!window.P2)return;
const A=P2.A,orig=V.shop;
const CFG=window.CFG||window.APP_CONFIG||{};
const SITE=String(CFG.SITE_URL||'https://www.shopnip.co.uk').replace(/\/$/,'');
const slug=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'x';
const shopSlug=s=>{const b=slug(s.name),shops=(window.S&&S.shops)||[];return shops.filter(x=>slug(x.name)===b).length>1?b+'-'+String(s.id).slice(0,8):b};
const shopPath=s=>'/shop/'+shopSlug(s);
const shopURL=s=>SITE+shopPath(s);
const mapsURL=s=>{const q=[s.address,s.postcode].filter(Boolean).join(', ');return q?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q):''};
const MC=()=>window.MasterCats;
const tel=p=>String(p||'').replace(/\s/g,'');

const NAV={shop:'',q:'',cat:'',sub:'',shelf:'',all:false,sort:'default',info:false,ful:''};

function resetNav(id){
  if(NAV.shop===id)return;
  NAV.shop=id;NAV.q='';NAV.cat='';NAV.sub='';NAV.shelf='';NAV.all=false;NAV.sort='default';NAV.info=false;
  try{NAV.ful=sessionStorage.nb_shop_ful||''}catch(_){NAV.ful=''}
}
function listings(){return (A.viewL||[]).map(l=>{if(MC())MasterCats.applyToListing(l);return l})}
function imgOf(l){return l.image||(l.images&&l.images[0])||'icon-192.png'}
function priceOf(l){return +(l.retail_price||l.price||0)}
function inStock(l){return l.stock==null||+l.stock>0}
function restricted(l){return !!(l.age_restricted||(MC()&&MasterCats.listingRestricted(l)))}
function catSlug(l){return (MC()?MasterCats.resolve(l).cat:slug(l.category||'other'))}
function subSlug(l){return (MC()?MasterCats.resolve(l).sub:(l.subcategory_slug||'miscellaneous'))}
function catLabel(slug){return MC()?MasterCats.catName(slug):(slug||'Other')}
function subLabel(cat,sub){return MC()?MasterCats.subName(cat,sub)||sub:sub}

function searched(){
  const q=NAV.q.trim().toLowerCase();
  const all=listings();
  if(!q)return all;
  return all.filter(l=>(l.name+' '+l.sku+' '+(l.category||'')+' '+catLabel(catSlug(l))+' '+subLabel(catSlug(l),subSlug(l))).toLowerCase().includes(q));
}
function shelvesOf(s){return (window.SHOP_SHELVES&&s&&window.SHOP_SHELVES[s.id])||[]}
function dealsOf(){return listings().filter(l=>+l.compare_at_price>priceOf(l))}

function catGroups(){
  const m=new Map();
  searched().forEach(l=>{const c=catSlug(l);if(!m.has(c))m.set(c,[]);m.get(c).push(l)});
  const order=MC()?MasterCats.TREE.map(c=>c.slug):[];
  return [...m.entries()].sort((a,b)=>{
    const ia=order.indexOf(a[0]),ib=order.indexOf(b[0]);
    if(ia>=0||ib>=0)return (ia<0?99:ia)-(ib<0?99:ib);
    return catLabel(a[0]).localeCompare(catLabel(b[0]),'en-GB');
  });
}
function subGroups(cat){
  const m=new Map();
  searched().filter(l=>catSlug(l)===cat).forEach(l=>{const s=subSlug(l);if(!m.has(s))m.set(s,[]);m.get(s).push(l)});
  return [...m.entries()].sort((a,b)=>subLabel(cat,a[0]).localeCompare(subLabel(cat,b[0]),'en-GB'));
}
function gridItems(){
  let L=searched();
  if(NAV.shelf)L=L.filter(l=>String(l.shelf_id||'')===String(NAV.shelf));
  else if(!NAV.all&&!NAV.q){
    if(NAV.cat)L=L.filter(l=>catSlug(l)===NAV.cat);
    if(NAV.sub)L=L.filter(l=>subSlug(l)===NAV.sub);
  }
  const stock=L.filter(inStock),oos=L.filter(l=>!inStock(l));
  const by=NAV.sort==='price'?(a,b)=>priceOf(a)-priceOf(b):NAV.sort==='price_desc'?(a,b)=>priceOf(b)-priceOf(a):(a,b)=>String(a.name).localeCompare(b.name,'en-GB');
  return stock.sort(by).concat(oos.sort(by));
}

function hoursLine(s){
  const hs=window.ShopHours?ShopHours.status(s.opening_hours):null;
  if(!hs||hs.unknown)return '';
  if(hs.open)return hs.closesAt?('Open · closes '+hs.closesAt):'Open';
  return hs.label||'Closed';
}
function thumbs(items){
  return items.filter(l=>imgOf(l)&&imgOf(l)!=='icon-192.png').slice(0,2)
    .map(l=>`<img src="${esc(imgOf(l))}" alt="" loading="lazy" data-fbhide>`).join('');
}

function addCtl(l,s){
  if(!inStock(l))return `<button type="button" class="sp-add" disabled>Out of Stock</button>`;
  const q=(typeof basketLine==='function'?basketLine(l.id,l.sku):null)?.qty||0;
  if(q>0)return `<div class="step" data-sku="${esc(l.sku)}" data-lid="${esc(l.id)}" role="group" aria-label="Quantity in basket"><button type="button" class="step-minus" data-step="-1" aria-label="Remove one">−</button><span class="step-q">${q}</span><button type="button" class="step-plus" data-step="1" aria-label="Add one">+</button></div>`;
  return `<button type="button" class="add sp-add" data-sku="${esc(l.sku)}" data-lid="${esc(l.id)}">+ Add</button>`;
}
function productCard(l,s){
  return `<article class="sp-pc${inStock(l)?'':' is-oos'}" data-psku="${esc(l.sku)}" data-lid="${esc(l.id)}">
    <div class="sp-ph">${restricted(l)?'<span class="sp-18">18+</span>':''}<img src="${esc(imgOf(l))}" alt="${esc(l.name)}" loading="lazy" data-fb></div>
    <h3>${esc(l.name)}</h3>
    <div class="sp-pf"><b>${gbp(priceOf(l))}</b>${addCtl(l,s)}</div>
  </article>`;
}

function crumbHTML(s){
  if(!NAV.cat&&!NAV.sub&&!NAV.all&&!NAV.shelf&&!NAV.q)return '';
  const bits=[`<button type="button" data-spnav="cats">← All categories</button>`];
  if(NAV.shelf){const sh=shelvesOf(s).find(x=>String(x.id)===String(NAV.shelf));bits.push(`<span>/</span><b>${esc(sh?sh.name:'Shelf')}</b>`)}
  else if(NAV.all)bits.push(`<span>/</span><b>All products</b>`);
  else if(NAV.q)bits.push(`<span>/</span><b>Search</b>`);
  else{
    if(NAV.cat)bits.push(`<span>/</span>${NAV.sub?`<button type="button" data-spnav="cat" data-cat="${esc(NAV.cat)}">${esc(catLabel(NAV.cat))}</button>`:`<b>${esc(catLabel(NAV.cat))}</b>`}`);
    if(NAV.sub)bits.push(`<span>/</span><b>${esc(subLabel(NAV.cat,NAV.sub))}</b>`);
  }
  return `<nav class="sp-crumb" aria-label="Shop breadcrumb">${bits.join('')}</nav>`;
}

function shelvesRow(s){
  const shelves=shelvesOf(s),deals=dealsOf();
  if(!shelves.length&&!deals.length)return '';
  const cards=[];
  shelves.forEach(sh=>{
    const n=listings().filter(l=>String(l.shelf_id||'')===String(sh.id)).length;
    if(n)cards.push(`<button type="button" class="sp-shelf" data-spnav="shelf" data-shelf="${esc(sh.id)}"><span>${esc(sh.name)}</span><em>${n}</em><i>→</i></button>`);
  });
  if(deals.length)cards.push(`<button type="button" class="sp-shelf" data-spnav="all"><span>Deals</span><em>${deals.length}</em><i>→</i></button>`);
  return cards.length?`<div class="sp-shelves">${cards.join('')}</div>`:'';
}

function catsHTML(){
  const g=catGroups();
  if(!listings().length)return `<div class="sp-empty"><b>This shop has no products listed yet</b></div>`;
  if(!g.length)return `<div class="sp-empty"><b>No products match “${esc(NAV.q)}”</b></div>`;
  return `<div class="sp-allrow"><button type="button" class="sp-all" data-spnav="all">All products</button></div>
    <div class="sp-cats">${g.map(([c,items])=>`<button type="button" class="sp-cat" data-spnav="cat" data-cat="${esc(c)}">
      <span class="sp-thumbs">${thumbs(items)||'<i></i>'}</span>
      <span class="sp-catcopy"><strong>${esc(catLabel(c))}</strong>
      <small>${items.length} item${items.length===1?'':'s'}</small></span>
      <i class="sp-go">→</i>
    </button>`).join('')}</div>`;
}
function subsHTML(){
  const g=subGroups(NAV.cat);
  if(g.length<=1){NAV.sub=g[0]?g[0][0]:'';return gridHTML()}
  return `<div class="sp-subs">${g.map(([sub,items])=>`<button type="button" class="sp-sub" data-spnav="sub" data-sub="${esc(sub)}">
      <span class="sp-thumbs">${thumbs(items)||'<i></i>'}</span>
      <strong>${esc(subLabel(NAV.cat,sub))}</strong>
      <small>${items.length}</small><i>→</i>
    </button>`).join('')}</div>`;
}
function gridHTML(){
  const L=gridItems();
  const pills=NAV.cat&&!NAV.all&&!NAV.shelf?subGroups(NAV.cat):[];
  return `${pills.length>1?`<div class="sp-pills">${pills.map(([sub,items])=>`<button type="button" class="sp-pill${NAV.sub===sub?' on':''}" data-spnav="sub" data-sub="${esc(sub)}">${esc(subLabel(NAV.cat,sub))} <em>${items.length}</em></button>`).join('')}</div>`:''}
    <div class="sp-gridh"><span>${L.length} product${L.length===1?'':'s'}</span>
      <label>Sort <select data-spsort>
        <option value="default"${NAV.sort==='default'?' selected':''}>Default</option>
        <option value="price"${NAV.sort==='price'?' selected':''}>Price: Low to High</option>
        <option value="price_desc"${NAV.sort==='price_desc'?' selected':''}>Price: High to Low</option>
      </select></label></div>
    ${L.length?`<div class="sp-grid">${L.map(l=>productCard(l,A.view)).join('')}</div>`:`<div class="sp-empty"><b>No products here yet</b></div>`}`;
}

function mainHTML(s){
  if(NAV.q||NAV.all||NAV.shelf||NAV.sub)return crumbHTML(s)+gridHTML();
  if(NAV.cat)return crumbHTML(s)+subsHTML();
  return shelvesRow(s)+catsHTML();
}

function infoPop(s){
  if(!NAV.info)return '';
  const d=s.delivery_options||{},rows=window.ShopHours&&s.opening_hours?ShopHours.weekRows(ShopHours.parse(s.opening_hours).w,null):[];
  return `<div class="sp-pop" role="dialog" aria-label="Store info">
    <button type="button" class="sp-popx" data-spinfo aria-label="Close">×</button>
    <b>${esc(s.name)}</b>
    <p>${esc([s.address,s.postcode].filter(Boolean).join(', ')||'Address on request')}</p>
    ${s.phone?`<p><a href="tel:${esc(tel(s.phone))}">${esc(s.phone)}</a></p>`:''}
    <p>${d.collect!==false?'Click & collect':''}${d.collect!==false&&d.delivery?' · ':''}${d.delivery?`Delivery${d.delivery_fee!=null?' · '+gbp(d.delivery_fee):''}`:''}</p>
    ${rows.length?`<div class="sp-hrs">${rows.map(r=>`<div><span>${esc(r.label)}</span><b>${esc(r.hours)}</b></div>`).join('')}</div>`:''}
    ${mapsURL(s)?`<a class="sp-map" href="${esc(mapsURL(s))}" target="_blank" rel="noopener">Open in Maps</a>`:''}
  </div>`;
}

function orderCard(s){
  const d=s.delivery_options||{};
  const items=(S.basket||[]).filter(b=>String(b.shop_id)===String(s.id));
  const sub=items.reduce((a,b)=>a+(+b.price||0)*b.qty,0);
  const fee=d.delivery?+(d.delivery_fee||0):0;
  const free=d.free_delivery_over!=null&&+d.free_delivery_over>0?+d.free_delivery_over:null;
  const ful=NAV.ful||(d.delivery&&d.collect===false?'delivery':'collect');
  const ready=window.P25&&typeof P25.readyBy==='function'?P25.readyBy(s):'';
  const win=d.delivery_start&&d.delivery_end?`${d.delivery_start}–${d.delivery_end}`:(ready||'');
  const pct=free?Math.min(100,Math.round(sub/free*100)):0;
  return `<aside class="sp-order" aria-label="Your order">
    <div class="sp-oh"><span class="sp-ologo">${s.logo_url?`<img src="${esc(s.logo_url)}" alt="">`:esc((s.name||'?')[0])}</span>
      <div><b>${esc(s.name)}</b><small>${esc([s.address,s.postcode].filter(Boolean).join(', '))}</small></div></div>
    <div class="sp-ful" role="group" aria-label="Delivery or collection">
      ${d.collect!==false?`<button type="button" class="${ful!=='delivery'?'on':''}" data-spful="collect">Click &amp; Collect</button>`:''}
      ${d.delivery?`<button type="button" class="${ful==='delivery'?'on':''}" data-spful="delivery">Delivery</button>`:''}
    </div>
    <p class="sp-ready">${ful==='delivery'?(win?'Delivery '+esc(win):'Local delivery'):(ready?esc(ready):'Ready for collection')}</p>
    ${ful==='delivery'?`<p class="sp-fee">${fee?gbp(fee)+' delivery':'Free delivery'}${free?` · free over ${gbp(free)}`:''}</p>`:''}
    ${ful==='delivery'&&free?`<div class="sp-bar" aria-hidden="true"><i style="width:${pct}%"></i></div><small class="sp-barl">${sub>=free?'Free delivery unlocked':gbp(free-sub)+' more for free delivery'}</small>`:''}
    ${items.length?`<ul class="sp-lines">${items.map(b=>`<li><span>${esc(b.name)}</span>
        <div class="step" data-sku="${esc(b.sku)}" data-lid="${esc(b.listing_id||'')}"><button type="button" data-step="-1">−</button><span class="step-q">${b.qty}</span><button type="button" data-step="1">+</button></div>
        <b>${gbp(b.price*b.qty)}</b></li>`).join('')}</ul>
      <div class="sp-sub"><span>Subtotal</span><b>${gbp(sub)}</b></div>
      <button type="button" class="sp-check" data-t="checkout">Checkout</button>`
    :`<p class="sp-emptyb">Your basket is empty — add items to get started</p>`}
  </aside>`;
}
function mobileBar(s){
  const items=(S.basket||[]).filter(b=>String(b.shop_id)===String(s.id));
  if(!items.length)return '';
  const n=items.reduce((a,b)=>a+b.qty,0),tot=items.reduce((a,b)=>a+(+b.price||0)*b.qty,0);
  return `<div class="sp-mbar"><div><b>${n} item${n===1?'':'s'}</b><span>${gbp(tot)}</span></div><button type="button" data-t="checkout">Checkout</button></div>`;
}

function mobileTitle(s){
  if(NAV.sub)return subLabel(NAV.cat,NAV.sub);
  if(NAV.cat)return catLabel(NAV.cat);
  if(NAV.all)return 'All products';
  if(NAV.shelf){const sh=shelvesOf(s).find(x=>String(x.id)===String(NAV.shelf));return sh?sh.name:'Shelf'}
  if(NAV.q)return 'Search';
  return s.name;
}
function storeHTML(s){
  const hs=hoursLine(s);
  const drilled=!!(NAV.cat||NAV.sub||NAV.all||NAV.shelf||NAV.q);
  return `<div class="sp">
    <div class="sp-mhead">
      <button type="button" class="sp-mback" data-spback aria-label="Back">←</button>
      <b>${esc(mobileTitle(s))}</b>
      <button type="button" class="sp-mico" data-spinfo aria-label="Store info">i</button>
    </div>
    <div class="sp-top${drilled?' is-drilled':''}">
      <a class="sp-back" href="/shops" data-go="/shops">← Back to shops</a>
      <div class="sp-id"><h1>${esc(s.name)}</h1>${hs?`<span class="sp-hs">${esc(hs)}</span>`:''}</div>
      <form class="sp-search" data-spsearch>
        <input id="sp_q" type="search" placeholder="Search in ${esc(s.name)}..." value="${esc(NAV.q)}" autocomplete="off" aria-label="Search in ${esc(s.name)}">
      </form>
      <button type="button" class="sp-info" data-spinfo>Store info</button>
      ${infoPop(s)}
    </div>
    <div class="sp-layout">
      <div class="sp-main" id="sp-main">${mainHTML(s)}</div>
      ${orderCard(s)}
    </div>
    ${mobileBar(s)}
  </div>`;
}

function paint(){
  const s=A.view;if(!s||!document.querySelector('.sp'))return;
  const main=document.getElementById('sp-main');if(main)main.innerHTML=mainHTML(s);
  const mh=document.querySelector('.sp-mhead b');if(mh)mh.textContent=mobileTitle(s);
  const top=document.querySelector('.sp-top');if(top)top.classList.toggle('is-drilled',!!(NAV.cat||NAV.sub||NAV.all||NAV.shelf||NAV.q));
  const old=document.querySelector('.sp-order');if(old)old.outerHTML=orderCard(s);
  const bar=document.querySelector('.sp-mbar');const html=mobileBar(s);
  if(!html){if(bar)bar.remove()}else if(bar)bar.outerHTML=html;else document.querySelector('.sp')?.insertAdjacentHTML('beforeend',html);
  const pop=document.querySelector('.sp-pop');if(NAV.info&&!pop)document.querySelector('.sp-top')?.insertAdjacentHTML('beforeend',infoPop(s));
  if(!NAV.info&&pop)pop.remove();
}
function syncShopBasket(){paint()}

V.shop=function(id){
  if(!A.view||String(A.view.id)!==String(id)){resetNav(id);return orig(id)}
  resetNav(A.view.id);
  let next=storeHTML(A.view);
  if(!/\bclass="(?:sf|foot)"/.test(next)&&typeof foot==='function')next+=foot();
  return next;
};

document.addEventListener('click',e=>{
  if(!document.querySelector('.sp'))return;
  if(e.target.closest('[data-spinfo]')){e.preventDefault();NAV.info=!NAV.info;paint();return}
  if(e.target.closest('[data-spback]')){e.preventDefault();
    if(NAV.sub){NAV.sub='';paint();return}
    if(NAV.cat||NAV.all||NAV.shelf||NAV.q){NAV.cat='';NAV.sub='';NAV.shelf='';NAV.all=false;NAV.q='';const i=document.getElementById('sp_q');if(i)i.value='';paint();return}
    if(typeof route==='function')route('shops');else location.href='/shops';return}
  const nav=e.target.closest('[data-spnav]');
  if(nav){e.preventDefault();
    const k=nav.dataset.spnav;
    if(k==='cats'){NAV.cat='';NAV.sub='';NAV.shelf='';NAV.all=false;NAV.q='';const i=document.getElementById('sp_q');if(i)i.value=''}
    if(k==='cat'){NAV.cat=nav.dataset.cat;NAV.sub='';NAV.shelf='';NAV.all=false}
    if(k==='sub'){NAV.sub=nav.dataset.sub;NAV.all=false}
    if(k==='all'){NAV.all=true;NAV.cat='';NAV.sub='';NAV.shelf=''}
    if(k==='shelf'){NAV.shelf=nav.dataset.shelf;NAV.cat='';NAV.sub='';NAV.all=false}
    paint();window.scrollTo({top:0,behavior:'smooth'});return}
  const ful=e.target.closest('[data-spful]');
  if(ful){e.preventDefault();NAV.ful=ful.dataset.spful;try{sessionStorage.nb_shop_ful=NAV.ful}catch(_){}paint();return}
});
document.addEventListener('submit',e=>{if(!e.target.closest('[data-spsearch]'))return;e.preventDefault();NAV.q=(document.getElementById('sp_q')?.value||'');paint()});
document.addEventListener('input',e=>{if(e.target.id!=='sp_q')return;NAV.q=e.target.value;clearTimeout(V.shop._q);V.shop._q=setTimeout(paint,140)});
document.addEventListener('change',e=>{if(!e.target.matches('[data-spsort]'))return;NAV.sort=e.target.value;paint()});

const st=document.createElement('style');st.id='p32css';st.textContent=`
.sp{color:#0f172a;font-family:'Plus Jakarta Sans',system-ui,sans-serif}
.sp-top{display:flex;flex-wrap:wrap;gap:10px 12px;align-items:center;padding:4px 0 14px;border-bottom:1px solid #E5E7EB;position:relative}
.sp-back{color:#0f766e;text-decoration:none;font-weight:700;font-size:14px}
.sp-id{display:flex;align-items:baseline;gap:8px;min-width:0}
.sp-id h1{margin:0;font-size:20px;letter-spacing:-.02em}
.sp-hs{font-size:13px;color:#64748b;font-weight:600}
.sp-search{flex:1 1 220px}
.sp-search input{width:100%;height:40px;border:1px solid #E5E7EB;border-radius:10px;padding:0 12px;font:inherit;background:#fff}
.sp-info{height:40px;border:1px solid #E5E7EB;background:#fff;border-radius:10px;padding:0 12px;font:700 13px inherit;cursor:pointer;color:#0f172a}
.sp-pop{position:absolute;right:0;top:calc(100% + 6px);z-index:8;width:min(320px,100%);background:#fff;border:1px solid #E5E7EB;border-radius:12px;padding:14px 16px}
.sp-pop b{display:block;margin-bottom:6px}
.sp-pop p{margin:0 0 6px;font-size:14px;color:#334155}
.sp-popx{position:absolute;top:8px;right:10px;border:0;background:none;font-size:20px;cursor:pointer;color:#64748b}
.sp-hrs{display:grid;gap:4px;margin:8px 0;font-size:13px}
.sp-hrs div{display:flex;justify-content:space-between;gap:10px}
.sp-map{color:#0f766e;font-weight:700;font-size:13px;text-decoration:none}
.sp-layout{display:grid;gap:20px;margin-top:16px}
.sp-crumb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 14px;font-size:14px;color:#64748b}
.sp-crumb button{border:0;background:none;color:#0f766e;font:700 14px inherit;cursor:pointer;padding:0}
.sp-shelves{display:flex;gap:10px;overflow-x:auto;margin:0 0 16px;padding-bottom:4px}
.sp-shelf{flex:none;display:flex;align-items:center;gap:8px;border:1px solid #E5E7EB;background:#fff;border-radius:12px;padding:10px 12px;font:inherit;cursor:pointer}
.sp-shelf span{font-weight:700}.sp-shelf em{font-style:normal;color:#64748b;font-size:12px}.sp-shelf i{font-style:normal;color:#0f766e}
.sp-allrow{margin:0 0 12px}
.sp-all{border:1px solid #E5E7EB;background:#fff;border-radius:999px;padding:6px 12px;font:700 13px inherit;cursor:pointer;color:#0f766e}
.sp-cats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.sp-cat,.sp-sub{display:flex;flex-direction:column;align-items:flex-start;gap:6px;text-align:left;border:1px solid #E5E7EB;background:#fff;border-radius:12px;padding:12px;cursor:pointer;font:inherit;color:inherit}
.sp-cat:hover,.sp-sub:hover,.sp-shelf:hover,.sp-pc:hover{border-color:#cbd5e1}
.sp-thumbs{display:flex;gap:6px;height:64px;align-items:center}
.sp-thumbs img{width:56px;height:56px;object-fit:contain}
.sp-thumbs i{width:56px;height:56px;border-radius:8px;background:#f8fafc;border:1px solid #E5E7EB}
.sp-cat strong,.sp-sub strong{font-size:14px}
.sp-cat small,.sp-sub small{color:#64748b;font-size:12px}
.sp-subs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.sp-sub{flex-direction:row;align-items:center;width:100%}
.sp-sub .sp-thumbs{height:48px}.sp-sub .sp-thumbs img,.sp-sub .sp-thumbs i{width:44px;height:44px}
.sp-sub i{margin-left:auto;font-style:normal;color:#0f766e}
.sp-pills{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
.sp-pill{border:1px solid #E5E7EB;background:#fff;border-radius:999px;padding:6px 10px;font:600 13px inherit;cursor:pointer}
.sp-pill.on{border-color:#0f766e;color:#0f766e}
.sp-pill em{font-style:normal;color:#64748b}
.sp-gridh{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 0 12px;font-size:13px;color:#64748b}
.sp-gridh select{margin-left:6px;border:1px solid #E5E7EB;border-radius:8px;padding:6px 8px;font:inherit;background:#fff}
.sp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.sp-pc{border:1px solid #E5E7EB;background:#fff;border-radius:12px;padding:10px;display:flex;flex-direction:column;min-width:0}
.sp-pc.is-oos{opacity:.72}
.sp-ph{position:relative;aspect-ratio:1;display:grid;place-items:center;background:#fff}
.sp-ph img{max-width:100%;max-height:100%;object-fit:contain}
.sp-18{position:absolute;top:0;left:0;background:#7f1d1d;color:#fff;border-radius:999px;font:800 11px/1 inherit;padding:4px 7px}
.sp-pc h3{margin:8px 0;font-size:13px;line-height:1.35;font-weight:600;min-height:2.7em}
.sp-pf{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:auto}
.sp-pf b{font-size:15px}
.sp .add.sp-add,.sp-add{width:auto;height:32px;min-width:64px;border:1px solid #0f766e;background:#fff;color:#0f766e;border-radius:8px;padding:0 10px;font:700 12px inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:none}
.sp-add:disabled{border-color:#E5E7EB;color:#94a3b8;cursor:default;min-width:0}
.sp-order{display:none}
.sp-empty,.sp-emptyb{color:#64748b;font-size:14px}
.sp-mhead{display:none}
.sp-mbar{position:fixed;left:12px;right:12px;bottom:calc(78px + env(safe-area-inset-bottom,0px));z-index:32;display:flex;align-items:center;justify-content:space-between;gap:12px;background:#fff;border:1px solid #E5E7EB;border-radius:12px;padding:10px 12px}
.sp-mbar button,.sp-check{border:0;background:#0f766e;color:#fff;border-radius:10px;padding:10px 14px;font:700 14px inherit;cursor:pointer}
body:has(.sp){padding-bottom:168px}
@media(max-width:640px){
  .sp-mhead{display:grid;grid-template-columns:40px 1fr 40px;align-items:center;gap:8px;padding:4px 0 12px}
  .sp-mhead b{text-align:center;font-size:16px;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sp-mback,.sp-mico{width:40px;height:40px;border:1px solid #E5E7EB;background:#fff;border-radius:10px;font:700 16px inherit;color:#0f172a;cursor:pointer}
  .sp-top{display:none}
  .sp-top.is-drilled .sp-search{display:block}
  .sp-crumb{display:none}
  .sp-cats{grid-template-columns:1fr;gap:8px}
  .sp-cat{flex-direction:row;align-items:center;width:100%}
  .sp-catcopy{display:flex;flex-direction:column;gap:2px;min-width:0}
  .sp-go{margin-left:auto;font-style:normal;color:#0f766e}
  .sp-cat .sp-thumbs{height:48px}
  .sp-cat .sp-thumbs img,.sp-cat .sp-thumbs i{width:44px;height:44px}
  .sp-subs{grid-template-columns:1fr;gap:8px}
  .sp-sub{width:100%}
  .sp-grid{grid-template-columns:1fr;gap:8px}
  .sp-pc{flex-direction:row;align-items:center;gap:12px;padding:10px}
  .sp-ph{width:68px;height:68px;flex:none;aspect-ratio:auto}
  .sp-pc h3{margin:0 0 8px;min-height:0;flex:1}
  .sp-pc{display:grid;grid-template-columns:68px 1fr;grid-template-rows:auto auto}
  .sp-ph{grid-row:1/3}
  .sp-pf{grid-column:2}
}
@media(min-width:900px){
  .sp-layout{grid-template-columns:minmax(0,72%) minmax(240px,28%);align-items:start}
  .sp-cats{grid-template-columns:repeat(3,minmax(0,1fr))}
  .sp-subs{grid-template-columns:repeat(2,minmax(0,1fr))}
  .sp-grid{grid-template-columns:repeat(4,minmax(0,1fr))}
  .sp-order{display:block;position:sticky;top:88px;border:1px solid #E5E7EB;background:#fff;border-radius:12px;padding:14px}
  .sp-oh{display:flex;gap:10px;align-items:center;margin-bottom:10px}
  .sp-ologo{width:40px;height:40px;border-radius:10px;border:1px solid #E5E7EB;display:grid;place-items:center;overflow:hidden;font-weight:800;color:#0f766e}
  .sp-ologo img{width:100%;height:100%;object-fit:cover}
  .sp-oh small{display:block;color:#64748b;font-size:12px}
  .sp-ful{display:flex;gap:6px;margin:0 0 8px}
  .sp-ful button{flex:1;border:1px solid #E5E7EB;background:#fff;border-radius:8px;padding:7px 8px;font:700 12px inherit;cursor:pointer}
  .sp-ful button.on{border-color:#0f766e;color:#0f766e}
  .sp-ready,.sp-fee{margin:0 0 6px;font-size:13px;color:#475569}
  .sp-bar{height:6px;background:#f1f5f9;border-radius:999px;overflow:hidden}
  .sp-bar i{display:block;height:100%;background:#0f766e}
  .sp-barl{display:block;margin:4px 0 10px;color:#64748b;font-size:12px}
  .sp-lines{list-style:none;margin:0;padding:0;display:grid;gap:8px}
  .sp-lines li{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center;font-size:13px}
  .sp-sub{display:flex;justify-content:space-between;margin:12px 0;font-size:14px}
  .sp-check{width:100%}
  .sp-mbar{display:none}
  .sp-mhead{display:none}
  body:has(.sp){padding-bottom:0}
  body:has(.sp-mbar){padding-bottom:0}
}
body.sn-mnav{padding-bottom:120px}
body.sn-mnav:has(.sp){padding-bottom:168px}
body.sn-mnav .tabs{left:16px;right:16px;bottom:calc(10px + env(safe-area-inset-bottom,0px));border:1px solid #E5E7EB;border-radius:999px;background:#fff;padding:8px 6px;box-shadow:none}
body.sn-mnav .tabs button{color:#64748b;font-weight:600}
body.sn-mnav .tabs button.on{color:#0f766e}
html.is-welcome body.sn-mnav .tabs,html.is-welcome .tabs{display:none!important}
`;
document.head.appendChild(st);
function basketCount(){return (S.basket||[]).reduce((a,b)=>a+(+b.qty||0),0)}
function defaultTabs(){
  return ['home','search','basket','orders','account'].map(t=>`<button data-t="${t}">${typeof svg==='function'?svg(t):''}${t[0].toUpperCase()+t.slice(1)}${t==='basket'?'<b class="badge hidden" data-bc>0</b>':''}</button>`).join('');
}
function paintMobileNav(){
  const tabs=document.getElementById('tabs');if(!tabs)return;
  const welcome=document.documentElement.classList.contains('is-welcome')||(cur&&cur[0]==='home');
  const onShops=cur&&cur[0]==='shops',onShop=cur&&cur[0]==='shop';
  const use= !welcome && (onShops||onShop) && innerWidth<768;
  document.body.classList.toggle('sn-mnav',use);
  if(!use){if(tabs.dataset.snm==='1'){tabs.innerHTML=defaultTabs();tabs.dataset.snm='0';if(typeof saveB==='function')saveB()}return}
  const n=basketCount();
  const mid=onShop?`<button type="button" data-snmid="cats">${typeof svg==='function'?svg('bag'):''}Categories</button>`:`<button type="button" data-t="search">${typeof svg==='function'?svg('search'):''}Search</button>`;
  tabs.dataset.snm='1';
  tabs.innerHTML=`<button type="button" data-t="shops" class="${onShops?'on':''}">${typeof svg==='function'?svg('store'):''}Stores</button>${mid}<button type="button" data-t="account">${typeof svg==='function'?svg('account'):''}Account</button><button type="button" data-t="basket">${typeof svg==='function'?svg('basket'):''}Basket<b class="badge${n?'':' hidden'}" data-bc>${n}</b></button>`;
}
const _render=render;
render=function(...a){const r=_render.apply(this,a);paintMobileNav();return r};
const _route=route;
route=function(...a){const r=_route.apply(this,a);paintMobileNav();return r};
addEventListener('resize',paintMobileNav);
document.addEventListener('click',e=>{
  const mid=e.target.closest('[data-snmid="cats"]');
  if(!mid)return;
  e.preventDefault();
  NAV.cat='';NAV.sub='';NAV.shelf='';NAV.all=false;NAV.q='';
  if(document.querySelector('.sp'))paint();
  window.scrollTo({top:0,behavior:'smooth'});
});
paintMobileNav();

window.P32={shopURL,shopPath,shopSlug,syncShopBasket,paintMobileNav};
window.syncShopBasket=syncShopBasket;
})();
