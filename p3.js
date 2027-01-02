// ShopNip · Phase 3: basket (one shop), checkout (pay on collection/delivery), orders, owner inbox, realtime, product sheet.
/* order-email is not deployed (live 404s). Leave false until it is. Customer texts go through order-alert (SMS only). */
const ORDER_EMAIL=false;
const mailEv=(id,ev)=>{try{if(ORDER_EMAIL&&typeof sb!=='undefined'&&sb&&id&&sb.functions)sb.functions.invoke('order-email',{body:{order_id:id,event:ev}}).catch(()=>{})}catch(e){}};
const alertCust=(o,ev)=>{try{window.P33&&P33.notifyCustomer&&P33.notifyCustomer(o,ev)}catch(_){}};
(function(){
const {A,DB,M,MOCK,Q,toast}=P2;
const STEPS={collect:['placed','accepted','ready','completed'],delivery:['placed','accepted','picking','out_for_delivery','completed']};
const LBL={placed:'Placed',accepted:'Accepted',picking:'Picking',ready:'Ready to collect',out_for_delivery:'Out for delivery',completed:'Completed',cancelled:'Cancelled',rejected:'Rejected'};
const acceptMs=()=>(window.REL&&REL.T&&REL.T.accept)||15*60000;
function deadlineOf(o){return (window.REL&&REL.acceptDeadline)?REL.acceptDeadline(o):(Date.parse(o.created_at||o.placed_at||0)||Date.now())+acceptMs()}
function fmtLeft(ms){return (window.REL&&REL.mmss)?REL.mmss(ms):(function(s){s=Math.max(0,Math.ceil(s/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')})(+ms||0)}
function payMsg(o){return (window.REL&&REL.payMsg)?REL.payMsg(o):'You pay nothing. Nothing was charged.'}
const LIVE_ST={};
function noteLive(x){if(x&&x.id&&x.status)LIVE_ST[x.id]=x}
function livePlaced(r){const live=(O.cur&&r&&O.cur.id===r.id)?O.cur:(O.lastPlaced&&r&&O.lastPlaced.id===r.id)?O.lastPlaced:r;const o=Object.assign({status:'placed',created_at:(r&&r.created_at)||new Date().toISOString(),shops:{name:O.lastShop}},r||{},live||{});const id=o.id||(r&&r.id)||(O.lastPlaced&&O.lastPlaced.id);const c=id&&LIVE_ST[id];if(c&&c.status)Object.assign(o,{status:c.status,awaiting_customer:c.awaiting_customer??o.awaiting_customer,reject_reason:c.reject_reason||o.reject_reason,cancel_note:c.cancel_note||o.cancel_note,payment_status:c.payment_status||o.payment_status});return o}
function acceptBox(o,shop){if(!o||o.status!=='placed')return '';if(cardTodo(o)){const due=Math.max(0,(+o.total||0)-(+o.wallet_applied||0));return `<div class="accept-box bad" role="alert"><b>Payment needed to send your order</b><p>Complete your card payment so ${esc(shop||o.shops&&o.shops.name||'the shop')} receives this order. It is cancelled automatically if it is not paid within 15 minutes.</p><button class="btn full big" data-o="paycard" data-id="${esc(o.id)}">Pay ${gbp(due)} now</button></div>`}const dl=deadlineOf(o),name=shop||o.shops&&o.shops.name||'the shop';
  return `<div class="accept-box" data-accept-clock="cust" data-deadline="${dl}" data-created="${esc(o.created_at||'')}" data-shop="${esc(name)}"><b data-ac-title>Waiting for ${esc(name)} to accept</b><p data-ac-line>The shop has ${fmtLeft(Math.max(0,dl-Date.now()))} left to accept</p></div>`}
function declineBox(o){const shop=(o.shops&&o.shops.name)||O.lastShop||'The shop';const ev=(o.order_events||[]).filter(e=>e.status==='rejected').slice(-1)[0];
  const at=ev&&ev.at||o.updated_at||o.created_at,why=o.reject_reason||(ev&&ev.note)||'',timeout=/not accepted within/i.test(why);
  const title=timeout?`${shop} didn’t accept this order in time`:`${shop} couldn’t take this order`;
  return `<div class="accept-box bad decline-box"><b>${esc(title)}</b>${at?`<p>Declined by ${esc(shop)} at ${hmOf(at)}</p>`:''}${why?`<p>Reason: ${esc(why)}</p>`:''}<p>${esc(payMsg(o))}</p><button class="btn full" data-t="home">Browse nearby shops</button></div>`}
function statusFollowup(o,shop){if(!o)return '';if(o.status==='placed')return acceptBox(o,shop);if(o.status==='rejected')return declineBox(o);
  if(o.status==='cancelled'&&unpaidExpired(o))return `<div class="accept-box bad decline-box"><b>Card payment not finished in time</b><p>This order wasn’t paid within 15 minutes, so it was cancelled. Nothing was charged, and your items are back in your basket.</p><button class="btn full" data-t="basket">Go to basket</button></div>`;
  if(o.status==='cancelled')return `<div class="accept-box bad decline-box"><b>Order cancelled</b><p>${esc(payMsg(o))}</p><button class="btn full" data-t="home">Browse nearby shops</button></div>`;
  if(o.awaiting_customer)return `<div class="accept-box" style="background:#fff7e6;color:#8a5300"><b>The shop found something out of stock</b><p>They have not completed your order. Choose below what you would like to do, or the shop will contact you. Your total only goes down.</p></div>`;
  const nm=shop||(o.shops&&o.shops.name)||'The shop';const lbl={accepted:'Accepted by '+nm,picking:'The shop is picking your items',ready:'Ready to collect',out_for_delivery:'Out for delivery',completed:'Order completed'}[o.status];
  if(!lbl)return '';
  return `<div class="accept-box good"><b>${esc(lbl)}</b><p>${esc(shop||(o.shops&&o.shops.name)||'The shop')} has updated your order.</p>${o.id&&window.cur&&cur[0]==='placed'?`<button class="btn full" data-o="open" data-id="${esc(o.id)}">Track order</button>`:''}</div>`}
const O={mine:[],inbox:[],cur:null,shops:{},fil:'open',newIds:new Set(),ch:null};
const B=()=>S.basket; const bShop=()=>B()[0]?.shop_id||null;
const sub=()=>B().reduce((a,b)=>a+b.price*b.qty,0);
const when=t=>new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});

// Delivery assignment is backwards-compatible: existing delivery shops use their own drivers.
function deliveryBy(s){const d=s&&s.delivery_options||{};if(!d.delivery)return null;return d.delivery_by==='shopnip'?'shopnip':'shop'}
const orderWindow=o=>o.delivery_window||String(o.note||'').match(/^Delivery window: ([^\n]+)/)?.[1]||'';
function deliveryWindows(s,at=new Date()){
  const H=window.ShopHours,parts={};new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(at).forEach(p=>parts[p.type]=p.value);
  const today=parts.year+'-'+parts.month+'-'+parts.day,mins=+parts.hour*60+(+parts.minute),out=[];
  let parsed=null;try{parsed=H&&H.parse(s?.opening_hours)}catch(e){}
  const add=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
  const tm=n=>{const h=Math.floor(n/60)%24;return(h%12||12)+':'+String(n%60).padStart(2,'0')+(h>=12?'pm':'am')};
  const range=(a,b)=>{const x=tm(a),y=tm(b);return x.slice(-2)===y.slice(-2)?x.slice(0,-2)+'–'+y:x+'–'+y};
  for(let k=0;k<3;k++){const iso=add(today,k),dateLabel=new Date(iso+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'Europe/London',weekday:'short',day:'numeric',month:'short'});let ranges=[[600,1200]];
    if(parsed?.usable&&H.daySchedule){const d=H.daySchedule(parsed,iso),prev=H.daySchedule(parsed,add(iso,-1));ranges=[];
      if(prev?.overnight&&prev.end>0)ranges.push([0,prev.end]);
      if(d)ranges.push(d.all?[600,1200]:[d.start,d.overnight?1440:d.end]);}
    for(const [a,b] of ranges)for(let start=Math.ceil(a/30)*30;start+120<=b;start+=120){if(!k&&start<=mins)continue;
      const time=range(start,start+120);out.push({id:iso+'|'+start,label:(k===0?'Today':k===1?'Tomorrow':dateLabel)+', '+time,value:dateLabel+', '+time});}}
  return out}
/* Same sums as place_order / set_order_route: road miles at 16 mph + 2 min to park and hand over,
   pack time 5–90 minutes (shop setting, default 15). Without a road route, road = straight line × 1.4. */
function trip(road,prepMin){const prep=Math.min(90,Math.max(5,+prepMin||15)),travel=Math.max(5,Math.ceil((+road||0)*60/16)+2),at=Date.now()+(prep+travel)*60000;
  return {prep,travel,at,hm:new Date(at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}}
function windowEnd(slot){if(!slot||!slot.id||!slot.id.includes('|'))return null;const [iso,start]=String(slot.id).split('|'),mins=(+start||0)+120;
  const [y,mo,da]=iso.split('-').map(Number),day=da+Math.floor(mins/1440),hh=Math.floor((mins%1440)/60),mm=mins%60,want=Date.UTC(y,mo-1,day,hh,mm);
  const wall=d=>{const p={};new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).forEach(x=>p[x.type]=x.value);return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute)};
  let t=want;for(let i=0;i<3;i++)t+=want-wall(new Date(t));return new Date(t).toISOString()}
const RT={};
async function roadMiles(a,b){if(!a||!b||a.lat==null||b.lat==null)return null;const k=[a.lat,a.lng,b.lat,b.lng].map(x=>(+x).toFixed(4)).join(',');if(k in RT)return RT[k];
  try{const v=sessionStorage['nb_rt:'+k];if(v)return RT[k]=+v}catch(_){}
  try{const c=new AbortController(),t=setTimeout(()=>c.abort(),3500);const r=await fetch(`https://router.project-osrm.org/route/v1/driving/${+a.lng},${+a.lat};${+b.lng},${+b.lat}?overview=false`,{signal:c.signal});clearTimeout(t);
    const j=await r.json(),m=j&&j.code==='Ok'&&j.routes&&j.routes[0]?j.routes[0].distance/1609.34:null;if(m!=null){RT[k]=m;try{sessionStorage['nb_rt:'+k]=String(m)}catch(_){}}return m}catch(_){return null}}
function roadOf(){const dv=CO.deliv;return dv?(dv.road!=null?dv.road:(+dv.mi||0)*1.4):0}
function etaHint(eta){const dv=CO.deliv;return `${dv&&dv.road!=null?dv.road.toFixed(1)+' miles by road':'About '+roadOf().toFixed(1)+' miles by road'} from the shop. ${eta.prep} min to pack and about ${eta.travel} min to drive.`}
function patchEta(){const h=document.getElementById('coetahint');if(!h||!CO.deliv)return;const eta=trip(roadOf(),CO.shop?.delivery_options?.prep_minutes),slot=deliveryBy(CO.shop)==='shopnip'&&CO.window;
  h.firstChild&&(h.firstChild.textContent=etaHint(eta));const p=document.getElementById('copromise');if(p&&!slot)p.textContent=eta.hm}
async function addRoad(from){const dv=CO.deliv;if(!dv||dv.mi==null||!CO.shop)return;const m=await roadMiles(CO.shop,from);if(CO.deliv!==dv||m==null)return;dv.road=Math.max(m,dv.mi);patchEta()}
function hmOf(t){const n=new Date(t);return isNaN(n)?'' :n.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}
function windowPicker(){if(CO.f!=='delivery'||deliveryBy(CO.shop)!=='shopnip')return '';const slots=deliveryWindows(CO.shop);
  if(!slots.some(w=>w.value===CO.window))CO.window='';
  return `<div class="panel"><h3 class="ft">ShopNip delivery window</h3><p class="hint">Pick when you want your order dropped off. All times are UK time.</p><label class="fl"><span>Delivery window (required)</span><select id="c_window" required><option value="">Choose a delivery window…</option>${slots.map(w=>`<option value="${esc(w.value)}" ${CO.window===w.value?'selected':''}>${esc(w.label)}</option>`).join('')}</select></label>${slots.length?'':'<p class="hint">No delivery windows in the next three days. Choose click &amp; collect if offered, or check with the shop.</p>'}</div>`}

// ---------- data (Supabase or mock) ----------
const D=MOCK?{
  async shop(id){return M.shops.find(s=>s.id===id)},
  async place(a){const lines=a.items.map(i=>{const l=M.listings.find(x=>x.id===i.listing_id);if(!l||!l.active)throw new Error('An item is no longer available');if(l.stock<i.qty)throw new Error(`Only ${l.stock} left of ${l.name}`);const m=window.NBMenu?NBMenu.line(l,i.options):{extra:0,label:''};return {l,q:i.qty,u:+l.retail_price+m.extra,n:l.name+(m.label?` (${m.label})`:'')}});
    lines.forEach(x=>x.l.stock-=x.q);const s=M.shops.find(x=>x.id===a.shop),prior=M.orders.some(o=>o.customer_id===(A.user?.id||'u1')&&!['cancelled','rejected'].includes(o.status)),fee=a.fulfilment==='delivery'&&prior?+(s.delivery_options.delivery_fee||0):0,st=lines.reduce((t,x)=>t+x.u*x.q,0);
    let dist=null,prep=null,travel=null,prom=null,driver=null;
    if(a.fulfilment==='delivery'){if(s.lat==null||a.lat==null)throw new Error('This shop has not set its location yet');
      dist=Math.round(miles({lat:+s.lat,lng:+s.lng},{lat:+a.lat,lng:+a.lng})*100)/100;const rad=+(s.delivery_options.delivery_radius_miles||0);
      if(dist>rad)throw new Error('Sorry, '+(a.postcode||'that address')+' is outside this shop\'s delivery area');
      const tr=trip(dist*1.4,s.delivery_options.prep_minutes);prep=tr.prep;travel=tr.travel;prom=new Date(tr.at).toISOString();driver=s.delivery_options.delivery_by==='shopnip'?'shopnip':'shop';
      if(driver==='shopnip'&&a.window_end)prom=a.window_end}
    const o={id:'o'+(M.orders.length+1),order_number:'NB-'+(2001+M.orders.length),collection_pin:a.fulfilment==='collect'?String(crypto.getRandomValues(new Uint16Array(1))[0]%10000).padStart(4,'0'):null,shop_id:a.shop,customer_id:'u1',customer_name:a.name,customer_phone:a.phone,fulfilment:a.fulfilment,delivery_address:a.address,delivery_postcode:a.postcode,delivery_lat:a.lat??null,delivery_lng:a.lng??null,shop_lat:s.lat??null,shop_lng:s.lng??null,distance_miles:dist,prep_minutes:prep,travel_minutes:travel,promised_at:prom,driver,delivery_window:a.delivery_window||null,note:(a.note||'').replace(/\s*\[\[window:[^\]]+\]\]/g,''),
      payment_method:a.pay==='card'?'card':'pay_at_shop',payment_status:'unpaid',amount_paid:0,amount_refunded:0,status:'placed',subtotal:st,delivery_fee:fee,total:st+fee,created_at:new Date().toISOString(),
      order_items:lines.map(x=>({listing_id:x.l.id,sku:x.l.sku,name:x.n,image:x.l.image,unit_price:x.u,qty:x.q})),order_events:[{status:'placed',at:new Date().toISOString()}],shops:{name:s.name,phone:s.phone,address:s.address}};
    M.orders.unshift(o);const wu=window.WAL?WAL.spend(o,a.useWallet):0;return {id:o.id,order_number:o.order_number,total:o.total,collection_pin:o.collection_pin,wallet_applied:wu,amount_due:o.total-wu,delivery_window:o.delivery_window,distance_miles:dist,prep_minutes:prep,travel_minutes:travel,promised_at:prom,driver}},
  async mine(){return M.orders.filter(o=>o.customer_id==='u1')},
  async inbox(){return M.orders.filter(o=>o.shop_id===A.shop?.id&&!cardWait(o))},
  async get(id){return M.orders.find(o=>o.id===id)},
  async status(id,st,note,cancel){const o=M.orders.find(x=>x.id===id);if(['rejected','cancelled'].includes(st))o.order_items.forEach(i=>{const l=M.listings.find(x=>x.id===i.listing_id);if(l)l.stock+=i.qty});
    if(st==='cancelled'){if(!cancel||!cancel.reason)throw new Error('Choose a cancellation reason');window.CancelBox.apply(o,cancel,cancel.role||'customer')}
    o.status=st;o.reject_reason=note||o.reject_reason;o.order_events.push({status:st,at:new Date().toISOString(),note})},
  live(){}
}:{
  async shop(id){return DB.shop(id)},
  async place(a){const args={p_shop:a.shop,p_items:a.items,p_fulfilment:a.fulfilment,p_name:a.name,p_phone:a.phone,p_address:a.address||null,p_postcode:a.postcode||null,p_note:a.note||null,p_lat:a.lat??null,p_lng:a.lng??null};
    /* wallet: place_order_wallet (migration_010) places the order and spends wallet credit in one transaction */
    const {data,error}=a.useWallet?await sb.rpc('place_order_wallet',{...args,p_use_wallet:true}):await sb.rpc('place_order',args);if(error)throw error;if(a.useWallet&&window.WAL)WAL.reset();
    if(a.fulfilment==='delivery'&&data?.id){try{const to=a.lat!=null?{lat:a.lat,lng:a.lng}:(CO.here||S.me),road=await roadMiles(CO.shop,to);
      if(road!=null){const {data:rt}=await sb.rpc('set_order_route',{p_order:data.id,p_road_miles:road});if(rt&&rt.ok)Object.assign(data,{distance_miles:rt.distance_miles,travel_minutes:rt.travel_minutes,promised_at:rt.promised_at})}}catch(_){}}mailEv(data?.id,'placed');
    if(a.fulfilment==='collect'&&data?.id&&!data.collection_pin){try{const {data:p}=await sb.from('orders').select('collection_pin').eq('id',data.id).maybeSingle();if(p)data.collection_pin=p.collection_pin}catch(e){}}return data},
  async mine(){const {data,error}=await sb.from('orders').select('*,shops!shop_id(name,phone,address),order_items(*)').eq('customer_id',A.user.id).order('created_at',{ascending:false}).limit(50);if(error)throw error;return data},
  async inbox(){const {data,error}=await sb.from('orders').select('*,order_items(*)').eq('shop_id',A.shop.id).order('created_at',{ascending:false}).limit(100);if(error)throw error;return data.filter(o=>!cardWait(o))},
  async get(id){const {data,error}=await sb.from('orders').select('*,shops!shop_id(name,phone,address),order_items(*),order_events(status,note,at)').eq('id',id).single();if(error)throw error;data.order_events?.sort((a,b)=>a.at<b.at?-1:1);return data},
  async status(id,st,note,cancel){const {error}=await sb.rpc('update_order_status',{p_order:id,p_status:st,p_note:note||null,p_cancel_reason:cancel&&cancel.reason||null});if(error)throw error;mailEv(id,st);if(['accepted','ready','completed','rejected','cancelled','out_for_delivery'].includes(st))alertCust({id},st==='rejected'?'declined':st)},
  live(filter,cb){if(O.ch)sb.removeChannel(O.ch);O.ch=sb.channel('orders-'+filter).on('postgres_changes',{event:'*',schema:'public',table:'orders',filter},cb).subscribe()}
};

// ---------- basket ----------
function listingAsP(l){return l?{listing_id:l.id,sku:l.sku,name:l.name,images:[l.image].filter(Boolean),image:l.image,price:+l.retail_price,shop_id:l.shop_id,stock:l.stock,category:l.category}:null}
function findP(lid,sku){
  if(lid){const l=(S.L||[]).find(x=>String(x.id)===String(lid));if(l)return listingAsP(l);
    const p=S.products.find(x=>x.listing_id===lid||(x.offers||[]).some(o=>String(o.listing_id)===String(lid)));
    if(p&&p.offers){const o=p.offers.find(o=>String(o.listing_id)===String(lid));if(o)return {...p,listing_id:o.listing_id,shop_id:o.shop_id,price:o.price,stock:o.stock}}
    if(p)return p}
  const l=sku&&(S.L||[]).find(x=>x.sku===sku);if(l)return listingAsP(l);
  return S.products.find(p=>p.sku===sku)}
function hopTarget(){const cands=[...document.querySelectorAll('.hbtn[data-t="basket"],#tabs [data-t="basket"],button[data-t="basket"]')];
  const vis=cands.filter(el=>{const r=el.getBoundingClientRect();return r.width>8&&r.height>8&&r.bottom>8&&r.top<innerHeight-8});
  return vis.find(el=>el.closest('header,.top,.top-in'))||vis.find(el=>el.closest('#tabs,nav.tabs'))||vis[0]||cands[0]||null}
function hopBag(fromEl){
  const origin=window.Ninja&&Ninja.mark?Ninja.mark(fromEl):fromEl;
  if(window.Ninja&&Ninja.play(origin))return;
  if(!origin||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const dest=hopTarget();
  if(!dest)return;
  const b=dest.getBoundingClientRect();
  const x0=(origin&&typeof origin.x==='number'&&!isNaN(origin.x))?origin.x:(fromEl&&fromEl.getBoundingClientRect?fromEl.getBoundingClientRect().left+fromEl.getBoundingClientRect().width/2:0);
  const y0=(origin&&typeof origin.y==='number'&&!isNaN(origin.y))?origin.y:(fromEl&&fromEl.getBoundingClientRect?fromEl.getBoundingClientRect().top+fromEl.getBoundingClientRect().height/2:0);
  const x1=b.left+b.width/2,y1=b.top+b.height/2;
  const midX=x0+(x1-x0)*.5,midY=y0+(y1-y0)*.4-48;
  const el=document.createElement('div');el.className='bag-hop';el.setAttribute('aria-hidden','true');el.innerHTML=svg('bag');document.body.appendChild(el);
  const hop=el.animate([{transform:`translate(${x0}px,${y0}px) scale(1)`,opacity:1},{transform:`translate(${midX}px,${midY}px) scale(1.2)`,opacity:1,offset:.4},{transform:`translate(${x1}px,${y1}px) scale(.75)`,offset:.78},{transform:`translate(${x1}px,${y1-8}px) scale(.82)`,offset:.9},{transform:`translate(${x1}px,${y1}px) scale(.55)`,opacity:.85}],{duration:500,easing:'cubic-bezier(.2,.65,.25,1)',fill:'forwards'});
  hop.onfinish=()=>el.remove();dest.classList.remove('bag-pop');void dest.offsetWidth;dest.classList.add('bag-pop');dest.addEventListener('animationend',()=>dest.classList.remove('bag-pop'),{once:true})}
function addToBasket(p,qty=1,fromEl){
  if(!p.listing_id||!p.shop_id){toast('Preview item: not sold by a ShopNip shop yet');return false}
  const shopName=S.shops.find(s=>s.id===p.shop_id)?.name||A.view?.name||O.shops[p.shop_id]?.name||'this shop';
  if(bShop()&&bShop()!==p.shop_id){const cur=B()[0].shop_name;
    if(!confirm(`Your basket has items from ${cur}. A basket can only hold one shop's items.\n\nClear it and add from ${shopName}?`))return false;S.basket=[]}
  const ok=JSON.stringify(p.opts||null),same=B().filter(x=>String(x.listing_id)===String(p.listing_id));
  const b=same.find(x=>JSON.stringify(x.opts||null)===ok);const have=same.reduce((t,x)=>t+x.qty,0),fresh=!b;
  if(p.stock!=null&&have+qty>p.stock&&!(window.nbFoodShopId&&nbFoodShopId(p.shop_id))){toast(p.stock?`Only ${p.stock} in stock`:'Out of stock');return false}
  const origin=window.Ninja&&Ninja.mark?Ninja.mark(fromEl,p):fromEl;
  b?b.qty+=qty:S.basket.push({listing_id:p.listing_id,sku:p.sku,name:p.name,image:p.images?.[0]||p.image,price:+p.price,qty,shop_id:p.shop_id,shop_name:shopName,stock:p.stock,...(p.opts?{opts:p.opts,optLabel:p.optLabel||''}:{})});
  saveB();hopBag(origin);if(fresh)toast('Added to basket');return true}
function changeQty(lid,sku,delta,fromEl){
  const b=B().find(x=>lid?String(x.listing_id)===String(lid):x.sku===sku);
  if(!b){if(delta>0){const p=findP(lid,sku);return !!(p&&addToBasket(p,delta,fromEl))}return false}
  if(delta>0){if(b.stock!=null&&b.qty+delta>b.stock&&!(window.nbFoodShopId&&nbFoodShopId(b.shop_id))){toast(`Only ${b.stock} in stock`);return false}const origin=window.Ninja&&Ninja.mark?Ninja.mark(fromEl,{listing_id:lid,sku}):fromEl;b.qty+=delta;saveB();hopBag(origin);return true}
  b.qty+=delta;if(b.qty<1)S.basket=S.basket.filter(x=>x!==b);saveB();return true}
function bimg(b){let src=b.image;if(!src){const p=S.products.find(x=>(b.listing_id&&x.listing_id===b.listing_id)||(b.sku&&x.sku===b.sku));src=p&&((p.images&&p.images[0])||p.image);if(!src&&S.L){const l=S.L.find(x=>String(x.id)===String(b.listing_id)||x.sku===b.sku);src=l&&l.image}if(src)b.image=src}return src||'icon-192.png'}
function welcomeOn(){return false;/* first-order delivery waiver not approved yet */if(!A.user||!O.loaded||O.orderErr)return false;return !(O.mine||[]).some(o=>o&&!['cancelled','rejected'].includes(o.status))}
// capture phase so app.js's old add handler doesn't also run
document.addEventListener('click',e=>{
  const step=e.target.closest('[data-step]');
  if(step){e.preventDefault();e.stopPropagation();const box=step.closest('.step')||step;changeQty(box.dataset.lid,box.dataset.sku,+step.dataset.step,step);return}
  const add=e.target.closest('.add[data-sku]');
  if(add){e.preventDefault();e.stopPropagation();const p=findP(add.dataset.lid,add.dataset.sku);if(p)addToBasket(p,1,add);return}
  const card=e.target.closest('.pc[data-psku]');if(card){e.preventDefault();e.stopPropagation();sheet(findP(card.dataset.lid,card.dataset.psku))}
},true);

// ---------- product sheet ----------
async function sheet(p){if(!p)return;let full=p;
  if(!p.description){const k=String(p.sku),n=[...k].reduce((a,c)=>a+c.charCodeAt(0),0)%32;window.PDESC=window.PDESC||{};const m=await (PDESC[n]||(PDESC[n]=fetch('/pdesc/'+n+'.json').then(r=>r.json()).catch(()=>({}))));if(m[k])full={...full,description:m[k]}}
  const imgs=(full.images||[]).filter(Boolean),shop=S.shops.find(s=>s.id===p.shop_id)||A.view;
  let el=$('#sheet');if(!el){el=document.createElement('div');el.id='sheet';document.body.appendChild(el)}
  el.innerHTML=`<div class="sh-bg" data-x="close"></div><div class="sh-card" role="dialog" aria-label="${esc(p.name)}"><div class="grab"></div>
   <button class="sh-x" data-x="close" aria-label="Close">✕</button>
   <div class="sh-imgs">${imgs.map(i=>`<img src="${esc(i)}" alt="">`).join('')||'<img src="icon-192.png" alt="">'}</div>${imgs.length>1?`<div class="sh-n">${imgs.length} photos · swipe</div>`:''}
   <div class="sh-b"><h3>${esc(p.name)}</h3>${shop?`<div class="sh-shop">${svg('store')}Sold by <b>${esc(shop.name)}</b></div>`:''}
    <div class="sh-pr">${gbp(p.price)}${p.stock!=null&&!(window.nbFoodShopId&&nbFoodShopId(p.shop_id))?`<span class="sh-st ${p.stock?'':'out'}">${p.stock?(p.stock<=3?'Only '+p.stock+' left':'In stock'):'Out of stock'}</span>`:''}</div>
    
    <p class="sh-d">${full.description?esc(String(full.description).slice(0,700))+(String(full.description).length>700?'…':''):'No description listed for this item yet.'}</p></div>
   <div class="sh-f"><div class="qty" role="group" aria-label="Quantity"><button data-x="dec" aria-label="Less">−</button><span id="sq">1</span><button data-x="inc" aria-label="More">+</button></div>
    <button class="btn" data-x="add" ${p.stock===0&&!(window.nbFoodShopId&&nbFoodShopId(p.shop_id))?'disabled':''}>Add to basket · <span id="stot">${gbp(p.price)}</span></button></div></div>`;
  el.className='on';document.body.style.overflow='hidden';el._p=p;el._q=1}
document.addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(!x)return;const el=$('#sheet');e.preventDefault();
  if(x.dataset.x==='close'){el.className='';document.body.style.overflow='';return}
  if(x.dataset.x==='inc'||x.dataset.x==='dec'){el._q=Math.max(1,Math.min(99,el._q+(x.dataset.x==='inc'?1:-1)));$('#sq').textContent=el._q;$('#stot').textContent=gbp(el._p.price*el._q);return}
  if(x.dataset.x==='add'&&addToBasket(el._p,el._q,x)){el.className='';document.body.style.overflow=''}});

// ---------- views ----------
V.basket=function(){
  if(!B().length)return `<div class="empty">${svg('basket')}<br><b>Your basket is empty</b><br><small>Add items from a shop near you</small><br><br><button class="btn" data-t="home">Start shopping</button></div>`;
  const s=B()[0],items=B(),n=items.reduce((a,b)=>a+b.qty,0),tot=sub();
  return `<section class="sec basket-page"><div class="sh"><h2>Basket</h2><a href="#" data-o="clear">Clear</a></div>
  <div class="bk-chip">${svg('store')}<span>Ordering from <b>${esc(s.shop_name)}</b></span><a href="#" data-shop="${esc(s.shop_id)}">View shop</a></div>
  <div class="bk-layout"><div class="bk-items">${items.map((b,i)=>`<article class="bk-item">
    <img src="${esc(bimg(b))}" alt="" data-fb>
    <div class="bk-info"><h3 class="bk-name">${esc(b.name)}</h3>${b.optLabel?`<p class="bk-opt">${esc(b.optLabel)}</p>`:''}<p class="bk-each">${gbp(b.price)} each</p>
      <div class="bk-row"><div class="qty" role="group" aria-label="Quantity of ${esc(b.name)}"><button type="button" data-o="dec" data-i="${i}" aria-label="Remove one">−</button><span aria-live="polite">${b.qty}</span><button type="button" data-o="inc" data-i="${i}" aria-label="Add one">+</button></div>
      <b class="bk-line">${gbp(b.price*b.qty)}</b>
      <button type="button" class="bk-rm" data-o="rm" data-i="${i}" aria-label="Remove ${esc(b.name)}">${svg('bin')}</button></div></div>
  </article>`).join('')}</div>
  <aside class="bk-sum"><h3>Order summary</h3><p class="bk-sum-shop">${esc(s.shop_name)}</p>${(()=>{const sh=(S.shops||[]).find(x=>String(x.id)===String(s.shop_id));const d=sh?.delivery_options||{};const freeOver=d.free_delivery_over&&+d.free_delivery_over>0?+d.free_delivery_over:0;const minOrd=d.min_order&&+d.min_order>0?+d.min_order:0;let out='';if(d.delivery&&freeOver){const rem=Math.max(0,freeOver-tot),pct=Math.min(100,Math.round(tot/freeOver*100));out+=rem>0?`<div class="bk-prog"><div class="bk-prog-t">Spend <b>${gbp(rem)}</b> more for <b>FREE delivery</b></div><div class="bk-prog-bar"><i style="width:${pct}%"></i></div></div>`:`<div class="bk-prog ok">You&#8217;ve unlocked <b>FREE delivery</b>!</div>`}else if(d.delivery&&+(d.delivery_fee||0)===0){out+=`<div class="bk-prog ok"><b>FREE local delivery</b> from this shop!</div>`}if(d.delivery&&minOrd&&tot<minOrd){out+=`<div class="bk-prog warn">Add <b>${gbp(minOrd-tot)}</b> more for delivery (min ${gbp(minOrd)}), or choose free Click &amp; Collect.</div>`}return out})()}
    <div class="line"><span>${n} item${n===1?'':'s'}</span><span>${gbp(tot)}</span></div>
    <div class="line tot"><span>Subtotal</span><b>${gbp(tot)}</b></div>
    <p class="hint">No hidden bag or service fees. Delivery, if offered, is shown clearly at checkout. Pay by card or at the door/counter.</p>
    <button class="btn full big" data-o="checkout">Go to checkout</button></aside></div>
  <div class="bk-bar" role="region" aria-label="Basket total"><div class="bk-bar-in"><small>${n} item${n===1?'':'s'}</small><b>${gbp(tot)}</b></div><button type="button" class="btn big" data-o="checkout">Go to checkout</button></div>
</section>`};
const CO={f:'collect',shop:null,deliv:null,err:'',useW:true,window:'',pay:'',paying:null,reg:false};
async function prepCheckout(){if(window.WAL&&A.user)await WAL.load();CO.shop=await D.shop(bShop());if(!CO.shop&&bShop())CO.shop=(S.shops||[]).find(s=>s.id===bShop())||null;const d=CO.shop?.delivery_options||{};CO.deliv=null;CO.phoneErr='';CO.window='';if(!d.delivery)CO.f='collect';
  if(A.user&&!O.loaded){try{O.mine=await D.mine();O.loaded=true;O.orderErr=false}catch(e){O.orderErr=true}}
  CO.here=null;
  if(d.delivery){if(CO.shop.lat==null)CO.deliv={ok:false,why:'This shop has not set its location yet'};else if(!S.me)CO.deliv={ok:false,why:'Set your postcode to check delivery'};else{const mi=miles(S.me,CO.shop);CO.deliv={ok:mi<=(+d.delivery_radius_miles||0),mi,why:`You're ${mi.toFixed(1)} mi away; ${esc(CO.shop.name)} delivers within ${+d.delivery_radius_miles||0} mi`};
    if(CO.deliv.ok)await Promise.race([addRoad(S.me),new Promise(r=>setTimeout(r,1500))])}}
  if(d.collect===false)CO.f=CO.deliv?.ok?'delivery':'collect';
  if(!(window.NBPay&&NBPay.shopReady(CO.shop)))CO.pay='shop';else if(!CO.pay||CO.f==='delivery')CO.pay='card';
  CO.reg=false;if(A.user&&CO.shop&&window.NBReg){try{CO.reg=!!await NBReg.get(CO.shop.id)}catch(_){CO.reg=false}}}
function cardsOn(){return !!(window.NBPay&&NBPay.shopReady(CO.shop))}
/* Click & collect: Pay by card or Pay at the store. Local delivery: Pay by card only. */
function payOptions(due){
  const card=`<label class="opt ${CO.pay==='card'?'on':''}"><input type="radio" name="pay" value="card" ${CO.pay==='card'?'checked':''}>${svg('tag')}<span><b>Pay by card</b><small>Card, Apple Pay or Google Pay. Taken when the shop accepts, and only the final total.</small></span></label>`;
  if(CO.f==='delivery'){
    if(!(due>0))return `<div class="opt on">${svg('tag')}<span><b>Paid with your ShopNip wallet</b><small>Nothing left to pay.</small></span></div>`;
    if(cardsOn())return card+'<p class="hint" style="margin:8px 0 0">Local delivery orders are paid by card.</p>';
    return `<div class="alert" role="status">This shop can’t take card payments yet, so local delivery isn’t available. Choose Click &amp; collect and pay at the store.</div>`}
  const store=on=>`<label class="opt ${on?'on':''}"><input type="radio" name="pay" value="shop" ${on?'checked':''}>${svg('bag')}<span><b>Pay at the store</b><small>${due>0?'Pay when you collect.':'Fully paid with your ShopNip wallet.'}</small></span></label>`;
  return cardsOn()?card+store(CO.pay!=='card'):store(true)}
function payHold(r){const due=r.amount_due!=null?+r.amount_due:+r.total,ready=!!r.client_secret;
  return `<section class="sec narrow checkout-pad"><div class="sh"><h2>Pay by card</h2></div><div class="panel"><h3 class="ft">${esc(r.order_number||'Your order')}</h3>
  <p><b>${gbp(due)}</b></p>${ready?'<div id="pay-element"></div>':''}
  ${CO.err?`<div class="alert">${esc(CO.err)}</div>`:''}
  ${ready?`<button class="btn full big" type="button" data-o="paygo">Pay ${gbp(due)}</button>`:`<button class="btn full big" type="button" data-o="payretry">Try card payment again</button>`}
  <button class="btn ghost full" type="button" data-o="paylater" style="margin-top:8px">I'll finish the card in a moment</button>
  <p class="hint c" style="margin:8px 0 0">If you choose “I'll finish the card in a moment”, we hold your order for 15 minutes. Finish paying from your order page before then, or the order is cancelled and your items go back in your basket.</p></div></section>`}
V.checkout=function(){
  if(CO.paying)return payHold(CO.paying);
  if(!B().length)return V.basket();if(!CO.shop)return '<div class="empty">Loading…</div>';
  const s=CO.shop,d=s.delivery_options||{},shopFee=+(d.delivery_fee||0),welcome=CO.f==='delivery'&&welcomeOn(),fee=CO.f==='delivery'?(welcome?0:shopFee):0,u=window.CK?CK.get():{};
  if(!A.user){
    const due=sub()+fee;
    return `<section class="sec narrow checkout-pad"><div class="sh"><h2>Checkout</h2><a href="#" data-t="basket">Edit basket</a></div>
    <div class="checkout-grid"><div class="checkout-main">
    <div class="panel"><h3 class="ft">How do you want it?</h3>
     <label class="opt ${d.collect===false?'dis':''}"><input type="radio" name="ful" value="collect" ${CO.f==='collect'?'checked':''} ${d.collect===false?'disabled':''}>${svg('bag')}<span><b>Click &amp; collect</b><small>${d.collect===false?'Not offered':'Free · pay at the shop or by card'}</small></span></label>
     <label class="opt ${!d.delivery||!CO.deliv?.ok?'dis':''}"><input type="radio" name="ful" value="delivery" ${CO.f==='delivery'?'checked':''} ${!d.delivery||!CO.deliv?.ok?'disabled':''}>${svg('bolt')}<span><b>Local delivery${d.delivery?' · '+gbp(shopFee):''}</b><small>${!d.delivery?'This shop doesn’t deliver':CO.deliv?.ok?'Paid by card':'Set your postcode to check delivery'}</small></span></label>
     ${d.delivery&&!S.me?'<a href="#" id="setpc2" class="hint">Set your postcode</a>':''}</div>
    <div class="panel"><h3 class="ft">Sign in to place your order</h3>
     <p class="hint">Review your basket and collection or delivery first. Sign in is the last step so the shop can contact you and you can track the order.</p>
     <button class="btn full big" type="button" data-o="login">Sign in or create an account</button></div>
    </div><aside class="checkout-sum"><div class="panel"><h3 class="ft">Summary · ${esc(s.name)}</h3>${B().map(b=>`<div class="line"><span>${esc(b.name)} × ${b.qty}</span><span>${gbp(b.price*b.qty)}</span></div>`).join('')}
     <div class="line"><span>Subtotal</span><span>${gbp(sub())}</span></div>${fee?`<div class="line"><span>Delivery</span><span>${gbp(fee)}</span></div>`:''}<div class="line tot"><b>Total</b><b>${gbp(due)}</b></div></div></aside></div></section>`;
  }
  const wbal=window.WAL&&A.user?+WAL.state.balance||0:0,wuse=CO.useW&&wbal>0?Math.min(wbal,sub()+fee):0,due=Math.max(0,sub()+fee-wuse);
  const eta=CO.f==='delivery'&&CO.deliv?.ok&&CO.deliv.mi!=null?trip(roadOf(),d.prep_minutes):null;
  const slot=eta&&deliveryBy(s)==='shopnip'?deliveryWindows(s).find(w=>w.value===CO.window):null;
  let hs=window.ShopHours?ShopHours.status(s.opening_hours):null;{const dd=s.delivery_options||{};if(dd.closed_perm||dd.paused||dd.busy)hs=null}
  const openPhrase=hs&&!hs.unknown&&!hs.open?String(hs.label||'').replace(/^Opens\s+(?:at\s+)?/,''):'';
  const paused=!!((d&&(d.paused||d.closed_perm))||s.paused);const closed=(!paused&&openPhrase)?`<div class="hours-wait" role="status">Shop opens ${esc(openPhrase)}; order will be ready after opening.</div>`:'';const busy=paused?`<div class="alert" role="status">This shop is temporarily closed and isn’t taking orders. Please try again a little later.</div>`:'';
  return `<section class="sec narrow checkout-pad"><div class="sh"><h2>Checkout</h2><a href="#" data-t="basket">Edit basket</a></div>
  <form class="form checkout-form" data-form="order">${busy}${closed}${CO.err?`<div class="alert">${esc(CO.err)}</div>`:''}<div class="checkout-grid"><div class="checkout-main">
  <div class="panel"><h3 class="ft">How do you want it?</h3>
   <label class="opt ${d.collect===false?'dis':''}"><input type="radio" name="ful" value="collect" ${CO.f==='collect'?'checked':''} ${d.collect===false?'disabled':''}>${svg('bag')}<span><b>Click &amp; collect</b><small>${d.collect===false?'Not offered':`Free · ${esc(s.address||s.postcode||'')}`}</small></span></label>
   <label class="opt ${!d.delivery||!CO.deliv?.ok?'dis':''}"><input type="radio" name="ful" value="delivery" ${CO.f==='delivery'?'checked':''} ${!d.delivery||!CO.deliv?.ok?'disabled':''}>${svg('bolt')}<span><b>Local delivery${d.delivery?(welcomeOn()?' · Free on your first order':' · '+gbp(shopFee)):''}</b><small>${!d.delivery?'This shop doesn’t deliver':CO.deliv?.ok?`Within ${+d.delivery_radius_miles||0} mi${CO.deliv.mi!=null?' · you’re '+CO.deliv.mi.toFixed(1)+' mi away':''}`:CO.deliv?.why||''}</small></span></label>
   ${d.delivery&&!S.me?'<a href="#" id="setpc2" class="hint">Set your postcode</a>':''}</div>
  <div class="panel"><h3 class="ft">Your details</h3>
   ${fld('c_name','Name','required autocomplete="name"',u.name||A.profile?.full_name||'')}${fld('c_phone','Mobile number <span class="req" title="required">*</span>','required type="tel" inputmode="tel" autocomplete="tel" aria-required="true" aria-describedby="phone_err"',u.phone||'')}
   <p class="${CO.phoneErr?'field-err':'hint'}" id="phone_err">${CO.phoneErr?esc(CO.phoneErr):'Required, so the shop can reach you about this order.'}</p>
   ${CO.f==='delivery'?(window.NBAddr?`<div class="addr-sec"><h4 class="addr-h">UK delivery address</h4><p class="hint">Where should we deliver? Your saved address is filled in automatically.</p>${NBAddr.formHTML('c_',NBAddr.withDraft('c_',{...NBAddr.get(),pc:(NBAddr.get().pc||CO.here?.pc||S.pc||'')},{pcId:'c_pc'}),{required:true,pcId:'c_pc'})}</div>`:fld('c_addr','Delivery address','required autocomplete="street-address"',u.addr||'')+fld('c_pc','Postcode','required autocomplete="postal-code" style="text-transform:uppercase"',CO.here?.pc||S.pc||''))+`<p class="hint"><button type="button" class="btn ghost" data-o="here">Use my location</button> <button type="button" class="btn ghost" data-pin>${CO.here?.src==='pin'?'Move door pin':'Pin your exact door'}</button> ${CO.here?.src==='pin'?'Door pinned: the driver goes straight to it.':CO.here?.src==='device'?'Precise location saved for this order.':''}</p>`:''}
   <label class="fl"><span>Note for the shop (optional)</span><textarea id="c_note" rows="2" maxlength="500" placeholder="e.g. I'll collect after 5pm"></textarea></label>
   <label class="opt"><input type="checkbox" id="c_regulars" ${CO.reg?'checked':''}><span><b>Get texts from ${esc(s.name)} about their deals and messages</b><small>Optional, and off unless you switch it on. You can change this in your account.</small></span></label></div>
  ${windowPicker()}
  ${CO.f==='delivery'&&deliveryBy(s)==='shop'?'<p class="hint">The shop will deliver your order with their own drivers.</p>':''}
  <div class="panel"><h3 class="ft">Payment</h3>${payOptions(due)}${wbal>0?`<label class="wopt"><input type="checkbox" id="usewallet" ${CO.useW?'checked':''}><span><b>Use ShopNip wallet balance (${gbp(wbal)} available)</b><small>${CO.useW?gbp(wuse)+' from your ShopNip wallet'+(due>0?', '+gbp(due)+' left to pay':', nothing left to pay'):'Your ShopNip credit from refunds'}</small></span></label>`:''}</div>
  </div><aside class="checkout-sum"><div class="panel"><h3 class="ft">Summary · ${esc(s.name)}</h3>${B().map((b,i)=>`<div class="line coitem"><span class="coin">${esc(b.name)}<small>${gbp(+b.price||0)} each</small></span><span class="costep"><button type="button" data-o="codec" data-i="${i}" aria-label="Remove one ${esc(b.name)}">−</button><b>${b.qty}</b><button type="button" data-o="coinc" data-i="${i}" aria-label="Add one ${esc(b.name)}">+</button></span><span class="coamt">${gbp(b.price*b.qty)}</span></div>`).join('')}
   ${CO.f==='delivery'&&deliveryBy(s)==='shopnip'?`<div class="line"><span>Delivery window</span><b id="cowindow">${esc(CO.window||'Choose a window above')}</b></div>`:''}${eta?`<div class="line"><span>${deliveryBy(s)==='shopnip'&&slot?'Trip':'Promised by'}</span><b${deliveryBy(s)==='shopnip'&&slot?'':' id="copromise"'}>${deliveryBy(s)==='shopnip'&&slot?hmOf(windowEnd(slot)):eta.hm}</b></div><p class="hint" id="coetahint"><span>${etaHint(eta)}</span>${deliveryBy(s)==='shopnip'&&slot?' Promised by the end of the window you pick.':''}</p>`:''}<div class="line"><span>Subtotal</span><span>${gbp(sub())}</span></div>${welcome?(shopFee?`<div class="line"><span>Delivery</span><span><s>${gbp(shopFee)}</s></span></div>`:'')+`<div class="line"><span>Free delivery on your first order</span><b>Free</b></div>`:(fee?`<div class="line"><span>Delivery</span><span>${gbp(fee)}</span></div>`:'')}${wuse>0?`<div class="line"><span>Order total</span><span>${gbp(sub()+fee)}</span></div><div class="line wline"><span>ShopNip wallet</span><span>−${gbp(wuse)}</span></div>`:''}<div class="line tot"><b>Total to pay ${cardsOn()&&CO.pay==='card'?'by card':CO.f==='delivery'?'on delivery':'on collection'}</b><b>${gbp(due)}</b></div></div>
  <button type="submit" class="btn full big placebtn" id="placebtn"${paused?' disabled':''}>${paused?(d&&d.closed_perm?'Shop permanently closed':'Shop temporarily closed'):`Place order · ${gbp(due)}`}</button><p class="hint c">By placing this order you agree to the <a href="/terms">Terms of Use</a>. The shop will confirm it, and you can cancel until it is accepted. After you order, the total can only go down.</p></aside></div>
  <div class="bk-bar checkout-bar" role="region" aria-label="Order total"><div class="bk-bar-in"><small>Total to pay</small><b>${gbp(due)}</b></div><button type="submit" class="btn big placebtn"${paused?' disabled':''}>${paused?(d&&d.closed_perm?'Shop permanently closed':'Shop temporarily closed'):`Place order · ${gbp(due)}`}</button></div></form></section>`};
const fld=(id,l,a,v)=>`<label class="fl"><span>${l}</span><input id="${id}" ${a} value="${esc(v)}"></label>`;
/* click & collect code: order number + PIN the customer quotes at the shop */
const ccode=(o,big)=>o&&o.fulfilment!=='delivery'&&o.collection_pin?`<div class="ccode${big?' big':''}"><small>Show or say this at the shop</small><b>${esc(o.order_number)} · PIN ${esc(o.collection_pin)}</b><span>Bring this when you collect</span></div>`:'';
if(!document.getElementById('cocss')){const st=document.createElement('style');st.id='cocss';st.textContent='.checkout-sum [hidden]{display:none!important}.checkout-sum .line.coitem{display:grid!important;grid-template-columns:minmax(0,1fr) auto 64px;align-items:center;gap:10px}.coin{min-width:0;font-size:14px;line-height:1.3;color:#111827}.coin small{display:block;font-size:12px;color:#94A3B8;margin-top:2px}.costep{display:inline-flex;align-items:center;gap:2px;border:1px solid #E5E7EB;border-radius:999px;padding:2px;background:#fff}.costep button{width:28px;height:28px;border:0;border-radius:50%;background:#F1F5F4;color:#0F3D2E;font:700 16px/1 inherit;cursor:pointer;display:grid;place-items:center}.costep button:hover{background:#0F3D2E;color:#fff}.costep b{min-width:22px;text-align:center;font-size:13.5px}.checkout-sum .coamt{text-align:right;font-weight:600}';document.head.appendChild(st)}
if(!document.getElementById('ccss')){const st=document.createElement('style');st.id='ccss';st.textContent='.ccode{margin:12px 0;padding:12px 14px;border:2px dashed #1f6f66;border-radius:14px;background:#effaf7;text-align:center}.ccode small{display:block;color:#475569;font-size:12px}.ccode b{display:block;font-size:20px;letter-spacing:.04em;color:#0f3d3a;margin:2px 0}.ccode span{font-size:12px;color:#64748b}.ccode.big b{font-size:28px}.ocard .ccode{margin:8px 0 0;padding:8px}.ocard .ccode b{font-size:16px}.oc-acts{display:flex;justify-content:flex-end;margin-top:8px}.p1-prog{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0 0 14px;padding:10px 0 6px}.p1-st{position:relative;text-align:center;font-size:11px;color:#64748b;font-weight:600}.p1-st:not(:last-child):after{content:"";position:absolute;top:10px;left:50%;width:100%;height:2px;background:#e2e8f0;z-index:0}.p1-st.done:not(:last-child):after{background:#0f766e}.p1-st i{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:999px;background:#e2e8f0;color:#64748b;font-style:normal;font-size:11px;font-weight:800;margin-bottom:4px}.p1-st.done i,.p1-st.cur i{background:#0f766e;color:#fff}.p1-st.cur{color:#0f3d3a;font-weight:800}.p1-st.bad i{background:#b42318;color:#fff}.p1-st.bad{color:#b42318;font-weight:800}.proof-card{margin-top:12px;padding:12px 14px;border:1px solid #d1fae5;border-radius:14px;background:#f0fdf4}.proof-card h4{margin:0 0 8px;font-size:14px;color:#065f46}.proof-card img{display:block;width:100%;max-height:280px;object-fit:cover;border-radius:10px;margin:8px 0}.proof-card p{margin:4px 0;font-size:13px;color:#1e293b}';document.head.appendChild(st)}
window.P3CODE=ccode;
V.placed=function(r){const o=livePlaced(r),shop=O.lastShop||(o.shops&&o.shops.name)||'The shop',waiting=o.status==='placed',needCard=cardTodo(o),ended=['rejected','cancelled'].includes(o.status);
  const rate=['completed','collected','delivered'].includes(o.status)&&window.Social?Social.rateHTML(O.lastShopId||o.shop_id,shop||'this shop',o.id,'placed'):'';
  return `<section class="sec narrow"><div class="done-c">${ended||needCard?'':`<div class="tick">${svg('check')}</div>`}<h2>${ended?'Order update':needCard?'Card payment not finished':waiting?'Order placed!':o.status==='accepted'?'Order accepted':o.status==='ready'?'Ready to collect':o.status==='out_for_delivery'?'Out for delivery':o.status==='completed'?(o.fulfilment==='delivery'||O.lastF==='delivery'?'Delivered':'Collected'):o.status==='picking'?'Being prepared':'Order update'}</h2><p>Your order number is</p><div class="ono">${esc(o.order_number||r.order_number)}</div>${needCard?'':waiting||!ended?ccode({...o,fulfilment:O.lastF},true):''}
  <p class="hint">Total ${gbp(o.total)}${+o.wallet_applied?`, ${gbp(o.wallet_applied)} paid from your ShopNip wallet, ${gbp(o.amount_due!=null?o.amount_due:o.total-o.wallet_applied)} left`:''}${o.payment_method==='card'?(o.payment_status==='authorised'?' · card authorised, taken when the shop accepts':o.payment_status==='paid'?' · paid by card':o.payment_status==='failed'?' · card payment failed':' · pay by card'):' to pay '+(O.lastF==='delivery'?'on delivery':'on collection')}.</p>
  ${o.delivery_window?`<p><b>Delivery window: ${esc(o.delivery_window)}</b></p>`:''}${o.promised_at&&!ended?`<p><b>Promised by ${hmOf(o.promised_at)}</b>${o.distance_miles!=null?' · '+Number(o.distance_miles).toFixed(1)+' miles from the shop':''}</p>`:''}${(o.fulfilment==='delivery'||O.lastF==='delivery')&&o.delivery_address?`<p class="placed-addr"><b>Deliver to:</b> ${esc([o.delivery_address,o.delivery_postcode].filter(Boolean).join(', '))}</p>`:''}${statusFollowup(o,shop)}${rate}
  ${needCard?`<div class="alert" role="status"><b>Your card has not been charged or authorised yet.</b> The shop only sees this order after you finish paying by card. If it is not paid within 15 minutes, it is cancelled automatically.</div><button class="btn full big" data-o="paycard" data-id="${esc(o.id)}">Finish card payment · ${gbp(Math.max(0,(+o.total||0)-(+o.wallet_applied||0)))}</button><button class="btn ghost full" data-o="open" data-id="${esc(o.id)}" style="margin-top:8px">View order</button>`:ended?'':`<button class="btn full big" data-o="open" data-id="${esc(o.id)}">Track order</button><button class="btn ghost full" data-t="home" style="margin-top:8px">Keep shopping</button>`}</div></section>`};
const chip=s=>`<span class="ost ${s}">${LBL[s]||s}</span>`;
V.orders=function(){
  if(!A.user)return `<div class="empty">${svg('orders')}<br><b>Your orders</b><br><small>Log in to see and track your orders</small><br><br><button class="btn" data-o="login">Log in</button></div>`;
  if(!O.loaded){loadMine();return '<div class="empty">Loading orders…</div>'}
  if(!O.mine.length)return `<div class="empty">${svg('orders')}<br><b>No orders yet</b><br><br><button class="btn" data-t="home">Start shopping</button></div>`;
  return `<section class="sec narrow"><div class="sh"><h2>Your orders</h2></div><div class="lst">${O.mine.map(o=>`<button class="ocard" data-o="open" data-id="${esc(o.id)}">
   <div class="oc-h"><b>${esc(o.shops?.name||'Shop')}</b>${chip(o.status)}</div><div class="oc-m">${esc(o.order_number)} · ${when(o.created_at)} · ${o.order_items?.reduce((a,i)=>a+i.qty,0)||0} items · <b>${gbp(o.total)}</b></div>${o.status==='rejected'&&o.reject_reason?`<div class="oc-n">Reason: ${esc(o.reject_reason)}</div>`:''}${['completed','cancelled','rejected'].includes(o.status)?'':ccode(o)}<div class="oc-acts"><span class="btn sm ghost" role="button" tabindex="0" data-o="reorder" data-id="${esc(o.id)}">Reorder</span>${o.status==='completed'&&window.Social&&!(Social.alreadyReviewed&&Social.alreadyReviewed(o.shop_id))?'<span class="btn sm ghost" role="button" tabindex="0" data-o="rate" data-id="'+esc(o.id)+'">Rate order</span>':''}</div></button>`).join('')}</div></section>`};
function timeline(o){const steps=STEPS[o.fulfilment]||STEPS.collect,ev={};(o.order_events||[]).forEach(e=>ev[e.status]=e);
  const end=['cancelled','rejected'].includes(o.status);const idx=steps.indexOf(o.status);const shop=o.shops?.name||'the shop';
  let list=steps.map((s,i)=>({s,done:end?!!ev[s]:i<=idx,cur:!end&&i===idx,at:ev[s]?.at}));
  if(end){list=list.filter(x=>x.done);list.push({s:o.status,done:true,cur:true,bad:true,at:ev[o.status]?.at,note:ev[o.status]?.note||o.reject_reason||o.cancel_note})}
  return `<ol class="tl">${list.map(x=>{const awp=cardTodo(o)&&x.s==='placed';const lab=x.s==='rejected'?`Declined by ${shop}${x.at?' at '+hmOf(x.at):''}`:awp?'Awaiting payment':LBL[x.s];
    return `<li class="${x.done&&!awp?'d':''} ${x.cur?'c':''} ${x.bad||awp?'bad':''}"><i></i><div><b>${esc(lab)}</b>${x.s!=='rejected'&&x.at&&!awp?`<small>${when(x.at)}</small>`:''}${awp?`<small>Not sent to the shop until your card payment is finished</small>`:''}${x.s==='rejected'&&x.note?`<small>Reason: ${esc(x.note)}</small>`:x.note?`<small>“${esc(x.note)}”</small>`:''}</div></li>`}).join('')}</ol>`}
function odetail(o,owner){const it=o.order_items||[];
  const prom=o.promised_at&&o.fulfilment==='delivery'&&!['rejected','cancelled'].includes(o.status);const late=prom&&o.status!=='completed'&&Date.now()>Date.parse(o.promised_at)+15*60000;
  const proofBit=(o.proof_name||o.proof_photo||o.proof_at)?('<div class="proof-card"><h4>✓ Delivery proof</h4>'+(o.proof_photo?'<img src="'+esc(o.proof_photo)+'" alt="Delivery proof photo">':'')+'<p><b>'+(o.proof_name?'Signed / handed to: '+esc(o.proof_name):'Left at the door')+'</b>'+(o.proof_at?' · '+esc(when(o.proof_at)):'')+'</p>'+(o.proof_note?'<p>Note: '+esc(o.proof_note)+'</p>':'')+'</div>'):'';
  const progressBar=(()=>{if(owner||['cancelled','rejected'].includes(o.status))return '';
    const aw=cardTodo(o);
    const steps=o.fulfilment==='delivery'?[['placed',aw?'Awaiting payment':'Placed'],['accepted','Accepted'],['picking','Packing'],['out_for_delivery',o.status==='completed'?'Delivered':'On the way']]:[['placed',aw?'Awaiting payment':'Placed'],['accepted','Accepted'],['ready','Ready'],['completed','Collected']];
    const rank={placed:0,accepted:1,picking:2,ready:2,out_for_delivery:3,completed:4};
    const cur=aw?-1:(rank[o.status]??0);
    return '<div class="p1-prog" role="list" aria-label="Order progress">'+steps.map(([k,lbl],ix)=>{
      const isBad=aw&&ix===0,isDone=!aw&&(cur>ix||(o.status==='completed')),isCur=!aw&&cur===ix&&o.status!=='completed';
      return '<div class="p1-st'+(isDone?' done':'')+(isCur?' cur':'')+(isBad?' bad':'')+'" role="listitem"><i>'+(isBad?'!':isDone?'✓':(ix+1))+'</i><div>'+esc(lbl)+'</div></div>';
    }).join('')+'</div>';})();
  const promBit=prom?'<p class="hint" style="margin:8px 0 0">'+(o.status==='completed'?'Delivered':'Promised by '+hmOf(o.promised_at))+(o.distance_miles!=null?' · '+Number(o.distance_miles).toFixed(1)+' mi from the shop':'')+(o.driver==='shop'?' · shop’s own driver':'')+'</p>':'';
  const lateBit=late?'<div class="alert" role="status">Sorry, your delivery is running late (promised by '+hmOf(o.promised_at)+'). The shop has been told and it’s still on its way.</div>':'';
  return `<div class="panel">${progressBar}${timeline(o)}${promBit}${lateBit}${proofBit}</div>
  <div class="panel"><h3 class="ft">${o.fulfilment==='delivery'?'Delivery to':'Collect from'}</h3><p class="hint addr-show" style="font-size:14px;color:var(--txt)">${o.fulfilment==='delivery'?esc([o.delivery_address,o.delivery_postcode&&!String(o.delivery_address||'').toUpperCase().includes(String(o.delivery_postcode).toUpperCase())?o.delivery_postcode:''].filter(Boolean).join(', ')):esc((o.shops?.name||'')+', '+(o.shops?.address||A.shop?.address||''))}</p>
   ${o.fulfilment==='delivery'&&orderWindow(o)?`<p><b>Delivery window: ${esc(orderWindow(o))}</b></p>`:''}
   ${owner?`<div class="line"><span>Customer</span><span>${esc(o.customer_name)}</span></div><div class="line"><span>Phone</span><a href="tel:${esc(o.customer_phone)}">${esc(o.customer_phone)}</a></div>`:o.shops?.phone?`<div class="line"><span>Shop phone</span><a href="tel:${esc(o.shops.phone)}">${esc(o.shops.phone)}</a></div>`:''}
   ${o.note?`<div class="line"><span>Note</span><span>${esc(o.note)}</span></div>`:''}${window.CancelBox?CancelBox.html(o):''}</div>
  <div class="panel"><h3 class="ft">Items</h3>${it.map((i,ix)=>{const p=window.REL&&REL.paintOrderItem?REL.paintOrderItem(i):null;const gone=i.unavailable||(i.in_stock===false&&!i.swap_accepted);const pending=o.awaiting_customer&&i.in_stock===false&&!i.unavailable&&!i.swap_accepted;const label=p?p.label:`${i.qty} × ${gone?`<s>${esc(i.name)}</s>`:esc(i.name)}${i.in_stock===false?' <span class="hint">· out of stock'+(i.unavailable?' , refunded':'')+'</span>':''}${i.swap_name?`<br><span class="hint">Swap: ${esc(i.swap_name)} ${gbp(i.swap_price)}${i.swap_accepted?' ✓':''}</span>`:''}`;const amt=p?p.amount:(window.REL&&REL.lineAmount?REL.lineAmount(i):(gone?0:i.unit_price*i.qty));
    return `<div class="oi"><img src="${esc(i.image||'icon-192.png')}" alt=""><span>${label}</span>${pending?`<span class="row">${i.swap_name&&i.swap_price!=null&&+i.swap_price<=+i.unit_price?`<button class="btn sm" data-rc="swap" data-num="${esc(o.order_number)}" data-ix="${ix}">Swap</button>`:''}<button class="btn sm ghost" data-rc="refund" data-num="${esc(o.order_number)}" data-ix="${ix}">Take it off my total</button></span>`:`<b>${gbp(amt)}</b>`}</div>`}).join('')}
   <div class="line"><span>Subtotal</span><span>${gbp(o.subtotal??o.total)}</span></div>${+o.delivery_fee?`<div class="line"><span>Delivery</span><span>${gbp(o.delivery_fee)}</span></div>`:''}
   ${+o.total_at_place&&+o.total<+o.total_at_place?`<div class="line"><span>Originally</span><span><s>${gbp(o.total_at_place)}</s></span></div>`:''}
   <div class="line tot"><b>Total · ${window.NBPay?NBPay.phrase(o):(o.payment_method==='pay_on_delivery'?'pay on delivery':'pay at the shop')}</b><b>${gbp(o.total)}</b></div>${window.NBPay?NBPay.extra(o):''}${+o.wallet_applied?`<div class="line wline"><span>Paid from ShopNip wallet${o.wallet_reversed?' (returned)':''}</span><span>−${gbp(o.wallet_applied)}</span></div><div class="line"><span>Left to pay</span><b>${gbp(o.total-o.wallet_applied)}</b></div>`:''}${+o.refunded_to_wallet?`<div class="line wline"><span>Refunded to ShopNip wallet</span><span>${gbp(o.refunded_to_wallet)}</span></div>`:''}</div>`}
V.order=function(id){const o=O.cur;if(!o||o.id!==id){D.get(id).then(x=>{O.cur=x;render()}).catch(e=>toast(e.message));return '<div class="empty">Loading…</div>'}
  const ended=['cancelled','rejected'].includes(o.status);
  return `<section class="sec narrow"><div class="sh"><h2>${esc(o.order_number)}</h2><a href="#" data-t="orders">All orders</a></div><div class="oc-m" style="margin-top:-8px">${esc(o.shops?.name||'')} · ${when(o.created_at)}</div>
  ${statusFollowup(o,o.shops?.name)}${['completed','cancelled','rejected'].includes(o.status)||cardTodo(o)?'':ccode(o,true)}${odetail(o,false)}${o.status==='completed'&&window.Social?Social.rateHTML(o.shop_id,o.shops?.name||'this shop',o.id,'done'):''}<button class="btn full" data-o="reorder" data-id="${esc(o.id)}" style="margin-bottom:8px">Reorder these items</button>${o.status==='placed'?`<button class="btn ghost full" data-o="cancel" data-id="${esc(o.id)}">Cancel order</button>`:''}</section>`};
// owner inbox
const NEXT={placed:[['accepted','Accept'],['rejected','Reject']],accepted:{collect:[['ready','Mark ready to collect']],delivery:[['picking','Start picking']]},picking:[['out_for_delivery','Out for delivery']],ready:[['completed','Collected · complete']],out_for_delivery:[['completed','Delivered · complete']]};
const nexts=o=>{const n=NEXT[o.status];return !n?[]:Array.isArray(n)?n:n[o.fulfilment]};
V.inbox=function(){if(!A.shop)return V.myshop();if(!O.iloaded){loadInbox();return '<div class="empty">Loading orders…</div>'}
  const open=O.inbox.filter(o=>!['completed','cancelled','rejected'].includes(o.status)),L=O.fil==='open'?open:O.inbox.filter(o=>!open.includes(o));
  const nNew=O.inbox.filter(o=>o.status==='placed').length;
  return `<section class="sec"><div class="sh"><h2>Orders ${nNew?`<span class="nbadge">${nNew} new</span>`:''}</h2><a href="#" data-act="go" data-v="myshop">My shop</a></div>
  <div class="live-row"><span class="livedot"></span>${MOCK?'Live updates (mock)':'Live: new orders appear automatically'}${'Notification' in window&&Notification.permission!=='granted'?'<a href="#" data-o="notif">Enable alerts</a>':''}${MOCK?'<a href="#" data-o="sim">Simulate order</a>':''}</div>
  <div class="seg"><button data-o="fil" data-v="open" class="${O.fil==='open'?'on':''}">Open (${open.length})</button><button data-o="fil" data-v="done" class="${O.fil==='done'?'on':''}">Past (${O.inbox.length-open.length})</button></div>
  <div class="lst" style="margin-top:12px">${L.map(o=>`<div class="ocard ${o.status==='placed'?'new':''} ${O.newIds.has(o.id)?'flash':''}">
   <div class="oc-h"><b>${esc(o.order_number)} · ${esc(o.customer_name)}</b>${chip(o.status)}</div>
   <div class="oc-m">${when(o.created_at)} · ${o.fulfilment==='delivery'?'Delivery':'Collect'} · ${o.order_items.reduce((a,i)=>a+i.qty,0)} items · <b>${gbp(o.total)}</b></div>${o.cancel_reason&&window.CancelBox?`<div class="oc-n">${CancelBox.html(o)}</div>`:''}
   <div class="oc-i">${o.order_items.map(i=>`${i.qty}× ${esc(i.name.slice(0,48))}`).join('<br>')}</div>${o.fulfilment==='delivery'&&o.delivery_address?`<div class="oc-n addr-show"><b>Deliver to:</b> ${esc([o.delivery_address,o.delivery_postcode&&!String(o.delivery_address||'').toUpperCase().includes(String(o.delivery_postcode).toUpperCase())?o.delivery_postcode:''].filter(Boolean).join(', '))}</div>`:''}${o.note?`<div class="oc-n">“${esc(o.note)}”</div>`:''}
   <div class="acts">${nexts(o).map(([s,l])=>`<button class="btn ${s==='rejected'?'ghost':''}" data-o="st" data-id="${esc(o.id)}" data-v="${s}">${l}</button>`).join('')}
   ${['accepted','picking','ready','out_for_delivery'].includes(o.status)?`<button class="btn ghost" data-o="st" data-id="${esc(o.id)}" data-v="cancelled">Cancel</button>`:''}${window.WAL&&o.status!=='placed'&&WAL.refundable(o)>0?`<button class="btn ghost" data-o="wrefund" data-id="${esc(o.id)}">Refund to wallet</button>`:''}<a class="btn ghost" href="tel:${esc(o.customer_phone)}">Call</a></div>${+o.refunded_to_wallet?`<span class="wref-tag">${gbp(o.refunded_to_wallet)} refunded to customer’s ShopNip wallet</span>`:''}</div>`).join('')||'<div class="empty">No orders here yet</div>'}</div></section>`};
const _my=V.myshop;V.myshop=function(){const h=_my();if(!A.shop)return h;const n=O.inbox.filter(o=>o.status==='placed').length,op=O.inbox.filter(o=>['placed','accepted','picking','ready','out_for_delivery'].includes(o.status)).length;
  return h.replace('<div class="stats">',`<button class="tile ${n?'hot':''}" data-o="inbox">${svg('orders')}<span><b>Orders inbox${n?` · ${n} new`:''}</b><small>${op} open order${op===1?'':'s'}</small></span></button><div class="stats">`)};

// ---------- loaders, realtime ----------
async function loadMine(){try{O.mine=await D.mine()}catch(e){toast(e.message)}O.loaded=true;if(cur[0]==='orders'||cur[0]==='account')render()}
async function loadInbox(){try{O.inbox=await D.inbox()}catch(e){toast(e.message)}O.iloaded=true;badge();if(['inbox','myshop'].includes(cur[0]))render()}
function badge(){const n=O.inbox.filter(o=>o.status==='placed').length;const t=document.querySelector('.tabs [data-t=account]');if(!t)return;let b=t.querySelector('.ob');if(!b){b=document.createElement('b');b.className='badge ob';t.appendChild(b)}b.textContent=n;b.classList.toggle('hidden',!n)}
function ding(){try{const c=new (window.AudioContext||window.webkitAudioContext)();[880,1320].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=f;o.connect(g);g.connect(c.destination);g.gain.setValueAtTime(.2,c.currentTime+i*.18);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+i*.18+.3);o.start(c.currentTime+i*.18);o.stop(c.currentTime+i*.18+.32)})}catch{}}
function alertNew(o){ding();let b=$('#nbanner');if(!b){b=document.createElement('button');b.id='nbanner';document.body.appendChild(b)}
  b.innerHTML=`${svg('orders')}<span><b>New order ${esc(o.order_number||'')}</b><small>${esc(o.customer_name||'')} · ${gbp(o.total||0)} · tap to view</small></span>`;b.dataset.o='inbox';b.className='on';clearTimeout(b._t);b._t=setTimeout(()=>b.className='',8000);
  if('Notification' in window&&Notification.permission==='granted'&&document.hidden)try{new Notification('New ShopNip order '+(o.order_number||''),{body:`${o.customer_name||''} · ${gbp(o.total||0)}`,icon:'icon-192.png'})}catch{}}
// v140: same guard as seller.js. A card order stays hidden until the card is authorised.
const cardWait=o=>!!o&&o.payment_method==='card'&&o.status==='placed'&&!['authorised','authorized','paid'].includes(o.payment_status)&&Math.max(0,(+o.total||0)-(+o.wallet_applied||0))>=0.30;
const cardTodo=o=>!!o&&o.payment_method==='card'&&o.status==='placed'&&!['authorised','authorized','paid'].includes(o.payment_status)&&Math.max(0,(+o.total||0)-(+o.wallet_applied||0))>=0.30;
// v145: expire_unaccepted_orders cancels unpaid card orders after 15 minutes with this note
const unpaidExpired=o=>!!o&&o.payment_method==='card'&&o.status==='cancelled'&&!(+o.amount_paid>0)&&/card payment not finished/i.test(o.cancel_note||'');
const RESTORED_LS=()=>'nb_restored:'+(A.user?.id||'guest');
async function restoreExpired(){if(MOCK||!window.sb||!A.user)return;
  let done;try{done=JSON.parse(localStorage[RESTORED_LS()]||'[]')}catch(_){done=[]}
  const since=new Date(Date.now()-48*3600e3).toISOString();
  const {data,error}=await sb.from('orders').select('id,shop_id,order_number,payment_method,status,amount_paid,cancel_note,created_at,shops!shop_id(name),order_items(listing_id,sku,name,image,unit_price,qty)')
    .eq('customer_id',A.user.id).eq('status','cancelled').eq('payment_method','card').gte('created_at',since).order('created_at',{ascending:false}).limit(10);
  if(error||!data)return;
  const due=data.filter(o=>unpaidExpired(o)&&!done.includes(o.id));if(!due.length)return;
  const o=due[0];let restored=false;
  if(!bShop()||bShop()===o.shop_id){
    (o.order_items||[]).forEach(x=>{const have=B().find(b=>String(b.listing_id)===String(x.listing_id));
      if(have)have.qty=Math.max(have.qty,+x.qty||1);
      else S.basket.push({shop_id:o.shop_id,shop_name:o.shops?.name||'',listing_id:x.listing_id,sku:x.sku,name:x.name,price:+x.unit_price||0,image:x.image||'icon-192.png',qty:Math.max(1,+x.qty||1),...(x.options?{opts:x.options}:{})})});
    saveB();restored=true}
  done.push(...due.map(x=>x.id));try{localStorage[RESTORED_LS()]=JSON.stringify(done.slice(-50))}catch(_){}
  toast(restored?`Your unpaid order ${o.order_number||''} expired after 15 minutes. Its items are back in your basket.`:`Your unpaid order ${o.order_number||''} expired after 15 minutes. Your basket has items from another shop, so we left it as it is.`);
  if(['basket','home','orders','order','placed','orderdetail'].includes(cur[0]))render()}
async function onOwnerChange(p){const was=new Set(O.inbox.map(o=>o.id)),n=p.new||{};await loadInbox();
  const row=O.inbox.find(o=>o.id===n.id);
  // alert only when an order first becomes visible to the shop (card orders: when the card gets authorised), never twice
  if(row&&!was.has(n.id)&&!cardWait(row)&&row.status==='placed'&&['INSERT','UPDATE'].includes(p.eventType)){O.newIds.add(row.id);alertNew(row);setTimeout(()=>{O.newIds.delete(row.id)},6000)}}
function watching(){return ['placed','order','orderdetail','orders'].includes(cur[0])}
async function refreshCustomer(force){try{if(!MOCK&&window.REL&&REL.expireDue)await REL.expireDue()}catch(_){}
  if(A.user)try{await loadMine()}catch(_){}
  try{await restoreExpired()}catch(_){}
  const id=(O.cur&&O.cur.id)||(O.lastPlaced&&O.lastPlaced.id);
  const pid=(O.lastPlaced&&O.lastPlaced.id)||id;for(const oid of [...new Set([id,pid].filter(Boolean))]){try{const x=await D.get(oid);noteLive(x);if(O.cur&&O.cur.id===oid)O.cur=Object.assign({},O.cur,x);else if(!O.cur)O.cur=x;if(O.lastPlaced&&O.lastPlaced.id===oid)O.lastPlaced=Object.assign({},O.lastPlaced,x)}catch(_){}}
  if(force||watching())render()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&watching())refreshCustomer(true)});
window.addEventListener('focus',()=>{if(watching())refreshCustomer(true)});
function startCustPoll(){if(window._nbCustPoll)clearInterval(window._nbCustPoll);
  window._nbCustPoll=setInterval(()=>{if(document.hidden||!watching())return;refreshCustomer(true)},5000)}
function startLive(){if(A.user&&window.REL&&REL.startClocks)REL.startClocks(()=>refreshCustomer(true));
  startCustPoll();if(MOCK||!sb)return;if(A.shop)D.live('shop_id=eq.'+A.shop.id,onOwnerChange);if(A.user&&(!A.shop||!O.custLive)){O.custLive=true;if(A.shop){try{sb.channel('orders-cust-'+A.user.id).on('postgres_changes',{event:'*',schema:'public',table:'orders',filter:'customer_id=eq.'+A.user.id},p=>{if(p.new&&p.new.id)noteLive(p.new);refreshCustomer(true)}).subscribe()}catch(_){}}else D.live('customer_id=eq.'+A.user.id,p=>{if(p&&p.new&&p.new.id)noteLive(p.new);refreshCustomer(true)})}}

// ---------- actions ----------
document.addEventListener('click',async e=>{const el=e.target.closest('[data-o]');if(!el)return;e.preventDefault();const a=el.dataset.o,i=+el.dataset.i;
  if(a==='coinc'||a==='codec'){const b=B()[i];if(!b)return;if(a==='coinc'){if(b.stock!=null&&b.qty>=b.stock&&!(window.nbFoodShopId&&nbFoodShopId(b.shop_id)))return toast(`Only ${b.stock} in stock`);b.qty++}else if(--b.qty<1)B().splice(i,1);saveB();
    const keep={},y=scrollY;document.querySelectorAll('form[data-form=order] input[id],form[data-form=order] textarea[id]').forEach(x=>{if(!['checkbox','radio','file'].includes(x.type))keep[x.id]=x.value});
    render();Object.entries(keep).forEach(([id,v])=>{const x=document.getElementById(id);if(x&&x.value!==v)x.value=v});scrollTo(0,y);return}
  if(a==='inc'||a==='dec'){const b=B()[i];if(a==='inc'){if(b.stock!=null&&b.qty>=b.stock&&!(window.nbFoodShopId&&nbFoodShopId(b.shop_id)))return toast(`Only ${b.stock} in stock`);b.qty++}else if(--b.qty<1)B().splice(i,1);saveB();return render()}
  if(a==='rm'){if(B()[i])B().splice(i,1);saveB();return render()}
  if(a==='clear'){S.basket=[];saveB();return render()}
  if(a==='rate'){e.stopPropagation();O.cur=null;route('order',el.dataset.id);let tries=0;const go=()=>{const box=document.querySelector('.ratebox');if(box)box.scrollIntoView({behavior:'smooth',block:'center'});else if(++tries<12)setTimeout(go,150)};setTimeout(go,200);return}
  if(a==='reorder'){e.stopPropagation();let o=(O.cur&&O.cur.id===el.dataset.id?O.cur:null)||(O.mine||[]).find(x=>x.id===el.dataset.id);
    if(!o||!o.order_items||!o.order_items.length){try{o=await D.get(el.dataset.id)}catch(_){}}
    if(!o||!o.order_items||!o.order_items.length){toast('Could not load items for this order');return}
    S.basket=o.order_items.map(x=>({shop_id:o.shop_id,shop_name:o.shops?.name||'',listing_id:x.listing_id,sku:x.sku,name:x.name,price:+x.unit_price||0,image:x.image||'icon-192.png',qty:Math.max(1,+x.qty||1)}));
    saveB();toast('Items added to your basket');return route('basket')}
  if(a==='here'){if(!navigator.geolocation){toast('Type your postcode instead.');return}
    navigator.geolocation.getCurrentPosition(async p=>{const lat=p.coords.latitude,lng=p.coords.longitude,acc=Math.round(p.coords.accuracy||0);let pc=S.pc||'';
      try{const j=await fetch('https://api.postcodes.io/postcodes?lon='+lng+'&lat='+lat+'&limit=1').then(r=>r.json());if(j.result&&j.result[0])pc=j.result[0].postcode}catch(_){}
      const weak=acc>50;CO.here={lat,lng,pc,src:weak?'device_weak':'device',acc};
      if(weak){toast(`Your phone's location is only accurate to about ${acc} m. Drag the pin to your door.`);setTimeout(()=>window.NBPin&&NBPin.open(),300)}if(CO.shop&&CO.shop.lat!=null){const mi=miles({lat,lng},CO.shop),rad=+(CO.shop.delivery_options?.delivery_radius_miles||0);CO.deliv={ok:mi<=rad,mi,why:`You're ${mi.toFixed(1)} mi away; ${CO.shop.name} delivers within ${rad} mi`}}
      render();addRoad({lat,lng})},()=>toast('We could not get your location. Type your postcode instead.'),{enableHighAccuracy:true,timeout:15000,maximumAge:0});return}
  if(a==='payretry'){const r=CO.paying;if(!r||!window.NBPay)return;el.disabled=true;CO.err='';
    try{const pi=await NBPay.start(r);if(!pi||!pi.client_secret)throw new Error('Could not start the card payment');r.client_secret=pi.client_secret;CO.paying=Object.assign({},r);route('checkout')}
    catch(err){CO.err=err.message||String(err);el.disabled=false;render()}return}
  if(a==='paygo'){const r=CO.paying;if(!r||!window.NBPay)return;
    try{if(MOCK||!r.client_secret)await NBPay.confirmMock(r);else{const pi=await NBPay.confirmLive();r.payment_status=pi&&pi.status==='requires_capture'?'authorised':'paid';if(pi&&pi.amount)r.amount_authorised=pi.amount/100}
      CO.err='';S.basket=[];saveB();CO.paying=null;try{if(r._snAlert){r._snAlert();r._snAlert=null}}catch(_){}route('placed',r)}catch(err){const box=document.querySelector('.checkout-pad .panel');let a=box&&box.querySelector('.alert');if(!a&&box){a=document.createElement('div');a.className='alert';box.insertBefore(a,box.querySelector('#pay-element')?.nextSibling||box.querySelector('[data-o=paygo]'))}if(a)a.textContent=err.message;else{CO.err=err.message;render()}}return}
  if(a==='paycard'){const o=(O.cur&&O.cur.id===el.dataset.id?O.cur:null)||(O.mine||[]).find(x=>x.id===el.dataset.id)||(O.lastPlaced&&O.lastPlaced.id===el.dataset.id?O.lastPlaced:null);if(!o||!window.NBPay)return;el.disabled=true;const r=Object.assign({},o,{amount_due:Math.max(0,(+o.total||0)-(+o.wallet_applied||0))});CO.paying=r;CO.err='';
    try{const pi=await NBPay.start(r);if(!pi||!pi.client_secret)throw new Error('Could not start the card payment');r.client_secret=pi.client_secret;CO.paying=Object.assign({},r)}catch(err){CO.err=err.message||String(err)}
    route('checkout');return}
  if(a==='paylater'){const r=CO.paying;S.basket=[];saveB();CO.paying=null;if(r)route('placed',r);return}
  if(a==='checkout'){CO.err='';CO.paying=null;await prepCheckout();return route('checkout')}
  if(a==='login'){P3.after=B().length?'checkout':'orders';P2.A.tab='login';return route('account')}
  if(a==='open'){O.cur=null;return route('order',el.dataset.id)}
  if(a==='cancel'){const pack=window.CancelBox?await CancelBox.ask('customer'):null;if(!pack)return;pack.role='customer';try{await D.status(el.dataset.id,'cancelled',pack.note,pack);if(window.NBPay)NBPay.settle(el.dataset.id,'cancel');O.cur=await D.get(el.dataset.id);O.loaded=false;toast('Order cancelled');render()}catch(err){toast(err.message)}return}
  if(a==='inbox'){$('#nbanner')?.classList.remove('on');O.iloaded=false;route('inbox');return}
  if(a==='fil'){O.fil=el.dataset.v;return render()}
  if(a==='wrefund'){const o=O.inbox.find(x=>x.id===el.dataset.id);if(o&&window.WAL&&await WAL.refund(o)){O.inbox=await D.inbox();render()}return}
  if(a==='st'){const st=el.dataset.v;let note=null,pack=null;if(st==='rejected'){note=window.REL&&REL.askRejectReason?await REL.askRejectReason():prompt('Reason for rejecting (shown to the customer)','Sorry, we can’t fulfil this order right now');if(note===null)return}
    if(st==='cancelled'){pack=window.CancelBox?await CancelBox.ask('seller'):null;if(!pack)return;pack.role='seller';note=pack.note}
    el.disabled=true;try{await D.status(el.dataset.id,st,note,pack);O.inbox=await D.inbox();badge();toast(LBL[st]);render()}catch(err){toast(err.message);el.disabled=false}return}
  if(a==='notif'){const r=await Notification.requestPermission();toast(r==='granted'?'Alerts on while ShopNip is open':'Alerts blocked in browser settings');return render()}
  if(a==='sim'){const l=M.listings.filter(x=>x.active&&x.stock>1).slice(0,2);const id='o'+(M.orders.length+1);
    M.orders.unshift({id,order_number:'NB-'+(2001+M.orders.length),shop_id:A.shop.id,customer_id:'u9',customer_name:'Tom Reed',customer_phone:'07700 900456',fulfilment:'delivery',delivery_address:'4 Mill Lane',delivery_postcode:'LE1 6AB',status:'placed',subtotal:l.reduce((t,x)=>t+x.retail_price,0),delivery_fee:2.5,total:l.reduce((t,x)=>t+x.retail_price,0)+2.5,payment_method:'pay_on_delivery',created_at:new Date().toISOString(),order_items:l.map(x=>({listing_id:x.id,name:x.name,image:x.image,unit_price:x.retail_price,qty:1})),order_events:[{status:'placed',at:new Date().toISOString()}]});
    return onOwnerChange({eventType:'INSERT',new:{id}})}
});
document.addEventListener('change',e=>{if(e.target.id==='c_window'){CO.window=e.target.value;const t=$('#cowindow');if(t)t.textContent=CO.window||'Choose a window above';return}if(e.target.name==='ful'){CO.f=e.target.value;CO.window='';if(CO.f==='delivery'&&cardsOn())CO.pay='card';render()}if(e.target.name==='pay'){CO.pay=e.target.value;render()}if(e.target.id==='usewallet'){CO.useW=e.target.checked;render()}
  if(e.target.id==='c_pc'){const v=e.target.value.trim();if(CO.here?.src==='device'&&CO.here.pc&&v.replace(/\s/g,'').toUpperCase()===CO.here.pc.replace(/\s/g,'').toUpperCase())return;
    lookupPostcode(v).then(g=>{CO.here={lat:g.lat,lng:g.lng,pc:g.pc,src:'postcode'};if(CO.shop&&CO.shop.lat!=null){const mi=miles({lat:g.lat,lng:g.lng},CO.shop),rad=+(CO.shop.delivery_options?.delivery_radius_miles||0);CO.deliv={ok:mi<=rad,mi,why:`You're ${mi.toFixed(1)} mi away`}}if(cur[0]==='checkout'){render();addRoad({lat:g.lat,lng:g.lng})}}).catch(()=>{})}});
document.addEventListener('submit',async e=>{const form=e.target&&e.target.closest?e.target.closest('[data-form="order"]'):(e.target&&e.target.dataset&&e.target.dataset.form==='order'?e.target:null);if(!form)return;e.preventDefault();e.stopImmediatePropagation();
  if(CO.paying)return;
  const v=id=>($('#'+id)?.value||'').trim(),dueLabel=()=>{const d=Math.max(0,sub()+(CO.f==='delivery'?+(CO.shop?.delivery_options?.delivery_fee||0):0)-(CO.useW&&window.WAL?Math.min(+WAL.state.balance||0,sub()+(CO.f==='delivery'?+(CO.shop?.delivery_options?.delivery_fee||0):0)):0));return `Place order · ${gbp(d)}`};
  const restore=()=>document.querySelectorAll('#placebtn,.placebtn').forEach(b=>{b.disabled=!!((CO.shop?.delivery_options||{}).paused||(CO.shop?.delivery_options||{}).closed_perm||CO.shop?.paused);b.textContent=dueLabel()});
  CO.err='';
  const pcRaw=v('c_pc').toUpperCase();const pin=CO.here&&CO.here.pc&&pcRaw.replace(/\s/g,'')===CO.here.pc.replace(/\s/g,'').toUpperCase()?CO.here:null;
  const wantCard=cardsOn()&&((document.querySelector('input[name=pay]:checked')||{}).value==='card'||CO.pay==='card');
  const a={shop:bShop(),items:B().map(b=>({listing_id:b.listing_id,sku:b.sku,qty:b.qty,...(b.opts?{options:b.opts}:{})})),fulfilment:CO.f,name:v('c_name'),phone:v('c_phone'),address:v('c_addr'),postcode:pcRaw,addrParts:(CO.f==='delivery'&&window.NBAddr&&document.getElementById('c_house'))?NBAddr.readForm('c_',{pcId:'c_pc'}):null,note:v('c_note'),delivery_window:CO.f==='delivery'?v('c_window'):'',lat:pin?pin.lat:null,lng:pin?pin.lng:null,useWallet:!!(CO.useW&&window.WAL&&WAL.state.balance>0),pay:wantCard?'card':'shop',regulars:!!document.getElementById('c_regulars')?.checked};
  if(a.fulfilment==='delivery'&&a.addrParts){const why=NBAddr.problem(a.addrParts);if(why){CO.err=why;restore();render();return}a.address=NBAddr.line(a.addrParts);a.postcode=NBAddr.normPc(a.addrParts.pc);if(a.addrParts.notes)a.note=[a.note,'Delivery notes: '+a.addrParts.notes].filter(Boolean).join('\n')}
  CO.phoneErr='';if(!a.phone){CO.phoneErr='Mobile number is required.';CO.err=CO.phoneErr;return render()}
  if(!/^[0-9+\s()-]{10,16}$/.test(a.phone)){CO.phoneErr='Enter a valid UK mobile number, for example 07700 900123.';CO.err=CO.phoneErr;return render()}
  if(a.fulfilment==='collect'&&S.me&&CO.shop&&CO.shop.lat!=null){const mi=miles(S.me,CO.shop),rad=+S.radius||5;if(mi>rad){CO.err=`${CO.shop.name} is ${mi.toFixed(1)} miles from you, outside your ${rad} mile area. Choose a shop near you.`;return render()}}
  if(wantCard&&!(window.NBPay&&NBPay.shopReady(CO.shop))){CO.err='This shop is not taking cards yet. Choose Pay at the store.';CO.pay='shop';return render()}
  document.querySelectorAll('#placebtn,.placebtn').forEach(b=>{b.disabled=true;b.textContent='Placing order…'});
  try{const r=await placeOrder(a);scrollTo(0,0);
    if(r&&r._needCard&&window.NBPay){CO.paying=r;CO.err='';
      try{const pi=await NBPay.start(r);if(!pi||!pi.client_secret)throw new Error('Could not start the card payment');r.client_secret=pi.client_secret;CO.paying=Object.assign({},r)}
      catch(err){CO.err=err.message||String(err)}
      route('checkout');return}
    route('placed',r)}
  catch(err){CO.err=err.message||String(err);restore();render()}},true);
// shared order-creation path (checkout form + p13 chat): geocode delivery postcode, place via RPC/mock, clear basket
async function placeOrder(a){const shop=await D.shop(a.shop),d=shop?.delivery_options||{};if(!shop)throw new Error('Shop not found');if(d.closed_perm)throw new Error('This shop is permanently closed and isn’t taking orders.');if(d.paused||shop.paused)throw new Error('This shop is temporarily closed and isn’t taking orders. Please try again a little later.');
  if(a.fulfilment==='delivery'&&!d.delivery)throw new Error('This shop does not offer delivery');
  if(a.fulfilment==='collect'&&d.collect===false)throw new Error('This shop does not offer click & collect');
  if(a.fulfilment==='delivery'&&deliveryBy(shop)==='shopnip'){
    const slot=deliveryWindows(shop).find(w=>w.value===a.delivery_window);if(!slot)throw new Error('Choose an available delivery window before placing your order');
    a.delivery_window=slot.value;a.window_end=windowEnd(slot);a.note='Delivery window: '+slot.value+(a.note?'\n'+a.note:'')+(a.window_end?'\n[[window:'+a.window_end+']]':'');
  }else a.delivery_window=null;
  if(a.pay==='card')a.note=(a.note||'')+'\n[[pay:card]]';
  if(window.LPAge&&LPAge.need()&&LPAge.ok())a.note=(a.note||'')+'\n[[age:18]]';
  if(a.fulfilment==='delivery'){if(a.lat==null||a.lng==null){const g=await lookupPostcode(a.postcode).catch(()=>{throw new Error('We could not find that postcode.')});a.lat=g.lat;a.lng=g.lng;a.postcode=g.pc}}
  if(a.fulfilment==='delivery'&&a.addrParts&&window.NBAddr){NBAddr.save(a.addrParts,{name:a.name,phone:a.phone});NBAddr.clearDraft('c_')}else window.CK&&CK.set({...(window.CK?CK.get():{}),name:a.name,phone:a.phone,addr:a.address||(window.CK?CK.get().addr:'')||''});
  if(window.NBPhone)NBPhone.save(a.phone);
  const alertItems=B().map(b=>({name:b.name,qty:b.qty,unit_price:b.price}));
  const r=await D.place(a);
  try{const payload={...r,fulfilment:a.fulfilment,delivery_window:a.delivery_window,note:a.note,order_items:r.order_items||alertItems,total:r.total};
    const go=()=>{try{window.P33&&P33.notifyShop(shop,payload)}catch(_){}};
    if(a.pay==='card'&&(r.amount_due!=null?+r.amount_due:+r.total)>0.009){r._snAlert=go} /* v139: card orders alert the shop only once the card is authorised */ else if(window.P33)go();else{const s=document.createElement('script');s.src='p33.js?v=rel1';s.onload=go;document.head.appendChild(s)}}
  catch(_){ }
  if(a.fulfilment==='delivery'){r.delivery_address=r.delivery_address||a.address;r.delivery_postcode=r.delivery_postcode||a.postcode}r.note=r.note||a.note;r.delivery_window=a.delivery_window;r.status=r.status||'placed';r.payment_method=r.payment_method||(a.pay==='card'?'card':'pay_at_shop');r.created_at=r.created_at||new Date().toISOString();O.lastShop=B()[0]?.shop_name;O.lastShopId=a.shop;O.lastF=a.fulfilment;O.lastPlaced=Object.assign({shops:{name:O.lastShop}},r);O.cur=O.lastPlaced;
  const due=r.amount_due!=null?+r.amount_due:+r.total;r._needCard=a.pay==='card'&&due>0.009;
  if(a.regulars&&window.NBReg)NBReg.set(a.shop,true).then(()=>{if(window.P2&&P2.A)P2.A.regList=null}).catch(()=>{});
  if(!r._needCard){S.basket=[];saveB()}O.loaded=false;startLive();return r}

window.P3={cur:()=>O.cur,checkoutShop:()=>CO.shop,here:()=>CO.here,setHere:(h,quiet)=>{CO.here=h;if(!quiet&&cur[0]==='checkout')render()},deliveryBy,deliveryWindows,orderWindow,trip,windowEnd,orders:()=>({list:O.mine,loaded:O.loaded,load:loadMine}),add:(p,q,el)=>addToBasket(p,q,el),sheet:p=>sheet(p),prep:()=>prepCheckout(),place:a=>placeOrder(a),shop:id=>D.shop(id),basketShop:()=>bShop(),subtotal:()=>sub(),welcome:()=>welcomeOn(),syncSteppers:()=>window.syncSteppers&&window.syncSteppers(),after:null,async init(){
  if(MOCK){M.orders=M.orders||[];
    if(M.shops[0]&&!Q.get('noorders')){const L=M.listings,s=M.shops[0],mk=(n,st,f,items,mins,cust,ev)=>{const st2=items.reduce((t,[l,q])=>t+l.retail_price*q,0),fee=f==='delivery'?2.5:0,t0=Date.now()-mins*60000;
      const dist=f==='delivery'&&s.lat!=null?1.4:null,prep=dist?15:null,travel=dist?Math.max(5,Math.ceil(dist*3)):null;
      M.orders.push({id:'o'+n,order_number:'NB-'+(2000+n),collection_pin:f==='collect'?String(4800+n*7):null,shop_id:s.id,customer_id:cust==='Priya Shah'?'u1':'u'+n,customer_name:cust,customer_phone:'07700 900'+(100+n),fulfilment:f,delivery_address:f==='delivery'?'22 Granby Street':null,delivery_postcode:f==='delivery'?'LE1 6FB':null,
       delivery_lat:dist?52.636:null,delivery_lng:dist?-1.13:null,shop_lat:dist?s.lat:null,shop_lng:dist?s.lng:null,distance_miles:dist,prep_minutes:prep,travel_minutes:travel,promised_at:dist?new Date(t0+(prep+travel)*60000).toISOString():null,driver:dist?(s.delivery_options.delivery_by==='shopnip'?'shopnip':'shop'):null,
       note:n===3?'Please gift wrap the balloon box':null,status:st,subtotal:st2,delivery_fee:fee,total:st2+fee,payment_method:f==='delivery'?'pay_on_delivery':'pay_on_collection',created_at:new Date(t0).toISOString(),shops:{name:s.name,phone:s.phone,address:s.address},
       order_items:items.map(([l,q])=>({listing_id:l.id,sku:l.sku,name:l.name,image:l.image,unit_price:l.retail_price,qty:q})),order_events:ev.map((e,i)=>({status:e,at:new Date(t0+i*9*60000).toISOString()}))})};
     mk(3,'placed','collect',[[L[3],1],[L[1],2]],4,'Sam Patel',['placed']);mk(2,'accepted','delivery',[[L[0],3]],38,'Priya Shah',['placed','accepted']);mk(1,'completed','collect',[[L[4],2]],1500,'Jo King',['placed','accepted','ready','completed'])}
    if(Q.get('basket')){const L=M.listings.filter(l=>l.active);S.basket=[L[0],L[2],L[4]].map((l,i)=>({listing_id:l.id,sku:l.sku,name:l.name,image:l.image,price:l.retail_price,qty:i?1:2,shop_id:'s1',shop_name:M.shops[0].name,stock:l.stock}));saveB();
      S.me={lat:52.636,lng:-1.13};S.pc='LE1 6FB'}
    if(!S.shops.find(s=>s.id==='s1')&&M.shops[0])S.shops.push({...M.shops[0]});
    M.listings.forEach(l=>{if(!S.products.find(p=>p.listing_id===l.id)&&l.active)S.products.push({listing_id:l.id,sku:l.sku,name:l.name,images:[l.image],price:l.retail_price,shop_id:l.shop_id,stock:l.stock,category:l.category})})}
  if(A.shop)loadInbox();startLive();
  setTimeout(()=>restoreExpired().catch(()=>{}),1500);
  if(sb&&!MOCK)sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_IN'){O.loaded=false;setTimeout(()=>{startLive();restoreExpired().catch(()=>{});if(A.shop)loadInbox();if(P3.after){const t=P3.after;P3.after=null;t==='checkout'?prepCheckout().then(()=>route('checkout')):route(t)}},400)}if(ev==='SIGNED_OUT'){O.mine=[];O.inbox=[];O.loaded=false;badge()}});
  const v=Q.get('view');
  if(v==='checkout'){await prepCheckout();window.P2_START='checkout'}
  if(v==='inbox'){O.inbox=await D.inbox();O.iloaded=true;window.P2_START='inbox'}
  if(v==='orders')window.P2_START='orders';
  if(v==='order'){O.cur=await D.get(Q.get('id')||'o2');window.P2_START='orderdetail'}
  if(v==='placed'){const p=M.listings[0];window.P2_START='placedmock'}
  if(v==='sheet'){window.P2_START='home';}if(v==='sheet')setTimeout(()=>sheet(S.products.find(p=>p.listing_id)),300);
}};
V.orderdetail=()=>V.order(O.cur.id);
V.placedmock=()=>{const o=M.orders.find(x=>x.id==='o3')||M.orders[0];O.lastShop=M.shops[0].name;O.lastShopId=M.shops[0].id;O.lastF=(o&&o.fulfilment)||'collect';O.lastPlaced=o;O.cur=o;return V.placed(o||{id:'o3',order_number:'NB-2003',total:0})};
function mountPay(){const host=document.getElementById('pay-element');if(!host||!CO.paying||!window.NBPay)return;
  const key=String(CO.paying.client_secret||CO.paying.id||'');if(host.dataset.on===key)return;host.dataset.on=key;
  NBPay.mount(host,CO.paying.client_secret).catch(e=>{CO.err=e.message||String(e);const a=host.parentNode&&host.parentNode.querySelector('.alert');if(a)a.textContent=CO.err;else{const d=document.createElement('div');d.className='alert';d.textContent=CO.err;host.parentNode&&host.parentNode.insertBefore(d,host.nextSibling)}})}
if(typeof render==='function'&&!render._pay){const _r=render;render=function(){const x=_r.apply(this,arguments);setTimeout(mountPay,0);return x};render._pay=1}
if(typeof route==='function'&&!route._pay){const _rt=route;route=function(){const x=_rt.apply(this,arguments);setTimeout(mountPay,0);return x};route._pay=1}
const REG_LS='nb_regular_optins';
const regStore=()=>{try{return JSON.parse(localStorage[REG_LS]||'{}')}catch{return {}}};
window.NBReg={
  async get(shopId){if(!shopId||!A.user)return false;if(MOCK||!window.sb)return !!regStore()[shopId];const {data,error}=await sb.rpc('regular_optin_get',{p_shop:shopId});if(error)throw error;return !!data},
  async set(shopId,on){if(!shopId||!A.user)throw new Error('Please log in');
    if(MOCK||!window.sb){const s=regStore();if(on)s[shopId]=true;else delete s[shopId];try{localStorage[REG_LS]=JSON.stringify(s)}catch(_){}
      if(A.regList){const r=A.regList.find(x=>x.shop_id===shopId);if(r)r.opted_in=!!on}return !!on}
    const {data,error}=await sb.rpc('set_regular_optin',{p_shop:shopId,p_on:!!on});if(error)throw error;
    if(A.regList){const r=A.regList.find(x=>x.shop_id===shopId);if(r)r.opted_in=!!on}A.regList=A.regList||null;return !!data},
  async mine(){if(!A.user)return [];
    if(MOCK||!window.sb){const st=regStore(),shops=(window.S&&S.shops)||[],counts={};
      ((O&&O.mine)||[]).forEach(o=>{const id=o.shop_id||o.shops&&o.shops.id;if(id&&!['cancelled','rejected'].includes(o.status)&&o.kind!=='restock')counts[id]=(counts[id]||0)+1});
      const ids=new Set([...Object.keys(counts),...Object.keys(st).filter(k=>st[k])]);
      return [...ids].map(id=>{const s=shops.find(x=>x.id===id);return{shop_id:id,name:(s&&s.name)||'Shop',opted_in:!!st[id],order_count:counts[id]||0}})}
    const {data,error}=await sb.rpc('my_regular_optins');if(error)throw error;return Array.isArray(data)?data:(data||[])}
};
document.addEventListener('change',async e=>{
  if(e.target&&e.target.id==='c_regulars'){CO.reg=!!e.target.checked;return}
  const t=e.target.closest&&e.target.closest('[data-regshop]');if(!t)return;
  const on=t.checked;t.disabled=true;
  try{await NBReg.set(t.dataset.regshop,on);toast(on?'You’ll get texts from this shop about their deals and messages.':'Texts from this shop are off.')}
  catch(err){t.checked=!on;toast(err.message||'Could not save')}
  finally{t.disabled=false}
});
})();

;(function(){if(document.getElementById('bkprogcss'))return;const s=document.createElement('style');s.id='bkprogcss';s.textContent='.bk-prog{margin:10px 0 12px;padding:10px 12px;border-radius:12px;background:#fff7ed;border:1px solid #fed7aa;font-size:12.5px;color:#9a3412}.bk-prog.ok{background:#ecfdf5;border-color:#a7f3d0;color:#065f46}.bk-prog.warn{background:#fefce8;border-color:#fde68a;color:#854d0e}.bk-prog-t{margin-bottom:6px}.bk-prog-bar{height:7px;border-radius:999px;background:#ffedd5;overflow:hidden}.bk-prog-bar i{display:block;height:100%;background:linear-gradient(90deg,#ff6b4a,#f97316);border-radius:999px;transition:width .25s ease}';document.head.appendChild(s)})();
