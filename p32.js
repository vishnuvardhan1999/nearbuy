/* ShopNip · p32: shop page. Categories → subcategories → products, with a live order card. */
(()=>{
if(typeof V==='undefined'||!V.shop||!window.P2)return;
const A=P2.A,orig=V.shop;
const CFG=window.CFG||window.APP_CONFIG||{};
const SITE=String(CFG.SITE_URL||'https://www.shopnip.co.uk').replace(/\/$/,'');
const slug=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'x';
const shopSlug=s=>{const b=slug(s.name),shops=((typeof S!=='undefined'?S:null)&&S.shops)||[];return shops.filter(x=>slug(x.name)===b).length>1?b+'-'+String(s.id).slice(0,8):b};
const shopPath=s=>'/shop/'+shopSlug(s);
const shopURL=s=>SITE+shopPath(s);
const mapsURL=s=>{const q=[s.address,s.postcode].filter(Boolean).join(', ');return q?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q):''};
const MC=()=>window.MasterCats;
const tel=p=>String(p||'').replace(/\s/g,'');

const NAV={shop:'',q:'',cat:'',sub:'',shelf:'',all:false,sort:'default',info:false,ful:''};

function syncNavFromPath(s){
  if(!s)return;
  const base=shopPath(s);
  const p=location.pathname.replace(/\/+$/,'');
  if(p===base||!p.startsWith(base+'/')){
    NAV.cat='';NAV.sub='';NAV.shelf='';NAV.all=false;return;
  }
  const segs=p.slice(base.length+1).split('/').filter(Boolean).map(decodeURIComponent);
  if(segs[0]==='all'){NAV.all=true;NAV.cat='';NAV.sub='';NAV.shelf='';return}
  if(segs[0]==='shelf'&&segs[1]){NAV.shelf=segs[1];NAV.cat='';NAV.sub='';NAV.all=false;return}
  NAV.cat=segs[0]||'';
  NAV.sub=segs[1]||'';
  NAV.shelf='';
  NAV.all=false;
}
function pushShopPath(s,replace){
  if(!s)return;
  let url=shopPath(s);
  if(NAV.all)url+='/all';
  else if(NAV.shelf)url+='/shelf/'+encodeURIComponent(NAV.shelf);
  else if(NAV.cat){
    url+='/'+encodeURIComponent(NAV.cat);
    if(NAV.sub)url+='/'+encodeURIComponent(NAV.sub);
  }
  if(location.pathname!==url){
    try{history[replace?'replaceState':'pushState']({shopNav:1,cat:NAV.cat,sub:NAV.sub,all:NAV.all,shelf:NAV.shelf},'',url)}catch(_){}
  }
}
function resetNav(id){
  if(NAV.shop===id){if(A.view)syncNavFromPath(A.view);return}
  NAV.shop=id;NAV.q='';NAV.cat='';NAV.sub='';NAV.shelf='';NAV.all=false;NAV.sort='default';NAV.info=false;
  try{NAV.ful=sessionStorage.nb_shop_ful||''}catch(_){NAV.ful=''}
  if(A.view)syncNavFromPath(A.view);
}
const DEMO_CATALOG=[
  // Groceries & Snacks
  {sku:'SB-GR-01',name:'Walkers Ready Salted Crisps (6 Pack)',master_category_slug:'groceries-snacks',subcategory_slug:'crisps-savoury',price:2.25},
  {sku:'SB-GR-02',name:'Cadbury Dairy Milk Bar 110g',master_category_slug:'groceries-snacks',subcategory_slug:'chocolate-sweets',price:1.50},
  {sku:'SB-GR-03',name:"McVitie's Chocolate Digestives 266g",master_category_slug:'groceries-snacks',subcategory_slug:'biscuits-cakes',price:1.85},
  {sku:'SB-GR-04',name:'Warburtons Medium Sliced White Loaf 800g',master_category_slug:'groceries-snacks',subcategory_slug:'bread-bakery',price:1.45},
  // Drinks & Chilled
  {sku:'SB-DR-01',name:'Coca-Cola Original Taste 330ml (Can)',master_category_slug:'drinks-chilled',subcategory_slug:'soft-drinks',price:1.10},
  {sku:'SB-DR-02',name:'Tropicana Smooth Orange Juice 850ml',master_category_slug:'drinks-chilled',subcategory_slug:'water-juices',price:2.95},
  {sku:'SB-DR-03',name:'Red Bull Energy Drink 250ml',master_category_slug:'drinks-chilled',subcategory_slug:'energy-drinks',price:1.65},
  {sku:'SB-DR-04',name:'Fresh Semi-Skimmed Milk 2 Pints',master_category_slug:'drinks-chilled',subcategory_slug:'milk-dairy',price:1.35},
  // Alcohol (18+)
  {sku:'SB-AL-01',name:'Peroni Nastro Azzurro 4 × 330ml',master_category_slug:'alcohol',subcategory_slug:'beer-cider',price:6.50,age_restricted:true},
  {sku:'SB-AL-02',name:'Barefoot Pinot Grigio White Wine 75cl',master_category_slug:'alcohol',subcategory_slug:'wine',price:7.99,age_restricted:true},
  {sku:'SB-AL-03',name:'Smirnoff Red Label Vodka 70cl',master_category_slug:'alcohol',subcategory_slug:'spirits',price:16.99,age_restricted:true},
  // Tobacco & Vapes (18+)
  {sku:'SB-TV-01',name:'Elf Bar 600 Blue Razz Lemonade 20mg',master_category_slug:'tobacco-vapes',subcategory_slug:'vapes-eliquids',price:5.99,age_restricted:true},
  {sku:'SB-TV-02',name:'Rizla Silver King Size Slim Papers',master_category_slug:'tobacco-vapes',subcategory_slug:'cigarettes-rolling',price:1.20,age_restricted:true},
  {sku:'SB-TV-03',name:'BIC Classic Pocket Lighter',master_category_slug:'tobacco-vapes',subcategory_slug:'tobacco-accessories',price:1.75,age_restricted:true},
  // Stationery & Office
  {sku:'SB-ST-01',name:'BIC Cristal Original Ballpoint Pens (10 Pack)',master_category_slug:'stationery-office',subcategory_slug:'pens-writing',price:3.49},
  {sku:'SB-ST-02',name:'Silvine A4 Refill Pad Lined 160 Pages',master_category_slug:'stationery-office',subcategory_slug:'notebooks-paper',price:2.50},
  {sku:'SB-ST-03',name:'C4 Self-Seal White Mailing Envelopes (25 Pack)',master_category_slug:'stationery-office',subcategory_slug:'envelopes-mailing',price:4.25},
  {sku:'SB-ST-04',name:'Brown Parcel Packing Boxes Medium (5 Pack)',master_category_slug:'stationery-office',subcategory_slug:'packaging-boxes',price:6.99},
  // Cards, Gifts & Party
  {sku:'SB-CG-01',name:'Luxury Foil Happy Birthday Greeting Card',master_category_slug:'cards-gifts-party',subcategory_slug:'greeting-cards',price:2.49},
  {sku:'SB-CG-02',name:'Metallic Gift Bag & Tissue Paper Set',master_category_slug:'cards-gifts-party',subcategory_slug:'gift-bags-wrap',price:2.99},
  {sku:'SB-CG-03',name:'Assorted Pastel Party Balloons (20 Pack)',master_category_slug:'cards-gifts-party',subcategory_slug:'balloons-party',price:3.25},
  // Household & Cleaning
  {sku:'SB-HC-01',name:'Dettol Antibacterial Surface Cleanser 500ml',master_category_slug:'household-cleaning',subcategory_slug:'cleaning-supplies',price:2.75},
  {sku:'SB-HC-02',name:'Persil 3-in-1 Bio Washing Capsules (15 Pack)',master_category_slug:'household-cleaning',subcategory_slug:'laundry',price:4.99},
  {sku:'SB-HC-03',name:'Heavy Duty Black Bin Bags (20 Roll)',master_category_slug:'household-cleaning',subcategory_slug:'bin-bags-foil',price:2.40},
  // Health & Beauty
  {sku:'SB-HB-01',name:'Colgate Total Original Toothpaste 75ml',master_category_slug:'health-beauty',subcategory_slug:'toiletries',price:2.50},
  {sku:'SB-HB-02',name:'Nurofen Express 200mg Caplets (16 Pack)',master_category_slug:'health-beauty',subcategory_slug:'first-aid-medicine',price:3.99},
  {sku:'SB-HB-03',name:'Dove Original Moisturising Cream Bar (2 Pack)',master_category_slug:'health-beauty',subcategory_slug:'personal-care',price:2.20},
  // Hardware & DIY
  {sku:'SB-HD-01',name:'Duracell Plus AA Alkaline Batteries (4 Pack)',master_category_slug:'hardware-diy',subcategory_slug:'batteries-bulbs',price:4.50},
  {sku:'SB-HD-02',name:'Heavy Duty Silver Duct Tape 50mm × 25m',master_category_slug:'hardware-diy',subcategory_slug:'tape-adhesives',price:4.99},
  {sku:'SB-HD-03',name:'Warm White B22 LED Lightbulb 9W',master_category_slug:'hardware-diy',subcategory_slug:'batteries-bulbs',price:3.25},
  // Pet & Baby
  {sku:'SB-PB-01',name:'Whiskas Poultry Selection Cat Food (12 Pouches)',master_category_slug:'pet-baby',subcategory_slug:'dog-cat-food',price:5.25},
  {sku:'SB-PB-02',name:'Pampers Baby-Dry Nappies Size 4 (24 Pack)',master_category_slug:'pet-baby',subcategory_slug:'nappies-wipes',price:6.50},
  {sku:'SB-PB-03',name:'WaterWipes Sensitive Baby Wipes (60 Pack)',master_category_slug:'pet-baby',subcategory_slug:'nappies-wipes',price:2.99},
  // Other Essentials
  {sku:'SB-OT-01',name:'Daily Newspaper & TV Guide Bundle',master_category_slug:'other',subcategory_slug:'news-magazines',price:2.30},
  {sku:'SB-OT-02',name:'USB-C Fast Charging Cable 1m',master_category_slug:'other',subcategory_slug:'topups-accessories',price:5.99},
  {sku:'SB-OT-03',name:'Compact Windproof Folding Umbrella',master_category_slug:'other',subcategory_slug:'miscellaneous',price:7.50}
];
function demoListingsFor(s){
  const sid=s&&s.id||'demo';
  const rows=DEMO_CATALOG.map((p,i)=>({
    id:'demo-'+sid+'-'+i,
    listing_id:'demo-'+sid+'-'+i,
    shop_id:sid,
    sku:p.sku,
    name:p.name,
    category:catLabel(p.master_category_slug),
    master_category_slug:p.master_category_slug,
    subcategory_slug:p.subcategory_slug,
    price:p.price,
    retail_price:p.price,
    stock:25,
    age_restricted:!!p.age_restricted,
    image:'/img/cats/'+p.master_category_slug+'.webp',
    images:['/img/cats/'+p.master_category_slug+'.webp']
  }));
  // Make sure basket lookup (S.products) can find these demo products when "+ Add" is clicked
  if((typeof S!=='undefined'?S:null)){
    if(!Array.isArray(S.L))S.L=[];
    const seenL=new Set(S.L.map(x=>String(x.id)));
    rows.forEach(r=>{if(!seenL.has(String(r.id)))S.L.push(r)});
    if(Array.isArray(S.products)){
      const seen=new Set(S.products.map(x=>x.sku));
      rows.forEach(r=>{if(!seen.has(r.sku))S.products.push(r)});
    }
  }
  return rows;
}
const SUMAN_EXCLUDE=new Set(['groceries-snacks','drinks-chilled','alcohol','tobacco-vapes','pet-baby']);
let SUMAN_CACHE=null,SUMAN_LOADING=false,SUMAN_RAW=null;
function ensureSumanRaw(){
  if(SUMAN_RAW||SUMAN_LOADING)return;
  SUMAN_LOADING=true;
  fetch('/products.json').then(r=>r.json()).then(j=>{
    SUMAN_RAW=Array.isArray(j)?j:(j&&Array.isArray(j.products)?j.products:[]);
    SUMAN_CACHE=null;
    SUMAN_LOADING=false;
    if(document.querySelector('.sp'))paint();
  }).catch(()=>{SUMAN_LOADING=false});
}
function sumanRealListings(s){
  if(SUMAN_CACHE&&SUMAN_CACHE.sid===s.id&&SUMAN_CACHE.rows.length)return SUMAN_CACHE.rows;
  const src=(SUMAN_RAW&&SUMAN_RAW.length)?SUMAN_RAW:(((typeof S!=='undefined'?S:null)&&Array.isArray(S.products)&&S.products.length)?S.products:[]);
  if(!src.length){ensureSumanRaw();return []}
  const sid=s.id;
  const rows=[];
  for(let i=0;i<src.length;i++){
    const p=src[i];
    const img=(p.images&&p.images[0])||p.image||'';
    if(!img||img==='icon-192.png')continue;
    const cat=catSlug(p);
    if(SUMAN_EXCLUDE.has(cat))continue;
    const pr=+(p.retail_price||p.price||p.trade_price||p.rrp||2.49);
    rows.push({
      id:'sb-'+p.sku,
      listing_id:'sb-'+p.sku,
      shop_id:sid,
      sku:p.sku,
      name:p.name,
      brand:p.brand||'',
      category:p.category||catLabel(cat),
      master_category_slug:cat,
      subcategory_slug:subSlug(p),
      price:pr,
      retail_price:pr,
      stock:p.stock!=null?p.stock:25,
      image:img,
      images:p.images&&p.images.length?p.images:[img]
    });
  }
  if((typeof S!=='undefined'?S:null)){
    if(!Array.isArray(S.L))S.L=[];
    const seen=new Set(S.L.map(x=>String(x.id)));
    rows.forEach(r=>{if(!seen.has(String(r.id)))S.L.push(r)});
  }
  SUMAN_CACHE={sid,rows};
  return rows;
}
function listings(){
  const s=A.view;
  if(!s)return [];
  let rows=(s.listings&&s.listings.length)?s.listings:(((typeof S!=='undefined'?S:null)&&Array.isArray(S.L))?S.L.filter(l=>String(l.shop_id)===String(s.id)):[]);
  rows=rows.filter(l=>l.active!==false);
  if(/suman/i.test(s.name||'')){
    rows=rows.filter(l=>!SUMAN_EXCLUDE.has(catSlug(l)));
    if(!rows.length)rows=sumanRealListings(s);
  }
  return rows;
}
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
  searched().filter(l=>catSlug(l)===cat).forEach(l=>{const sub=subSlug(l);if(!m.has(sub))m.set(sub,[]);m.get(sub).push(l)});
  return [...m.entries()].sort((a,b)=>b[1].length-a[1].length);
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

function spLine(lid,sku){
  const B=(typeof S!=='undefined'&&Array.isArray(S.basket))?S.basket:[];
  return B.find(x=>(lid&&String(x.listing_id)===String(lid))||(sku&&String(x.sku)===String(sku)))||null;
}
function addCtl(l,s){
  if(!inStock(l))return `<button type="button" class="sp-add" disabled>Out of Stock</button>`;
  const q=spLine(l.id,l.sku)?.qty||0;
  if(q>0)return `<div class="sp-step" data-sku="${esc(l.sku)}" data-lid="${esc(l.id)}" role="group" aria-label="Quantity in basket"><button type="button" data-spstep="-1" aria-label="Remove one">−</button><span class="sp-sq">${q}</span><button type="button" data-spstep="1" aria-label="Add one">+</button></div>`;
  return `<button type="button" class="sp-add" data-spadd="1" data-sku="${esc(l.sku)}" data-lid="${esc(l.id)}">+ Add</button>`;
}
function productCard(l,s){
  return `<article class="sp-pc${inStock(l)?'':' is-oos'}" data-psku="${esc(l.sku)}" data-lid="${esc(l.id)}">
    <div class="sp-ph">${restricted(l)?'<span class="sp-18">18+</span>':''}<img src="${esc(imgOf(l))}" alt="${esc(l.name)}" loading="lazy" decoding="async" data-fb></div>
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

function catImg(c,items){
  const pic=(items||[]).map(imgOf).find(u=>u&&u!=='icon-192.png');
  const src=pic||('/img/cats/'+c+'.webp');
  return `<img class="sp-cimg" src="${esc(src)}" alt="${esc(catLabel(c))}" loading="lazy" decoding="async">`;
}
function catsHTML(){
  const g=catGroups();
  if(!g.length)return `<div class="sp-empty"><b>${SUMAN_LOADING?"Loading Suman Bros catalogue…":(NAV.q?"No products match “"+esc(NAV.q)+"”":"No products yet")}</b></div>`;
  return `<div class="sp-allrow"><button type="button" class="sp-all" data-spnav="all">All products</button></div>
    <div class="sp-cats">${g.map(([c,items])=>{
      const raw=catLabel(c);
      const is18=/\(18\+\)/.test(raw);
      const title=raw.replace(/\s*\(18\+\)/,'');
      const subCount=(window.MasterCats&&MasterCats.catBySlug(c)?.subs||[]).length;
      const meta=items.length?`${items.length} item${items.length===1?'':'s'}`:`${subCount} aisle${subCount===1?'':'s'}`;
      return `<button type="button" class="sp-cat" data-spnav="cat" data-cat="${esc(c)}">
        <span class="sp-thumbs">${catImg(c,items)}${is18?'<em class="sp-c18">18+</em>':''}</span>
        <span class="sp-catcopy"><strong>${esc(title)}</strong><small>${meta}</small></span>
        <i class="sp-go" aria-hidden="true">›</i>
      </button>`;
    }).join('')}</div>`;
}
function subsHTML(){
  const g=subGroups(NAV.cat);
  if(g.length<=1){NAV.sub=g[0]?g[0][0]:'';return gridHTML()}
  return `<div class="sp-subs">${g.map(([sub,items])=>`<button type="button" class="sp-sub" data-spnav="sub" data-sub="${esc(sub)}">
      <span class="sp-thumbs">${catImg(NAV.cat,items)}</span>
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


let BANNER_IDX=0;
function shopBanners(s){
  if(/suman/i.test(s?.name||'')){
    return [
      {
        img:'/img/suman-banner-1.webp',
        kicker:'Suman Bros · Watford',
        title:'Office & Stationery Essentials',
        sub:'A4 copier paper, notebooks, pens & everyday desk supplies ready for same-day pickup.',
        cta:'Shop Stationery',
        cat:'stationery-office'
      },
      {
        img:'/img/suman-banner-2.webp',
        kicker:'Bulk & Trade Packs',
        title:'Mailing, Packaging & Gift Wrap',
        sub:'Padded envelopes, parcel boxes, packing tape and party supplies in stock today.',
        cta:'Browse Packaging',
        cat:'stationery-office',
        subSlug:'packaging-boxes'
      }
    ];
  }
  return [];
}
function heroBannerHTML(s){
  const slides=shopBanners(s);
  if(!slides.length)return '';
  const cur=((BANNER_IDX%slides.length)+slides.length)%slides.length;
  const sl=slides[cur];
  return `<section class="sp-hero" aria-label="Store promotions">
    <div class="sp-hslide" style="background-image:url('${esc(sl.img)}')">
      <div class="sp-hgrad"></div>
      <div class="sp-hcopy">
        <span class="sp-hkick">${esc(sl.kicker)}</span>
        <h2>${esc(sl.title)}</h2>
        <p>${esc(sl.sub)}</p>
        <button type="button" class="sp-hbtn" data-spnav="${sl.subSlug?'sub':'cat'}" data-cat="${esc(sl.cat)}"${sl.subSlug?` data-sub="${esc(sl.subSlug)}"`:''}>${esc(sl.cta)} →</button>
      </div>
    </div>
    ${slides.length>1?`<button type="button" class="sp-harr is-prev" data-spban="-1" aria-label="Previous banner">‹</button>
      <button type="button" class="sp-harr is-next" data-spban="1" aria-label="Next banner">›</button>
      <div class="sp-hdots">${slides.map((_,i)=>`<button type="button" class="${i===cur?'on':''}" data-spbdot="${i}" aria-label="Slide ${i+1}"></button>`).join('')}</div>`:''}
  </section>`;
}
function dealsRowHTML(s){
  if(!/suman/i.test(s?.name||''))return '';
  const deals=[
    {badge:'VALUE',title:'A4 Paper & Office Packs',sub:'Wholesale prices · Same-day pickup',cat:'stationery-office',subSlug:'notebooks-paper',tone:'teal'},
    {badge:'PACKS',title:'Envelopes & Parcel Boxes',sub:'Mailing & post office essentials',cat:'stationery-office',subSlug:'envelopes-mailing',tone:'slate'},
    {badge:'DEALS',title:'Cards, Gifts & Party',sub:'Greeting cards, wrap & balloons',cat:'cards-gifts-party',subSlug:'',tone:'coral'}
  ];
  return `<div class="sp-deals" aria-label="Store deals">${deals.map(d=>`
    <button type="button" class="sp-deal is-${d.tone}" data-spnav="${d.subSlug?'sub':'cat'}" data-cat="${esc(d.cat)}"${d.subSlug?` data-sub="${esc(d.subSlug)}"`:''}>
      <span class="sp-dbadge">${esc(d.badge)}</span>
      <span class="sp-dcopy"><strong>${esc(d.title)}</strong><small>${esc(d.sub)}</small></span>
      <i aria-hidden="true">→</i>
    </button>`).join('')}</div>`;
}
function mainHTML(s){
  if(NAV.q||NAV.all||NAV.shelf||NAV.sub)return crumbHTML(s)+gridHTML();
  if(NAV.cat)return crumbHTML(s)+subsHTML();
  return dealsRowHTML(s)+shelvesRow(s)+catsHTML();
}
function heroSlotHTML(s){
  // Hero banner sits full width above the two-column body, only on the shop root screen
  if(NAV.q||NAV.all||NAV.shelf||NAV.sub||NAV.cat)return '';
  return heroBannerHTML(s);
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
    <div class="sp-oh"><span class="sp-ologo">${(s&&/suman\s*bros/i.test(s.name||'')?'/img/suman-bros-logo.jpg':s.logo_url)?`<img src="${esc(s&&/suman\s*bros/i.test(s.name||'')?'/img/suman-bros-logo.jpg':s.logo_url)}" alt="">`:esc((s.name||'?')[0])}</span>
      <div><b>${esc(s.name)}</b><small>${esc([s.address,s.postcode].filter(Boolean).join(', '))}</small></div></div>
    <div class="sp-ful" role="group" aria-label="Delivery or collection">
      ${d.collect!==false?`<button type="button" class="${ful!=='delivery'?'on':''}" data-spful="collect">Click &amp; Collect</button>`:''}
      ${d.delivery?`<button type="button" class="${ful==='delivery'?'on':''}" data-spful="delivery">Delivery</button>`:''}
    </div>
    <p class="sp-ready">${ful==='delivery'?(win?'Delivery '+esc(win):'Local delivery'):(ready?esc(ready):'Ready for collection')}</p>
    ${ful==='delivery'?`<p class="sp-fee">${fee?gbp(fee)+' delivery':'Free delivery'}${free?` · free over ${gbp(free)}`:''}</p>`:''}
    ${ful==='delivery'&&free?`<div class="sp-bar" aria-hidden="true"><i style="width:${pct}%"></i></div><small class="sp-barl">${sub>=free?'Free delivery unlocked':gbp(free-sub)+' more for free delivery'}</small>`:''}
    ${items.length?`<ul class="sp-lines">${items.map(b=>`<li><span>${esc(b.name)}</span>
        <div class="sp-step" data-sku="${esc(b.sku)}" data-lid="${esc(b.listing_id||'')}"><button type="button" data-spstep="-1">−</button><span class="sp-sq">${b.qty}</span><button type="button" data-spstep="1">+</button></div>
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
    <div class="sp-hero-slot" id="sp-hero-slot">${heroSlotHTML(s)}</div>
    <div class="sp-layout sp-body">
      <div class="sp-main" id="sp-main">${mainHTML(s)}</div>
      ${orderCard(s)}
    </div>
    ${mobileBar(s)}
  </div>`;
}

function paint(){
  const s=A.view;if(!s||!document.querySelector('.sp'))return;
  const main=document.getElementById('sp-main');if(main)main.innerHTML=mainHTML(s);
  const hslot=document.getElementById('sp-hero-slot');if(hslot)hslot.innerHTML=heroSlotHTML(s);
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

window.addEventListener('popstate',()=>{
  if(!document.querySelector('.sp')||!A.view)return;
  const base=shopPath(A.view);
  if(location.pathname===base||location.pathname.startsWith(base+'/')){
    syncNavFromPath(A.view);
    paint();
    window.scrollTo({top:0,behavior:'instant'});
  }
});
document.addEventListener('click',e=>{
  if(!document.querySelector('.sp'))return;
  const bArr=e.target.closest('[data-spban]');if(bArr){e.preventDefault();BANNER_IDX+=+bArr.dataset.spban;paint();return}
  const bDot=e.target.closest('[data-spbdot]');if(bDot){e.preventDefault();BANNER_IDX=+bDot.dataset.spbdot;paint();return}
  if(e.target.closest('[data-spinfo]')){e.preventDefault();NAV.info=!NAV.info;paint();return}
  if(e.target.closest('[data-spback]')){e.preventDefault();
    if(NAV.q){NAV.q='';const i=document.getElementById('sp_q');if(i)i.value='';paint();return}
    if(NAV.sub){NAV.sub='';pushShopPath(A.view);paint();return}
    if(NAV.cat||NAV.all||NAV.shelf){NAV.cat='';NAV.sub='';NAV.shelf='';NAV.all=false;pushShopPath(A.view);paint();return}
    if(typeof route==='function')route('shops');else location.href='/shops';return}
  const nav=e.target.closest('[data-spnav]');
  if(nav){e.preventDefault();
    const k=nav.dataset.spnav;
    if(k==='cats'){NAV.cat='';NAV.sub='';NAV.shelf='';NAV.all=false;NAV.q='';const i=document.getElementById('sp_q');if(i)i.value=''}
    if(k==='cat'){NAV.cat=nav.dataset.cat;NAV.sub='';NAV.shelf='';NAV.all=false}
    if(k==='sub'){if(nav.dataset.cat)NAV.cat=nav.dataset.cat;NAV.sub=nav.dataset.sub;NAV.all=false}
    if(k==='all'){NAV.all=true;NAV.cat='';NAV.sub='';NAV.shelf=''}
    if(k==='shelf'){NAV.shelf=nav.dataset.shelf;NAV.cat='';NAV.sub='';NAV.all=false}
    pushShopPath(A.view);paint();window.scrollTo({top:0,behavior:'smooth'});return}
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
st.textContent+="\n.sp-cats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}\n@media(max-width:900px){.sp-cats{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}}\n@media(max-width:520px){.sp-cats{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}\n.sp-cat{position:relative;display:flex!important;flex-direction:column!important;align-items:stretch!important;text-align:left!important;padding:12px 12px 14px!important;border-radius:16px!important;border:1px solid #e6ebf1!important;background:#fff!important;box-shadow:0 1px 2px rgba(15,23,42,.04)!important;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease!important;overflow:hidden}\n.sp-cat:hover{transform:translateY(-2px);border-color:#0f766e!important;box-shadow:0 10px 24px -8px rgba(15,23,42,.12)!important}\n.sp-cat .sp-thumbs{position:relative;width:100%!important;height:124px!important;border-radius:12px!important;background:linear-gradient(180deg,#ffffff 0%,#f8fafc 100%)!important;border:1px solid #f1f5f9!important;display:flex!important;align-items:center!important;justify-content:center!important;overflow:hidden;margin-bottom:10px!important}\n.sp-cat .sp-thumbs img,.sp-cat .sp-thumbs .sp-cimg{width:100%!important;height:100%!important;max-width:118px!important;max-height:118px!important;object-fit:contain!important;transition:transform .25s ease!important;display:block}\n.sp-cat:hover .sp-thumbs img{transform:scale(1.06)}\n.sp-c18{position:absolute;top:8px;right:8px;font-style:normal;font-size:10.5px;font-weight:700;letter-spacing:.02em;padding:2px 7px;border-radius:999px;background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}\n.sp-cat .sp-catcopy{display:flex!important;flex-direction:column!important;gap:2px!important;padding-right:28px!important}\n.sp-cat .sp-catcopy strong{font-size:14.5px!important;font-weight:700!important;color:#0f172a!important;line-height:1.25!important}\n.sp-cat .sp-catcopy small{font-size:12px!important;color:#64748b!important;font-weight:500!important}\n.sp-cat .sp-go{position:absolute!important;right:12px!important;bottom:14px!important;width:26px!important;height:26px!important;border-radius:999px!important;background:#f1f5f9!important;color:#0f766e!important;display:flex!important;align-items:center!important;justify-content:center!important;font-style:normal!important;font-size:17px!important;font-weight:700!important;line-height:1!important;transition:background .18s ease,color .18s ease,transform .18s ease!important}\n.sp-cat:hover .sp-go{background:#0f766e!important;color:#fff!important;transform:translateX(2px)}\n";
st.textContent+="\n.sp-step{display:inline-flex;align-items:center;gap:6px;border:1px solid #0f766e;border-radius:10px;background:#f0fdfa;padding:2px 4px;height:34px}\n.sp-step button{width:26px;height:26px;border:0;border-radius:7px;background:#fff;color:#0f766e;font:800 16px/1 inherit;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 2px rgba(15,23,42,.06)}\n.sp-step button:hover{background:#0f766e;color:#fff}\n.sp-sq{min-width:18px;text-align:center;font:700 13.5px inherit;color:#0f172a}\n";
st.textContent+="\n.sp-hero{position:relative;border-radius:18px;overflow:hidden;margin:0 0 14px;box-shadow:0 6px 24px -10px rgba(15,23,42,.22);background:#0f4c46}\n.sp-hslide{position:relative;min-height:210px;background-size:cover;background-position:right center;display:flex;align-items:center;padding:26px 52px 32px 32px}\n.sp-hgrad{position:absolute;inset:0;background:linear-gradient(90deg,rgba(9,32,30,.92) 0%,rgba(9,32,30,.72) 48%,rgba(9,32,30,.08) 100%)}\n.sp-hcopy{position:relative;z-index:1;max-width:440px;color:#fff;display:flex;flex-direction:column;align-items:flex-start;gap:8px}\n.sp-hkick{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#99f6e4;background:rgba(255,255,255,.1);padding:3px 9px;border-radius:999px}\n.sp-hcopy h2{margin:0;font-size:23px;font-weight:800;letter-spacing:-.02em;line-height:1.18;color:#fff}\n.sp-hcopy p{margin:0;font-size:13.5px;line-height:1.45;color:rgba(255,255,255,.88)}\n.sp-hbtn{margin-top:4px;border:0;border-radius:10px;background:#fff;color:#0f4c46;padding:9px 16px;font:700 13px inherit;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.15);transition:transform .15s ease,background .15s ease}\n.sp-hbtn:hover{background:#f0fdfa;transform:translateY(-1px)}\n.sp-harr{position:absolute;top:50%;transform:translateY(-50%);z-index:2;width:32px;height:32px;border-radius:999px;border:0;background:rgba(255,255,255,.9);color:#0f172a;font-size:20px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(15,23,42,.16)}\n.sp-harr.is-prev{left:10px}.sp-harr.is-next{right:10px}\n.sp-hdots{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:2;display:flex;gap:6px;padding:4px 8px;border-radius:999px;background:rgba(15,23,42,.35)}\n.sp-hdots button{width:7px;height:7px;border-radius:999px;border:0;padding:0;background:rgba(255,255,255,.5);cursor:pointer;transition:width .18s ease,background .18s ease}\n.sp-hdots button.on{width:18px;background:#fff}\n.sp-deals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0 0 18px}\n.sp-deal{display:flex;align-items:center;gap:11px;text-align:left;padding:12px 14px;border-radius:14px;border:1px solid #e6ebf1;background:#fff;cursor:pointer;font:inherit;box-shadow:0 1px 2px rgba(15,23,42,.04);transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}\n.sp-deal:hover{transform:translateY(-2px);border-color:#0f766e;box-shadow:0 8px 20px -10px rgba(15,23,42,.14)}\n.sp-dbadge{flex:none;padding:6px 9px;border-radius:10px;font-size:10.5px;font-weight:800;letter-spacing:.05em}\n.sp-deal.is-teal .sp-dbadge{background:#ccfbf1;color:#0f766e}\n.sp-deal.is-slate .sp-dbadge{background:#e2e8f0;color:#1e293b}\n.sp-deal.is-coral .sp-dbadge{background:#fee2e2;color:#b91c1c}\n.sp-dcopy{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}\n.sp-dcopy strong{font-size:13.5px;font-weight:700;color:#0f172a;line-height:1.25}\n.sp-dcopy small{font-size:11.5px;color:#64748b;line-height:1.25}\n.sp-deal i{font-style:normal;color:#0f766e;font-weight:700;font-size:15px}\n@media(max-width:860px){.sp-deals{grid-template-columns:1fr}.sp-hslide{padding:20px 42px 30px 20px;min-height:180px}.sp-hcopy h2{font-size:19px}}\n";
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

function spAdjust(lid,sku,delta,btn){
  if(typeof S==='undefined')return;
  if(!Array.isArray(S.basket))S.basket=[];
  const shop=A.view||{};
  const prod=listings().find(x=>String(x.id)===String(lid)||String(x.sku)===String(sku));
  let line=spLine(lid,sku);
  if(!line&&delta>0){
    if(!prod)return;
    line={
      listing_id:prod.id||lid,
      sku:prod.sku||sku,
      name:prod.name,
      image:imgOf(prod),
      price:priceOf(prod),
      qty:delta,
      shop_id:shop.id||prod.shop_id,
      shop_name:shop.name||'Shop',
      stock:prod.stock!=null?prod.stock:25
    };
    S.basket.push(line);
  }else if(line){
    const next=line.qty+delta;
    if(next<1){S.basket=S.basket.filter(x=>x!==line)}
    else{
      if(line.stock!=null&&next>line.stock){if(typeof toast==='function')toast('Only '+line.stock+' in stock');return}
      line.qty=next;
    }
  }
  const origin=(delta>0&&window.Ninja&&Ninja.mark)?Ninja.mark(btn,prod||line):btn;
  if(typeof saveB==='function')saveB();
  else{try{localStorage.nb_basket=JSON.stringify(S.basket)}catch(_){}}
  if(delta>0&&window.Ninja&&Ninja.play)Ninja.play(origin);
  paint();
}
document.addEventListener('click',e=>{
  if(!document.querySelector('.sp'))return;
  const add=e.target.closest('[data-spadd]');
  if(add){e.preventDefault();e.stopPropagation();spAdjust(add.dataset.lid,add.dataset.sku,1,add);return}
  const stp=e.target.closest('[data-spstep]');
  if(stp){e.preventDefault();e.stopPropagation();const box=stp.closest('.sp-step')||stp;spAdjust(box.dataset.lid,box.dataset.sku,+stp.dataset.spstep,stp);return}
},true);
window.syncShopBasket=syncShopBasket;
})();
