/* shops-browse.js: /shops browse page (competitor-style). Real shops always; on localhost ~50 demo shops are mixed in for layout testing. */
(()=>{
const DEMO=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=m=>{try{(window.P2&&P2.toast||window.toast||console.log)(m)}catch(_){}};
const PAGE=12;
const F={mode:localStorage.nb_sb_mode||'delivery',type:'',q:'',sort:'rec',chips:new Set(),shown:PAGE};
let FAV=new Set();try{FAV=new Set(JSON.parse(localStorage.nb_favs||'[]'))}catch(_){}

const TYPES=[
  ['conv','Convenience','M3 9l1.5-5h15L21 9M5 12v8h14v-8M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0'],
  ['off','Off-licence','M9 2h6M10 2v5l-2 3v11a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V10l-2-3V2M8 14h8'],
  ['rest','Restaurants','M7 2v9a2 2 0 0 0 4 0V2M9 11v11M17 2c-2 0-3 3-3 6s1 4 3 4v10'],
  ['take','Takeaway','M4 10h16l-1.5 10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2zM8 10V7a4 4 0 0 1 8 0v3'],
  ['groc','Grocery','M3 3h2l2.5 12h11L21 7H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z'],
  ['world','World Foods','M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20'],
  ['cafe','Café & Coffee','M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8zM6 1v3M10 1v3M14 1v3'],
  ['bake','Bakery','M4 15c0-5 3.6-9 8-9s8 4 8 9v3H4zM8 11v3M12 9v5M16 11v3'],
  ['pharm','Pharmacy','M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z'],
  ['butch','Butcher','M15 4a5 5 0 0 1 3 9l-6 6a3 3 0 0 1-4-4l6-6a5 5 0 0 1 1-5zM6 18l-2 2'],
  ['flower','Flowers & Gifts','M12 7.5a4.5 4.5 0 1 1 4.5 4.5M12 7.5A4.5 4.5 0 1 0 7.5 12M12 12v10M9 17c1.5 0 3 1 3 2.5M15 17c-1.5 0-3 1-3 2.5'],
  ['stat','Stationery','M4 20l4-1 11-11-3-3L5 16zM14 6l3 3'],
  ['post','Post Office','M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12'],
  ['laundry','Laundry','M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z']
];
const hubN=k=>window.NBHubs&&['post','laundry'].includes(k)?NBHubs.count(k):0;
const TNAME=Object.fromEntries(TYPES.map(t=>[t[0],t[1]]));
const TART={conv:'groceries-snacks',off:'alcohol',groc:'groceries-snacks',world:'groceries-snacks',cafe:'drinks-chilled',bake:'groceries-snacks',pharm:'health-beauty',flower:'cards-gifts-party',stat:'stationery-office',butch:'other',rest:'',take:''};
const HUE={conv:168,off:345,rest:18,take:32,groc:96,world:140,cafe:28,bake:38,pharm:200,butch:4,flower:325,stat:222,post:4,laundry:206};
const ico=(d,w=22)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const TICO=Object.fromEntries(TYPES.map(t=>[t[0],t[2]]));

/* London clock */
function nowMin(){try{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date());const h=+p.find(x=>x.type==='hour').value%24,m=+p.find(x=>x.type==='minute').value;return h*60+m}catch(_){const d=new Date();return d.getHours()*60+d.getMinutes()}}
const hm=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
const t12=m=>{m=((m%1440)+1440)%1440;const h=Math.floor(m/60),mm=m%60,ap=h>=12?'pm':'am',h12=h%12||12;return h12+(mm?':'+String(mm).padStart(2,'0'):'')+ap};
function openState(h){
  if(!h)return {open:true,unknown:true,label:''};
  if(h==='24h')return {open:true,label:'Open 24 hours'};
  const n=nowMin(),o=hm(h[0]);let c=hm(h[1]);const over=c<=o;
  const inside=over?(n>=o||n<c):(n>=o&&n<c);
  if(inside){const left=((c-n)+1440)%1440;return {open:true,soon:left<=45,label:left<=45?'Closes in '+left+' min':'Open until '+t12(c)}}
  return {open:false,label:'Opens '+t12(o),opens:o};
}

/* demo shops (localhost only) */
function rng(seed){let s=seed>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const AREAS=['Garston','Leavesden','Abbots Langley','Bushey','Oxhey','Croxley Green','Kings Langley','North Watford','Cassiobury','Callowland','Watford Town','Carpenders Park'];
const DEF={
  conv:{n:['Leavesden Express','Garston Mini Mart','Premier Abbots Road','Bushey Corner Shop','Day & Night Store','Kings Food & Wine','Oxhey Local','Village Convenience','Costcutter Croxley','Hilltop Stores'],tags:['Groceries · Snacks','Convenience · Essentials','Snacks · Drinks · Milk'],hrs:[['06:00','23:00'],['07:00','22:00'],'24h',['06:30','22:30']]},
  off:{n:['Bottle Shop Watford','Cellar Door Wines','Garston Off Licence','The Beer Cave','Late Night Liquor','Vino & Co','Hops & Grapes'],tags:['Wine · Beer · Spirits','Craft beer · Cider','Spirits · Mixers · Ice'],hrs:[['10:00','23:00'],['12:00','02:00'],['10:00','00:00']]},
  rest:{n:['Spice Garden','Bella Napoli','The Golden Wok','Olive & Thyme','Tandoori Nights','Sakura Sushi','Casa Tapas','The Burger Joint'],tags:['Indian · Curry','Italian · Pizza','Chinese · Noodles','Mediterranean · Grill','Japanese · Sushi','Spanish · Tapas','Burgers · Fries'],hrs:[['17:00','23:00'],['12:00','22:30'],['16:30','23:30']]},
  take:{n:['Chicken Shack','Pizza Express Garston','Fish Bar 99','Kebab King','Wing Stop Watford','Noodle Box'],tags:['Fried chicken','Pizza · Sides','Fish & chips','Kebabs · Wraps','Wings · Shakes','Noodles · Rice'],hrs:[['11:00','01:00'],['16:00','23:30'],['11:30','22:00']]},
  groc:{n:['Al-Madina Supermarket','Polski Sklep','Asian Food Centre','Fresh Fields Grocer','Euro Foods Watford'],tags:['World foods · Fresh','Polish · Deli','Asian · Spices · Rice','Fruit & veg','European groceries'],hrs:[['08:00','21:00'],['09:00','20:00']]},
  bake:{n:['Crust & Crumb','Morning Bake','Patisserie Rose','The Bread Shed'],tags:['Bread · Pastries','Cakes · Coffee','Patisserie'],hrs:[['07:00','16:00'],['06:30','14:00']]},
  pharm:{n:['Cassio Pharmacy','Garston Chemist','Well Pharmacy Oxhey'],tags:['Health · Beauty · Baby','Pharmacy · Toiletries'],hrs:[['09:00','18:00'],['08:30','19:00']]},
  butch:{n:['Hunters Butchers','Prime Cuts Halal','Village Butcher'],tags:['Meat · BBQ','Halal meat · Poultry'],hrs:[['08:00','17:30']]},
  stat:{n:['Paper Trail','Office Plus Watford','Card & Post Centre'],tags:['Stationery · Cards','Office · Printing','Post · Packaging'],hrs:[['09:00','17:30'],['08:30','18:00']]}
};
const OFFERS=['20% off your first order','Free delivery over £20','Buy 2 get 1 free','£5 off £30+','Meal deal 2 for £8','Free item over £15'];
function demoShops(){
  const r=rng(4242),pick=a=>a[Math.floor(r()*a.length)],out=[];let i=0;
  for(const [type,d] of Object.entries(DEF))d.n.forEach(name=>{
    const food=type==='rest'||type==='take';
    const dist=Math.round((0.2+r()*4.6)*10)/10,eta=Math.round((food?18:12)+dist*4+r()*10);
    out.push({id:'demo-'+(++i),demo:true,name,type,tags:pick(d.tags),area:pick(AREAS),dist,
      rating:Math.round((4+r()*0.95)*10)/10,reviews:Math.round(20+r()*1900),
      eta:[eta,eta+10+Math.round(r()*5)],prep:Math.round(8+r()*14),
      fee:pick([0,0.99,1.49,1.99,2.49,2.99,3.49]),min:pick([0,0,8,10,12,15]),
      hrs:pick(d.hrs),offer:r()<0.38?pick(OFFERS):'',
      del:r()<0.9,col:r()<(food?0.85:0.95),isNew:r()<0.12,
      art:TART[type]?'/img/cats/'+TART[type]+'.webp':''});
  });
  return out;
}
const DEMOS=DEMO?demoShops():[];

/* real shops mapped onto the same card model */
function realShops(){
  return (S.shops||[]).filter(s=>!s.demo).map(s=>{
    const d=s.delivery_options||{},st=window.shopStatus?shopStatus(s):{open:true,unknown:true};
    const dist=S.me&&s.lat!=null&&s.lng!=null&&typeof miles==='function'?Math.round(miles(S.me,s)*10)/10:null;
    const prep=+d.prep_minutes||15,fee=d.delivery_fee??d.fee??s.delivery_fee;
    const type=window.MasterCats&&MasterCats.shopTypeOf?MasterCats.shopTypeOf(s):(/suman|stationer|post office/.test([s.name,s.category,s.shop_type].join(' ').toLowerCase())?'stat':'conv');
    const thumbs=[];
    if(!s.cover_url&&Array.isArray(S.L)){
      const seen=new Set();
      for(const x of S.L){if(String(x.shop_id)===String(s.id)&&x.image&&!seen.has(x.image)){seen.add(x.image);thumbs.push(x.image);if(thumbs.length>=3)break}}
    }
    return {id:s.id,real:true,name:s.name,type,tags:TNAME[type],area:(String(s.address||'').split(',').map(x=>x.trim()).filter(Boolean).slice(-2,-1)[0])||s.postcode||'Local',
      dist,delRad:+d.delivery_radius_miles||0,rating:null,reviews:0,eta:[prep+10,prep+25],prep,fee:fee!=null&&!isNaN(+fee)?+fee:null,min:+d.min_order||0,
      st:{open:st.unknown||st.open,unknown:st.unknown,label:st.unknown?'':(st.open?(st.closesAt?'Open until '+st.closesAt:'Open now'):(String(st.label||'Closed').replace(/^Opens at /i,'Opens ')))},
      offer:d.free_delivery_over?'Free delivery over £'+(+d.free_delivery_over).toFixed(0):'',
      del:window.shopDelivers?shopDelivers(s):false,col:window.shopCollects?shopCollects(s):true,isNew:false,
      logo:/suman\s*bros/i.test(s.name||'')?'/img/suman-bros-logo.jpg':(s.logo_url||''),art:s.cover_url||(thumbs.length?'':(TART[type]?'/img/cats/'+TART[type]+'.webp':'')),thumbs};
  });
}
function all(){
  return realShops().concat(DEMOS).map(s=>({...s,st:s.st||openState(s.hrs)}));
}

/* filtering + sorting */
const CHIPS=[['open','Open now'],['free','Free delivery'],['fast','Under 30 min'],['top','Rated 4.5+'],['offer','Offers'],['nomin','No minimum']];
const SORTS=[['rec','Recommended'],['dist','Distance'],['eta','Fastest'],['rating','Top rated'],['fee','Delivery fee']];
const etaOf=s=>F.mode==='collect'?s.prep:s.eta[0];
function score(s){return (s.real?100:0)+(s.st.open?50:0)+(s.rating||4.3)*6-(s.dist??2)*3+(s.offer?4:0)}
const RADS=[3,5,10];
function inArea(s){
  if(!S.me||s.demo)return true;
  if(s.dist==null)return false;
  const r=+S.radius||5;
  if(s.dist>r)return false;
  if(F.mode==='delivery'&&s.delRad>0&&s.dist>s.delRad)return false;
  return true;
}
function areaShops(){
  return all().filter(s=>F.mode==='collect'?s.col:s.del).filter(inArea);
}
function filtered(){
  const q=F.q.trim().toLowerCase(),C=F.chips;
  let L=areaShops()
    .filter(s=>!F.type||s.type===F.type)
    .filter(s=>!q||(s.name+' '+s.tags+' '+s.area+' '+TNAME[s.type]).toLowerCase().includes(q))
    .filter(s=>!C.has('open')||s.st.open)
    .filter(s=>!C.has('free')||F.mode==='collect'||s.fee===0)
    .filter(s=>!C.has('fast')||etaOf(s)<=30)
    .filter(s=>!C.has('top')||(s.rating||0)>=4.5)
    .filter(s=>!C.has('offer')||s.offer)
    .filter(s=>!C.has('nomin')||!s.min);
  const by={rec:(a,b)=>score(b)-score(a),dist:(a,b)=>(a.dist??99)-(b.dist??99),eta:(a,b)=>etaOf(a)-etaOf(b),rating:(a,b)=>(b.rating||0)-(a.rating||0),fee:(a,b)=>(a.fee??9)-(b.fee??9)}[F.sort];
  L.sort(by);
  return L.filter(s=>s.st.open).concat(L.filter(s=>!s.st.open));
}

/* cards */
const STAR='<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>';
const HEART='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 20.5s-7.5-4.4-9.3-9.2C1.4 7.8 3.6 4.5 7 4.5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.4 0 5.6 3.3 4.3 6.8-1.8 4.8-9.3 9.2-9.3 9.2z"/></svg>';
const initials=n=>String(n||'?').split(/\s+/).filter(w=>/^[A-Za-z]/.test(w)).slice(0,2).map(w=>w[0]).join('').toUpperCase();
function card(s,rail){
  const h=HUE[s.type]??168,isCol=F.mode==='collect',closed=!s.st.open;
  const etaTxt=isCol?'Ready in '+s.prep+' min':s.eta[0]+'–'+s.eta[1]+' min';
  const feeTxt=isCol?'Free collection':s.fee==null?'Local delivery':s.fee===0?'Free delivery':'£'+s.fee.toFixed(2)+' delivery';
  const meta=[s.rating?`<span class="sb-rate">${STAR}${s.rating.toFixed(1)}<em>(${s.reviews>999?Math.floor(s.reviews/100)/10+'k':s.reviews}+)</em></span>`:'',s.dist!=null?s.dist.toFixed(1)+' mi':esc(s.area),feeTxt].filter(Boolean).join('<i class="sb-dot"></i>');
  const attrs=s.real?`href="/shop/${esc(s.id)}" data-shop="${esc(s.id)}"`:`href="#" data-sb-demo="${esc(s.name)}"`;
  const cover=s.art?`<img src="${esc(s.art)}" alt="" loading="lazy" decoding="async">`
    :(s.thumbs&&s.thumbs.length?`<div style="display:grid;grid-template-columns:repeat(${s.thumbs.length},1fr);gap:6px;width:100%;height:100%;padding:10px;background:#f8fafc;box-sizing:border-box">${s.thumbs.map(u=>`<div style="background:#fff;border-radius:10px;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:6px;border:1px solid #eef2f6"><img src="${esc(u)}" alt="" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:contain"></div>`).join('')}</div>`
    :`<span class="sb-cico">${ico(TICO[s.type],54)}</span>`);
  const logo=s.logo?`<img src="${esc(s.logo)}" alt="">`:esc(initials(s.name));
  return `<a class="sb-card${rail?' in-rail':''}${closed?' is-closed':''}" ${attrs} style="--h:${h}" aria-label="${esc(s.name)}, ${esc(s.st.label||'open')}">
    <div class="sb-cover">${cover}
      ${s.offer?`<span class="sb-offer">${esc(s.offer)}</span>`:s.isNew?'<span class="sb-offer is-new">New on ShopNip</span>':''}
      <button type="button" class="sb-fav${FAV.has(String(s.id))?' on':''}" data-sb-fav="${esc(s.id)}" aria-label="Save ${esc(s.name)}" aria-pressed="${FAV.has(String(s.id))}">${HEART}</button>
      ${closed?`<span class="sb-shut"><b>Closed</b>${esc(s.st.label)}${!isCol?'':' · Pre-order'}</span>`:`<span class="sb-eta">${esc(etaTxt)}</span>`}
      ${s.demo?'<span class="sb-demo">Demo</span>':''}
    </div>
    <div class="sb-body">
      <span class="sb-logo">${logo}</span>
      <div class="sb-txt">
        <div class="sb-name"><b>${esc(s.name)}</b>${s.st.soon?`<span class="sb-soon">${esc(s.st.label)}</span>`:''}</div>
        <small>${esc(s.tags)} · ${esc(s.area)}</small>
        <div class="sb-meta">${meta}</div>
        ${!isCol&&s.min?`<div class="sb-min">Min order £${s.min}</div>`:''}
      </div>
    </div>
  </a>`;
}
function rail(id,title,sub,list,more){
  if(!list.length)return '';
  return `<section class="sb-sec"><div class="sb-sh"><div><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div>
    ${more?`<a class="sb-clear" href="${more}" data-go="${more}">See all</a>`:''}<div class="sb-arrows"><button type="button" data-sb-rail="${id}" data-dir="-1" aria-label="Scroll left">${ico('M15 6l-6 6 6 6',18)}</button><button type="button" data-sb-rail="${id}" data-dir="1" aria-label="Scroll right">${ico('M9 6l6 6-6 6',18)}</button></div></div>
    <div class="sb-rail" id="${id}">${list.map(s=>card(s,true)).join('')}</div></section>`;
}

/* page */
function view(){
  const baseArea=areaShops(),L=filtered(),explore=!F.type&&!F.q&&!F.chips.size&&F.sort==='rec';
  const counts={};baseArea.forEach(s=>counts[s.type]=(counts[s.type]||0)+1);
  const open=L.filter(s=>s.st.open),rad=+S.radius||5;
  const top=`<div class="sb-top">
    <div class="sb-top-in">
      <div class="sb-mode" role="tablist" aria-label="Order type">
        <button type="button" role="tab" data-sb-mode="delivery" aria-selected="${F.mode==='delivery'}" class="${F.mode==='delivery'?'on':''}">${ico('M5 17h1m12 0h1M3 13l2-6h10l3 4h3v6h-2M7 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0zm8 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0z',17)}Delivery</button>
        <button type="button" role="tab" data-sb-mode="collect" aria-selected="${F.mode==='collect'}" class="${F.mode==='collect'?'on':''}">${ico('M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0',17)}Collection</button>
        <i class="sb-mode-k" style="--x:${F.mode==='collect'?1:0}"></i>
      </div>
    </div>
    <div class="sb-types" role="tablist" aria-label="Shop type">
      <button type="button" data-sb-type="" class="sb-type${!F.type?' on':''}"><span class="sb-tico">${ico('M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z')}</span><b>All</b></button>
      ${TYPES.filter(t=>counts[t[0]]||hubN(t[0])).map(([k,l,d])=>`<button type="button" data-sb-type="${k}" class="sb-type${F.type===k?' on':''}" style="--h:${HUE[k]}"><span class="sb-tico">${ico(d)}</span><b>${l}</b><em>${counts[k]||hubN(k)}</em></button>`).join('')}
    </div>
    <div class="sb-filters">
      ${S.me?`<label class="sb-sort">${ico('M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0zM12 10a3 3 0 1 0 0 .01',16)}<select id="sb-rad" aria-label="Distance">${RADS.map(r=>`<option value="${r}"${rad===r?' selected':''}>Within ${r} mi</option>`).join('')}</select></label>`:''}
      <label class="sb-sort">${ico('M3 6h18M6 12h12M10 18h4',16)}<select id="sb-sort" aria-label="Sort shops">${SORTS.map(([k,l])=>`<option value="${k}"${F.sort===k?' selected':''}>${l}</option>`).join('')}</select></label>
      ${CHIPS.filter(c=>!(F.mode==='collect'&&c[0]==='free')).map(([k,l])=>`<button type="button" class="sb-chip${F.chips.has(k)?' on':''}" data-sb-chip="${k}" aria-pressed="${F.chips.has(k)}">${l}</button>`).join('')}
    </div>
  </div>`;
  const head=`<div class="sb-h"><h1>${S.pc?'Shops near '+esc(S.pc):'Shops near you'}</h1><p>${S.me?`Within ${rad} mi · `:''}${open.length} open now · ${L.length} ${F.mode==='collect'?'for collection':'delivering'}${DEMO?' · <span class="sb-demo-note">Localhost demo data</span>':''}</p></div>`;
  let body='';
  if(explore){
    const favs=L.filter(s=>FAV.has(String(s.id)));
    body+=rail('sb-r-fav','Your favourites','',favs);
    body+=rail('sb-r-offer','Offers near you','Deals from local shops today',open.filter(s=>s.offer).slice(0,12));
    body+=rail('sb-r-fast',F.mode==='collect'?'Ready fastest':'Fastest to your door','',open.slice().sort((a,b)=>etaOf(a)-etaOf(b)).slice(0,12));
    body+=rail('sb-r-food','Restaurants & takeaways','Hot food from local kitchens',open.filter(s=>s.type==='rest'||s.type==='take').slice(0,12),'/food');
    body+=rail('sb-r-off','Off-licence open late','Beer, wine and spirits',L.filter(s=>s.type==='off').slice(0,12));
    body+=rail('sb-r-conv','Convenience on your doorstep','Milk, snacks and essentials',open.filter(s=>s.type==='conv').slice(0,12));
  }
  const shown=L.slice(0,F.shown);
  const emptyArea=S.me&&!baseArea.length
    ?`<div class="sb-empty"><b>${F.mode==='delivery'?`No delivery shops around ${esc(S.pc||'here')} yet`:`No registered shops within ${rad} miles of ${esc(S.pc||'here')}`}</b><p>${F.mode==='delivery'?`None of our registered shops deliver within ${rad} miles of ${esc(S.pc||'your location')} right now.`:`We haven't got any registered shops within ${rad} miles of ${esc(S.pc||'your location')} yet.`}</p><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:12px">${rad<10?'<button type="button" data-sb-rad="10">Try within 10 miles</button>':''}${F.mode==='delivery'?'<button type="button" data-sb-mode="collect">Try Collection</button>':''}<button type="button" id="setpc2">Change postcode</button></div><p style="margin-top:12px;font-size:13px"><a href="/seller" style="color:#0f766e;font-weight:600">Own a local shop here? List it on ShopNip →</a></p></div>`
    :`<div class="sb-empty"><b>No shops match</b><p>Try removing a filter or switching to ${F.mode==='collect'?'delivery':'collection'}.</p><button type="button" data-sb-clear>Clear filters</button></div>`;
  body+=`<section class="sb-sec"><div class="sb-sh"><div><h2>${explore?'All shops':F.type?esc(TNAME[F.type]):'Results'} <span class="sb-n">${L.length}</span></h2></div>${!explore?'<button type="button" class="sb-clear" data-sb-clear>Clear all</button>':''}</div>
    ${L.length?`<div class="sb-grid">${shown.map(s=>card(s,false)).join('')}</div>
    ${L.length>F.shown?`<div class="sb-more"><span>Showing ${shown.length} of ${L.length}</span><button type="button" data-sb-more>Show more shops</button></div>`:''}`
    :emptyArea}
  </section>`;
  return `<div class="sb">${top}<div class="sb-wrap">${head}${body}</div></div>`;
}

const base=V.shops;
V.shops=function(...a){
  requestAnimationFrame(()=>{const h=document.querySelector('header.top'),sb=document.querySelector('.sb');if(h&&sb){const p=getComputedStyle(h).position;sb.style.setProperty('--hh',(p==='sticky'||p==='fixed'?h.offsetHeight:0)+'px')}});
  try{
    let next=view();
    if(!/\bclass="(?:sf|foot|sn-foot)"/.test(next)&&typeof foot==='function')next+=foot();
    return next;
  }catch(e){console.error(e);return base.apply(this,a)}
};

function repaint(keepFocus){
  if(!cur||cur[0]!=='shops')return;
  const y=scrollY,rails={};document.querySelectorAll('.sb-rail').forEach(r=>rails[r.id]=r.scrollLeft);
  render();scrollTo(0,y);
  document.querySelectorAll('.sb-rail').forEach(r=>{if(rails[r.id])r.scrollLeft=rails[r.id]});
  if(keepFocus){const i=document.getElementById('sb-q');if(i){i.focus();const n=i.value.length;try{i.setSelectionRange(n,n)}catch(_){}}}
}
document.addEventListener('click',e=>{
  if(!document.querySelector('.sb'))return;
  const t=e.target;
  const fav=t.closest('[data-sb-fav]');
  if(fav){e.preventDefault();e.stopPropagation();const id=String(fav.dataset.sbFav);FAV.has(id)?FAV.delete(id):FAV.add(id);localStorage.nb_favs=JSON.stringify([...FAV]);say(FAV.has(id)?'Saved to favourites':'Removed from favourites');repaint();return}
  const rd=t.closest('[data-sb-rad]');if(rd){S.radius=+rd.dataset.sbRad;localStorage.nb_r=S.radius;F.shown=PAGE;repaint();return}
  const m=t.closest('[data-sb-mode]');if(m){F.mode=m.dataset.sbMode;localStorage.nb_sb_mode=F.mode;F.shown=PAGE;repaint();return}
  const ty=t.closest('[data-sb-type]');if(ty){F.type=ty.dataset.sbType;F.shown=PAGE;repaint();return}
  const c=t.closest('[data-sb-chip]');if(c){const k=c.dataset.sbChip;F.chips.has(k)?F.chips.delete(k):F.chips.add(k);F.shown=PAGE;repaint();return}
  if(t.closest('[data-sb-more]')){F.shown+=PAGE;repaint();return}
  if(t.closest('[data-sb-clear]')){F.type='';F.q='';F.chips.clear();F.sort='rec';F.shown=PAGE;repaint();return}
  const r=t.closest('[data-sb-rail]');if(r){const el=document.getElementById(r.dataset.sbRail);if(el)el.scrollBy({left:+r.dataset.dir*Math.max(280,el.clientWidth*.8),behavior:'smooth'});return}
  const d=t.closest('[data-sb-demo]');if(d){e.preventDefault();say(d.dataset.sbDemo+' is a demo shop for testing the layout');return}
},true);
document.addEventListener('change',e=>{if(e.target.id==='sb-sort'){F.sort=e.target.value;F.shown=PAGE;repaint()}if(e.target.id==='sb-rad'){S.radius=+e.target.value;localStorage.nb_r=S.radius;F.shown=PAGE;repaint()}});
document.addEventListener('input',e=>{if(e.target.id!=='sb-q')return;F.q=e.target.value;F.shown=PAGE;clearTimeout(F._t);F._t=setTimeout(()=>repaint(true),180)});
setInterval(()=>{if(cur&&cur[0]==='shops'&&!document.activeElement?.closest?.('.sb-top'))repaint()},60000);
if(cur&&cur[0]==='shops')render();
})();
