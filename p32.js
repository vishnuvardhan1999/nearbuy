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

const NAV={shop:'',q:'',cat:'',sub:'',shelf:'',all:false,deals:false,favs:false,sort:'default',info:false,ful:''};
const isRoot=()=>!NAV.q&&!NAV.all&&!NAV.deals&&!NAV.shelf&&!NAV.cat&&!NAV.sub&&!NAV.favs;
function favKey(){const u=window.P2&&P2.A&&P2.A.user&&P2.A.user.id;return 'nb_favs:'+(u||'guest')}
function getFavs(){try{return new Set(JSON.parse(localStorage.getItem(favKey())||'[]').map(String))}catch(_){return new Set()}}
function toggleFav(sku){const s=getFavs(),k=String(sku||'');if(!k)return;if(s.has(k))s.delete(k);else s.add(k);try{localStorage.setItem(favKey(),JSON.stringify([...s]))}catch(_){}}
function dealBadge(l,s){
  if(l.deal_badge)return String(l.deal_badge);
  const mb=s&&s.delivery_options&&s.delivery_options.multibuys;
  if(mb&&l.sku&&mb[l.sku])return String(mb[l.sku]);
  const was=+l.compare_at_price,now=priceOf(l);
  if(was>now&&now>0){const p=Math.round((1-now/was)*100);if(p>=5)return 'Save '+p+'%'}
  return '';
}

function syncNavFromPath(s){
  if(!s)return;
  const base=shopPath(s);
  const p=location.pathname.replace(/\/+$/,'');
  NAV.deals=false;
  if(p===base||!p.startsWith(base+'/')){
    NAV.cat='';NAV.sub='';NAV.shelf='';NAV.all=false;return;
  }
  const segs=p.slice(base.length+1).split('/').filter(Boolean).map(decodeURIComponent);
  if(segs[0]==='all'){NAV.all=true;NAV.cat='';NAV.sub='';NAV.shelf='';return}
  if(segs[0]==='deals'){NAV.deals=true;NAV.all=false;NAV.cat='';NAV.sub='';NAV.shelf='';return}
  if(segs[0]==='shelf'&&segs[1]){NAV.shelf=segs[1];NAV.cat='';NAV.sub='';NAV.all=false;return}
  NAV.cat=segs[0]||'';
  NAV.sub=segs[1]||'';
  if(MC()){const sub=NAV.sub&&MasterCats.canonSub(NAV.sub),cat=MasterCats.canonCat(NAV.cat);
    if(sub){NAV.sub=sub;NAV.cat=MasterCats.parentOf(sub)}else if(cat){NAV.cat=cat;if(NAV.sub)NAV.sub=''}}
  NAV.shelf='';
  NAV.all=false;
}
function pushShopPath(s,replace){
  if(!s)return;
  let url=shopPath(s);
  if(NAV.all)url+='/all';
  else if(NAV.deals)url+='/deals';
  else if(NAV.shelf)url+='/shelf/'+encodeURIComponent(NAV.shelf);
  else if(NAV.cat){
    url+='/'+encodeURIComponent(NAV.cat);
    if(NAV.sub)url+='/'+encodeURIComponent(NAV.sub);
  }
  if(location.pathname!==url){
    try{history[replace?'replaceState':'pushState']({shopNav:1,cat:NAV.cat,sub:NAV.sub,all:NAV.all,deals:NAV.deals,shelf:NAV.shelf},'',url)}catch(_){}
  }
}
function resetNav(id){
  if(NAV.shop===id){if(A.view)syncNavFromPath(A.view);return}
  NAV.shop=id;NAV.q='';NAV.cat='';NAV.sub='';NAV.shelf='';NAV.all=false;NAV.deals=false;NAV.favs=false;NAV.sort='default';NAV.info=false;BANNER_IDX=0;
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
    image:catArt(p.master_category_slug),
    images:[catArt(p.master_category_slug)]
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
const SUMAN_ONLY=new Set(['stationery-office','packaging-post','arts-crafts','cards-gifts-party','household-cleaning','hardware-diy','other']);
const SUMAN_EXCLUDE={has:c=>!SUMAN_ONLY.has(c)};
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
  if(/suman/i.test(s.name||''))rows=rows.filter(l=>!SUMAN_EXCLUDE.has(catSlug(l))&&!l.cat_only&&!String(l.id||'').startsWith('sb-'));
  return rows;
}
function imgOf(l){return l.image||(l.images&&l.images[0])||'icon-192.png'}
function priceOf(l){return +(l.retail_price||l.price||0)}
function inStock(l){if(l&&l.active===false)return false;if(l&&window.nbFoodShopId&&nbFoodShopId(l.shop_id||NAV.shop))return true;return l.stock==null||+l.stock>0}
function restricted(l){return !!(l.age_restricted||(MC()&&MasterCats.listingRestricted(l)))}
function catSlug(l){return (MC()?MasterCats.resolve(l).cat:slug(l.category||'other'))}
function subSlug(l){return (MC()?MasterCats.resolve(l).sub:(l.subcategory_slug||'miscellaneous'))}
function catLabel(slug){return MC()?MasterCats.catName(slug):(slug||'Other')}
function catArt(slug){return '/img/cats/'+((MC()&&MasterCats.catBySlug(slug).art)||slug||'other')+'.webp'}
function subLabel(cat,sub){return MC()?MasterCats.subName(cat,sub)||sub:sub}

function searched(){
  const q=NAV.q.trim().toLowerCase();
  const all=listings();
  if(!q)return all;
  return all.filter(l=>(l.name+' '+l.sku+' '+(l.category||'')+' '+catLabel(catSlug(l))+' '+subLabel(catSlug(l),subSlug(l))).toLowerCase().includes(q));
}
function shelvesOf(s){return (window.SHOP_SHELVES&&s&&window.SHOP_SHELVES[s.id])||[]}
function savingPct(l){const was=+l.compare_at_price,now=priceOf(l);return was>now&&now>0?Math.round((1-now/was)*100):0}
function dealsOf(){return listings().filter(l=>savingPct(l)>0||!!dealBadge(l,A.view)).sort((a,b)=>savingPct(b)-savingPct(a))}
function recentKey(sid){return 'nb_recent_skus:'+(sid||'')}
function getRecentSkus(sid){try{return JSON.parse(localStorage.getItem(recentKey(sid))||'[]').map(String)}catch(_){return []}}
function rememberSku(sid,sku){if(!sid||!sku)return;const a=getRecentSkus(sid).filter(x=>x!==String(sku));a.unshift(String(sku));try{localStorage.setItem(recentKey(sid),JSON.stringify(a.slice(0,24)))}catch(_){}}
function getRepPref(){let v='ask';try{v=sessionStorage.nb_rep_pref||'ask'}catch(_){}return {contact:'ask',similar:'swap'}[v]||(['ask','swap','refund'].includes(v)?v:'ask')}
function setRepPref(v){try{sessionStorage.nb_rep_pref=v}catch(_){}}
let QV_SKU='';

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
  if(NAV.favs){const fs=getFavs();L=L.filter(l=>fs.has(String(l.sku)))}
  if(NAV.deals){L=L.filter(l=>savingPct(l)>0||!!dealBadge(l,A.view));if(NAV.sort==='default')L.sort((a,b)=>savingPct(b)-savingPct(a))}
  else if(NAV.shelf)L=L.filter(l=>String(l.shelf_id||'')===String(NAV.shelf));
  else if(!NAV.all&&!NAV.q){
    if(NAV.cat)L=L.filter(l=>catSlug(l)===NAV.cat);
    if(NAV.sub)L=L.filter(l=>subSlug(l)===NAV.sub);
  }
  const stock=L.filter(inStock),oos=L.filter(l=>!inStock(l));
  const by=NAV.sort==='price'?(a,b)=>priceOf(a)-priceOf(b):NAV.sort==='price_desc'?(a,b)=>priceOf(b)-priceOf(a):NAV.sort==='name'?(a,b)=>String(a.name).localeCompare(b.name,'en-GB'):()=>0;
  return stock.sort(by).concat(oos.sort(by));
}

function hoursLine(s){
  const dd=s.delivery_options||{};if(dd.closed_perm)return 'Permanently closed';if(dd.paused||dd.busy)return 'Temporarily closed';
  const hs=window.ShopHours?ShopHours.status(s.opening_hours):null;
  if(!hs||hs.unknown)return '';
  if(hs.open)return hs.closesAt?('Open · closes '+hs.closesAt):'Open';
  let lab=String(hs.label||'Closed').replace(/^Opens at /i,'Opens ').replace(/\bat\b/ig,'').replace(/\s+/g,' ').trim();
  if(/tomorrow/i.test(lab)){const day=new Date(Date.now()+864e5).toLocaleDateString('en-GB',{weekday:'short',timeZone:'Europe/London'});lab=lab.replace(/tomorrow/ig,day)}
  return lab;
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
  if(!inStock(l))return '<button type="button" class="sp-add sp3-oos" disabled>Out of stock</button>';
  const q=spLine(l.id,l.sku)?.qty||0;
  if(q>0)return '<div class="sp-step sp3-step" data-sku="'+esc(l.sku)+'" data-lid="'+esc(l.id)+'" role="group" aria-label="Quantity in basket"><button type="button" data-spstep="-1" aria-label="Remove one">−</button><span class="sp-sq">'+q+'</span><button type="button" data-spstep="1" aria-label="Add one">+</button></div>';
  return '<button type="button" class="sp-add sp3-plus" data-spadd="1" data-sku="'+esc(l.sku)+'" data-lid="'+esc(l.id)+'" aria-label="Add '+esc(l.name)+' to basket">+</button>';
}
function packLine(l){
  const bits=[l.brand,l.pack_size||l.pack||l.unit||l.size].filter(Boolean).map(String);
  return bits.join(' · ');
}
function productCard(l,s){
  const pk=packLine(l),now=priceOf(l),was=+l.compare_at_price,onSale=was>now&&now>0,bdg=dealBadge(l,s),fav=getFavs().has(String(l.sku));
  return '<article class="sp-pc'+(inStock(l)?'':' is-oos')+'" data-psku="'+esc(l.sku)+'" data-lid="'+esc(l.id)+'">'+
    '<div class="sp-ph" data-spqv="'+esc(l.sku)+'" role="button" tabindex="0" aria-label="Quick view '+esc(l.name)+'">'+(restricted(l)?'<span class="sp-18">18+</span>':'')+(bdg?'<span class="sp3-deal">'+esc(bdg)+'</span>':'')+
    '<button type="button" class="sp3-fav'+(fav?' on':'')+'" data-spfav="'+esc(l.sku)+'" aria-label="'+(fav?'Remove from favourites':'Save to favourites')+'" aria-pressed="'+fav+'">'+(fav?'♥':'♡')+'</button>'+
    '<img src="'+esc(imgOf(l))+'" alt="'+esc(l.name)+'" loading="lazy" decoding="async" data-fb></div>'+
    '<h3 data-spqv="'+esc(l.sku)+'">'+esc(l.name)+'</h3>'+
    (pk?'<small class="sp3-pack">'+esc(pk)+'</small>':'')+
    '<div class="sp-pf"><span class="sp3-pr">'+(onSale?'<s class="sp3-was">'+gbp(was)+'</s>':'')+'<b>'+gbp(now)+'</b></span>'+addCtl(l,s)+'</div>'+
  '</article>';
}
function qvHTML(s){
  if(!QV_SKU)return '';
  const l=listings().find(x=>String(x.sku)===String(QV_SKU));
  if(!l)return '';
  const pk=packLine(l),now=priceOf(l),was=+l.compare_at_price,onSale=was>now&&now>0,bdg=dealBadge(l,s);
  const desc=l.description||l.desc||QV_DESC[String(l.sku)]||'';
  if(!desc)loadQvDesc(l.sku);
  const q=qvQty(l);
  return `<div class="spx-qvbg" data-spqvclose="1" role="dialog" aria-modal="true" aria-label="${esc(l.name)}">
    <div class="spx-qv" onclick="event.stopPropagation()">
      <button type="button" class="spx-qvx" data-spqvclose="1" aria-label="Close">×</button>
      <div class="spx-qvim">${restricted(l)?'<span class="sp-18">18+</span>':''}${bdg?`<span class="sp3-deal">${esc(bdg)}</span>`:''}<img src="${esc(imgOf(l))}" alt="${esc(l.name)}" data-fb></div>
      <div class="spx-qvbd">
        <span class="spx-eye">${esc(cleanCat(catSlug(l)))}</span>
        <h3>${esc(l.name)}</h3>
        ${pk?`<p class="spx-qvpk">${esc(pk)}</p>`:''}
        <div class="spx-qvpr">${onSale?`<s class="sp3-was">${gbp(was)}</s>`:''}<b>${gbp(now)}</b>${window.nbFoodShopId&&nbFoodShopId(l.shop_id||NAV.shop)?'':`<span class="spx-qvst ${inStock(l)?'ok':'no'}">${inStock(l)?'In stock locally':'Out of stock'}</span>`}</div>
        <p class="spx-qvds">${desc?esc(String(desc).slice(0,420))+(String(desc).length>420?'…':''):'No description listed for this item yet.'}</p>
        <p class="spx-qvnote">In-store price · Ready at ${esc(s.name||'this shop')}</p>
        <div class="spx-qvact">
          <div class="sp-step" data-sku="${esc(l.sku)}" data-lid="${esc(l.id)}" role="group" aria-label="Quantity">
            <button type="button" data-spqvqty="-1" aria-label="Less">−</button><span class="sp-sq">${q}</span><button type="button" data-spqvqty="1" aria-label="More">+</button>
          </div>
          <button type="button" class="btn spx-qvadd" data-spqvadd="1" data-sku="${esc(l.sku)}" data-lid="${esc(l.id)}" ${inStock(l)?'':'disabled'}>Add to basket · ${gbp(now*q)}</button>
        </div>
      </div>
    </div>
  </div>`;
}
const QV_DESC={},QV_Q={};
function qvQty(l){return Math.max(1,QV_Q[String(l.sku)]||1)}
function loadQvDesc(sku){
  const k=String(sku||'');if(!k||QV_DESC[k]==='')return;
  const n=[...k].reduce((a,c)=>a+c.charCodeAt(0),0)%32;
  window.PDESC=window.PDESC||{};
  (PDESC[n]||(PDESC[n]=fetch('/pdesc/'+n+'.json').then(r=>r.json()).catch(()=>({})))).then(m=>{
    QV_DESC[k]=m&&m[k]?String(m[k]):'';
    if(QV_SKU===k&&A.view){const qv=document.getElementById('sp-qv');if(qv)qv.innerHTML=qvHTML(A.view)}
  });
}

function crumbHTML(s){
  if(!NAV.cat&&!NAV.sub&&!NAV.all&&!NAV.deals&&!NAV.shelf&&!NAV.q)return '';
  const bits=[`<button type="button" data-spnav="cats">← Shop home</button>`];
  if(NAV.deals)bits.push(`<span>/</span><b>Deals</b>`);
  else if(NAV.shelf){const sh=shelvesOf(s).find(x=>String(x.id)===String(NAV.shelf));bits.push(`<span>/</span><b>${esc(sh?sh.name:'Shelf')}</b>`)}
  else if(NAV.all)bits.push(`<span>/</span><b>All products</b>`);
  else if(NAV.q)bits.push(`<span>/</span><b>Search</b>`);
  else{
    if(NAV.cat)bits.push(`<span>/</span>${NAV.sub?`<button type="button" data-spnav="cat" data-cat="${esc(NAV.cat)}">${esc(catLabel(NAV.cat))}</button>`:`<b>${esc(catLabel(NAV.cat))}</b>`}`);
    if(NAV.sub)bits.push(`<span>/</span><b>${esc(subLabel(NAV.cat,NAV.sub))}</b>`);
  }
  return `<nav class="sp-crumb" aria-label="Shop breadcrumb">${bits.join('')}</nav>`;
}

function shelvesRow(s,noDeals){
  const shelves=shelvesOf(s),deals=noDeals?[]:dealsOf();
  if(!shelves.length&&!deals.length)return '';
  const cards=[];
  shelves.forEach(sh=>{
    const n=listings().filter(l=>String(l.shelf_id||'')===String(sh.id)).length;
    if(n)cards.push(`<button type="button" class="sp-shelf" data-spnav="shelf" data-shelf="${esc(sh.id)}"><span>${esc(sh.name)}</span><em>${n}</em><i>→</i></button>`);
  });
  if(deals.length)cards.push(`<button type="button" class="sp-shelf" data-spnav="deals"><span>Deals</span><em>${deals.length}</em><i>→</i></button>`);
  return cards.length?`<div class="sp-shelves">${cards.join('')}</div>`:'';
}

const realImg=u=>!!u&&u!=='icon-192.png'&&!/^\/?img\/cats\//.test(u);
function coverPick(items){
  const withImg=(items||[]).filter(l=>realImg(imgOf(l)));
  return (withImg.find(inStock)||withImg[0]||null);
}
function catImg(c,items){
  const art=catArt(c),p=coverPick(items),src=p?imgOf(p):art;
  return `<img class="sp-cimg" src="${esc(src)}" alt="${esc(catLabel(c))}" loading="lazy" decoding="async"${p?` data-spcat="${esc(art)}"`:''}>`;
}
addEventListener('error',e=>{const t=e.target;if(!t||t.tagName!=='IMG'||!t.dataset.spcat||t.dataset.spcatd)return;t.dataset.spcatd='1';t.src=t.dataset.spcat},true);
const cleanCat=c=>catLabel(c).replace(/\s*\(18\+\)/,'');
const TINTS=['#EEF3EC','#F6EEE5','#ECF0F6','#F5EDF1','#F3F1E2','#E9F2F1','#F1EEF7','#F7F0E8'];
const seeAll=(attrs)=>`<button type="button" class="spx-all" ${attrs}>See all <span aria-hidden="true">→</span></button>`;
const railNav=`<span class="spx-rnav"><button type="button" data-sprail="-1" aria-label="Scroll left">‹</button><button type="button" data-sprail="1" aria-label="Scroll right">›</button></span>`;
function secHead(title,sub,btn,eyebrow){
  return `<div class="spx-h"><div>${eyebrow?`<span class="spx-eye">${esc(eyebrow)}</span>`:''}<h2>${esc(title)}</h2>${sub?`<small>${esc(sub)}</small>`:''}</div>${btn?`<div class="spx-hact">${btn}</div>`:''}</div>`;
}
function catsHTML(){
  const g=catGroups();
  if(!g.length)return '';
  return `<section class="spx-sec" aria-label="Shop by category">${secHead('Shop by category',g.length+' departments · '+searched().length.toLocaleString('en-GB')+' products','','Browse the shop')}
    <div class="spx-cats${g.length<=6?' is-fit':''}" style="--n:${g.length}">${g.map(([c,items],i)=>{
      const is18=/\(18\+\)/.test(catLabel(c));
      return `<button type="button" class="spx-cat" data-spnav="cat" data-cat="${esc(c)}">
        <span class="spx-cimg" style="background:${TINTS[i%TINTS.length]}">${catImg(c,items)}${is18?'<em class="sp-c18">18+</em>':''}<i class="spx-cgo" aria-hidden="true">→</i></span>
        <strong>${esc(cleanCat(c))}</strong><small>${items.length} item${items.length===1?'':'s'}</small>
      </button>`;
    }).join('')}</div></section>`;
}
function trustHTML(s){
  const d=s.delivery_options||{},bits=[];
  const ready=window.P25&&typeof P25.readyBy==='function'?P25.readyBy(s):'';
  bits.push(['tag','In-store prices','No app markups · same as shelf']);
  if(d.collect!==false)bits.push(['bag','Free click & collect',ready||'Ready in ~30 mins']);
  if(d.delivery){
    const free=d.free_delivery_over!=null&&+d.free_delivery_over>0?` · free over ${gbp(+d.free_delivery_over)}`:'';
    bits.push(['van','Local delivery',(d.delivery_fee!=null&&+d.delivery_fee>0?gbp(+d.delivery_fee):'Free')+free]);
  }
  bits.push(['shield','Secure checkout','Only charged when shop accepts']);
  const ic={tag:'<path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/>',bag:'<path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',van:'<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/>',shield:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3z"/><path d="m9 12 2 2 4-4"/>'};
  return `<ul class="spx-trust" aria-label="Why shop here">${bits.slice(0,4).map(([k,t,sub])=>`<li><span class="spx-tic"><svg viewBox="0 0 24 24" aria-hidden="true">${ic[k]}</svg></span><div><b>${esc(t)}</b><small>${esc(sub)}</small></div></li>`).join('')}</ul>`;
}
function closedBannerHTML(s){
  const dd=s.delivery_options||{};
  if(dd.closed_perm)return `<div class="spx-closed is-perm"><b>This shop is permanently closed</b><span>You can still browse the catalogue, or explore other local shops nearby.</span></div>`;
  const hs=window.ShopHours?ShopHours.status(s.opening_hours):null;
  if(dd.paused||dd.busy)return `<div class="spx-closed"><b>Temporarily paused · Pre-order available</b><span>Build your basket now and check out when ${esc(s.name||'the shop')} resumes.</span></div>`;
  if(hs&&!hs.unknown&&!hs.open){
    let next=String(hs.label|| (hs.opensAt?('Opens '+hs.opensAt):'Closed')).replace(/^Opens at /i,'Opens ').replace(/\bat\b/ig,'').replace(/\s+/g,' ').trim();
    if(/tomorrow/i.test(next)){const day=new Date(Date.now()+864e5).toLocaleDateString('en-GB',{weekday:'short',timeZone:'Europe/London'});next=next.replace(/tomorrow/ig,day)}
    return `<div class="spx-closed"><b>Closed · ${esc(next)}</b><span>Add items now and collect or get delivery after the shop opens.</span></div>`;
  }
  return '';
}
function buyAgainHTML(s){
  const skus=getRecentSkus(s&&s.id);
  if(!skus.length)return '';
  const bySku=new Map(listings().filter(inStock).map(l=>[String(l.sku),l]));
  const items=skus.map(k=>bySku.get(k)).filter(Boolean).slice(0,10);
  if(!items.length)return '';
  return `<section class="spx-sec" aria-label="Buy again">${secHead('Buy again','Quickly re-add items you picked before',railNav,'Your regulars')}${railHTML(items,s)}</section>`;
}
function popularRailHTML(s){
  const groups=catGroups();
  if(!groups.length)return '';
  const picks=[],seen=new Set();
  for(let round=0;round<3&&picks.length<10;round++){
    for(const [,items] of groups){
      const cand=items.filter(l=>inStock(l)&&realImg(imgOf(l))&&!seen.has(String(l.sku)));
      if(cand[round]){seen.add(String(cand[round].sku));picks.push(cand[round]);if(picks.length>=10)break}
    }
  }
  if(!picks.length)return '';
  return `<section class="spx-sec" aria-label="Popular in ${esc(s.name||'this shop')}">${secHead('Popular in '+(s.name||'this shop'),'Top picks ready for collection or local delivery',railNav+seeAll('data-spnav="all"'),'Bestsellers')}${railHTML(picks,s)}</section>`;
}
let SDROP_Q='';
function searchDropHTML(s){
  const q=SDROP_Q.trim().toLowerCase();
  if(q.length<2)return '';
  const matches=listings().filter(l=>(l.name+' '+l.sku+' '+(l.category||'')+' '+catLabel(catSlug(l))).toLowerCase().includes(q));
  if(!matches.length)return `<div class="spx-sdrop" role="listbox"><div class="spx-sdempty">No products match “${esc(SDROP_Q.trim())}”</div></div>`;
  return `<div class="spx-sdrop" role="listbox">${matches.slice(0,6).map(l=>`<div class="spx-sdrow">
    <img src="${esc(imgOf(l))}" alt="" data-fb data-spqv="${esc(l.sku)}">
    <div class="spx-sdinfo" data-spqv="${esc(l.sku)}"><b>${esc(l.name)}</b><span>${gbp(priceOf(l))}${+l.compare_at_price>priceOf(l)?` <s>${gbp(+l.compare_at_price)}</s>`:''}</span></div>
    ${addCtl(l,s)}
  </div>`).join('')}${matches.length>6?`<button type="button" class="spx-sdall" data-spsdall="1">See all ${matches.length} results →</button>`:''}</div>`;
}
function railHTML(items,s){
  return `<div class="spx-rail" role="list">${items.map(l=>`<div class="spx-ri" role="listitem">${productCard(l,s)}</div>`).join('')}</div>`;
}
function dealsRailHTML(s){
  const d=dealsOf().filter(inStock);
  if(!d.length)return '';
  const top=savingPct(d[0]);
  return `<section class="spx-sec spx-deals" aria-label="Today's deals">${secHead("Today’s deals",'Up to '+top+'% off · '+d.length+' offer'+(d.length===1?'':'s')+', while stocks last',
    railNav+seeAll('data-spnav="deals"'),'Limited time')}${railHTML(d.slice(0,12),s)}</section>`;
}
function catRailsHTML(s){
  return catGroups().map(([c,items])=>{
    const row=items.filter(inStock).slice(0,8);
    if(!row.length)return '';
    return `<section class="spx-sec" aria-label="${esc(cleanCat(c))}">${secHead(cleanCat(c),items.length+' item'+(items.length===1?'':'s'),
      railNav+seeAll(`data-spnav="cat" data-cat="${esc(c)}"`),'Department')}${railHTML(row,s)}</section>`;
  }).join('');
}
function homeHTML(s){
  const L=listings();
  if(!L.length)return `<div class="sp-empty sp-empty-rich"><b>No products listed yet</b><p>${esc(s.name||'This shop')} hasn’t added items for online ordering. Check back soon, or browse other local shops.</p><a class="btn" href="/shops" data-go="/shops">See nearby shops</a></div>`;
  if(L.length<=6){
    const oos=L.filter(l=>!inStock(l)).length;
    return closedBannerHTML(s)+shelvesRow(s,true)+`<section class="spx-sec" aria-label="Products"><div class="spx-h"><div><h2>${L.length===1?'1 product':'Available now'}</h2><small>${oos?oos+' currently out of stock · ':''}In-store prices from ${esc(s.name||'this shop')}</small></div></div><div class="sp-grid">${L.map(l=>productCard(l,s)).join('')}</div></section>`;
  }
  return closedBannerHTML(s)+shelvesRow(s,true)+buyAgainHTML(s)+catsHTML()+popularRailHTML(s)+dealsRailHTML(s)+catRailsHTML(s);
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
  const pills=NAV.cat&&!NAV.all&&!NAV.shelf&&!NAV.q?subGroups(NAV.cat):[];
  return (pills.length>1?'<div class="sp-pills"><button type="button" class="sp-pill'+(!NAV.sub?' on':'')+'" data-spnav="cat" data-cat="'+esc(NAV.cat)+'">All '+esc(catLabel(NAV.cat).replace(/\s*\(18\+\)/,''))+'</button>'+pills.map(([sub,items])=>'<button type="button" class="sp-pill'+(NAV.sub===sub?' on':'')+'" data-spnav="sub" data-sub="'+esc(sub)+'">'+esc(subLabel(NAV.cat,sub))+' <em>'+items.length+'</em></button>').join('')+'</div>':'')+
    (L.length?'<div class="sp-grid">'+L.map(l=>productCard(l,A.view)).join('')+'</div>':'<div class="sp-empty"><b>'+(SUMAN_LOADING?'Loading Suman Bros catalogue…':(NAV.q?'No products match “'+esc(NAV.q)+'”':'No products here yet'))+'</b></div>');
}


let BANNER_IDX=0,BANNER_TIMER=0,BANNER_HOVER=false;
const PROMOS={};
const liveP=p=>p&&p.active!==false&&(!p.start_at||Date.parse(p.start_at)<=Date.now())&&(!p.end_at||Date.parse(p.end_at)>Date.now());
async function loadShopPromos(s){
  if(!s||PROMOS[s.id])return;
  PROMOS[s.id]=[];
  let rows=[];
  try{
    const client=typeof sb!=='undefined'?sb:null;
    if(P2.MOCK||!client)rows=((P2.M&&P2.M.promos)||[]).filter(p=>p.type==='banner'&&String(p.shop_id)===String(s.id));
    else{const {data,error}=await client.from('promotions').select('*').eq('type','banner').eq('shop_id',s.id).eq('active',true).order('priority',{ascending:false}).limit(6);if(!error)rows=data||[]}
  }catch(_){}
  PROMOS[s.id]=rows.filter(liveP);
  if(PROMOS[s.id].length&&A.view&&String(A.view.id)===String(s.id)){BANNER_IDX=0;paintHero()}
}
// Seed slides for Suman Bros until the team adds its banners in admin.
const SUMAN_SLIDES=[
  {kind:'photo',img:'/img/suman-banner-1.webp',kicker:'Suman Bros · Watford',title:'Office & stationery essentials',sub:'Copier paper, notebooks, pens and everyday desk supplies, ready for same-day pickup.',cta:'Shop stationery',go:'cat:stationery-office'},
  {kind:'photo',img:'/img/suman-banner-2.webp',kicker:'Bulk & trade packs',title:'Mailing, packaging & gift wrap',sub:'Padded envelopes, parcel boxes, packing tape and party supplies in stock today.',cta:'Browse packaging',go:'sub:stationery-office/packaging-boxes'}
];
function bannerListed(go){
  const L=listings();
  if(!L.length)return false;
  const g=String(go||'all');
  if(g==='all'||g==='deals'||g==='')return g!=='deals'||dealsOf().some(inStock);
  if(g.startsWith('cat:')){const c=g.slice(4);return L.some(l=>catSlug(l)===c)}
  if(g.startsWith('sub:')){const [c,sub]=g.slice(4).split('/');return L.some(l=>catSlug(l)===c&&(!sub||subSlug(l)===sub))}
  if(g.startsWith('q:')){const q=g.slice(2).toLowerCase();return L.some(l=>String(l.name||'').toLowerCase().includes(q))}
  return L.some(l=>String(l.sku)===g||String(l.id)===g);
}
function shopBanners(s){
  if(!s)return [];
  const out=(PROMOS[s.id]||[]).map(p=>({kind:p.image?'photo':'plain',img:p.image||'',kicker:'',title:p.title,sub:p.subtitle||'',cta:p.cta||'Shop now',go:p.link||'all',tone:p.theme||'teal'})).filter(b=>bannerListed(b.go));
  if(!out.length&&/suman/i.test(s.name||''))SUMAN_SLIDES.forEach(sl=>{if(bannerListed(sl.go))out.push(sl)});
  const d=dealsOf().filter(inStock);
  if(d.length){
    const pic=d.find(l=>realImg(imgOf(l)));
    out.push({kind:pic?'product':'plain',img:pic?imgOf(pic):'',kicker:'Deals',title:'Save up to '+savingPct(d[0])+'% today',sub:d.length+' offer'+(d.length===1?'':'s')+' at '+(s.name||'this shop')+', while stocks last.',cta:'See all deals',go:'deals',tone:'coral'});
  }
  if(listings().length<=6)return [];
  if(!out.length&&s.cover_url)out.push({kind:'photo',img:s.cover_url,kicker:s.name||'',title:'Welcome to '+(s.name||'our shop'),sub:'Click & collect or local delivery from your neighbourhood shop.',cta:'Shop all products',go:'all'});
  return out.slice(0,4);
}
function heroBannerHTML(s){
  const B=shopBanners(s),n=B.length;
  if(!n)return '';
  BANNER_IDX=((BANNER_IDX%n)+n)%n;
  return `<section class="spx-hero" aria-roledescription="carousel" aria-label="Offers at ${esc(s.name||'this shop')}" data-spxn="${n}">
    <a class="spx-back" href="/shops" data-go="/shops"><span aria-hidden="true">←</span> All shops</a>
    <div class="spx-track" style="transform:translateX(-${BANNER_IDX*100}%)">${B.map((b,i)=>`
      <div class="spx-slide is-${b.kind} tone-${esc(b.tone||'teal')}" role="group" aria-roledescription="slide" aria-label="${i+1} of ${n}" data-spgo="${esc(b.go)}"${i===BANNER_IDX?'':' aria-hidden="true"'}>
        ${b.kind==='photo'?`<img class="spx-bg" src="${esc(b.img)}" alt="" ${i?'loading="lazy" ':''}decoding="async" data-fbhide><span class="spx-shade"></span>`:''}
        <div class="spx-copy">${b.kicker?`<span class="spx-kick">${esc(b.kicker)}</span>`:''}<h2>${esc(b.title)}</h2>${b.sub?`<p>${esc(b.sub)}</p>`:''}
          <button type="button" class="spx-cta" data-spgo="${esc(b.go)}"${i===BANNER_IDX?'':' tabindex="-1"'}>${esc(b.cta||'Shop now')} <span aria-hidden="true">→</span></button></div>
        ${b.kind==='product'?`<div class="spx-pimg"><img src="${esc(b.img)}" alt="" loading="lazy" decoding="async" data-fbhide></div>`:''}
      </div>`).join('')}
    </div>
    ${n>1?`<button type="button" class="spx-arr is-prev" data-spban="-1" aria-label="Previous offer">‹</button><button type="button" class="spx-arr is-next" data-spban="1" aria-label="Next offer">›</button>
    <div class="spx-dots"><span class="spx-count"><b>${String(BANNER_IDX+1).padStart(2,'0')}</b> / ${String(n).padStart(2,'0')}</span>${B.map((_,i)=>`<button type="button" class="${i===BANNER_IDX?'on':''}" data-spbdot="${i}" aria-label="Show offer ${i+1}"${i===BANNER_IDX?' aria-current="true"':''}><i></i></button>`).join('')}</div>`:''}
  </section>`;
}
function setBanner(i){
  const h=document.querySelector('.spx-hero');if(!h)return;
  const n=+h.dataset.spxn||1;BANNER_IDX=((i%n)+n)%n;
  const tr=h.querySelector('.spx-track');if(tr)tr.style.transform='translateX(-'+BANNER_IDX*100+'%)';
  h.querySelectorAll('.spx-slide').forEach((el,k)=>{const on=k===BANNER_IDX;el.toggleAttribute('aria-hidden',!on);const b=el.querySelector('.spx-cta');if(b){if(on)b.removeAttribute('tabindex');else b.setAttribute('tabindex','-1')}});
  h.querySelectorAll('.spx-dots button').forEach((el,k)=>{el.classList.toggle('on',k===BANNER_IDX);if(k===BANNER_IDX)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current')});
  const c=h.querySelector('.spx-count b');if(c)c.textContent=String(BANNER_IDX+1).padStart(2,'0');
}
function startBannerTimer(){
  clearTimeout(BANNER_TIMER);BANNER_TIMER=0;
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const tick=()=>{
    const h=document.querySelector('.spx-hero');
    if(!h){BANNER_TIMER=0;return}
    if(document.hidden||BANNER_HOVER){BANNER_TIMER=setTimeout(tick,1500);return}
    if((+h.dataset.spxn||1)>1)setBanner(BANNER_IDX+1);
    BANNER_TIMER=setTimeout(tick,6500);
  };
  BANNER_TIMER=setTimeout(tick,6500);
}
function paintHero(){
  const s=A.view,hslot=document.getElementById('sp-hero-slot');
  if(!s||!hslot)return;
  hslot.innerHTML=heroSlotHTML(s);
  document.querySelector('.sp3 .sp-top')?.classList.toggle('spx-under',!!hslot.firstElementChild);
  if(hslot.firstElementChild)startBannerTimer();
}
function mainHTML(s){
  if(isRoot())return homeHTML(s);
  let pre='';
  if(NAV.q)pre='<nav class="sp-crumb" aria-label="Shop breadcrumb"><button type="button" data-spnav="cats">← Shop home</button><span>/</span><b>Results for “'+esc(NAV.q)+'”</b></nav>';
  else if(NAV.shelf||NAV.deals)pre=crumbHTML(s);
  return pre+(NAV.deals?'':shelvesRow(s))+gridHTML();
}
function heroSlotHTML(s){
  if(!isRoot())return '';
  loadShopPromos(s);
  return heroBannerHTML(s);
}
function goLink(l){
  l=String(l||'').trim();
  if(!l)return;
  if(/^https?:\/\//i.test(l)){try{const u=new URL(l);if(u.origin===location.origin){location.href=u.href;return}}catch(_){}open(l,'_blank','noopener');return}
  NAV.q='';NAV.cat='';NAV.sub='';NAV.shelf='';NAV.all=false;NAV.deals=false;NAV.favs=false;
  if(l==='deals')NAV.deals=true;
  else if(l.startsWith('cat:'))NAV.cat=(MC()&&MasterCats.canonCat(l.slice(4)))||l.slice(4);
  else if(l.startsWith('sub:')){const [c,sb2]=l.slice(4).split('/');NAV.cat=c||'';NAV.sub=sb2||''}
  else if(l.startsWith('q:')){NAV.q=l.slice(2);const i=document.getElementById('sp_q');if(i)i.value=NAV.q}
  else if(l.startsWith('sku:')){NAV.q=l.slice(4);const i=document.getElementById('sp_q');if(i)i.value=NAV.q}
  else NAV.all=true;
  pushShopPath(A.view);paint();
  document.getElementById('sp-main')?.scrollIntoView({behavior:'smooth',block:'start'});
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
  const n=items.reduce((a,b)=>a+(+b.qty||0),0),logo=s&&/suman\s*bros/i.test(s.name||'')?'/img/suman-bros-logo.jpg':s.logo_url;
  const feeNow=ful==='delivery'?fee:0,rp=getRepPref();
  return `<aside class="sp-order spb" aria-label="Your basket">
    <div class="spb-h"><span class="sp-ologo">${logo?`<img src="${esc(logo)}" alt="">`:esc((s.name||'?')[0])}</span>
      <div class="spb-hn"><b>${esc(s.name)}</b><small>${esc([s.address,s.postcode].filter(Boolean).join(', '))}</small></div></div>
    ${d.collect!==false&&d.delivery?`<div class="sp-ful spb-seg" role="group" aria-label="Delivery or collection">
      <button type="button" class="${ful!=='delivery'?'on':''}" data-spful="collect">Collect</button>
      <button type="button" class="${ful==='delivery'?'on':''}" data-spful="delivery">Delivery</button>
    </div>`:''}
    <p class="spb-when"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${ful==='delivery'?(win?'Delivery '+esc(win):'Local delivery')+(fee?` · ${gbp(fee)}`:' · Free'):(ready?esc(ready):'Ready for collection')}</p>
    ${ful==='delivery'&&free?`<div class="spb-free"><div class="sp-bar" aria-hidden="true"><i style="width:${pct}%"></i></div><small>${sub>=free?'Free delivery unlocked':gbp(free-sub)+' more for free delivery'}</small></div>`:''}
    ${items.length?`<div class="spb-t"><b>Your basket</b><span>${n} item${n===1?'':'s'}</span></div>
      <ul class="sp-lines spb-lines">${items.map(b=>`<li><div class="spb-in"><span>${esc(b.name)}</span><small>${gbp(+b.price||0)} each</small></div>
        <div class="sp-step" data-sku="${esc(b.sku)}" data-lid="${esc(b.listing_id||'')}"><button type="button" data-spstep="-1" aria-label="Remove one">−</button><span class="sp-sq">${b.qty}</span><button type="button" data-spstep="1" aria-label="Add one">+</button></div>
        <b>${gbp(b.price*b.qty)}</b></li>`).join('')}</ul>
      <div class="spb-sum"><div><span>Subtotal</span><span>${gbp(sub)}</span></div>${ful==='delivery'?`<div><span>Delivery</span><span>${feeNow?gbp(feeNow):'Free'}</span></div>`:''}<div class="spb-tot"><b>Total</b><b>${gbp(sub+feeNow)}</b></div></div>
      ${window.nbIsFoodShop&&nbIsFoodShop(s)?'':`<label class="spx-rep spb-rep"><span>If out of stock</span>
        <select data-sprep aria-label="If an item is out of stock">
          <option value="ask"${rp==='ask'?' selected':''}>Ask me first</option>
          <option value="swap"${rp==='swap'?' selected':''}>Swap, same price or less</option>
          <option value="refund"${rp==='refund'?' selected':''}>Refund it</option>
        </select>
      </label>`}
      <button type="button" class="sp-check spb-go" data-t="checkout"><span>Checkout</span><b>${gbp(sub+feeNow)}</b></button>`
    :`<div class="spb-empty"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg><b>Your basket is empty</b><small>Add items to get started</small></div>`}
  </aside>`;
}
function mobileBar(s){
  const B=(typeof S!=='undefined'&&Array.isArray(S.basket))?S.basket:[];
  const items=B.filter(b=>String(b.shop_id)===String(s.id));
  if(!items.length)return '';
  const n=items.reduce((a,b)=>a+(+b.qty||0),0),tot=items.reduce((a,b)=>a+(+b.price||0)*(+b.qty||0),0);
  const d=s.delivery_options||{},ful=NAV.ful||(d.delivery&&d.collect===false?'delivery':'collect');
  const free=ful==='delivery'&&d.free_delivery_over!=null&&+d.free_delivery_over>0?+d.free_delivery_over:null;
  const note=free?(tot>=free?' · Free delivery unlocked':' · '+gbp(free-tot)+' to free delivery'):'';
  return '<div class="sp-mbar sp3-pill" role="status"><span class="sp3-pilltxt">'+n+' item'+(n===1?'':'s')+' · '+gbp(tot)+(note?'<em class="spx-mbnote">'+esc(note)+'</em>':'')+'</span><button type="button" data-t="checkout">Checkout <span aria-hidden="true">→</span></button></div>';
}

function mobileTitle(s){
  if(NAV.sub)return subLabel(NAV.cat,NAV.sub);
  if(NAV.cat)return catLabel(NAV.cat);
  if(NAV.all)return 'All products';
  if(NAV.deals)return 'Deals';
  if(NAV.shelf){const sh=shelvesOf(s).find(x=>String(x.id)===String(NAV.shelf));return sh?sh.name:'Shelf'}
  if(NAV.q)return 'Search';
  return s.name;
}
function logoOf(s){return /suman\s*bros/i.test(s.name||'')?'/img/suman-bros-logo.jpg':(s.logo_url||'')}
function placeLine(s){
  const pc=String(s.postcode||'').trim();
  let town=String(s.city||s.town||'').trim();
  if(!town&&s.address){
    const parts=String(s.address).split(',').map(x=>x.trim()).filter(Boolean);
    town=parts.length>1?parts[parts.length-1]:'';
    if(pc)town=town.replace(new RegExp(pc.replace(/\s+/g,'\\s*'),'i'),'').trim();
  }
  return [town,pc].filter(Boolean).join(' ');
}
function metaHTML(s){
  const d=s.delivery_options||{},bits=[];
  const hs=hoursLine(s);
  const pill=hs?`<span class="spx-open ${/^Open/.test(hs)?'is-open':'is-shut'}"><i aria-hidden="true"></i>${esc(hs.replace(/^Open(?= ·|$)/,'Open now'))}</span>`:'';
  const place=placeLine(s);if(place)bits.push(esc(place));
  if(d.collect!==false)bits.push('Free Click &amp; Collect');
  if(d.delivery)bits.push('Local delivery');
  return pill+bits.map((b,i)=>`<span class="spx-mi">${i?'<i class="sp3-dot" aria-hidden="true">·</i>':''}${b}</span>`).join('');
}
function saveBtn(s){
  let on=false;try{on=JSON.parse(localStorage.nb_favs||'[]').map(String).includes(String(s.id))}catch(_){}
  return '<button type="button" class="spx-act spx-save'+(on?' on':'')+'" data-spsave="'+esc(s.id)+'" aria-pressed="'+on+'" aria-label="Save shop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.4-9.3-9.2C1.4 7.8 3.6 4.5 7 4.5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.4 0 5.6 3.3 4.3 6.8-1.8 4.8-9.3 9.2-9.3 9.2z"/></svg><span>'+(on?'Saved':'Save')+'</span></button>';
}
function factsHTML(s){
  return '';
}
function fulHTML(s){
  const d=s.delivery_options||{};
  const ful=NAV.ful||(d.delivery&&d.collect===false?'delivery':'collect');
  if(d.collect===false&&!d.delivery)return '';
  return '<div class="sp-ful sp3-ful" role="group" aria-label="Delivery or collection">'+
    (d.collect!==false?'<button type="button" class="'+(ful!=='delivery'?'on':'')+'" data-spful="collect">Click &amp; Collect</button>':'')+
    (d.delivery?'<button type="button" class="'+(ful==='delivery'?'on':'')+'" data-spful="delivery">Delivery</button>':'')+
  '</div>';
}
function tabsHTML(s){
  const groups=catGroups(),total=searched().length;
  const favSet=getFavs(),favN=listings().filter(l=>favSet.has(String(l.sku))).length;const rootOn=!NAV.cat&&!NAV.shelf&&!NAV.favs&&!NAV.deals&&!NAV.all;
  const dealN=dealsOf().length;
  return '<div class="sp3-tabrow" role="tablist" aria-label="Shop departments">'+
      '<button type="button" role="tab" aria-selected="'+rootOn+'" class="sp3-tab'+(rootOn?' on':'')+'" data-spnav="cats">Shop home</button>'+
      (dealN?'<button type="button" role="tab" aria-selected="'+NAV.deals+'" class="sp3-tab sp3-dealtab'+(NAV.deals?' on':'')+'" data-spnav="deals">Deals ('+dealN+')</button>':'')+
      '<button type="button" role="tab" aria-selected="'+NAV.all+'" class="sp3-tab'+(NAV.all?' on':'')+'" data-spnav="all">All ('+total+')</button>'+(favN?'<button type="button" role="tab" aria-selected="'+NAV.favs+'" class="sp3-tab sp3-favtab'+(NAV.favs?' on':'')+'" data-spnav="favs">♥ Favourites ('+favN+')</button>':'')+
      groups.map(([c])=>'<button type="button" role="tab" aria-selected="'+(NAV.cat===c)+'" class="sp3-tab'+(NAV.cat===c?' on':'')+'" data-spnav="cat" data-cat="'+esc(c)+'">'+esc(catLabel(c).replace(/\s*\(18\+\)/,''))+'</button>').join('')+
    '</div>'+
    '<label class="sp3-sort"><span>Sort:</span> <select data-spsort aria-label="Sort products">'+
      '<option value="default"'+(NAV.sort==='default'?' selected':'')+'>Popular</option>'+
      '<option value="price"'+(NAV.sort==='price'?' selected':'')+'>Price: low to high</option>'+
      '<option value="price_desc"'+(NAV.sort==='price_desc'?' selected':'')+'>Price: high to low</option>'+
      '<option value="name"'+(NAV.sort==='name'?' selected':'')+'>A–Z</option>'+
    '</select></label>';
}
function storeHTML(s){
  const logo=logoOf(s),hero=heroSlotHTML(s);
  return '<div class="sp sp3">'+
    '<div class="sp-hero-slot" id="sp-hero-slot">'+hero+'</div>'+
    '<div class="sp-mhead">'+
      '<button type="button" class="sp-mback" data-spback aria-label="Back">←</button>'+
      '<b>'+esc(mobileTitle(s))+'</b>'+
      '<button type="button" class="sp-mico" data-spinfo aria-label="Store info">i</button>'+
    '</div>'+
    '<div class="sp-top'+(hero?' spx-under':'')+'">'+
      '<div class="sp3-left">'+
        '<a class="sp-back" href="/shops" data-go="/shops">← Shops</a>'+
        '<div class="sp3-brand">'+
          '<span class="sp3-logo">'+(logo?'<img src="'+esc(logo)+'" alt="'+esc(s.name)+' logo">':esc((s.name||'?')[0]))+'</span>'+
          '<div class="sp3-copy"><div class="spx-title"><h1>'+esc(s.name)+'</h1><span class="spx-verified" title="Verified local shop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.4 1.8 3-.2.9 2.9 2.5 1.7-.9 2.9.9 2.9-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7.9-2.9-.9-2.9 2.5-1.7.9-2.9 3 .2z"/><path d="m8.5 12 2.4 2.4 4.6-4.8" fill="none"/></svg>Verified local shop</span></div><p class="sp3-meta">'+metaHTML(s)+'</p>'+factsHTML(s)+'</div>'+
        '</div>'+
      '</div>'+
      '<div class="sp3-right">'+
        '<form class="sp-search sp3-search" data-spsearch>'+
          '<input id="sp_q" type="search" placeholder="Search in '+esc(s.name)+'…" value="'+esc(NAV.q)+'" autocomplete="off" aria-label="Search in '+esc(s.name)+'">'+
          '<div id="sp-sdrop">'+searchDropHTML(s)+'</div>'+
        '</form>'+
        '<span class="sp3-fulwrap" id="sp-ful">'+fulHTML(s)+'</span>'+
        '<div class="spx-acts">'+saveBtn(s)+
          '<button type="button" class="spx-act" data-spshare aria-label="Share this shop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13"/></svg><span>Share</span></button>'+
          '<button type="button" class="spx-act sp-info" data-spinfo><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/></svg><span>Store info</span></button>'+
        '</div>'+
      '</div>'+
      infoPop(s)+
    '</div>'+
    '<div class="sp3-tabs" id="sp-tabs">'+tabsHTML(s)+'</div>'+
    '<div class="sp-layout sp-body"><div class="sp-main" id="sp-main">'+mainHTML(s)+'</div><div id="sp-order-slot">'+orderCard(s)+'</div></div>'+
    '<div id="sp-qv">'+qvHTML(s)+'</div>'+
    mobileBar(s)+
  '</div>';
}

addEventListener('mastercats',()=>{
  if(typeof S!=='undefined'&&Array.isArray(S.L))S.L.forEach(x=>MasterCats.applyToListing(x));
  SUMAN_CACHE=null;paint();
});
function paint(){
  const s=A.view;if(!s||!document.querySelector('.sp'))return;
  const main=document.getElementById('sp-main');if(main)main.innerHTML=mainHTML(s);
  paintHero();
  const os=document.getElementById('sp-order-slot');if(os)os.innerHTML=orderCard(s);
  const qv=document.getElementById('sp-qv');if(qv)qv.innerHTML=qvHTML(s);
  const sd=document.getElementById('sp-sdrop');if(sd)sd.innerHTML=searchDropHTML(s);
  const tabs=document.getElementById('sp-tabs');if(tabs)tabs.innerHTML=tabsHTML(s);
  const fw=document.getElementById('sp-ful');if(fw)fw.innerHTML=fulHTML(s);
  const mh=document.querySelector('.sp-mhead b');if(mh)mh.textContent=mobileTitle(s);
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
  setTimeout(()=>{if(document.querySelector('.spx-hero'))startBannerTimer()},0);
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
  const bArr=e.target.closest('[data-spban]');if(bArr){e.preventDefault();setBanner(BANNER_IDX+(+bArr.dataset.spban));startBannerTimer();return}
  const bDot=e.target.closest('[data-spbdot]');if(bDot){e.preventDefault();setBanner(+bDot.dataset.spbdot);startBannerTimer();return}
  const bGo=e.target.closest('[data-spgo]');if(bGo){e.preventDefault();goLink(bGo.dataset.spgo);return}
  const rNav=e.target.closest('[data-sprail]');if(rNav){e.preventDefault();const r=rNav.closest('.spx-sec')?.querySelector('.spx-rail');if(r)r.scrollBy({left:(+rNav.dataset.sprail)*r.clientWidth*.9,behavior:'smooth'});return}
  if(e.target.closest('[data-spinfo]')){e.preventDefault();NAV.info=!NAV.info;paint();return}
  const sv=e.target.closest('[data-spsave]');
  if(sv){e.preventDefault();const id=String(sv.dataset.spsave);let f=[];try{f=JSON.parse(localStorage.nb_favs||'[]').map(String)}catch(_){}
    const on=!f.includes(id);f=on?f.concat(id):f.filter(x=>x!==id);localStorage.nb_favs=JSON.stringify(f);
    sv.classList.toggle('on',on);sv.setAttribute('aria-pressed',on);const t=sv.querySelector('span');if(t)t.textContent=on?'Saved':'Save';
    (window.P2&&P2.toast||window.toast||(()=>{}))(on?'Shop saved to favourites':'Removed from favourites');return}
  if(e.target.closest('[data-spshare]')){e.preventDefault();const s=A.view,url=location.origin+location.pathname;
    if(navigator.share)navigator.share({title:s?s.name:'ShopNip',url}).catch(()=>{});
    else navigator.clipboard?.writeText(url).then(()=>(window.P2&&P2.toast||window.toast||(()=>{}))('Link copied'));return}
  if(e.target.closest('[data-spback]')){e.preventDefault();
    if(NAV.q){NAV.q='';const i=document.getElementById('sp_q');if(i)i.value='';paint();return}
    if(NAV.sub){NAV.sub='';pushShopPath(A.view);paint();return}
    if(NAV.cat||NAV.all||NAV.shelf||NAV.deals||NAV.favs){NAV.cat='';NAV.sub='';NAV.shelf='';NAV.all=false;NAV.deals=false;NAV.favs=false;pushShopPath(A.view);paint();return}
    if(typeof route==='function')route('shops');else location.href='/shops';return}
  const favBtn=e.target.closest('[data-spfav]');
  if(favBtn){e.preventDefault();e.stopPropagation();toggleFav(favBtn.dataset.spfav);paint();return}
  const nav=e.target.closest('[data-spnav]');
  if(nav){e.preventDefault();
    const k=nav.dataset.spnav;
    NAV.favs=(k==='favs');NAV.deals=(k==='deals');
    if(k==='cats'||k==='favs'||k==='deals'){NAV.cat='';NAV.sub='';NAV.shelf='';NAV.all=false;if(k==='cats'){NAV.q='';const i=document.getElementById('sp_q');if(i)i.value=''}}
    if(k==='cat'){NAV.cat=nav.dataset.cat;NAV.sub='';NAV.shelf='';NAV.all=false}
    if(k==='sub'){if(nav.dataset.cat)NAV.cat=nav.dataset.cat;NAV.sub=nav.dataset.sub;NAV.all=false}
    if(k==='all'){NAV.all=true;NAV.cat='';NAV.sub='';NAV.shelf=''}
    if(k==='shelf'){NAV.shelf=nav.dataset.shelf;NAV.cat='';NAV.sub='';NAV.all=false}
    pushShopPath(A.view);paint();
    if(nav.closest('.spx-sec,.spx-hero'))document.getElementById('sp-main')?.scrollIntoView({behavior:'smooth',block:'start'});
    return}
  const qvClose=e.target.closest('[data-spqvclose]');
  if(qvClose){e.preventDefault();QV_SKU='';const qv=document.getElementById('sp-qv');if(qv)qv.innerHTML='';return}
  const qvQtyBtn=e.target.closest('[data-spqvqty]');
  if(qvQtyBtn){e.preventDefault();const sku=QV_SKU;if(!sku)return;QV_Q[sku]=Math.max(1,Math.min(99,(QV_Q[sku]||1)+(+qvQtyBtn.dataset.spqvqty||0)));const qv=document.getElementById('sp-qv');if(qv)qv.innerHTML=qvHTML(A.view);return}
  const qvAdd=e.target.closest('[data-spqvadd]');
  if(qvAdd){e.preventDefault();const l=listings().find(x=>String(x.sku)===String(qvAdd.dataset.sku));if(!l)return;const q=qvQty(l);if(window.P3&&P3.add)P3.add({listing_id:l.id,sku:l.sku,name:l.name,images:[imgOf(l)],price:priceOf(l),shop_id:l.shop_id||NAV.shop,stock:l.stock},q,qvAdd);QV_SKU='';const qv=document.getElementById('sp-qv');if(qv)qv.innerHTML='';return}
  const qvOpen=e.target.closest('[data-spqv]');
  if(qvOpen&&!e.target.closest('button,[data-spfav],[data-spadd],[data-spstep]')){e.preventDefault();QV_SKU=qvOpen.dataset.spqv;QV_Q[QV_SKU]=QV_Q[QV_SKU]||1;SDROP_Q='';const sd=document.getElementById('sp-sdrop');if(sd)sd.innerHTML='';const qv=document.getElementById('sp-qv');if(qv)qv.innerHTML=qvHTML(A.view);return}
  const sdAll=e.target.closest('[data-spsdall]');
  if(sdAll){e.preventDefault();NAV.q=SDROP_Q;SDROP_Q='';paint();return}
  if(!e.target.closest('[data-spsearch]')&&SDROP_Q){SDROP_Q='';const sd=document.getElementById('sp-sdrop');if(sd)sd.innerHTML=''}
  const ful=e.target.closest('[data-spful]');
  if(ful){e.preventDefault();NAV.ful=ful.dataset.spful;try{sessionStorage.nb_shop_ful=NAV.ful}catch(_){}try{if(typeof CO!=='undefined'&&CO)CO.f=NAV.ful}catch(_){}paint();return}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&QV_SKU){QV_SKU='';const qv=document.getElementById('sp-qv');if(qv)qv.innerHTML=''}});
document.addEventListener('submit',e=>{if(!e.target.closest('[data-spsearch]'))return;e.preventDefault();NAV.q=(document.getElementById('sp_q')?.value||'');SDROP_Q='';paint()});
document.addEventListener('input',e=>{if(e.target.id!=='sp_q')return;SDROP_Q=e.target.value;clearTimeout(V.shop._q);V.shop._q=setTimeout(()=>{if(!SDROP_Q.trim()&&NAV.q){NAV.q='';paint();return}const sd=document.getElementById('sp-sdrop');if(sd)sd.innerHTML=searchDropHTML(A.view)},100)});
document.addEventListener('change',e=>{
  if(e.target.matches('[data-spsort]')){NAV.sort=e.target.value;paint();return}
  if(e.target.matches('[data-sprep]')){setRepPref(e.target.value)}
});
document.addEventListener('mouseover',e=>{BANNER_HOVER=!!e.target.closest('.spx-hero')},{passive:true});
document.addEventListener('focusin',e=>{BANNER_HOVER=!!e.target.closest('.spx-hero')});
let SWIPE=null;
document.addEventListener('touchstart',e=>{const h=e.target.closest('.spx-hero');SWIPE=h&&e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
document.addEventListener('touchend',e=>{
  if(!SWIPE)return;const t=e.changedTouches[0],dx=t.clientX-SWIPE.x,dy=t.clientY-SWIPE.y;SWIPE=null;
  if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.5){setBanner(BANNER_IDX+(dx<0?1:-1));startBannerTimer()}
},{passive:true});

const st=document.createElement('style');st.id='p32css';st.textContent=`
.sp{color:#0f172a;font-family:'Inter',system-ui,sans-serif}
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
.sp-ph{position:relative}.sp3-fav{position:absolute;top:6px;right:6px;z-index:2;width:30px;height:30px;border-radius:999px;border:1px solid #e2e8f0;background:rgba(255,255,255,.92);color:#64748b;font-size:15px;line-height:1;cursor:pointer;display:grid;place-items:center}.sp3-fav.on{color:#e11d48;border-color:#fecdd3;background:#fff1f2}.sp3-deal{position:absolute;bottom:6px;left:6px;z-index:2;background:#0f766e;color:#fff;border-radius:999px;font-size:11px;font-weight:800;padding:3px 8px}.sp3-pr{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.sp3-was{font-size:12px;color:#94a3b8;font-weight:600}.sp3-favtab.on{background:#e11d48;border-color:#e11d48;color:#fff}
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
`;
st.textContent+="\n.sp-cats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}\n@media(max-width:900px){.sp-cats{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}}\n@media(max-width:520px){.sp-cats{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}\n.sp-cat{position:relative;display:flex!important;flex-direction:column!important;align-items:stretch!important;text-align:left!important;padding:12px 12px 14px!important;border-radius:16px!important;border:1px solid #e6ebf1!important;background:#fff!important;box-shadow:0 1px 2px rgba(15,23,42,.04)!important;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease!important;overflow:hidden}\n.sp-cat:hover{transform:translateY(-2px);border-color:#0f766e!important;box-shadow:0 10px 24px -8px rgba(15,23,42,.12)!important}\n.sp-cat .sp-thumbs{position:relative;width:100%!important;height:124px!important;border-radius:12px!important;background:linear-gradient(180deg,#ffffff 0%,#f8fafc 100%)!important;border:1px solid #f1f5f9!important;display:flex!important;align-items:center!important;justify-content:center!important;overflow:hidden;margin-bottom:10px!important}\n.sp-cat .sp-thumbs img,.sp-cat .sp-thumbs .sp-cimg{width:100%!important;height:100%!important;max-width:118px!important;max-height:118px!important;object-fit:contain!important;transition:transform .25s ease!important;display:block}\n.sp-cat:hover .sp-thumbs img{transform:scale(1.06)}\n.sp-c18{position:absolute;top:8px;right:8px;font-style:normal;font-size:10.5px;font-weight:700;letter-spacing:.02em;padding:2px 7px;border-radius:999px;background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}\n.sp-cat .sp-catcopy{display:flex!important;flex-direction:column!important;gap:2px!important;padding-right:28px!important}\n.sp-cat .sp-catcopy strong{font-size:14.5px!important;font-weight:700!important;color:#0f172a!important;line-height:1.25!important}\n.sp-cat .sp-catcopy small{font-size:12px!important;color:#64748b!important;font-weight:500!important}\n.sp-cat .sp-go{position:absolute!important;right:12px!important;bottom:14px!important;width:26px!important;height:26px!important;border-radius:999px!important;background:#f1f5f9!important;color:#0f766e!important;display:flex!important;align-items:center!important;justify-content:center!important;font-style:normal!important;font-size:17px!important;font-weight:700!important;line-height:1!important;transition:background .18s ease,color .18s ease,transform .18s ease!important}\n.sp-cat:hover .sp-go{background:#0f766e!important;color:#fff!important;transform:translateX(2px)}\n";
st.textContent+="\n.sp-step{display:inline-flex;align-items:center;gap:6px;border:1px solid #0f766e;border-radius:10px;background:#f0fdfa;padding:2px 4px;height:34px}\n.sp-step button{width:26px;height:26px;border:0;border-radius:7px;background:#fff;color:#0f766e;font:800 16px/1 inherit;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 2px rgba(15,23,42,.06)}\n.sp-step button:hover{background:#0f766e;color:#fff}\n.sp-sq{min-width:18px;text-align:center;font:700 13.5px inherit;color:#0f172a}\n";
st.textContent+="\n.sp-hero{position:relative;border-radius:18px;overflow:hidden;margin:0 0 14px;box-shadow:0 6px 24px -10px rgba(15,23,42,.22);background:#0f4c46}\n.sp-hslide{position:relative;min-height:210px;background-size:cover;background-position:right center;display:flex;align-items:center;padding:26px 52px 32px 32px}\n.sp-hgrad{position:absolute;inset:0;background:linear-gradient(90deg,rgba(9,32,30,.92) 0%,rgba(9,32,30,.72) 48%,rgba(9,32,30,.08) 100%)}\n.sp-hcopy{position:relative;z-index:1;max-width:440px;color:#fff;display:flex;flex-direction:column;align-items:flex-start;gap:8px}\n.sp-hkick{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#99f6e4;background:rgba(255,255,255,.1);padding:3px 9px;border-radius:999px}\n.sp-hcopy h2{margin:0;font-size:23px;font-weight:800;letter-spacing:-.02em;line-height:1.18;color:#fff}\n.sp-hcopy p{margin:0;font-size:13.5px;line-height:1.45;color:rgba(255,255,255,.88)}\n.sp-hbtn{margin-top:4px;border:0;border-radius:10px;background:#fff;color:#0f4c46;padding:9px 16px;font:700 13px inherit;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.15);transition:transform .15s ease,background .15s ease}\n.sp-hbtn:hover{background:#f0fdfa;transform:translateY(-1px)}\n.sp-harr{position:absolute;top:50%;transform:translateY(-50%);z-index:2;width:32px;height:32px;border-radius:999px;border:0;background:rgba(255,255,255,.9);color:#0f172a;font-size:20px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(15,23,42,.16)}\n.sp-harr.is-prev{left:10px}.sp-harr.is-next{right:10px}\n.sp-hdots{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:2;display:flex;gap:6px;padding:4px 8px;border-radius:999px;background:rgba(15,23,42,.35)}\n.sp-hdots button{width:7px;height:7px;border-radius:999px;border:0;padding:0;background:rgba(255,255,255,.5);cursor:pointer;transition:width .18s ease,background .18s ease}\n.sp-hdots button.on{width:18px;background:#fff}\n.sp-deals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0 0 18px}\n.sp-deal{display:flex;align-items:center;gap:11px;text-align:left;padding:12px 14px;border-radius:14px;border:1px solid #e6ebf1;background:#fff;cursor:pointer;font:inherit;box-shadow:0 1px 2px rgba(15,23,42,.04);transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}\n.sp-deal:hover{transform:translateY(-2px);border-color:#0f766e;box-shadow:0 8px 20px -10px rgba(15,23,42,.14)}\n.sp-dbadge{flex:none;padding:6px 9px;border-radius:10px;font-size:10.5px;font-weight:800;letter-spacing:.05em}\n.sp-deal.is-teal .sp-dbadge{background:#ccfbf1;color:#0f766e}\n.sp-deal.is-slate .sp-dbadge{background:#e2e8f0;color:#1e293b}\n.sp-deal.is-coral .sp-dbadge{background:#fee2e2;color:#b91c1c}\n.sp-dcopy{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}\n.sp-dcopy strong{font-size:13.5px;font-weight:700;color:#0f172a;line-height:1.25}\n.sp-dcopy small{font-size:11.5px;color:#64748b;line-height:1.25}\n.sp-deal i{font-style:normal;color:#0f766e;font-weight:700;font-size:15px}\n@media(max-width:860px){.sp-deals{grid-template-columns:1fr}.sp-hslide{padding:20px 42px 30px 20px;min-height:180px}.sp-hcopy h2{font-size:19px}}\n";
st.textContent+="\n/* ===== Preview 3 minimal storefront (v134) ===== */\nbody:has(.sp3){background:#fff!important}\n.sp3{max-width:1200px;margin:0 auto;color:#111827;padding-bottom:40px}\n.sp3,.sp3 *{box-sizing:border-box}\n.sp3 .sp-top{display:flex!important;align-items:center;justify-content:space-between;gap:18px 28px;flex-wrap:wrap;padding:26px 0 22px!important;border-bottom:0!important;position:relative}\n.sp3-left{display:flex;flex-direction:column;gap:10px;min-width:0;flex:1 1 420px}\n.sp3 .sp-back{align-self:flex-start;color:#6b7280!important;font-weight:500!important;font-size:13px!important;text-decoration:none}\n.sp3 .sp-back:hover{color:#0F3D2E!important}\n.sp3-brand{display:flex;align-items:center;gap:18px;min-width:0}\n.sp3-logo{flex:none;width:72px;height:72px;border-radius:50%;background:#F3F3EF;display:grid;place-items:center;overflow:hidden;font:600 26px Georgia,serif;color:#0F3D2E}\n.sp3-logo img{width:100%;height:100%;object-fit:contain;mix-blend-mode:multiply}\n.sp3-copy{min-width:0}\n.sp3 .sp3-copy h1{margin:0;font-family:Georgia,'Newsreader','Instrument Serif','Times New Roman',serif!important;font-weight:400!important;font-size:36px!important;line-height:1.1;letter-spacing:-.005em;color:#14261d}\n.sp3-meta{margin:8px 0 0;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:14px;color:#6b7280;font-weight:400}\n.sp3-dot{font-style:normal;color:#E84C3D;font-weight:700}\n.sp3-right{display:flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:flex-end}\n.sp3 .sp3-search{flex:0 1 230px}\n.sp3 .sp3-search input{width:100%;height:40px;border:1px solid #ECECE8!important;border-radius:999px!important;padding:0 16px;background:#FAFAF8!important;font-size:14px;color:#111827}\n.sp3 .sp3-search input:focus{border-color:#0F3D2E!important;box-shadow:0 0 0 3px rgba(15,61,46,.10)!important;outline:none;background:#fff!important}\n.sp3 .sp3-ful{display:inline-flex!important;gap:2px;margin:0!important;padding:3px;border:1px solid #ECECE8;border-radius:12px;background:#fff}\n.sp3 .sp3-ful button{flex:none!important;border:0!important;background:transparent!important;color:#374151!important;border-radius:9px!important;padding:8px 16px!important;font:500 14px 'Inter',system-ui,sans-serif!important;cursor:pointer}\n.sp3 .sp3-ful button.on{background:#0F3D2E!important;color:#fff!important}\n.sp3 .sp-info{height:40px;border:0!important;background:transparent!important;box-shadow:none!important;padding:0 4px!important;font:500 14px 'Inter',system-ui,sans-serif!important;color:#374151!important;cursor:pointer}\n.sp3 .sp-info:hover{color:#0F3D2E!important}\n.sp3 .sp-pop{border-color:#ECECE8!important}\n.sp3-tabs{position:sticky;top:var(--sp3-hdr-h,64px);z-index:35;display:flex;align-items:flex-end;justify-content:space-between;gap:16px;border-bottom:1px solid #ECECE8;margin:4px -16px 22px;padding:0 16px;background:rgba(255,255,255,.97);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}\n.sp3-tabrow{display:flex;gap:28px;overflow-x:auto;scrollbar-width:none;min-width:0;flex:1 1 auto}\n.sp3-tabrow::-webkit-scrollbar{display:none}\n.sp3-tab{flex:none;border:0;background:none;padding:14px 0 13px;margin:0;font:500 15px 'Inter',system-ui,sans-serif;color:#4b5563;cursor:pointer;border-bottom:2px solid transparent;white-space:nowrap}\n.sp3-tab:hover{color:#0F3D2E}\n.sp3-tab.on{color:#0F3D2E;font-weight:600;border-bottom-color:#0F3D2E}\n.sp3-sort{flex:none;display:flex;align-items:center;gap:4px;font-size:14px;color:#374151;padding-bottom:8px;white-space:nowrap}\n.sp3-sort select{border:0;background:transparent;font:500 14px 'Inter',system-ui,sans-serif;color:#111827;cursor:pointer;padding:4px 2px}\n.sp3 .sp-hero-slot{margin:0!important}\n.sp3 .sp3-hero{display:flex;align-items:center;justify-content:space-between;gap:24px;min-height:165px;border-radius:20px!important;background:linear-gradient(100deg,#EEF2EE 0%,#E6ECE6 100%)!important;box-shadow:none!important;overflow:hidden;margin:0 0 30px!important;padding:26px 40px}\n.sp3-hcopy{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-width:0}\n.sp3 .sp3-hcopy h2{margin:0;font-family:Georgia,'Newsreader','Instrument Serif','Times New Roman',serif!important;font-weight:400!important;font-size:32px!important;line-height:1.15;color:#14261d!important;letter-spacing:0}\n.sp3-hcopy p{margin:0;font-size:15px;color:#5f6b64}\n.sp3-hlink{margin-top:8px;border:0;background:none;padding:0 0 2px;font:500 14px 'Inter',system-ui,sans-serif;color:#14261d;cursor:pointer;border-bottom:1px solid #14261d}\n.sp3-himg{flex:none;width:min(42%,440px);height:150px;display:flex;align-items:center;justify-content:flex-end}\n.sp3-himg img{max-width:100%;max-height:100%;object-fit:contain;mix-blend-mode:multiply;border-radius:12px}\n.sp3 .sp-layout.sp-body{display:block!important;grid-template-columns:none!important;margin-top:0!important}\n.sp3 .sp-order{display:none!important}\n.sp3 .sp-grid{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:28px 22px!important}\n.sp3 .sp-pc{border:0!important;background:transparent!important;box-shadow:none!important;border-radius:0!important;padding:0!important;display:flex!important;flex-direction:column!important;height:auto!important;transform:none!important}\n.sp3 .sp-pc:hover{transform:none!important;box-shadow:none!important;border:0!important}\n.sp3 .sp-pc .sp-ph{height:210px!important;min-height:0!important;max-height:none!important;flex:none!important;border-radius:18px;background:#F5F5F2!important;padding:18px!important;display:flex!important;align-items:center;justify-content:center;overflow:hidden;width:auto!important}\n.sp3 .sp-pc .sp-ph img{max-width:100%!important;max-height:100%!important;object-fit:contain!important;mix-blend-mode:multiply}\n.sp3 .sp-pc h3{margin:14px 0 0!important;font-size:15px!important;font-weight:500!important;line-height:1.35!important;color:#111827;min-height:0!important}\n.sp3-pack{display:block;margin-top:3px;font-size:13px;color:#6b7280}\n.sp3 .sp-pc .sp-pf{margin-top:10px!important;display:flex!important;align-items:center;justify-content:space-between;gap:8px}\n.sp3 .sp-pf b{font-size:16px!important;font-weight:700;color:#111827}\n.sp3 .sp3-plus{width:36px!important;height:36px!important;min-width:36px!important;border-radius:50%!important;border:1px solid #E5E5E0!important;background:#fff!important;color:#111827!important;font:400 20px/1 'Inter',system-ui,sans-serif!important;padding:0!important;box-shadow:none!important;transition:background .15s,color .15s,border-color .15s}\n.sp3 .sp3-plus:hover{background:#0F3D2E!important;border-color:#0F3D2E!important;color:#fff!important}\n.sp3 .sp3-oos{border:0!important;background:transparent!important;color:#9ca3af!important;font-size:12px!important;min-width:0!important;padding:0!important}\n.sp3 .sp3-step{display:inline-flex;align-items:center;gap:2px;height:36px!important;border:0!important;border-radius:999px!important;background:#0F3D2E!important;padding:0 4px!important;color:#fff}\n.sp3 .sp3-step button{width:28px;height:28px;border:0;border-radius:50%;background:transparent!important;color:#fff!important;font-size:17px;cursor:pointer}\n.sp3 .sp3-step .sp-sq{min-width:18px;text-align:center;color:#fff;font-weight:600;font-size:14px}\n.sp3 .sp-pills{margin:0 0 20px}\n.sp3 .sp-pill{border-color:#ECECE8!important;background:#fff!important}\n.sp3 .sp-pill.on{border-color:#0F3D2E!important;color:#0F3D2E!important;background:#EEF2EE!important}\n.sp3 .sp-crumb button{color:#0F3D2E!important}\n.sp3 .sp-mbar.sp3-pill{position:fixed!important;left:50%!important;right:auto!important;bottom:20px!important;transform:translateX(-50%);z-index:60!important;display:flex!important;align-items:center;gap:22px;background:#0F3D2E!important;color:#fff;border:0!important;border-radius:999px!important;padding:8px 8px 8px 22px!important;box-shadow:0 12px 30px -10px rgba(15,61,46,.55)!important;white-space:nowrap}\n.sp3-pilltxt{font-size:14px;font-weight:500;color:#fff}\n.sp3 .sp3-pill button{border:0!important;background:#fff!important;color:#0F3D2E!important;border-radius:999px!important;padding:10px 18px!important;font:600 14px 'Inter',system-ui,sans-serif!important;box-shadow:none!important;cursor:pointer}\nbody:has(.sp3){padding-bottom:110px!important}\n@media(max-width:1023px){.sp3 .sp-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}}\n@media(max-width:767px){\n  .sp3 .sp-mhead{display:none!important}\n  .sp3 .sp-top{padding:14px 0 14px!important;gap:12px}\n  .sp3-logo{width:54px;height:54px}\n  .sp3 .sp3-copy h1{font-size:26px!important}\n  .sp3-meta{font-size:12.5px;gap:6px}\n  .sp3-right{width:100%;justify-content:flex-start;gap:10px}\n  .sp3 .sp3-search{flex:1 1 100%;order:3}\n  .sp3-tabs{gap:10px;margin-bottom:16px}\n  .sp3-tabrow{gap:20px}\n  .sp3-tab{font-size:14px;padding:12px 0 11px}\n  .sp3 .sp3-hero{padding:20px;min-height:0;margin-bottom:20px!important}\n  .sp3 .sp3-hcopy h2{font-size:24px!important}\n  .sp3-himg{display:none}\n  .sp3 .sp-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:22px 14px!important}\n  .sp3 .sp-pc .sp-ph{height:150px!important;padding:12px!important;border-radius:16px}\n  .sp3 .sp-pc h3{font-size:14px!important;margin-top:10px!important}\n  .sp3 .sp-mbar.sp3-pill{bottom:calc(84px + env(safe-area-inset-bottom,0px))!important}\n  body:has(.sp3){padding-bottom:190px!important}\n}\n";
st.textContent+=`
/* ===== Shop home: banners, category tiles, deals and category rails ===== */
.sp3 #sp-main{scroll-margin-top:calc(var(--sp3-hdr-h,64px) + 64px)}
.spx-hero{position:relative;overflow:hidden;border-radius:22px;margin:0 0 34px;background:#0F3D2E;isolation:isolate}
.spx-track{display:flex;transition:transform .55s cubic-bezier(.22,.61,.36,1)}
.spx-slide{flex:0 0 100%;position:relative;min-height:300px;display:flex;align-items:center;justify-content:space-between;gap:24px;padding:40px 64px;cursor:pointer;overflow:hidden}
.spx-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:right center;z-index:0}
.spx-shade{position:absolute;inset:0;z-index:0;background:linear-gradient(90deg,rgba(8,28,22,.80) 0%,rgba(8,28,22,.50) 42%,rgba(8,28,22,0) 68%)}
.spx-copy{position:relative;z-index:1;max-width:480px;color:#fff;display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.spx-kick{font:600 11.5px 'Inter',system-ui,sans-serif;letter-spacing:.09em;text-transform:uppercase;color:#d1fae5;background:rgba(255,255,255,.14);padding:4px 10px;border-radius:999px}
.sp3 .spx-copy h2{margin:0;font-family:Georgia,'Newsreader','Times New Roman',serif;font-weight:400;font-size:40px;line-height:1.08;letter-spacing:-.005em;color:#fff}
.spx-copy p{margin:0;font-size:15.5px;line-height:1.5;color:rgba(255,255,255,.9)}
.spx-cta{margin-top:8px;border:0;border-radius:999px;background:#fff;color:#0F3D2E;padding:12px 22px;font:600 14px 'Inter',system-ui,sans-serif;cursor:pointer;transition:transform .15s ease,box-shadow .15s ease}
.spx-cta:hover{transform:translateY(-1px);box-shadow:0 8px 18px -8px rgba(0,0,0,.35)}
.spx-slide:not(.is-photo){background:#E8F0EA}
.spx-slide.tone-coral:not(.is-photo){background:linear-gradient(110deg,#FDEDE7 0%,#FADBD0 100%)}
.spx-slide.tone-lime:not(.is-photo){background:linear-gradient(110deg,#F1F7E2 0%,#E2EFC6 100%)}
.spx-slide.tone-gold:not(.is-photo){background:linear-gradient(110deg,#FCF4DF 0%,#F7E6B8 100%)}
.spx-slide.tone-teal:not(.is-photo){background:linear-gradient(110deg,#EEF4EF 0%,#DCE9E0 100%)}
.spx-slide.tone-night:not(.is-photo){background:linear-gradient(110deg,#13223A 0%,#1E3A5F 100%)}
.spx-slide:not(.is-photo):not(.tone-night) .spx-copy{color:#14261d}
.sp3 .spx-slide:not(.is-photo):not(.tone-night) .spx-copy h2{color:#14261d}
.spx-slide:not(.is-photo):not(.tone-night) .spx-copy p{color:#4b5563}
.spx-slide:not(.is-photo):not(.tone-night) .spx-kick{background:rgba(15,61,46,.08);color:#0F3D2E}
.spx-slide:not(.is-photo):not(.tone-night) .spx-cta{background:#0F3D2E;color:#fff}
.spx-slide.tone-coral:not(.is-photo) .spx-kick{background:rgba(232,76,61,.12);color:#B42318}
.spx-pimg{position:relative;flex:none;width:min(40%,340px);height:240px;display:flex;align-items:center;justify-content:center}
.spx-pimg::before{content:'';position:absolute;width:230px;height:230px;border-radius:50%;background:rgba(255,255,255,.75)}
.spx-pimg img{position:relative;max-width:72%;max-height:86%;object-fit:contain;mix-blend-mode:multiply}
.spx-arr{position:absolute;top:50%;transform:translateY(-50%);z-index:3;width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.94);color:#0F3D2E;font:400 26px/1 'Inter',system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s ease;box-shadow:0 4px 14px -6px rgba(15,23,42,.35)}
.spx-hero:hover .spx-arr,.spx-arr:focus-visible{opacity:1}
.spx-arr.is-prev{left:14px}.spx-arr.is-next{right:14px}
.spx-dots{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:3;display:flex;gap:6px;padding:5px 9px;border-radius:999px;background:rgba(15,23,42,.28)}
.spx-dots button{width:8px;height:8px;border-radius:999px;border:0;padding:0;background:rgba(255,255,255,.55);cursor:pointer;transition:width .2s ease,background .2s ease}
.spx-dots button.on{width:22px;background:#fff}
.spx-sec{margin:0 0 38px}
.spx-h{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin:0 0 16px}
.sp3 .spx-h h2{margin:0;font-family:Georgia,'Newsreader','Times New Roman',serif;font-weight:400;font-size:27px;line-height:1.15;color:#14261d}
.spx-h small{display:block;margin-top:4px;font-size:13px;color:#6b7280}
.spx-all{flex:none;border:0;background:none;font:600 14px 'Inter',system-ui,sans-serif;color:#0F3D2E;cursor:pointer;padding:6px 0;white-space:nowrap}
.spx-all:hover{text-decoration:underline;text-underline-offset:3px}
.spx-cats{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:20px 16px}
.spx-cat{display:flex;flex-direction:column;align-items:flex-start;gap:2px;border:0;background:none;padding:0;text-align:left;cursor:pointer;font:inherit;color:inherit;min-width:0}
.spx-cimg{position:relative;width:100%;aspect-ratio:1;border-radius:20px;background:#F5F5F2;display:flex;align-items:center;justify-content:center;overflow:hidden;margin-bottom:10px;transition:background .2s ease}
.spx-cimg img{width:72%;height:72%;object-fit:contain;mix-blend-mode:multiply;transition:transform .25s ease}
.spx-cat:hover .spx-cimg{background:#EAF0EA}
.spx-cat:hover .spx-cimg img{transform:scale(1.06)}
.spx-cat strong{font:600 14.5px 'Inter',system-ui,sans-serif;color:#111827;line-height:1.3}
.spx-cat small{font-size:12.5px;color:#6b7280}
.spx-rail{display:grid;grid-auto-flow:column;grid-auto-columns:calc((100% - 4*20px)/5);gap:20px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding-bottom:4px;overscroll-behavior-x:contain}
.spx-rail::-webkit-scrollbar{display:none}
.spx-ri{scroll-snap-align:start;min-width:0}
.spx-ri .sp-pc{height:100%}
.spx-deals{background:#FFF5F1;border-radius:22px;padding:24px 24px 20px}
.sp3 .spx-deals .sp-pc .sp-ph{background:#fff!important}
.spx-deals .sp3-deal{background:#E84C3D}
.sp3 .sp3-dealtab{color:#C2410C}
.sp3 .sp3-dealtab.on{color:#C2410C;border-bottom-color:#E84C3D}
@media(max-width:1023px){.spx-rail{grid-auto-columns:calc((100% - 3*18px)/4);gap:18px}.spx-slide{padding:32px 44px}.sp3 .spx-copy h2{font-size:34px}}
@media(max-width:767px){
  .spx-hero{border-radius:18px;margin:0 0 26px}
  .spx-slide{min-height:250px;padding:24px 20px 46px;align-items:flex-end}
  .spx-shade{background:linear-gradient(90deg,rgba(8,28,22,.86) 0%,rgba(8,28,22,.62) 55%,rgba(8,28,22,.2) 100%)}
  .spx-copy{max-width:100%;gap:8px}
  .spx-slide.is-product .spx-copy{max-width:62%}
  .sp3 .spx-copy h2{font-size:26px}
  .spx-copy p{font-size:13.5px}
  .spx-cta{padding:10px 18px;font-size:13.5px}
  .spx-pimg{position:absolute;right:8px;top:22px;width:140px;height:140px}
  .spx-pimg::before{width:130px;height:130px}
  .spx-arr{display:none}
  .spx-sec{margin:0 0 30px}
  .sp3 .spx-h h2{font-size:22px}
  .spx-cats{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:104px;gap:12px;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:0 16px 4px}
  .spx-cats::-webkit-scrollbar{display:none}
  .spx-cimg{border-radius:16px;margin-bottom:8px}
  .spx-cat strong{font-size:13px}
  .spx-cat small{font-size:11.5px}
  .spx-rail{grid-auto-columns:44%;gap:14px;margin:0 -16px;padding:0 16px 4px;scroll-padding:0 16px}
  .spx-deals{padding:18px 16px 14px;margin-left:-4px;margin-right:-4px}
  .spx-deals .spx-rail{margin:0 -16px;padding:0 16px 4px}
}
`;
st.textContent+=`
/* ===== Shop home: premium polish ===== */
.sp3 .sp-top{margin-top:14px;padding:26px 30px!important;border-radius:26px;background:radial-gradient(120% 140% at 0% 0%,#F1F6F1 0%,#F8F8F4 55%,#FBFAF6 100%);border:1px solid #ECEEE7!important;margin-bottom:6px}
.sp3 .sp-top .sp-back{font-size:12.5px!important;letter-spacing:.01em}
.sp3 .sp3-logo{width:88px;height:88px;background:#fff;box-shadow:0 0 0 5px #fff,0 0 0 6px #E6E9E1,0 14px 30px -14px rgba(15,61,46,.45)}
.sp3 .sp3-copy h1{font-size:40px!important}
.sp3 .sp3-meta{gap:10px;margin-top:10px}
.spx-open{display:inline-flex;align-items:center;gap:7px;padding:5px 11px;border-radius:999px;font:600 12.5px 'Inter',system-ui,sans-serif;letter-spacing:.01em}
.spx-mi{display:inline-flex;align-items:center;gap:10px;white-space:nowrap}
.spx-open i{width:7px;height:7px;border-radius:50%;background:currentColor}
.spx-open.is-open{background:#E7F5EC;color:#15803D}
.spx-open.is-open i{box-shadow:0 0 0 0 rgba(21,128,61,.45);animation:spxPulse 2.2s ease-out infinite}
.spx-open.is-shut{background:#FDECEC;color:#B42318}
@keyframes spxPulse{0%{box-shadow:0 0 0 0 rgba(21,128,61,.45)}70%{box-shadow:0 0 0 7px rgba(21,128,61,0)}100%{box-shadow:0 0 0 0 rgba(21,128,61,0)}}
.sp3 .sp3-search input{background:#fff!important;height:44px;box-shadow:0 1px 2px rgba(15,23,42,.04)}
.spx-hero{border-radius:28px;box-shadow:0 30px 60px -36px rgba(15,61,46,.55);margin-bottom:22px}
.spx-slide{min-height:380px;padding:48px 72px 64px}
.spx-slide .spx-bg{transform:scale(1.08);transition:transform 8s cubic-bezier(.2,.6,.3,1)}
.spx-slide:not([aria-hidden]) .spx-bg{transform:scale(1)}
.spx-slide .spx-copy{opacity:0;transform:translateY(14px);transition:opacity .6s ease .15s,transform .6s ease .15s}
.spx-slide:not([aria-hidden]) .spx-copy{opacity:1;transform:none}
.sp3 .spx-copy h2{font-size:48px;line-height:1.04}
.spx-copy p{font-size:16px;max-width:420px}
.spx-kick{backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.18)}
.spx-cta{padding:14px 26px;font-size:14.5px;box-shadow:0 10px 24px -12px rgba(0,0,0,.45)}
.spx-cta span{display:inline-block;transition:transform .2s ease}
.spx-cta:hover span{transform:translateX(3px)}
.spx-pimg{width:min(42%,380px);height:290px}
.spx-pimg::before{width:280px;height:280px;background:radial-gradient(circle,#fff 0%,rgba(255,255,255,.75) 60%,rgba(255,255,255,0) 72%)}
.spx-dots{left:72px;bottom:26px;transform:none;gap:8px;padding:0;background:none;align-items:center}
.spx-count{margin-right:8px;font:500 12px 'Inter',system-ui,sans-serif;color:rgba(255,255,255,.75);letter-spacing:.06em}
.spx-count b{color:#fff;font-weight:700}
.spx-dots button{position:relative;width:34px;height:3px;border-radius:3px;background:rgba(255,255,255,.35);overflow:hidden}
.spx-dots button.on{width:52px;background:rgba(255,255,255,.35)}
.spx-dots button i{position:absolute;inset:0;width:0;background:#fff;border-radius:3px}
.spx-dots button.on i{animation:spxFill 6.5s linear forwards}
.spx-hero:hover .spx-dots button.on i{animation-play-state:paused}
@keyframes spxFill{to{width:100%}}
.spx-hero:has(.spx-slide:not([aria-hidden]):not(.is-photo):not(.tone-night)) .spx-count{color:rgba(20,38,29,.6)}
.spx-hero:has(.spx-slide:not([aria-hidden]):not(.is-photo):not(.tone-night)) .spx-count b{color:#14261d}
.spx-hero:has(.spx-slide:not([aria-hidden]):not(.is-photo):not(.tone-night)) .spx-dots button{background:rgba(20,38,29,.16)}
.spx-hero:has(.spx-slide:not([aria-hidden]):not(.is-photo):not(.tone-night)) .spx-dots button i{background:#0F3D2E}
.spx-arr{width:48px;height:48px;background:rgba(255,255,255,.18);color:#fff;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.3);box-shadow:none}
.spx-arr:hover{background:#fff;color:#0F3D2E}
.spx-trust{list-style:none;margin:0 0 44px;padding:6px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;border:1px solid #ECEEE7;border-radius:20px;background:#fff}
.spx-trust li{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;min-width:0}
.spx-trust li+li{box-shadow:-1px 0 0 #F0F1EC}
.spx-tic{flex:none;width:38px;height:38px;border-radius:12px;background:#EEF3EC;color:#0F3D2E;display:grid;place-items:center}
.spx-tic svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.spx-trust b{display:block;font:600 13.5px 'Inter',system-ui,sans-serif;color:#111827}
.spx-trust small{display:block;font-size:12px;color:#6b7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.spx-sec{margin-bottom:52px}
.spx-eye{display:block;margin-bottom:6px;font:600 11px 'Inter',system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#8A7A5C}
.sp3 .spx-h h2{font-size:32px}
.spx-h{margin-bottom:20px}
.spx-hact{display:flex;align-items:center;gap:10px}
.spx-all{padding:9px 16px;border:1px solid #DCE0D7;border-radius:999px;background:#fff;transition:background .15s,border-color .15s,color .15s}
.spx-all:hover{text-decoration:none;background:#0F3D2E;border-color:#0F3D2E;color:#fff}
.spx-rnav{display:flex;gap:6px}
.spx-rnav button{width:38px;height:38px;border-radius:50%;border:1px solid #DCE0D7;background:#fff;color:#14261d;font:400 20px/1 'Inter',system-ui,sans-serif;cursor:pointer;display:grid;place-items:center;transition:background .15s,color .15s,border-color .15s}
.spx-rnav button:hover{background:#14261d;border-color:#14261d;color:#fff}
.spx-cats{grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:24px 18px}
.spx-cimg{aspect-ratio:4/5;border-radius:24px;margin-bottom:12px;transition:transform .25s ease,box-shadow .25s ease}
.spx-cimg img{width:70%;height:62%}
.spx-cat:hover .spx-cimg{transform:translateY(-4px);box-shadow:0 22px 34px -22px rgba(15,61,46,.45);background-image:linear-gradient(rgba(255,255,255,0),rgba(255,255,255,0))}
.spx-cgo{position:absolute;right:12px;bottom:12px;width:34px;height:34px;border-radius:50%;background:#fff;color:#0F3D2E;font-style:normal;font-weight:600;display:grid;place-items:center;opacity:0;transform:translateY(6px);transition:opacity .2s ease,transform .2s ease;box-shadow:0 6px 14px -8px rgba(15,23,42,.35)}
.spx-cat:hover .spx-cgo{opacity:1;transform:none}
.spx-cat strong{font-size:15px}
.spx-deals{background:linear-gradient(160deg,#FFF6F1 0%,#FDEDE5 100%);border:1px solid #F8DDD1;border-radius:28px;padding:30px 30px 24px}
.spx-deals .spx-eye{color:#C2410C}
.sp3 .sp-pc .sp-ph{transition:background .2s ease}
.sp3 .sp-pc .sp-ph img{transition:transform .35s ease}
.sp3 .sp-pc:hover .sp-ph{background:#EFEFEA!important}
.sp3 .sp-pc:hover .sp-ph img{transform:scale(1.05)}
.sp3 .spx-deals .sp-pc:hover .sp-ph{background:#fff!important}
@media(max-width:1023px){.spx-trust{grid-template-columns:repeat(2,minmax(0,1fr))}.spx-trust li:nth-child(3){box-shadow:none}.spx-slide{padding:40px 48px 60px}.spx-dots{left:48px}.sp3 .spx-copy h2{font-size:38px}}
@media(max-width:767px){
  .sp3 .sp-top{padding:18px!important;border-radius:20px;margin-top:8px}
  .sp3 .sp3-logo{width:60px;height:60px;box-shadow:0 0 0 3px #fff,0 0 0 4px #E6E9E1}
  .sp3 .sp3-copy h1{font-size:28px!important}
  .sp3 .sp3-meta{gap:4px 12px}
  .spx-mi .sp3-dot{display:none}
  .spx-hero{border-radius:20px;margin-bottom:16px}
  .spx-slide{min-height:300px;padding:24px 20px 56px}
  .sp3 .spx-copy h2{font-size:28px}
  .spx-copy p{font-size:13.5px}
  .spx-dots{left:20px;bottom:20px}
  .spx-dots button{width:22px}.spx-dots button.on{width:36px}
  .spx-pimg{width:140px;height:140px}
  .spx-pimg::before{width:140px;height:140px}
  .spx-trust{display:flex;overflow-x:auto;scrollbar-width:none;margin:0 -16px 32px;padding:0 16px;border:0;border-radius:0;background:none;gap:10px}
  .spx-trust::-webkit-scrollbar{display:none}
  .spx-trust li{flex:0 0 auto;border:1px solid #ECEEE7;background:#fff;padding:10px 12px}
  .spx-trust li+li{box-shadow:none}
  .spx-sec{margin-bottom:36px}
  .sp3 .spx-h h2{font-size:24px}
  .spx-rnav{display:none}
  .spx-all{padding:7px 12px;font-size:13px}
  .spx-cats{grid-template-columns:none;grid-auto-columns:118px;gap:14px}
  .spx-cimg{border-radius:18px}
  .spx-cgo{display:none}
  .spx-deals{border-radius:22px;padding:20px 16px 16px}
}
@media(prefers-reduced-motion:reduce){.spx-slide .spx-bg,.spx-slide .spx-copy,.spx-track{transition:none!important}.spx-open.is-open i,.spx-dots button.on i{animation:none!important}.spx-dots button.on i{width:100%}}
`;
st.textContent+=`
/* ===== Storefront top: banner with overlapping shop identity ===== */
.sp3 .sp-hero-slot:not(:empty){margin-top:16px!important}
.sp3 .sp-hero-slot .spx-hero{margin-bottom:0;border-radius:30px}
.sp3 .sp-hero-slot .spx-slide{min-height:440px;padding:100px 80px 100px}
.sp3 .sp3-meta{gap:6px 16px}
.spx-mi .sp3-dot{display:none}
.spx-mi{color:#6b7280}
.spx-back{position:absolute;top:20px;left:20px;z-index:4;display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff;font:600 13px 'Inter',system-ui,sans-serif;text-decoration:none;transition:background .15s,color .15s}
.spx-back:hover{background:#fff;color:#0F3D2E}
.spx-hero:has(.spx-slide:not([aria-hidden]):not(.is-photo):not(.tone-night)) .spx-back{background:rgba(255,255,255,.7);border-color:rgba(15,61,46,.12);color:#14261d}
.sp3 .sp-hero-slot .spx-dots{left:auto;right:40px;bottom:30px}
.sp3 .sp-top.spx-under{margin-top:-56px;position:relative;z-index:5;pointer-events:none;padding:0 8px 26px 36px!important;background:none!important;border:0!important;border-radius:0;align-items:flex-end}
.sp3 .sp-top.spx-under .sp3-logo,.sp3 .sp-top.spx-under .sp3-copy,.sp3 .sp-top.spx-under .sp3-right,.sp3 .sp-top.spx-under .sp-pop{pointer-events:auto}
.sp3 .sp-top.spx-under .sp-back{display:none}
.sp3 .sp-top.spx-under .sp3-brand{align-items:flex-start;gap:22px}
.sp3 .sp-top.spx-under .sp3-logo{position:relative;width:112px;height:112px;box-shadow:0 0 0 6px #fff,0 18px 36px -16px rgba(15,61,46,.5)}
.sp3 .sp-top.spx-under .sp3-copy{padding-top:70px}
.sp3 .sp-top.spx-under .sp3-copy h1{font-size:44px!important}
.sp3 .sp-top.spx-under .sp3-right{padding-bottom:6px}
.spx-cats.is-fit{grid-template-columns:repeat(var(--n),minmax(0,1fr))}
.spx-cats.is-fit .spx-cimg{aspect-ratio:1/1.08}
.spx-trust{margin-top:4px}
@media(max-width:1023px){
  .sp3 .sp-hero-slot .spx-slide{min-height:360px;padding:48px 48px 88px}
  .spx-cats.is-fit{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
}
@media(max-width:767px){
  .sp3 .sp-hero-slot:not(:empty){margin:8px -4px 0!important}
  .sp3 .sp-hero-slot .spx-hero{border-radius:22px}
  .sp3 .sp-hero-slot .spx-slide{min-height:320px;padding:64px 20px 64px}
  .spx-back{top:14px;left:14px;padding:6px 12px;font-size:12px}
  .sp3 .sp-hero-slot .spx-dots{right:20px;bottom:22px}
  .sp3 .sp-top.spx-under{margin-top:-38px;padding:0 4px 16px 16px!important}
  .sp3 .sp-top.spx-under .sp3-brand{gap:14px}
  .sp3 .sp-top.spx-under .sp3-logo{width:76px;height:76px;box-shadow:0 0 0 4px #fff,0 10px 22px -12px rgba(15,61,46,.5)}
  .sp3 .sp-top.spx-under .sp3-copy{padding-top:46px}
  .sp3 .sp-top.spx-under .sp3-copy h1{font-size:28px!important}
  .spx-cats.is-fit{grid-template-columns:none}
}
/* ===== Competitor-beating features: quick-view, live search, closed banner, desktop mini-basket ===== */
.sp3 .sp-pc .sp-ph,.sp3 .sp-pc h3{cursor:pointer}
.sp3 .sp3-search{position:relative}
.spx-sdrop{position:absolute;top:calc(100% + 6px);left:0;right:0;min-width:300px;z-index:80;background:#fff;border:1px solid #E5E7EB;border-radius:16px;box-shadow:0 20px 44px -16px rgba(15,23,42,.28);overflow:hidden}
.spx-sdrow{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid #F1F5F9}
.spx-sdrow:last-of-type{border-bottom:0}
.spx-sdrow img{width:44px;height:44px;object-fit:contain;border-radius:8px;background:#F5F5F2;padding:4px;flex:none;cursor:pointer}
.spx-sdinfo{flex:1;min-width:0;cursor:pointer}
.spx-sdinfo b{display:block;font-size:13px;font-weight:600;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.spx-sdinfo span{font-size:13px;font-weight:700;color:#0F3D2E}
.spx-sdinfo s{font-size:11.5px;color:#94a3b8;font-weight:500;margin-left:4px}
.spx-sdall{display:block;width:100%;border:0;border-top:1px solid #F1F5F9;background:#F8FAF8;color:#0F3D2E;padding:10px 14px;font:600 13px 'Inter',system-ui,sans-serif;cursor:pointer;text-align:center}
.spx-sdall:hover{background:#EEF3EC}
.spx-sdempty{padding:16px;text-align:center;font-size:13px;color:#6b7280}
.spx-closed{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 16px;margin:0 0 18px;padding:14px 18px;border-radius:16px;background:#FFF7ED;border:1px solid #FED7AA;color:#9A3412}
.spx-closed.is-perm{background:#FEF2F2;border-color:#FECACA;color:#991B1B}
.spx-closed b{font:700 14px 'Inter',system-ui,sans-serif}
.spx-closed span{font-size:13px;color:#7C2D12}
.spx-qvbg{position:fixed;inset:0;z-index:120;background:rgba(15,23,42,.52);backdrop-filter:blur(4px);display:grid;place-items:center;padding:16px}
.spx-qv{position:relative;width:min(760px,100%);max-height:90vh;overflow:auto;background:#fff;border-radius:24px;display:grid;grid-template-columns:1fr 1fr;gap:24px;padding:28px;box-shadow:0 30px 70px -20px rgba(15,23,42,.45)}
.spx-qvx{position:absolute;top:14px;right:14px;width:36px;height:36px;border-radius:50%;border:1px solid #E5E7EB;background:#fff;font-size:22px;line-height:1;cursor:pointer;color:#475569;display:grid;place-items:center}
.spx-qvim{position:relative;background:#F5F5F2;border-radius:18px;min-height:280px;display:flex;align-items:center;justify-content:center;padding:24px}
.spx-qvim img{max-width:100%;max-height:280px;object-fit:contain;mix-blend-mode:multiply}
.spx-qvbd{display:flex;flex-direction:column;gap:8px;justify-content:center}
.spx-qvbd h3{margin:0;font-family:Georgia,'Newsreader',serif;font-weight:400;font-size:24px;line-height:1.2;color:#14261d}
.spx-qvpk{margin:0;font-size:13.5px;color:#6b7280}
.spx-qvpr{display:flex;align-items:baseline;gap:10px;margin:6px 0}
.spx-qvpr b{font-size:24px;font-weight:700;color:#111827}
.spx-qvst{font-size:12px;font-weight:600;padding:3px 9px;border-radius:999px}
.spx-qvst.ok{background:#E7F5EC;color:#15803D}
.spx-qvst.no{background:#FDECEC;color:#B42318}
.spx-qvds{margin:4px 0;font-size:13.5px;line-height:1.5;color:#475569}
.spx-qvnote{margin:4px 0 8px;font-size:12.5px;color:#0F3D2E;background:#EEF3EC;padding:8px 12px;border-radius:10px;font-weight:500}
.spx-qvact{margin-top:4px}
.spx-mbnote{font-style:normal;opacity:.88;font-size:12.5px;margin-left:4px}
.spx-rep{display:flex;flex-direction:column;gap:5px;margin:10px 0 12px;font-size:12px;color:#64748b}
.spx-rep select{border:1px solid #E5E7EB;border-radius:9px;padding:7px 9px;font:500 12.5px 'Inter',system-ui,sans-serif;color:#111827;background:#FAFAF8}
@media(min-width:1100px){
  .sp3 .sp-layout.sp-body{display:grid!important;grid-template-columns:minmax(0,1fr) 300px!important;gap:28px;align-items:start}
  .sp3 .sp-order{display:block!important;position:sticky;top:calc(var(--sp3-hdr-h,64px) + 74px);border:1px solid #ECEEE7;border-radius:22px;padding:18px;background:#fff;box-shadow:0 12px 30px -22px rgba(15,61,46,.35)}
  .sp3 .sp-order .sp-ful button.on{background:#0F3D2E;border-color:#0F3D2E;color:#fff}
  .sp3 .sp-order .sp-check{background:#0F3D2E;border-radius:12px;padding:12px 14px;font-weight:600}
  .sp3 .sp-order .sp-bar i{background:#0F3D2E}
  .sp3 .sp-mbar.sp3-pill{display:none!important}
}
@media(max-width:767px){
  .spx-qv{grid-template-columns:1fr;padding:20px;gap:16px}
  .spx-qvim{min-height:190px;padding:16px}
  .spx-sdrop{min-width:0}
}
`;
document.head.appendChild(st);
function basketCount(){return (S.basket||[]).reduce((a,b)=>a+(+b.qty||0),0)}
function defaultTabs(){
  return ['home','search','basket','orders','account'].map(t=>`<button data-t="${t}">${typeof svg==='function'?svg(t):''}${t[0].toUpperCase()+t.slice(1)}${t==='basket'?'<b class="badge hidden" data-bc>0</b>':''}</button>`).join('');
}
function paintMobileNav(){
  const tabs=document.getElementById('tabs');if(!tabs)return;
  document.body.classList.remove('sn-mnav');
  if(tabs.dataset.snm==='1'||!tabs.children.length){tabs.innerHTML=defaultTabs();tabs.dataset.snm='0';if(typeof saveB==='function')saveB()}
  const page=(typeof cur!=='undefined'&&cur&&cur[0])||'';
  tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.t===(page==='shops'||page==='shop'?'home':page==='search'||page==='products'?'search':page)));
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
      if(line.stock!=null&&next>line.stock&&!(window.nbFoodShopId&&nbFoodShopId(line.shop_id))){if(typeof toast==='function')toast('Only '+line.stock+' in stock');return}
      line.qty=next;
    }
  }
  const origin=(delta>0&&window.Ninja&&Ninja.mark)?Ninja.mark(btn,prod||line):btn;
  if(delta>0&&prod)rememberSku(shop.id,prod.sku);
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

/* sticky shop basket (desktop) */
(function(){if(document.getElementById('spbcss'))return;const c=document.createElement('style');c.id='spbcss';c.textContent=`
@media(min-width:1100px){
.sp3 .sp-order.spb,.sp .sp-order.spb{display:flex!important;flex-direction:column;gap:12px;padding:18px!important;border:1px solid #E7EAE4!important;border-radius:20px!important;background:#fff!important;box-shadow:0 1px 2px rgba(15,23,42,.04),0 18px 40px -28px rgba(15,61,46,.45)!important;max-height:calc(100vh - var(--sp3-hdr-h,64px) - 190px);font-family:'Inter',system-ui,sans-serif}
.spb .spb-h{display:flex;align-items:center;gap:12px;padding-bottom:12px;border-bottom:1px solid #F0F1EC}
.spb .sp-ologo{width:44px!important;height:44px!important;border-radius:50%!important;flex:none;border:1px solid #ECEEE7!important;background:#fff;display:grid;place-items:center;overflow:hidden;font-weight:800;color:#0F3D2E}
.spb .sp-ologo img{width:100%;height:100%;object-fit:contain}
.spb-hn{min-width:0}.spb-hn b{display:block;font-size:15.5px;font-weight:700;color:#0F172A;letter-spacing:-.01em}
.spb-hn small{display:block;font-size:12px;color:#6B7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.spb .spb-seg{display:grid!important;grid-template-columns:1fr 1fr;gap:4px!important;padding:4px;margin:0!important;background:#F3F4F0;border-radius:12px}
.spb .spb-seg button{border:0!important;background:transparent!important;color:#4B5563!important;border-radius:9px!important;padding:8px 6px!important;font:600 13px 'Inter',system-ui,sans-serif!important;cursor:pointer;transition:background .15s,color .15s}
.spb .spb-seg button.on{background:#fff!important;color:#0F3D2E!important;box-shadow:0 1px 2px rgba(15,23,42,.08),0 2px 6px -2px rgba(15,23,42,.12)}
.spb-when{display:flex;align-items:center;gap:7px;margin:0;font-size:12.5px;font-weight:500;color:#0F3D2E;background:#EEF6F1;border-radius:10px;padding:8px 10px}
.spb-when svg{width:15px;height:15px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
.spb-free small{display:block;margin-top:5px;font-size:11.5px;color:#6B7280}
.spb-t{display:flex;justify-content:space-between;align-items:baseline}.spb-t b{font-size:14px;color:#0F172A}.spb-t span{font-size:12px;color:#6B7280}
.spb .spb-lines{display:grid;gap:0!important;overflow:auto;min-height:56px;margin:0 -4px!important;padding:0 4px!important}
.spb .spb-lines li{display:grid!important;grid-template-columns:minmax(0,1fr) auto 56px;gap:10px!important;align-items:center;padding:10px 0;border-bottom:1px solid #F3F4F0}
.spb .spb-lines li:last-child{border-bottom:0}
.spb-in{min-width:0;display:grid;gap:2px}
.spb-in span{font-size:13px;line-height:1.3;color:#111827;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.spb-in small{font-size:11.5px;color:#9CA3AF}
.spb .spb-lines li>b{text-align:right;font-size:13.5px;font-weight:700;color:#0F172A}
.spb .sp-step{height:30px!important;gap:2px!important;padding:2px!important;border:1px solid #E5E7EB!important;background:#fff!important;border-radius:999px!important}
.spb .sp-step button{width:26px!important;height:26px!important;border-radius:50%!important;background:#F3F4F0!important;color:#0F3D2E!important;box-shadow:none!important;font-size:15px!important}
.spb .sp-step button:hover{background:#0F3D2E!important;color:#fff!important}
.spb .sp-sq{min-width:20px!important;font-size:13px!important}
.spb-sum{display:grid;gap:6px;padding:12px 0 0;border-top:1px solid #F0F1EC}
.spb-sum>div{display:flex;justify-content:space-between;font-size:13px;color:#4B5563}
.spb-sum .spb-tot{padding-top:4px}.spb-sum .spb-tot b{font-size:15px;color:#0F172A}
.spb .spb-rep{display:flex!important;flex-direction:row!important;align-items:center;justify-content:space-between;gap:8px;margin:0!important;font-size:12px!important;color:#6B7280!important}
.spb .spb-rep select{max-width:58%;border:1px solid #E5E7EB!important;border-radius:9px!important;padding:6px 8px!important;font:500 12px 'Inter',system-ui,sans-serif!important;background:#FAFAF8!important;color:#111827!important}
.spb .spb-go{display:flex!important;justify-content:space-between;align-items:center;width:100%;padding:13px 16px!important;border-radius:14px!important;font:600 14.5px 'Inter',system-ui,sans-serif!important;background:#0F3D2E!important;color:#fff!important;box-shadow:0 10px 22px -12px rgba(15,61,46,.7)!important}
.spb .spb-go:hover{background:#0B2F23!important}
.spb .spb-go b{font-weight:700}
.spb-empty{display:grid;justify-items:center;gap:4px;padding:18px 8px;text-align:center;color:#6B7280}
.spb-empty svg{width:34px;height:34px;fill:none;stroke:#9CA3AF;stroke-width:1.6;stroke-linejoin:round;margin-bottom:4px}
.spb-empty b{font-size:14px;color:#111827}.spb-empty small{font-size:12px}
}`;document.head.appendChild(c)})();

/* sync sticky tabs offset to actual site header height */
(function(){function syncHdr(){var h=document.querySelector('header,.hdr,.topbar,.top');var px=h?Math.round(h.getBoundingClientRect().height):64;if(px>0&&px<160)document.documentElement.style.setProperty('--sp3-hdr-h',px+'px');}syncHdr();window.addEventListener('resize',syncHdr,{passive:true});if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',syncHdr);})();
