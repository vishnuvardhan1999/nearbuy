// ShopNip · Phase 4: search + filters, SKU grouping across shops, "not stocked nearby yet" catalogue, info pages.
(()=>{const {M,MOCK,Q,toast}=P2;
const MAIL=()=>CFG.CONTACT_EMAIL||'hello@shopnip.co.uk';
const F={cat:'',min:'',max:'',dist:0,stock:false,ful:'',sort:'nearest'};
const NT=()=>JSON.parse(localStorage.nb_notify||'[]'),REC=()=>JSON.parse(localStorage.nb_recent||'[]');
const POP=['Pens','Balloons','Gift wrap','Notebook','Glue','Birthday','Tape','Envelopes'];
let CAT=[];
const shopOf=id=>S.shops.find(s=>s.id===id);
const dOf=s=>s&&S.me&&s.lat!=null&&s.lng!=null?miles(S.me,s):null;
const fmi=d=>d==null?'':(d<0.1?'<0.1':d.toFixed(1))+' mi';

// ---------- grouping: one product per SKU, with every shop's offer ----------
function rows(){if(MOCK)return M.listings.filter(l=>l.active&&shopOf(l.shop_id));return S.L||[]}
function build(){const g={};
  rows().forEach(l=>{const s=shopOf(l.shop_id);if(!s||!(+l.retail_price>0))return;const k=l.sku;
    g[k]=g[k]||{sku:k,name:l.name,images:l.image?[l.image]:[],category:l.category||'',offers:[],listing:true};
    if(!g[k].images.length&&l.image)g[k].images=[l.image];
    g[k].offers.push({listing_id:l.id,shop_id:s.id,shop:s,price:+l.retail_price,cmp:+l.compare_at_price||null,stock:l.stock,updated:l.updated_at||l.created_at||'',dist:dOf(s)})});
  const out=Object.values(g).filter(p=>p.images.length).map(p=>{
    p.offers.sort((a,b)=>(!!b.stock-!!a.stock)||((a.dist??1e9)-(b.dist??1e9))||a.price-b.price);
    const b=p.offers[0];return {...p,cmp:b.cmp&&b.cmp>b.price?b.cmp:null,listing_id:b.listing_id,shop_id:b.shop_id,stock:b.stock,price:Math.min(...p.offers.map(o=>o.price)),
      dist:Math.min(...p.offers.map(o=>o.dist??1e9)),updated:p.offers.map(o=>o.updated).sort().pop()}});
  out.forEach(p=>{if(p.dist===1e9)p.dist=null});
  return out.sort((a,b)=>(a.dist??1e9)-(b.dist??1e9))}
function regroup(){const g=build();
  if(g.length){S.products=g;S.live=true;const want=NT(),now=g.filter(p=>want.includes(p.sku));
    if(now.length&&!sessionStorage.nb_nt){sessionStorage.nb_nt=1;setTimeout(()=>toast(`${now.length} item${now.length>1?'s':''} you asked about ${now.length>1?'are':'is'} now at a shop near you`),1200)}}
  else{S.live=false;if(CAT.length&&(!S.products[0]?.demo||S.products.some(p=>p.listing_id&&!p.demo)))S.products=CAT.map(p=>({...p,price:+(p.trade_price*1.6).toFixed(2),demo:true}))}}
const asOffer=(p,o)=>({...p,listing_id:o.listing_id,shop_id:o.shop_id,price:o.price,stock:o.stock});

// ---------- product card ----------
function card(p){const o=p.offers||[],soon=p.demo&&!p.listing_id,s=!soon&&shopOf(p.shop_id),d=p.dist??dOf(s),on=NT().includes(p.sku);
  const meta=soon?'<div class="pmeta soonm">Not stocked near you yet</div>':o.length>1?`<div class="pmeta"><b>${o.length} shops nearby</b>${d!=null?' · nearest '+fmi(d):''}</div>`:s?`<div class="pmeta">${svg('store')}${esc(s.name)}${d!=null?' · '+fmi(d):''}</div>`:'';
  const price=soon?'':o.length>1?`<span class="pr"><small>From</small> ${gbp(p.price)}</span>`:`<span class="pr">${gbp(p.price)}</span>`;
  const btn=soon?`<button class="ntf ${on?'on':''}" data-ntf="${esc(p.sku)}">${on?svg('check')+'Notified':'Notify me'}</button>`:qtyBtn(p);
  return `<div class="pc ${soon?'soon':''}" data-psku="${esc(p.sku)}" data-lid="${esc(p.listing_id||'')}"><div class="pim"><img loading="lazy" src="${esc(p.images[0])}" alt="${esc(p.name)}" data-fb></div>
<div class="pb"><div class="pn">${esc(p.name)}</div>${meta}<div class="pf">${price}${btn}</div></div></div>`}

function notify(sku){const n=NT(),i=n.indexOf(sku);i<0?n.push(sku):n.splice(i,1);localStorage.nb_notify=JSON.stringify(n);
  toast(i<0?"Saved. We'll flag it here when a shop near you lists it":'Removed from your notify list');
  document.querySelectorAll(`[data-ntf="${CSS.escape(sku)}"]`).forEach(b=>{b.classList.toggle('on',i<0);b.innerHTML=i<0?svg('check')+'Notified':'Notify me'})}

// ---------- sheet: shop picker / notify ----------
const grp=sku=>S.products.find(p=>p.sku===sku&&p.offers);
async function gsheet(p,pick){await P3.sheet(asOffer(p,pick||p.offers[0]));const el=$('#sheet'),f=el.querySelector('.sh-f');
  const cur=pick||p.offers[0];el._g=p;
  const h=`<div class="pick"><h5>Choose a shop <span>${p.offers.length} nearby</span></h5>${p.offers.map((o,i)=>`<button class="po ${o.listing_id===cur.listing_id?'on':''}" data-po="${i}" ${o.stock?'':'disabled'}>
   <i></i><span class="pon"><b>${esc(o.shop.name)}</b><small>${[fmi(o.dist),o.shop.delivery_options?.delivery?'Delivery':'',o.shop.delivery_options?.collect!==false?'Collect':''].filter(Boolean).join(' · ')}${o.stock?'':' · Out of stock'}</small></span><span class="poprc">${gbp(o.price)}${o.price===p.price&&p.offers.length>1?'<em>Lowest</em>':''}</span></button>`).join('')}</div>`;
  el.querySelector('.sh-b').insertAdjacentHTML('beforeend',h)}
async function ssheet(p){await P3.sheet(p);const el=$('#sheet'),on=NT().includes(p.sku);
  el.querySelector('.sh-pr').innerHTML='<span class="sample soon">Not stocked near you yet</span>';
  el.querySelector('.sh-f').innerHTML=`<p class="sh-soon">No ShopNip shop near you sells this yet.</p><button class="btn ntf2" data-ntf="${esc(p.sku)}">${on?'On your notify list':'Notify me when it’s nearby'}</button>`}
// window capture runs before p3's document capture handler
addEventListener('click',e=>{
  const n=e.target.closest('[data-ntf]');if(n){e.preventDefault();e.stopPropagation();notify(n.dataset.ntf);if(n.classList.contains('ntf2'))n.textContent=NT().includes(n.dataset.ntf)?'On your notify list':'Notify me when it’s nearby';return}
  const po=e.target.closest('[data-po]');if(po){e.preventDefault();e.stopPropagation();const g=$('#sheet')._g;gsheet(g,g.offers[+po.dataset.po]).then(()=>{$('#sheet .sh-card').scrollTop=1e4});return}
  if(e.target.closest('.step,[data-step]'))return;
  const add=e.target.closest('.add[data-sku]');if(add){const g=grp(add.dataset.sku);if(g&&g.offers.length>1){e.preventDefault();e.stopPropagation();gsheet(g)}return}
  const c=e.target.closest('.pc[data-psku]');if(c){const g=grp(c.dataset.psku);if(g){e.preventDefault();e.stopPropagation();gsheet(g);return}
    const p=S.products.find(x=>x.sku===c.dataset.psku)||CAT.find(x=>x.sku===c.dataset.psku);if(p&&!c.dataset.lid){e.preventDefault();e.stopPropagation();ssheet({...p,demo:true})}return}
  const t=e.target.closest('[data-fq],[data-fd],[data-ff],[data-fclr]');if(!t)return;e.preventDefault();
  if(t.dataset.fq!=null){$('#q').value=t.dataset.fq;saveRec(t.dataset.fq)}
  if(t.dataset.fd)F.dist=F.dist===+t.dataset.fd?0:+t.dataset.fd;
  if(t.dataset.ff==='stock')F.stock=!F.stock;if(['collect','delivery'].includes(t.dataset.ff))F.ful=F.ful===t.dataset.ff?'':t.dataset.ff;
  if(t.dataset.fclr==='rec')localStorage.nb_recent='[]';if(t.dataset.fclr==='all')Object.assign(F,{cat:'',min:'',max:'',dist:0,stock:false,ful:'',sort:'nearest'});
  route('search')},true);
addEventListener('change',e=>{const t=e.target;if(!t.dataset.fs)return;F[t.dataset.fs]=t.value;route('search')});

// ---------- search ----------
function saveRec(q){q=q.trim();if(q.length<2)return;const r=REC().filter(x=>x.toLowerCase()!==q.toLowerCase());r.unshift(q);localStorage.nb_recent=JSON.stringify(r.slice(0,6))}
let rt;$('#q').addEventListener('input',()=>{clearTimeout(rt);rt=setTimeout(()=>saveRec($('#q').value),1500);if(!$('#q').value)route('search')});
$('#sf').addEventListener('submit',()=>saveRec($('#q').value));
const match=(p,t)=>{const s=(p.name+' '+p.category).toLowerCase();return t.every(w=>s.includes(w.replace(/s$/,'')))};
function okOffer(o){const d=o.shop.delivery_options||{};
  if(F.stock&&!o.stock)return false;if(F.dist&&(o.dist==null||o.dist>F.dist))return false;
  if(S.me&&(o.dist==null||o.dist>(+S.radius||5)))return false;
  if(F.ful==='delivery'&&!(d.delivery&&(o.dist==null||!d.delivery_radius_miles||o.dist<=d.delivery_radius_miles)))return false;if(F.ful==='collect'&&d.collect===false)return false;
  if(F.min!==''&&o.price<+F.min)return false;if(F.max!==''&&o.price>+F.max)return false;return true}
let SFOPEN=false;
const slugS=x=>String(x||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'x';
const shopHref=s=>{const b=slugS(s.name);return '/shop/'+(S.shops.filter(x=>slugS(x.name)===b).length>1?b+'-'+String(s.id).slice(0,8):b)};
const norm=x=>String(x||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function lev(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=Array.from({length:n+1},(_,i)=>i);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
function wordHit(w,words,hay){if(!w)return true;if(hay.includes(w)||hay.replace(/\s+/g,'').includes(w))return true;if(w.length<4)return false;const maxD=w.length>=6?2:1;return words.some(x=>x.length>=3&&(x.startsWith(w)||w.startsWith(x)||lev(w,x)<=maxD))}
function fuzzyProdScore(p,t){if(!t.length)return 1;const name=norm(p.name||''),cat=norm((p.category||'')+' '+(p.brand||'')+' '+(p.sku||'')),hay=(name+' '+cat).trim(),joined=hay.replace(/\s+/g,''),words=hay.split(' ').filter(Boolean);
  let sc=0;
  for(const raw of t){const w=norm(raw),ws=w.replace(/s$/,'');if(!w)continue;
    if(name.includes(w)||name.replace(/\s+/g,'').includes(w))sc+=4;
    else if(hay.includes(w)||joined.includes(w))sc+=3;
    else if(wordHit(w,words,hay)||wordHit(ws,words,hay))sc+=1;
    else return 0;
  }return sc;}
function shopMatches(s,t){if(!t.length)return false;const hay=norm([s.name,s.category,s.postcode,s.town,s.area,s.city,s.address].filter(Boolean).join(' ')),words=hay.split(' ').filter(Boolean);
  return t.every(w=>wordHit(norm(w).replace(/s$/,''),words,hay)||wordHit(norm(w),words,hay))}
function shopBadges(s){const st=typeof shopStatus==='function'?shopStatus(s):null,d=s.delivery_options||{},b=[];
  if(st&&!st.unknown)b.push('<span class="ssm-b '+(st.open?'ok':'off')+'">'+esc(st.open?'Open now':(st.label||'Closed'))+'</span>');
  if(d.delivery)b.push('<span class="ssm-b">'+svg('bolt')+'Delivery</span>');if(d.collect!==false)b.push('<span class="ssm-b">'+svg('bag')+'Click &amp; collect</span>');return b.join('')}
function shopResult(s){const d=dOf(s),img=s.logo_url||s.cover_url||'',href=shopHref(s);
  const n=(S.L||[]).filter(l=>String(l.shop_id)===String(s.id)&&l.active!==false).length;
  return '<article class="ssm"><a class="ssm-logo" href="'+href+'" data-shop="'+esc(s.id)+'" aria-label="'+esc(s.name)+'">'+(img?'<img loading="lazy" src="'+esc(img)+'" alt="">':'<b>'+esc((s.name||'?')[0])+'</b>')+'</a>'
   +'<div class="ssm-in"><a class="ssm-name" href="'+href+'" data-shop="'+esc(s.id)+'">'+esc(s.name)+'</a><div class="ssm-meta">'+[d!=null?fmi(d)+' away':'',s.postcode||'',n?n+' product'+(n===1?'':'s'):''].filter(Boolean).map(esc).join(' · ')+'</div><div class="ssm-bs">'+shopBadges(s)+'</div></div>'
   +'<a class="ssm-go" href="'+href+'" data-shop="'+esc(s.id)+'">Visit shop</a></article>'}
V.search=function(){const q=$('#q').value.trim(),t=q.toLowerCase().split(/\s+/).filter(Boolean);
  const live=S.products.filter(p=>p.offers);
  const catOf=p=>window.canonCat?canonCat(p.category):p.category;
  const mShops=q?S.shops.filter(s=>!s.demo&&shopMatches(s,t)&&(!S.me||(dOf(s)!=null&&dOf(s)<=(+S.radius||5)))).sort((a,b)=>(dOf(a)??1e9)-(dOf(b)??1e9)).slice(0,6):[];
  const mIds=new Set(mShops.map(s=>String(s.id)));
  let res=live.map(p=>{const fs=t.length?fuzzyProdScore(p,t):1;const shHit=p.offers.some(o=>mIds.has(String(o.shop_id)));if((!fs&&!shHit)||(F.cat&&catOf(p)!==F.cat))return null;let of=p.offers.filter(okOffer);if(!of.length)return null;
    if(mIds.size&&!fs){const mo=of.filter(o=>mIds.has(String(o.shop_id)));if(mo.length)of=mo}
    return {...p,_rel:fs+(shHit?2:0),offers:of,listing_id:of[0].listing_id,shop_id:of[0].shop_id,stock:of[0].stock,price:Math.min(...of.map(o=>o.price)),dist:of.reduce((m,o)=>o.dist!=null&&(m==null||o.dist<m)?o.dist:m,null)}}).filter(Boolean);
  const so={nearest:(a,b)=>(a.dist??1e9)-(b.dist??1e9)||a.price-b.price,price:(a,b)=>a.price-b.price,price_desc:(a,b)=>b.price-a.price,newest:(a,b)=>(b.updated||'')<(a.updated||'')?-1:1}[F.sort];res.sort(so);
  if(t.length&&F.sort==='nearest')res.sort((a,b)=>(b._rel||0)-(a._rel||0)||(a.dist??1e9)-(b.dist??1e9));
  if(mIds.size)res.sort((a,b)=>(b.offers.some(o=>mIds.has(String(o.shop_id)))?1:0)-(a.offers.some(o=>mIds.has(String(o.shop_id)))?1:0));
  const soon=[];
  const cats=[...new Set([...live,...CAT].map(p=>catOf(p)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'en-GB'));
  const nf=[F.cat,F.min,F.max,F.dist,F.stock,F.ful].filter(Boolean).length;
  const rec=REC();
  const chips=(rec.length?'<div class="sgrp"><div class="sl"><span>Recent</span><a href="#" data-fclr="rec">Clear</a></div><div class="qchips">'+rec.map(r=>'<button data-fq="'+esc(r)+'">'+svg('search')+esc(r)+'</button>').join('')+'</div></div>':'')
   +'<div class="sgrp"><div class="sl"><span>Popular</span></div><div class="qchips pop">'+POP.map(r=>'<button data-fq="'+esc(r)+'">'+esc(r)+'</button>').join('')+'</div></div>';
  const fil='<div class="filters ssb-fil">'
   +'<div class="frow"><label class="fsel"><span>Sort</span><select data-fs="sort">'+[['nearest','Nearest'],['price','Price: low to high'],['price_desc','Price: high to low'],['newest','Newest']].map(([v,l])=>'<option value="'+v+'" '+(v===F.sort?'selected':'')+'>'+l+'</option>').join('')+'</select></label></div>'
   +'<div class="frow"><label class="fsel"><span>Category</span><select data-fs="cat"><option value="">All</option>'+cats.map(c=>'<option '+(c===F.cat?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label></div>'
   +'<div class="ssb-grp"><span class="ssb-l">Distance</span><div class="fchips">'+[1,3,5,10].map(r=>'<button data-fd="'+r+'" class="'+(F.dist===r?'on':'')+'">'+r+' mi</button>').join('')+'</div></div>'
   +'<div class="ssb-grp"><span class="ssb-l">Availability</span><div class="fchips"><button data-ff="stock" class="'+(F.stock?'on':'')+'">In stock</button><button data-ff="collect" class="'+(F.ful==='collect'?'on':'')+'">'+svg('bag')+'Collect</button><button data-ff="delivery" class="'+(F.ful==='delivery'?'on':'')+'">'+svg('bolt')+'Delivery</button></div></div>'
   +'<div class="frow price"><span>Price</span><label class="pf2">£<input data-fs="min" inputmode="decimal" placeholder="Min" value="'+esc(F.min)+'"></label><i>–</i><label class="pf2">£<input data-fs="max" inputmode="decimal" placeholder="Max" value="'+esc(F.max)+'"></label></div>'
   +(nf?'<a href="#" class="ssb-clr" data-fclr="all">Clear '+nf+' filter'+(nf>1?'s':'')+'</a>':'')
   +(F.dist&&!S.me?'<p class="note" style="margin:6px 0 0">Set your postcode to filter by distance. <a href="#" id="setpc2">Set postcode</a></p>':'')+'</div>';
  const body=res.length?'<div class="grid">'+res.slice(0,60).map(card).join('')+'</div>':live.length?'<div class="empty">'+svg('search')+'<br>'+(q&&!mShops.length?'No products or shops found for “'+esc(q)+'”':'No shop near you matches'+(nf?' these filters':'')+' yet')+'</div>':'';
  const shopsHTML=mShops.length?'<div class="ssm-sec"><div class="sh"><h2>Matching shops</h2><span class="note" style="margin:0">'+mShops.length+' shop'+(mShops.length>1?'s':'')+'</span></div><div class="ssm-list">'+mShops.map(shopResult).join('')+'</div></div>':'';
  return '<section class="sec ssearch"><div class="sh"><h2>'+(q?'Results for “'+esc(q)+'”':'Search')+'</h2><span class="note" style="margin:0">'+res.length+' at shops'+(soon.length?' · '+soon.length+' not stocked nearby':'')+'</span></div>'
   +(q?'':chips)
   +'<div class="ssb"><aside class="ssb-side" aria-label="Filters"><button type="button" class="ssb-toggle" data-sftoggle aria-expanded="'+SFOPEN+'" aria-controls="ssb-panel">'+svg('tag')+'Filters'+(nf?' <b>'+nf+'</b>':'')+'<span class="ssb-cv" aria-hidden="true">▾</span></button><div class="ssb-panel'+(SFOPEN?' open':'')+'" id="ssb-panel">'+fil+'</div></aside>'
   +'<div class="ssb-main">'+shopsHTML+'<div class="sh ssb-ph"><h2>Products</h2><span class="note" style="margin:0">'+res.length+' item'+(res.length===1?'':'s')+'</span></div>'+body+'</div></div>'
   +(!q&&!F.cat&&!res.length&&!live.length?'<div class="empty">'+svg('search')+'<br>Type to search the catalogue</div>':'')+'</section>'};

const ssbCSS=[
'.ssb{display:grid;grid-template-columns:1fr;gap:14px;align-items:start}.ssb-side{min-width:0}.ssb-main{min-width:0}',
'.ssb-toggle{display:flex;align-items:center;gap:8px;width:100%;border:1.5px solid var(--line,#e5e7eb);background:#fff;border-radius:12px;padding:10px 14px;font:700 14px inherit;color:#0f172a;cursor:pointer}.ssb-toggle svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2}.ssb-toggle b{background:#0f766e;color:#fff;border-radius:999px;padding:1px 7px;font-size:12px}.ssb-cv{margin-left:auto;transition:transform .15s}.ssb-toggle[aria-expanded=true] .ssb-cv{transform:rotate(180deg)}',
'.ssb-panel{display:none;margin-top:8px}.ssb-panel.open{display:block}.ssb-fil{margin:0}.ssb-fil .frow{flex-wrap:wrap}.ssb-fil .fsel{flex:1 1 100%}.ssb-fil .fchips{flex-wrap:wrap;overflow:visible}',
'.ssb-grp{display:grid;gap:6px}.ssb-l{font-size:11px;font-weight:700;color:var(--mut,#64748b);text-transform:uppercase;letter-spacing:.04em}.ssb-clr{font-size:13px;font-weight:700;color:#ff6b4a;text-decoration:none}',
'.ssm-sec{margin:0 0 18px}.ssm-list{display:grid;gap:10px}.ssm{display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e2eaee;border-radius:16px;padding:12px 14px}',
'.ssm-logo{flex:none;width:56px;height:56px;border-radius:12px;background:#f0fdfa;border:1px solid #d5eee9;display:grid;place-items:center;overflow:hidden;text-decoration:none}.ssm-logo img{width:100%;height:100%;object-fit:cover}.ssm-logo b{font-size:22px;color:#0f766e}',
'.ssm-in{flex:1;min-width:0}.ssm-name{font-weight:800;font-size:16px;color:#0f172a;text-decoration:none}.ssm-meta{font-size:13px;color:#64748b;margin-top:2px}.ssm-bs{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}',
'.ssm-b{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:#334155;background:#f1f5f9;border-radius:999px;padding:3px 9px}.ssm-b svg{width:12px;height:12px;stroke:currentColor;fill:none;stroke-width:2}.ssm-b.ok{background:#dcfce7;color:#166534}.ssm-b.off{background:#fee2e2;color:#991b1b}',
'.ssm-go{flex:none;background:#0f766e;color:#fff;font-weight:700;font-size:13.5px;border-radius:10px;padding:9px 14px;text-decoration:none}.ssm-go:hover{background:#0b5d57}',
'.ssb-ph{margin-top:0}',
'@media(max-width:520px){.ssm{flex-wrap:wrap}.ssm-go{width:100%;text-align:center}}',
'@media(min-width:860px){.ssb{grid-template-columns:240px minmax(0,1fr);gap:22px}.ssb-side{position:sticky;top:84px}.ssb-toggle{display:none}.ssb-panel{display:block!important;margin-top:0}.ssb-fil .fchips button{padding:5px 10px}}'
].join('\n');
{const st=document.createElement('style');st.id='ssbcss';st.textContent=ssbCSS;document.head.appendChild(st)}
addEventListener('click',e=>{const b=e.target.closest('[data-sftoggle]');if(!b)return;e.preventDefault();SFOPEN=!SFOPEN;const p=document.getElementById('ssb-panel');if(p)p.classList.toggle('open',SFOPEN);b.setAttribute('aria-expanded',String(SFOPEN))},true);

// ---------- info pages ----------
const pg=(t,body,sub='')=>`<article class="info"><div class="ih"><div class="tag">ShopNip</div><h1>${t}</h1>${sub?`<p>${sub}</p>`:''}</div>${body}</article>${foot()}`;
const reg='<button class="btn" id="register5">Register your shop</button>';
const INFO={
 about:()=>pg('About ShopNip',`<p class="lead"><b>ShopNip, a Suman Bros product, built by NuvonHub.</b> We put your local independent shops online, so you can order from the newsagent, card shop or post office store down the road and have it delivered or ready to collect.</p>
  <div class="cards3"><div>${svg('store')}<h4>Local shops</h4><p>Only real, approved independent shops near you. No warehouses.</p></div><div>${svg('bolt')}<h4>Delivered</h4><p>Shops that deliver bring your order to your door, often the same day.</p></div><div>${svg('bag')}<h4>Or collected</h4><p>Order ahead and pick it up when it suits you. Pay at the shop.</p></div></div>
  <p>ShopNip is a service operated by Suman Bros (Wholesale) Limited, a Watford stationery and packaging wholesaler (company no. 01802958, Crown House, Otterspool Way, Watford WD25 8HL). We're starting with stationery, party, gift and craft shops.</p><p><a class="btn ghost" href="#how">How it works</a> <a class="btn ghost" href="#sell">Sell on ShopNip</a></p>`),
 how:()=>pg('How it works',`<h3>For shoppers</h3><ol class="steps"><li><b>Set your postcode</b> to see approved shops near you and how far away they are.</li><li><b>Search or browse</b>. If several shops stock the same item, pick the one you want.</li><li><b>Choose collect or delivery</b>. Delivery is offered when the shop delivers to your area.</li><li><b>Place your order</b> and pay by card when the shop takes cards, or pay the shop on collection or delivery.</li><li><b>Track it</b> in Orders as the shop accepts and prepares it.</li></ol>
  <h3>For shops</h3><ol class="steps"><li><b>Register</b> with your shop details and postcode. We review and approve every shop.</li><li><b>List products</b> from the catalogue (photos and descriptions done for you), then set your prices and stock.</li><li><b>Get orders</b> with an alert. Accept, mark ready or out for delivery, then complete.</li></ol>${reg}`),
 sell:()=>pg('Sell on ShopNip',`<div class="free">${svg('tag')}<div><b>No commission on your orders.</b><p>Every order is yours to keep in full: no commission, no setup fee and no charge per product. The monthly service fee is set out in the <a href="/seller-terms">ShopNip seller terms</a>. Cancel any time.</p></div></div>
  <div class="cards3"><div>${svg('store')}<h4>Your own online shop</h4><p>A shop page with your opening hours, delivery area and products.</p></div><div>${svg('check')}<h4>Listings done for you</h4><p>Your usual wholesale products are listed with photos. For anything else, take a photo and the title fills in. Just set your price.</p></div><div>${svg('bolt')}<h4>Collect or deliver</h4><p>Offer click &amp; collect, local delivery with your own radius and fee, or both.</p></div>
  <div>${svg('pin')}<h4>Found by locals</h4><p>Shoppers nearby see your shop first, sorted by distance.</p></div><div>${svg('orders')}<h4>Simple order inbox</h4><p>Instant alerts with a sound, plus accept, ready and complete in one tap.</p></div><div>${svg('bag')}<h4>Paid in store</h4><p>Customers pay you on collection or delivery, so the money goes straight to you.</p></div></div>${reg}`,'Bring your shop online in minutes and reach customers on your doorstep.'),
 faq:()=>pg('FAQ',[['How do refunds work?','If you paid by card, the refund goes back to that card. If you paid at the shop, a ShopNip refund is wallet credit you can spend on a later order.'],['How do I pay?','Pay by card when the shop takes cards, or pay the shop on collection or delivery. A card is only charged when the shop accepts, and only for the final total.'],['Which shops are on ShopNip?','Only independent shops that have registered and been approved by us. Set your postcode to see those near you.'],['Can I order from two shops at once?','Each basket is for one shop, so each shop gets a clear order. Place a separate order for each shop.'],['Can I cancel?','Yes, until the shop accepts your order. After that, contact the shop.'],['Does delivery cost extra?','Each shop sets its own delivery fee and area. You see the fee at checkout before you order.'],['How do I list my shop?','Go to <a href="#sell">Sell on ShopNip</a> and register. We review every shop before it goes live.'],['How do I contact you?',`Email <a href="mailto:${MAIL()}">${MAIL()}</a>.`]].map(([q,a])=>`<details class="qa"><summary>${q}</summary><p>${a}</p></details>`).join('')),
 contact:()=>pg('Contact',`<div class="panel cpanel"><p>Questions, feedback or want to bring your shop to ShopNip? Email us and we'll reply within two working days.</p><a class="btn" href="mailto:${MAIL()}">${svg('store')}${MAIL()}</a><p class="note">For a question about an order, contact the shop first. Their phone number is on your order.</p><p class="note"><b>Company details</b><br>ShopNip is a service operated by Suman Bros (Wholesale) Limited.<br>Registered in England &amp; Wales, company number 01802958.<br>Registered address: Crown House, Otterspool Way, Watford WD25 8HL, United Kingdom.<br>VAT number: GB 923 290 828.</p></div>`),

};
Object.assign(V,INFO);
const hroute=()=>{const h=location.hash.slice(1);if(INFO[h]){route(h);document.title=({about:'About',how:'How it works',sell:'Sell on ShopNip',faq:'FAQ',contact:'Contact'})[h]+' · ShopNip'}else if(INFO[cur[0]]&&!h){document.title='ShopNip · Your local shops, online';route('home')}};
addEventListener('hashchange',hroute);
// clicking a link to the current info page should still scroll to top
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&INFO[a.getAttribute('href').slice(1)]&&location.hash===a.getAttribute('href'))scrollTo(0,0)});

window.P4={card,regroup,F,gsheet:g=>gsheet(g),ssheet:p=>ssheet(p),cat:()=>CAT,async init(){
  {const ld=()=>fetch('products.json').then(r=>r.json()).catch(()=>[]);if(A0.catalog)CAT=A0.catalog;else if(MOCK)CAT=await ld();else{CAT=CAT||[];ld().then(j=>{CAT=j;A0.catalog=A0.catalog||j})}}/* non-blocking: first paint does not wait for the catalogue */
  if(MOCK&&M.shops[0]&&Q.get('multi')!=='0'){ // a second approved shop sharing SKUs, to show grouping
    if(!M.shops.find(s=>s.id==='s3')){M.shops.push({id:'s3',owner_id:'u3',name:'High Street Cards & Gifts',address:'40 Market Street, Leicester',postcode:'LE1 6DP',lat:52.6335,lng:-1.1325,phone:'0116 765 4321',status:'approved',active:true,delivery_options:{collect:true,delivery:false}});
      M.listings.filter(l=>l.active).slice(0,4).forEach((l,i)=>M.listings.push({...l,id:'m'+i,shop_id:'s3',retail_price:+(l.retail_price*(i%2?0.9:1.12)).toFixed(2),stock:[5,0,14,2][i],source:'manual',updated_at:'2026-10-2'+(i+1)}))}
    if(!S.shops.find(s=>s.id==='s3'))S.shops.push(M.shops.find(s=>s.id==='s3'));
    if(Q.get('near'))(S.me={lat:52.636,lng:-1.13},S.pc='LE1 6FB')}
  regroup();
  if(Q.get('q'))$('#q').value=Q.get('q');
  ['cat','sort','min','max','ful'].forEach(k=>{if(Q.get('f'+k))F[k]=Q.get('f'+k)});if(Q.get('fdist'))F.dist=+Q.get('fdist');if(Q.get('fstock'))F.stock=true;
  if(Q.get('recent'))localStorage.nb_recent=JSON.stringify(Q.get('recent').split(','));
  const v=Q.get('view');if(v==='search')window.P2_START='search';
  if(v==='gsheet'){window.P2_START='home';setTimeout(()=>{const g=S.products.find(p=>p.offers?.length>1);g&&gsheet(g)},400)}
  if(v==='soon'){window.P2_START='home';setTimeout(()=>ssheet({...CAT.find(p=>p.images?.length),demo:true}),400)}
  const h=location.hash.slice(1);if(INFO[h])window.P2_START=h;
}};
const A0=P2.A;
})();
