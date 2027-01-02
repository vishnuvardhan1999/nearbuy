
/* v142: privacy. Same clearing as the shop site (boot.js is not loaded on seller.html). */
(function(){
  if(window.clearUserLocalState)return;
  var KEEP=/^(nb_uid|nb_r|nb_seller_sound|nb_alerts|nb_inst_x|nb_visits|nb_src|nb_subs|nb_ninja|nb_device_id|nb_android_app)$/;
  function drop(store){try{Object.keys(store).forEach(function(k){if(/^nb_/.test(k)&&!KEEP.test(k)&&!/^nb_mock/i.test(k))store.removeItem(k)})}catch(e){}}
  window.clearUserLocalState=function(){drop(localStorage);drop(sessionStorage)};
  function sessionUid(){try{var ks=Object.keys(localStorage);for(var i=0;i<ks.length;i++){if(!/^sb-.*-auth-token$/.test(ks[i]))continue;var v=JSON.parse(localStorage.getItem(ks[i])||'null');if(v&&v.user&&v.user.id)return v.user.id}}catch(e){}return null}
  window.nbCheckUser=function(uid){try{var last=localStorage.getItem('nb_uid')||'';
    if(!uid){if(last&&last!=='guest'){window.clearUserLocalState();localStorage.setItem('nb_uid','guest')}return false}
    if(last&&last!==uid){window.clearUserLocalState();localStorage.setItem('nb_uid',uid);return true}
    localStorage.setItem('nb_uid',uid);return false}catch(e){return false}};
  window.nbSellerUserCheck=function(){nbCheckUser(sessionUid())};
  if(new URLSearchParams(location.search).get('mock')!=='1')nbCheckUser(sessionUid());
})();

// ShopNip · Phase 6: "Become a seller" landing + seller dashboard (seller.html).
// Uses the same Supabase tables, RPCs and RLS as p2/p3/p5 (shops, shop_listings, orders, order_items, order_events,
// update_order_status). Seller login/sign-up live here (#login, #signup); shop registration stays in index.html (p2.js).
// ?mock=1 runs everything on in-memory data (mock shop "Suman Bros");&as=none shows the signed-out gate.
(()=>{
const CFG=window.APP_CONFIG||{},Q=new URLSearchParams(location.search),MOCK=Q.get('mock')==='1';
const LIVE=!!(CFG.SUPABASE_URL&&CFG.SUPABASE_KEY&&!/YOUR_/.test(CFG.SUPABASE_KEY));
const sb=!MOCK&&LIVE&&window.supabase?window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:window.localStorage}}):null;
if(sb)window.sb=sb;
if(sb&&window.MasterCats)MasterCats.loadFromDB(sb);
/* order-email is not deployed (live 404s). Leave false until it is. Customer texts go through order-alert (SMS only). */
const ORDER_EMAIL=false;
const mailEv=(id,ev)=>{try{if(ORDER_EMAIL&&sb&&id&&sb.functions)sb.functions.invoke('order-email',{body:{order_id:id,event:ev}}).catch(()=>{})}catch(e){}};
const alertCust=(o,ev)=>{try{window.P33&&P33.notifyCustomer&&P33.notifyCustomer(o,ev)}catch(_){}};
const customerEv=st=>st==='rejected'?'declined':st;
const MAIL=CFG.CONTACT_EMAIL||'hello@shopnip.co.uk';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gbp=n=>'£'+(+n||0).toFixed(2),gbp0=n=>'£'+Math.round(+n||0).toLocaleString('en-GB');
const I={grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 orders:'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',box:'<path d="M3 7h18v13H3z"/><path d="M3 7l2-4h14l2 4M9 11h6"/>',tag:'<path d="M20 12 12 20l-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
 cog:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
 card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',mega:'<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
 users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',ext:'<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>',
 out:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="m5 12 5 5 9-10"/>',
 store:'<path d="M3 9 5 4h14l2 5M4 9v11h16V9M3 9h18M9 20v-6h6v6"/>',bag:'<path d="M6 7h12l1 14H5z"/><path d="M9 7a3 3 0 0 1 6 0"/>',pin:'<path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
 camoff:'<path d="M2 2l20 20M9 4h6l2 3h3a2 2 0 0 1 2 2v9M19 21H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3"/><circle cx="12" cy="13" r="3"/>',sync:'<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>',
 pound:'<path d="M18 7a4 4 0 0 0-7.5-2C10 6 10 8 10 10v4c0 2-1 4-3 5h11M6 12h8"/>',alert:'<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
 dots:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'};
const svg=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]||''}</svg>`;
const toast=m=>{let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.className='on';clearTimeout(t._h);t._h=setTimeout(()=>t.className='',2600)};
const keep=()=>MOCK?'mock=1'+(Q.get('as')?'&as='+encodeURIComponent(Q.get('as')):'')+(Q.get('shop')?'&shop='+encodeURIComponent(Q.get('shop')):''):'';
const idx=q=>'index.html?'+[keep(),q].filter(Boolean).join('&');
const regURL=()=>'#register';
const home=()=>'/'+(MOCK?'?'+keep():'');
const when=t=>new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const hmOf=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})};
const ago=t=>{const m=Math.round((Date.now()-Date.parse(t))/60000);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
const pct=(r,t)=>r>0&&t!=null?Math.round((r-t)/r*100):null;
const LOW=3;
const SUMAN=()=>CFG.SUMAN_BROS_SHOP_ID||'c4d4152c-ee20-4cac-a513-5a709f692b5d';
const isSuman=()=>!!(D.shop&&(D.shop.id===SUMAN()||(MOCK&&D.shop.id==='s1')));
const isFood=()=>!!(D.shop&&window.nbIsFoodShop&&nbIsFoodShop(D.shop));
// v175: Restock from Suman Bros only for shops that buy wholesale from Suman Bros
const buysFromSuman=()=>{const s=D.shop;if(!s)return false;const d=s.delivery_options||{};return d.suman_bros_buyer===true||d.suman_bros_buyer==='true'};
const canRestock=()=>!!(D.shop&&!isSuman()&&!isFood()&&buysFromSuman());
// order status machine (same as p3.js)
const LBL={placed:'New',accepted:'Accepted',picking:'Picking',ready:'Waiting for collection',out_for_delivery:'Out for delivery',completed:'Completed',cancelled:'Cancelled',rejected:'Rejected'};
const STEPS={collect:['placed','accepted','ready','completed'],delivery:['placed','accepted','picking','out_for_delivery','completed']};
const NEXT={placed:[['accepted','Accept'],['rejected','Reject']],accepted:{collect:[['ready','Mark ready']],delivery:[['picking','Start picking']]},picking:[['out_for_delivery','Out for delivery']],ready:[['completed','Collected']],out_for_delivery:[['completed','Delivered']]};
const nexts=o=>{const n=NEXT[o.status];let list=!n?[]:Array.isArray(n)?n:(n[o.fulfilment]||[]);if(o.awaiting_customer)list=list.filter(([st])=>!['ready','out_for_delivery','completed'].includes(st));return list};
const OPEN=['placed','accepted','picking','ready','out_for_delivery'],DEAD=['cancelled','rejected'];
const acceptMs=()=>(window.REL&&REL.T&&REL.T.accept)||15*60000;
function deadlineOf(o){return (window.REL&&REL.acceptDeadline)?REL.acceptDeadline(o):(Date.parse(o.created_at||0)||Date.now())+acceptMs()}
function timeOpts(val){const v=val||'';let o='';let has=false;for(let h=6;h<24;h++){for(const m of [0,30]){const k=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');const ap=h>=12?'pm':'am',h12=h%12||12,lbl=h12+':'+String(m).padStart(2,'0')+' '+ap;if(k===v)has=true;o+='<option value="'+k+'"'+(k===v?' selected':'')+'>'+lbl+'</option>'}}if(v&&!has)o='<option value="'+esc(v)+'" selected>'+esc(v)+'</option>'+o;return o}
function fmtLeft(ms){return (window.REL&&REL.mmss)?REL.mmss(ms):(function(s){s=Math.max(0,Math.ceil(s/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')})(+ms||0)}
function sellerClock(o){if(!o||o.status!=='placed'||o.kind==='restock')return '';const dl=deadlineOf(o),left=Math.max(0,dl-Date.now()),urgent=left>0&&left<=3*60000;
  return `<span class="accept-cd${urgent?' urgent':left===0?' done':''}" data-accept-clock="seller" data-deadline="${dl}">Accept within ${fmtLeft(left)} or this order will be cancelled</span>`}
const ownDriver=()=>{const d=D.shop&&D.shop.delivery_options||{};return !!(d.delivery&&d.delivery_by!=='shopnip')};
const mapTo=o=>o.delivery_lat!=null?`https://www.google.com/maps/dir/?api=1&destination=${o.delivery_lat},${o.delivery_lng}`:`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([o.delivery_address,o.delivery_postcode].filter(Boolean).join(', '))}`;
function jpegBlob(dataUrl){const bin=atob(String(dataUrl).split(',')[1]||'');const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new Blob([bytes],{type:'image/jpeg'})}
const chip=s=>`<span class="st ${esc(s)}">${esc(LBL[s]||s)}</span>`;
// v139: a card order stays hidden from the shop until the card is authorised (the customer is still on the card form).
// v145: an unpaid card order cancelled after 15 minutes was never sent to the shop, so it stays hidden too.
const cardWait=o=>!!o&&o.payment_method==='card'&&((o.status==='placed'&&!['authorised','authorized','paid'].includes(o.payment_status)&&Math.max(0,(+o.total||0)-(+o.wallet_applied||0))>=0.30)
  ||(o.status==='cancelled'&&!(+o.amount_paid>0)&&/card payment not finished/i.test(o.cancel_note||'')));
const notWaiting=list=>(list||[]).filter(o=>!cardWait(o));
const D={user:null,shop:null,L:[],O:[],R:null,RO:[],G:null,cat:null,ui:{oq:'',of:'open',pq:'',pf:'all',pcat:'',pn:60,drawer:null,cat:false,newIds:new Set(),stripeErr:'',stripeBusy:false,rq:'',rf:'need',rb:{},rm:{},rful:'delivery',rbusy:false,rload:false,gmsg:'',gdeal:'',gbusy:false,gload:false}};
const statusLabel=s=>({pending:'Pending approval',approved:'Live',rejected:'Not approved',suspended:'Suspended'}[s]||s||'');
// ---------- data layer: Supabase (same calls/RLS as p2/p3/p5) or in-memory mock ----------
const M={shops:[],L:[],O:[],user:null};
const API=MOCK?{
  async session(){if(M.user)return{user:M.user};if(localStorage.nb_mock_out)return null;const a=Q.get('as');if(a==='none')return null;return{user:{id:'u1',email:'owner@sumanbros.example'}}},
  async signUp(email,pw,name){delete localStorage.nb_mock_out;M.user={id:'u1',email,user_metadata:{role:'owner',full_name:name}};if(Q.get('shop')!=='none')M.shops=[];return{session:{user:M.user}}},
  async signIn(email){delete localStorage.nb_mock_out;M.user={id:'u1',email};return{session:{user:M.user}}},
  async signOut(){M.user=null;localStorage.nb_mock_out='1'},async myShop(){if(Q.get('shop')==='none')return null;if(Q.get('shop')==='buyer')return M.shops.find(s=>s.id==='s5')||null;return M.shops.find(s=>s.id==='s1'&&s.owner_id==='u1')||M.shops.find(s=>s.owner_id==='u1')||null},
  async listings(){return M.L.filter(l=>l.shop_id===D.shop.id)},async orders(){return notWaiting(M.O.filter(o=>o.shop_id===D.shop.id))},
  async updListing(id,ch){Object.assign(M.L.find(l=>l.id===id)||{},ch)},async addListing(l){l.id='l'+Math.random().toString(36).slice(2,8);l.updated_at=new Date().toISOString();M.L.unshift(l);return l},
  async createShop(r){const x={...r,id:'s'+Date.now(),owner_id:'u1',status:'pending'};M.shops.push(x);return x},
  async saveShop(s){const x=M.shops.find(z=>z.id===s.id);Object.assign(x,s);if(s.bluepark_customer_email&&s._tradeChanged)x.status='pending';return x},async upload(f){return URL.createObjectURL(f)},
  async bannerRequests(shopId){return (M.breqs=M.breqs||[]).filter(r=>String(r.shop_id)===String(shopId))},
  async submitBannerReq(r){const row={...r,id:'br'+Date.now(),status:'pending',created_at:new Date().toISOString()};(M.breqs=M.breqs||[]).unshift(row);return row},
  async withdrawBannerReq(id){M.breqs=(M.breqs||[]).filter(r=>r.id!==id)},
  async cardToWallet(id,amt,why){const o=M.O.find(x=>x.id===id),left=cardLeft(o);if(!(amt>0))throw new Error('Refund amount must be more than £0');if(amt>left+1e-9)throw new Error('You can refund at most '+gbp(left)+' of the card payment');
    o.card_refunded_to_wallet=r2((+o.card_refunded_to_wallet||0)+amt);o.refunded_to_wallet=r2((+o.refunded_to_wallet||0)+amt);o.order_events.push({status:'refunded_to_wallet',at:new Date().toISOString(),note:gbp(amt)+' of the card payment refunded to ShopNip wallet'+(why?' · '+why:'')})},
  async walletRefund(id,amt,why){const o=M.O.find(x=>x.id===id),left=walletLeft(o);if(!(amt>0))throw new Error('Refund amount must be more than £0');if(amt>left+1e-9)throw new Error('You can refund at most '+gbp(left)+' on this order');o.refunded_to_wallet=Math.round(((+o.refunded_to_wallet||0)+amt)*100)/100;o.order_events.push({status:'refunded_to_wallet',at:new Date().toISOString(),note:gbp(amt)+' refunded to ShopNip wallet'+(why?' · '+why:'')})},
  async stockCheck(id,stock){const o=M.O.find(x=>x.id===id);if(!o)throw new Error('Order not found');if(window.REL&&REL.applyStockToOrder)REL.applyStockToOrder(o,stock);else o.status='accepted';if(window.NBPay)await NBPay.settle(id,o.status==='rejected'||o.status==='cancelled'?'cancel':'capture');return o},
  async chooseItem(id,itemId,choice){const o=M.O.find(x=>x.id===id);if(!o)throw new Error('Order not found');if(window.REL&&REL.applyChoiceToOrder)REL.applyChoiceToOrder(o,itemId,choice);return o},
  async status(id,st,note,cancel){const o=M.O.find(x=>x.id===id);if(o&&o.awaiting_customer&&['ready','out_for_delivery','completed'].includes(st))throw new Error('This order is waiting for the customer to choose what happens to out-of-stock items');if(DEAD.includes(st))o.order_items.forEach(i=>{const l=M.L.find(x=>x.id===i.listing_id);if(l)l.stock+=i.qty});if(st==='completed'&&o.fulfilment==='delivery'&&!o.proof_name&&!o.proof_photo)throw new Error('Add a doorstep photo or the name of who took it before marking this delivered');o.status=st;if(note)o.reject_reason=note;if(st==='cancelled'){if(!cancel||!cancel.reason)throw new Error('Choose a cancellation reason');window.CancelBox&&CancelBox.apply(o,cancel,'seller')}o.order_events.push({status:st,at:new Date().toISOString(),note});if(window.NBPay&&(st==='accepted'||st==='rejected'||st==='cancelled'))await NBPay.settle(id,st==='accepted'?'capture':'cancel')},
  async deliver(id,{photo,name}={}){const o=M.O.find(x=>x.id===id);if(!photo&&!name)throw new Error('Add a photo or a name first');o.proof_photo=photo||null;o.proof_name=name||null;o.proof_at=new Date().toISOString();o.status='completed';o.order_events.push({status:'completed',at:o.proof_at,note:name?'Delivered to '+name:'Doorstep photo saved'})},
  live(){},
  async restockSuggestions(q){const suman=M.L.filter(l=>l.shop_id==='s1'),mine=M.L.filter(l=>l.shop_id===D.shop.id&&l.source!=='own'),sold={},key=x=>String(x||'').trim().toUpperCase(),qq=String(q||'').trim().toLowerCase();
    M.O.filter(o=>o.shop_id===D.shop.id&&!DEAD.includes(o.status)&&o.kind!=='restock').forEach(o=>(o.order_items||[]).forEach(i=>{sold[i.sku]=(sold[i.sku]||0)+(+i.qty||0)}));
    if(qq.length>=2)return suman.filter(s=>s.active&&((s.name||'').toLowerCase().includes(qq)||(s.sku||'').toLowerCase().includes(qq))&&+s.trade_price>0).slice(0,40).map(s=>{const m=mine.find(x=>key(x.sku)===key(s.sku));return{listing_id:s.id,sku:s.sku,name:s.name,image:s.image||m?.image,category:s.category,shop_listing_id:m?.id||null,stock:m?m.stock:null,threshold:LOW,sold_30:sold[s.sku]||(m?sold[m.sku]:0)||0,trade_price:+(m&&m.trade_price)||+s.trade_price,reason:'search',suggested_qty:1}});
    const rank={out:0,low:1,selling:2,usual:3},out=[];
    for(const m of mine){const s=suman.find(x=>key(x.sku)===key(m.sku));if(!s||!(+(m.trade_price||s.trade_price)>0))continue;const st=+m.stock||0,thr=m.low_stock_threshold!=null?+m.low_stock_threshold:LOW,sold30=sold[m.sku]||0;
      const reason=st<=0?'out':st<=thr?'low':sold30>=3?'selling':'usual',sug=Math.max(1,+(m.reorder_qty)||(st<=0?Math.max(6,sold30):st<=thr?Math.max(1,sold30,(thr*2)-st):Math.max(1,sold30)));
      out.push({listing_id:s.id,sku:s.sku,name:m.name||s.name,image:m.image||s.image,category:m.category,shop_listing_id:m.id,stock:st,threshold:thr,sold_30:sold30,trade_price:+m.trade_price||+s.trade_price,reason,suggested_qty:sug})}
    return out.sort((a,b)=>(rank[a.reason]-rank[b.reason])||b.sold_30-a.sold_30||a.name.localeCompare(b.name)).slice(0,80)},
  async restockOrders(){return M.O.filter(o=>o.kind==='restock'&&o.restock_shop_id===D.shop.id).sort((a,b)=>a.created_at<b.created_at?1:-1)},
  async placeRestock(items,ful){if(D.shop.status!=='approved')throw new Error('Your shop needs to be approved before you can place a restock order');if(!items.length)throw new Error('Add at least one product to your restock order');
    if(ful==='delivery'&&!(D.shop.address&&D.shop.postcode))throw new Error('Add your shop address in settings so Suman Bros can deliver');if(!(D.shop.phone||'').trim())throw new Error('Add your shop phone number in settings first');
    const lines=[];for(const it of items){const L=M.L.find(x=>x.shop_id==='s1'&&x.sku===it.sku);if(!L)throw new Error((it.sku||'Item')+' is not on the Suman Bros list');const mine=M.L.find(x=>x.shop_id===D.shop.id&&x.sku===it.sku),price=+(mine&&mine.trade_price)||+L.trade_price;if(!(price>0))throw new Error('No trade price for '+(L.name||L.sku));L.stock=Math.max(0,(+L.stock||0)-(+it.qty||1));lines.push({id:'ri'+Math.random().toString(36).slice(2,8),listing_id:L.id,sku:L.sku,name:L.name,image:L.image,unit_price:price,qty:+it.qty})}
    const sub=lines.reduce((a,i)=>a+i.unit_price*i.qty,0),ts=new Date().toISOString(),n=1100+M.O.length,o={id:'oR'+n,order_number:'NB-'+n,shop_id:'s1',customer_id:D.user.id,customer_name:D.shop.name,customer_phone:D.shop.phone,fulfilment:ful,delivery_address:ful==='delivery'?D.shop.address:null,delivery_postcode:ful==='delivery'?D.shop.postcode:null,delivery_lat:ful==='delivery'?D.shop.lat:null,delivery_lng:ful==='delivery'?D.shop.lng:null,note:'Trade restock for '+D.shop.name+'. Pay on your Suman Bros account.',status:'placed',subtotal:sub,delivery_fee:0,total:sub,payment_method:'pay_at_shop',payment_status:'unpaid',kind:'restock',restock_shop_id:D.shop.id,created_at:ts,order_items:lines,order_events:[{status:'placed',at:ts}]};
    M.O.unshift(o);return{id:o.id,order_number:o.order_number,total:sub,fulfilment:ful}},
  async regulars(){const counts={};M.O.filter(o=>o.shop_id===D.shop.id&&!DEAD.includes(o.status)&&o.kind!=='restock').forEach(o=>{const n=o.customer_name||'';if(n)counts[n]=(counts[n]||0)+1});
    const opted=M.reg||new Set();
    return Object.entries(counts).filter(([n,c])=>c>=2&&opted.has(n)).sort((a,b)=>b[1]-a[1]).map(([n,c])=>({name:regularName(n),order_count:c}))},
  async messageRegulars(){const list=await this.regulars();if(!list.length)throw new Error('No opted-in regulars to text');return{ok:true,mock:true,sent:list.length,skipped:0}}
}:{
  async session(){return sb?(await sb.auth.getSession()).data.session:null},
  async signOut(){await sb.auth.signOut()},
  // Seller accounts are always role 'owner' (same metadata p2.js used for “Sell on ShopNip”). The confirmation link returns to seller.html.
  async signUp(email,password,full_name){if(!sb)throw new Error('Accounts need Supabase configured in config.js.');const {data,error}=await sb.auth.signUp({email,password,options:{data:{...(window.NB_SRC?NB_SRC():{}),role:'owner',full_name},emailRedirectTo:location.origin+'/seller.html'}});if(error)throw error;return data},
  async signIn(email,password){if(!sb)throw new Error('Accounts need Supabase configured in config.js.');const {data,error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;return data},
  async createShop(r){const {data,error}=await sb.from('shops').insert({...r,owner_id:D.user.id}).select().single();if(error)throw error;try{await sb.rpc('backfill_shop_listings',{p_shop:data.id})}catch(_){}return data},
  async myShop(){const {data,error}=await sb.from('shops').select('*').eq('owner_id',D.user.id).maybeSingle();if(error)throw error;return data},
  async listings(){const cols='id,shop_id,sku,retail_price,stock,active,updated_at,name,image,category,source,compare_at_price,supplier,low_stock_threshold,reorder_qty,age_restricted,age_kind,barcode,discontinued,master_category_slug,subcategory_slug,category_source,shelf_id,options,allergens';const out=[];for(let f=0;;f+=1000){const {data,error}=await sb.from('shop_listings').select(cols).eq('shop_id',D.shop.id).order('updated_at',{ascending:false}).range(f,f+999);if(error)throw error;out.push(...data);if(data.length<1000)break}try{const t=await sb.rpc('my_trade_prices');if(!t.error&&Array.isArray(t.data)){const m=Object.fromEntries(t.data.map(x=>[x.listing_id,x.trade_price]));out.forEach(r=>{if(m[r.id]!=null)r.trade_price=m[r.id]})}}catch(_){}return out},
  async orders(){const {data,error}=await sb.from('orders').select('*,order_items(*),order_events(status,note,at)').eq('shop_id',D.shop.id).order('created_at',{ascending:false}).limit(200);if(error)throw error;data.forEach(o=>o.order_events?.sort((a,b)=>a.at<b.at?-1:1));
for(let i=data.length-1;i>=0;i--)if(cardWait(data[i]))data.splice(i,1); // v139
    await Promise.all(data.filter(o=>o.proof_path).map(async o=>{try{const {data:s}=await sb.storage.from('delivery-proof').createSignedUrl(o.proof_path,3600);if(s&&s.signedUrl)o.proof_photo=s.signedUrl}catch(_){}}));return data},
  async updListing(id,ch){const {error}=await sb.from('shop_listings').update({...ch,updated_at:new Date().toISOString()}).eq('id',id);if(error)throw error},
  async addListing(l){const cols='id,shop_id,sku,retail_price,stock,active,updated_at,name,image,category,source,compare_at_price,supplier,low_stock_threshold,reorder_qty,age_restricted,age_kind,barcode,discontinued,master_category_slug,subcategory_slug,category_source,shelf_id,options,allergens';const {data,error}=await sb.from('shop_listings').insert(l).select(cols).single();if(error)throw error;return {...data,trade_price:l.trade_price??null}},
  async saveShop(s){const id=s.id,r={...s};delete r.id;delete r._tradeChanged;const {data,error}=await sb.from('shops').update(r).eq('id',id).select().single();if(error)throw error;return data},
  async upload(f,kind){const ext=(f.name.split('.').pop()||'jpg').toLowerCase(),path=`${D.user.id}/${kind}-${Date.now()}.${ext}`;
    const {error}=await sb.storage.from('shop-media').upload(path,f,{upsert:true,contentType:f.type});if(error)throw error;return sb.storage.from('shop-media').getPublicUrl(path).data.publicUrl},
  async walletRefund(id,amt,why){const {error}=await sb.rpc('refund_order_to_wallet',{p_order:id,p_amount:amt,p_reason:why||null});if(error)throw error},
  async cardToWallet(id,amt,why){if(!window.NBPay)throw new Error('Card payments are not loaded');return NBPay.call('stripe-refund',{order_id:id,amount:amt,destination:'wallet',reason:why||null})},
  async bannerRequests(shopId){const {data,error}=await sb.from('shop_banner_requests').select('*').eq('shop_id',shopId).order('created_at',{ascending:false}).limit(20);if(error)throw error;return data||[]},
  async submitBannerReq(r){const {data,error}=await sb.from('shop_banner_requests').insert(r).select().single();if(error)throw error;return data},
  async withdrawBannerReq(id){const {error}=await sb.from('shop_banner_requests').delete().eq('id',id);if(error)throw error},
  async stockCheck(id,stock){const {data,error}=await sb.rpc('accept_order_stock_check',{p_order:id,p_stock:stock});
    if(error){if(/accept_order_stock_check|schema cache|could not find the function/i.test(error.message||'')){await this.status(id,'accepted',null,null,{quiet:true});return {id,status:'accepted',fallback:true}}throw error}
    const ev=data&&(data.status==='cancelled'||data.status==='rejected')?'declined':data&&data.awaiting_customer?'out_of_stock':'accepted';
    mailEv(id,(data&&data.status)||'accepted');alertCust({id},ev);if(window.NBPay)await NBPay.settle(id,(data&&(data.status==='rejected'||data.status==='cancelled'))?'cancel':'capture');return Object.assign({notified:true},data)},
  async chooseItem(id,itemId,choice){const {data,error}=await sb.rpc('choose_order_item',{p_order:id,p_item:itemId,p_choice:choice});if(error)throw error;return data},
  async status(id,st,note,cancel,opts){const {error}=await sb.rpc('update_order_status',{p_order:id,p_status:st,p_note:note||null,p_cancel_reason:cancel&&cancel.reason||null});if(error)throw error;mailEv(id,st);if(window.NBPay&&(st==='accepted'||st==='rejected'||st==='cancelled'))await NBPay.settle(id,st==='accepted'?'capture':'cancel');if(!(opts&&opts.quiet)&&['accepted','ready','completed','rejected','cancelled','out_for_delivery'].includes(st))alertCust({id},customerEv(st))},
  async deliver(id,{photo,name}={}){if(!photo&&!name)throw new Error('Add a photo or a name first');let path=null;
    if(photo){path=`${D.shop.id}/${id}/proof.jpg`;const {error}=await sb.storage.from('delivery-proof').upload(path,jpegBlob(photo),{upsert:true,contentType:'image/jpeg'});if(error)throw error}
    const {error}=await sb.rpc('save_delivery_proof',{p_order:id,p_path:path,p_name:name||null});if(error)throw error;mailEv(id,'completed');alertCust({id},'completed')},
  live(shopId,cb){if(D.ch)sb.removeChannel(D.ch);D.ch=sb.channel('seller-orders-'+shopId).on('postgres_changes',{event:'*',schema:'public',table:'orders',filter:'shop_id=eq.'+shopId},cb).subscribe()},
  async restockSuggestions(q){const {data,error}=await sb.rpc('restock_suggestions',{p_q:q||null});if(error)throw error;return Array.isArray(data)?data:(data||[])},
  async restockOrders(){const {data,error}=await sb.from('orders').select('*,order_items(*)').eq('customer_id',D.user.id).eq('kind','restock').order('created_at',{ascending:false}).limit(50);if(error)throw error;return data||[]},
  async placeRestock(items,ful){const {data,error}=await sb.rpc('place_restock_order',{p_items:items,p_fulfilment:ful||'delivery'});if(error)throw error;return data},
  async regulars(){const {data,error}=await sb.rpc('shop_regulars');if(error)throw error;return Array.isArray(data)?data:(data||[])},
  async messageRegulars(opts){if(!(window.P33&&P33.messageRegulars))throw new Error('Texts are not set up yet');const res=await P33.messageRegulars({message:opts&&opts.message,listing_id:opts&&opts.listing_id,count:(D.G||[]).length,toast:false});if(res&&res.error)throw new Error(res.error);if(res&&res.reason==='not_configured')throw new Error('Texts are not set up yet');return res||{ok:true}}
};
async function catalog(){if(!D.cat)D.cat=await fetch('products.json').then(r=>r.json()).catch(()=>[]);if(!MOCK&&sb&&D.user&&D.cat&&!D.catTrade){try{const t=await sb.rpc('catalog_trade_prices');if(!t.error&&Array.isArray(t.data)){const m=Object.fromEntries(t.data.map(x=>[x.sku,x.trade_price]));D.cat.forEach(p=>{if(m[p.sku]!=null)p.trade_price=m[p.sku]});D.catTrade=true}}catch(_){}}return D.cat}
// ---------- mock seed: Suman Bros ----------
async function seed(){const c=(await catalog()).filter(p=>p.images?.length),step=Math.max(1,Math.floor(c.length/42)),st0=Q.get('status')||'approved';
  M.shops.push({id:'s1',owner_id:'u1',name:'Suman Bros',address:'Crown House, Otterspool Way, Watford',postcode:'WD25 8HL',lat:51.666787,lng:-0.366431,phone:'01923 000000',
    opening_hours:'Mon–Fri 9am–5pm\nSat 10am–2pm\nSun closed',bluepark_customer_email:'orders@sumanbros.example',status:st0,active:st0==='approved',
    delivery_options:{collect:true,delivery:true,delivery_radius_miles:10,delivery_fee:3.99,order_alerts:{sms:true,whatsapp:true,call:false,mobile:'07700 900123'}},logo_url:null,cover_url:null,created_at:'2026-10-20T09:00:00Z',stripe_account_id:Q.get('stripe')?'acct_test':null,stripe_charges_enabled:Q.get('stripe')==='ready'},
   {id:'s2',owner_id:'u2',name:'Village Post Office Store',address:'1 Church Lane, Oadby',postcode:'LE2 5AA',status:'pending',active:false,bluepark_customer_email:'vpo@example.com',phone:'0116 271 0000',created_at:'2026-10-23T10:12:00Z'},
   {id:'s3',owner_id:'u3',name:'High Street Cards & Gifts',address:'40 Market Street, Leicester',postcode:'LE1 6DP',status:'pending',active:false,bluepark_customer_email:'cards@example.com',created_at:'2026-10-24T08:40:00Z'},
   {id:'s4',owner_id:'u4',name:'Corner News & Stationers',address:'12 High Street, Leicester',postcode:'LE1 5YA',status:'approved',active:true,bluepark_customer_email:'orders@cornernews.example',created_at:'2026-10-18T08:40:00Z'},
   {id:'s5',owner_id:'u1',name:'Beaconsfield Post Office',address:'7 The Highway, Beaconsfield',postcode:'HP9 1QJ',lat:51.609,lng:-0.645,phone:'01494 000000',opening_hours:'Mon–Sat 8am–6pm\nSun 9am–1pm',bluepark_customer_email:'orders@beaconsfield.example',status:'approved',active:true,delivery_options:{collect:true,delivery:true,delivery_radius_miles:3,delivery_fee:2.5},created_at:'2026-10-21T09:00:00Z'});
  const stock=[25,18,2,40,0,12,6,30,1,22,15,9,3,50,8,0,14,20,5,11];
  for(let i=0,n=0;i<c.length&&n<42;i+=step,n++){const p=c[i],tp=+p.trade_price||1,rp=Math.max(.49,Math.round(tp*(n%3?1.6:1.85)*20)/20);
    M.L.push({id:'l'+n,shop_id:'s1',sku:p.sku,name:p.name,image:p.images[0],category:p.category,trade_price:tp,retail_price:rp,compare_at_price:n%7===1?Math.round(rp*130)/100:null,
      stock:stock[n%stock.length],active:n%11!==5,source:n%4?'wholesale':'manual',updated_at:new Date(Date.now()-n*36e5*5).toISOString()})}
  const L=M.L,cust=['Sam Patel','Priya Shah','Jo King','Tom Reed','Aisha Khan','Ben Carter','Lucy Moore','Raj Mehta','Emma Wilson','Dan Hughes'];
  const mk=(n,st,f,items,mins,ci,note)=>{const sub=items.reduce((t,[l,q])=>t+L[l].retail_price*q,0),fee=f==='delivery'?3.99:0,t0=Date.now()-mins*60000,steps=STEPS[f],path=DEAD.includes(st)?['placed',st]:steps.slice(0,steps.indexOf(st)+1);
    const dist=f==='delivery'?Math.round((1.1+n*0.15)*10)/10:null,prep=15,travel=dist?Math.max(5,Math.ceil(dist*3)):null;
    M.O.push({id:'o'+n,order_number:'NB-'+(1000+n),collection_pin:f==='collect'?String(3100+n*37).slice(-4):null,shop_id:'s1',customer_name:cust[ci],customer_phone:'07700 900'+(100+n),fulfilment:f,delivery_address:f==='delivery'?(20+n)+' Bushey Mill Lane, Watford':null,delivery_postcode:f==='delivery'?'WD24 7QS':null,
      delivery_lat:dist?51.666787+dist/69:null,delivery_lng:dist?-0.366431:null,shop_lat:dist?51.666787:null,shop_lng:dist?-0.366431:null,distance_miles:dist,prep_minutes:dist?prep:null,travel_minutes:travel,promised_at:dist?new Date(t0+(prep+travel)*60000).toISOString():null,driver:dist?'shop':null,
      note:note||null,status:st,subtotal:sub,delivery_fee:fee,total:sub+fee,payment_method:f==='delivery'?'pay_on_delivery':'pay_on_collection',created_at:new Date(t0).toISOString(),reject_reason:st==='rejected'?'Out of stock, sorry':null,
      order_items:items.map(([l,q],ix)=>({id:'oi'+n+'-'+ix,listing_id:L[l].id,sku:L[l].sku,name:L[l].name,image:L[l].image,unit_price:L[l].retail_price,qty:q})),order_events:path.map((s,i)=>({status:s,at:new Date(t0+i*11*60000).toISOString()}))})};
  const hr=new Date().getHours()*60+new Date().getMinutes(),td=m=>Math.min(m,Math.max(1,hr-5));  // keep "today" orders on today
  mk(12,'placed','collect',[[3,1],[1,2]],td(6),0,'Please gift wrap if possible');mk(11,'placed','delivery',[[7,2],[9,1],[13,1]],td(22),4);mk(10,'accepted','delivery',[[0,3]],td(55),1);
  mk(9,'ready','collect',[[6,1],[10,4]],td(140),2);mk(8,'out_for_delivery','delivery',[[12,2]],60*20,3);mk(7,'completed','collect',[[14,1],[16,2]],60*26,5);
  mk(6,'completed','delivery',[[17,5]],60*30,6);mk(5,'cancelled','collect',[[18,1]],60*50,7);mk(4,'completed','collect',[[19,2],[20,1]],60*72,8);
  mk(3,'completed','delivery',[[21,3],[22,1]],60*98,9);mk(2,'rejected','collect',[[4,2]],60*120,0);mk(1,'completed','collect',[[23,6]],60*140,1);
  if(Q.get('stripe')&&L[0]){const price=+L[0].retail_price,placed=Math.round((price*2+3.99)*100)/100,kept=Math.round((price+3.99)*100)/100;
    M.O.push({id:'ocard',order_number:'NB-1099',shop_id:'s1',customer_name:'Priya Shah',customer_phone:'07700 900222',fulfilment:'delivery',delivery_address:'18 Bushey Mill Lane, Watford',delivery_postcode:'WD24 7QS',delivery_lat:51.68,delivery_lng:-0.366,distance_miles:1.2,status:'accepted',subtotal:price,delivery_fee:3.99,total:kept,total_at_place:placed,payment_method:'card',payment_status:'paid',amount_paid:kept,amount_refunded:0,stripe_payment_intent_id:'pi_test_ocard',created_at:new Date().toISOString(),order_items:[{id:'oi-card',listing_id:L[0].id,sku:L[0].sku,name:L[0].name,image:L[0].image,unit_price:price,qty:1}],order_events:[{status:'placed',at:new Date(Date.now()-20*60000).toISOString()},{status:'accepted',at:new Date().toISOString(),note:'Accepted. One item was out of stock, so the card was captured at the lower total.'}]})}
  const src=M.L.filter(l=>l.shop_id==='s1').slice(0,16);
  src.forEach((l,n)=>{const stock=[0,0,1,2,2,3,8,12,0,1,20,4,0,6,15,2][n];M.L.push({...l,id:'b'+n,shop_id:'s5',stock,source:'wholesale',updated_at:new Date(Date.now()-n*36e5).toISOString()})});
  const BL=M.L.filter(l=>l.shop_id==='s5');
  const addBO=(n,items,mins)=>{const sub=items.reduce((t,[i,q])=>t+BL[i].retail_price*q,0),t0=Date.now()-mins*60000;
    M.O.push({id:'ob'+n,order_number:'NB-'+(2000+n),shop_id:'s5',customer_name:'Local customer',customer_phone:'07700 900200',fulfilment:'collect',status:'completed',subtotal:sub,delivery_fee:0,total:sub,payment_method:'pay_at_shop',created_at:new Date(t0).toISOString(),
      order_items:items.map(([i,q],ix)=>({id:'obi'+n+ix,listing_id:BL[i].id,sku:BL[i].sku,name:BL[i].name,image:BL[i].image,unit_price:BL[i].retail_price,qty:q})),order_events:[{status:'placed',at:new Date(t0).toISOString()},{status:'completed',at:new Date(t0+36e5).toISOString()}]})};
  if(BL.length>=6){addBO(1,[[0,4],[1,3]],60*24*3);addBO(2,[[0,3],[2,5],[3,2]],60*24*8);addBO(3,[[5,6]],60*20)}
  M.reg=new Set(['Sam Patel','Priya Shah','Local customer']);
  const addReg=(n,name,items,mins)=>{const sub=items.reduce((t,[i,q])=>t+L[i].retail_price*q,0),t0=Date.now()-mins*60000;
    M.O.push({id:'or'+n,order_number:'NB-'+(2100+n),shop_id:'s1',customer_name:name,fulfilment:'collect',status:'completed',subtotal:sub,delivery_fee:0,total:sub,payment_method:'pay_at_shop',created_at:new Date(t0).toISOString(),
      order_items:items.map(([i,q],ix)=>({id:'ori'+n+ix,listing_id:L[i].id,sku:L[i].sku,name:L[i].name,image:L[i].image,unit_price:L[i].retail_price,qty:q})),order_events:[{status:'placed',at:new Date(t0).toISOString()},{status:'completed',at:new Date(t0+36e5).toISOString()}]})};
  if(L.length>=8){addReg(1,'Sam Patel',[[0,2],[1,1]],60*24*4);addReg(2,'Sam Patel',[[2,1]],60*24*12);addReg(3,'Priya Shah',[[3,2]],60*24*5);addReg(4,'Priya Shah',[[4,1],[5,2]],60*24*15)}
  M.O.sort((a,b)=>a.created_at<b.created_at?1:-1)}
// ---------- boot ----------
async function load(){const s=await API.session();D.user=s?.user||null;D.shop=null;D.L=[];D.O=[];D.R=null;D.RO=[];D.G=null;D.ui.rb={};D.ui.rm={};
  if(!D.user)return;await catalog();D.shop=await API.myShop();
  if(D.shop){[D.L,D.O]=await Promise.all([API.listings(),API.orders()]);if(!MOCK)API.live(D.shop.id,onLive);if(window.REL&&REL.startClocks)REL.startClocks(()=>onExpired());else startSellerClocks();try{const r=window.REL&&REL.expireDue?await REL.expireDue():null;if(r&&r.expired){D.O=await API.orders()}}catch(_){}}}
async function boot(){try{if(MOCK)await seed();await load()}catch(e){console.warn(e);toast(e.message||'Could not load your shop')}
  if(sb)sb.auth.onAuthStateChange(async ev=>{if(ev==='SIGNED_OUT'||ev==='SIGNED_IN'){try{window.nbSellerUserCheck&&nbSellerUserCheck(ev)}catch(_){}await load().catch(()=>{});render();if(D.shop&&!MOCK)syncStripeStatus()}});
  addEventListener('hashchange',()=>{$('#side')?.classList.remove('open');document.body.classList.remove('sbo');D.ui.drawer=null;if(!AUTH()&&!fromAuth())D.ui.amsg='';render();scrollTo(0,0);if(page()==='overview'&&D.shop&&!MOCK)syncStripeStatus()});
  render();if(D.shop&&!MOCK)syncStripeStatus()}
const DASH=['overview','orders','runs','products','restock','regulars','deals','billing','settings'];
function page(){const h=location.hash.slice(1);if(h==='dash')return 'overview';if(h==='runs'&&!ownDriver())return 'overview';if(h==='restock'&&!canRestock())return 'overview';return DASH.includes(h)?h:''}
const AUTH=()=>{const h=location.hash.slice(1);return h==='login'||h==='signup'?h:''};
const fromAuth=()=>/access_token=|type=signup|type=magiclink/.test(location.hash);
// after login / email confirmation: dashboard if there is a shop, otherwise shop registration
// p29: new seller sign-ups (Become a seller) go to shop registration; signing in without a shop shows a friendly choice, not a redirect
async function isAdmin(){if(MOCK||!sb)return false;try{const {data,error}=await sb.rpc('is_admin');return !error&&data===true}catch(_){return false}}
function landSeller(su){if(D.shop){location.hash='overview';return true}if(D.user){if(su){location.hash='register';return true}return 'onboard'}return false}
function onboard(){const RG=regURL();
  return `<div class="gate"><div class="card" style="max-width:560px"><a class="brand" href="${home()}"><span class="mark">S</span><span>Shop<b>Nip</b></span><small class="fs">for sellers</small></a>
   <style>.onb{list-style:none;padding:0;margin:14px 0;display:grid;gap:8px;text-align:left}.onb li{background:#f4fbf9;border-radius:12px;padding:10px 12px}.onb b{display:block}.onb span{color:#64748b;font-size:13px}</style>
   <h2>Register your shop</h2>
   <p>You’re signed in as ${esc(D.user.email||'')}. This account can shop on ShopNip, and it doesn’t have a shop yet. Registering takes about three minutes. We review every shop before it goes live.</p>
   <ol class="onb"><li><b>1. Your shop</b><span>Name, address, phone and opening hours.</span></li><li><b>2. Collection or delivery</b><span>Click &amp; collect, local delivery, or both. You set the fee.</span></li><li><b>3. Wholesale email</b><span>Products you buy are listed for you after they ship.</span></li><li><b>4. Seller terms</b><span>Tick to agree to the seller terms. Products can only go live once you have.</span></li></ol>
   <div class="btns"><a class="btn coral lg" href="${RG}">Register your shop</a><a class="btn ghost lg" href="/">Back to shopping</a><a class="btn ghost" href="#" data-a="logout">Sign out</a></div></div></div>`}
function authView(mode){const su=mode==='signup',brand=`<a class="brand" href="${home()}"><span class="mark">S</span><span>Shop<b>Nip</b></span><small class="fs">for sellers</small></a>`;
  const shopper='/account'+(su?'?view=signup'+(MOCK?'&'+keep():''):(MOCK?'?'+keep():''));
  return `<div class="gate sauth"><div class="card">${brand}
   <span class="ak">Seller account</span><h2>${su?'Create your seller account':'Seller sign in'}</h2>
   <p>${su?'Put your shop on ShopNip. There is no commission on your orders, and every shop is reviewed before it goes live. The monthly service fee is set out in the seller terms.':'Manage your shop, products and incoming orders. Already shop with us? Use the same email and password.'}</p>
   ${D.ui.amsg?`<div class="amsg ${D.ui.aok?'ok':''}" role="status">${esc(D.ui.amsg)}</div>`:''}
   <form id="authf" data-mode="${mode}" class="af">
    ${su?`<label><span>Your name</span><input name="name" autocomplete="name" required></label>`:''}
    <label><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
    <label><span>Password</span><input name="pw" type="password" minlength="8" autocomplete="${su?'new':'current'}-password" required></label>
    ${su?`<label><span>What products would you like listed in your shop? <small>(optional)</small></span><textarea name="want" rows="3" maxlength="2000" placeholder="e.g. balloons, greeting cards, exercise books, parcel tape"></textarea></label>`:''}
    <button class="btn ${su?'coral':''} lg" type="submit">${su?'Create seller account':'Sign in'}</button>${su?'<p class="agree">By creating an account you agree to the <a href="/terms" target="_blank" rel="noopener">Terms of Use</a>, <a href="/seller-terms" target="_blank" rel="noopener">Seller Terms</a> and <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>.</p>':''}</form>
   <div class="alt">${su?'Already selling on ShopNip? <a href="#login">Seller sign in</a>':'New to ShopNip? <a href="#signup">Create a seller account</a>'}</div>
</div></div>`}
// in-page shop registration (#register): no cross-page hop to index.html
function regView(){const want=(()=>{try{return localStorage.nb_want||''}catch(_){return ''}})(),HP=window.HoursPicker;
  return `<div class="gate sauth"><div class="card" style="max-width:600px"><a class="brand" href="${home()}"><span class="mark">S</span><span>Shop<b>Nip</b></span><small class="fs">for sellers</small></a>
   <span class="ak">Seller account</span><h2>Register your shop</h2><p>Signed in as <b>${esc(D.user.email||'')}</b>. We review every shop before it goes live, usually within a day.</p>
   ${D.ui.amsg?`<div class="amsg ${D.ui.aok?'ok':''}" role="status">${esc(D.ui.amsg)}</div>`:''}
   <form id="regf" class="af">
    <label><span>Shop name</span><input name="name" required maxlength="80" placeholder="e.g. Corner News &amp; Stationers"></label>
    <label><span>Street address</span><input name="address" required autocomplete="street-address"></label>
    <label><span>Postcode</span><input name="postcode" required autocomplete="postal-code" style="text-transform:uppercase"></label>
    <label><span>Phone</span><input name="phone" type="tel" autocomplete="tel"></label>
    <div class="fl"><span>Opening hours</span>${HP?HP.html('r_hours',''):'<input name="opening_hours" placeholder="Mon–Sat 9am–6pm">'}</div>
    <label><span><input type="checkbox" name="collect" checked> Click &amp; collect</span></label>
    <label><span><input type="checkbox" name="delivery" data-reg-del> Local delivery</span></label>
    <div id="reg-del-sched" style="display:none;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;margin:4px 0 6px">
      <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:8px">Local delivery schedule</div>
      <label style="margin-bottom:8px"><span>Take same-day orders until (cut-off time)</span><input name="order_cutoff" type="time" value="14:00"></label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <label><span>Deliver between (from)</span><input name="delivery_start" type="time" value="15:00"></label>
        <label><span>and (to)</span><input name="delivery_end" type="time" value="19:00"></label>
      </div>
      <small style="display:block;margin-top:6px;color:#64748b;font-size:12px">Orders placed after the cut-off time go into your next delivery window. You can edit these anytime in Shop settings.</small>
    </div>
    <label><span>Trade account email (the email you order wholesale with)</span><input name="trade" type="email"><small class="mut">Optional. Only if you buy wholesale from Suman Bros.</small></label>
    <label><span>What products would you like listed in your shop? <small>(optional)</small></span><textarea name="want" rows="3" maxlength="2000" placeholder="e.g. balloons, greeting cards, exercise books, parcel tape">${esc(want)}</textarea></label>
    <label class="lp-agree"><input type="checkbox" name="terms" required> <span>I agree to the <a href="/seller-terms#agree" target="_blank" rel="noopener">ShopNip seller terms</a></span></label>
    <button class="btn coral lg" type="submit">Submit for approval</button></form>
   <div class="alt">Wrong account? <a href="#" data-a="relogin">Sign out and use another seller account</a></div></div></div>`}
function render(){if(window.NBWizard&&NBWizard.takeover())return;if(fromAuth()&&D.user){const su=/type=signup/.test(location.hash);history.replaceState(null,'',location.pathname+location.search);const land=landSeller(su);if(land==='onboard'){document.body.className='auth';document.title='Register your shop · ShopNip for sellers';$('#app').innerHTML=onboard();return}if(land)return}
  if(location.hash==='#register'){if(!D.user){location.hash='signup';return}if(D.shop){location.hash='overview';return}document.body.className='auth';document.title='Register your shop · ShopNip for sellers';$('#app').innerHTML=regView();return}
  const am=AUTH();if(am){if(D.user&&!D.ui.busy){const land=landSeller(am==='signup');if(land==='onboard'){document.body.className='auth';document.title='Register your shop · ShopNip for sellers';$('#app').innerHTML=onboard();return}if(land)return}document.body.className='auth';document.title=(am==='signup'?'Seller sign up':'Seller sign in')+' · ShopNip for sellers';$('#app').innerHTML=authView(am);return}
  const p=page();if(!p){document.body.className='land';document.title='Sell on ShopNip · Put your shop online';$('#app').innerHTML=landing();return}
  document.body.className='dash';TITLE.products=isFood()?'Menu':'Products & stock';$('#app').innerHTML=dash(p);document.title=(TITLE[p]||'Dashboard')+' · ShopNip Seller';if(p==='restock')ensureRestock();if(p==='regulars')ensureRegulars()}
// =================== LANDING ===================
const BEN=[['sync','Listed from your wholesale orders','Suman Bros trade customers: products you buy from Suman Bros can appear in your shop after they ship, with photos and descriptions.'],
 ['camoff','Snap it, list it','Catalogue products come with photos. For anything else, take a photo, the title fills in for you, then add your price.'],
 ['pin','Found by local customers','Shoppers nearby see your shop first, sorted by distance from their postcode. Your high street, online.'],
 ['bag','Click & collect or delivery','Offer collection, local delivery within the radius you choose, or both. You set the delivery fee.'],
 ['bell','Instant order alerts','New orders ping your dashboard with a sound. Accept, mark ready and complete in one tap.'],
 ['pound','Keep every penny','£'+(+(window.APP_CONFIG||{}).SUBSCRIPTION_PRICE||10)+' a month and 0% commission. Every order is yours to keep in full.']];
const HOW=[['Create your account','Sign up in under a minute with your email on the seller sign-up page.'],['Register your shop','Add your address, opening hours, delivery options and the email you order wholesale with.'],
 ['We approve and list you','We check every shop, usually within a working day. Your wholesale products appear automatically.'],['Set prices, take orders','Fine-tune prices and stock in your seller dashboard, then start receiving local orders.']];
const FAQ=[['How much does it cost?','£'+(+(window.APP_CONFIG||{}).SUBSCRIPTION_PRICE||10)+' a month, with 0% commission on your orders, no setup fee and no charge per product. Cancel any time.'],
 ['How do my products get on ShopNip?','If you are a Suman Bros trade customer, products you order with that account can be added to your shop after they ship, with photos and descriptions. Any shop can also add products by hand or from a photo.'],
 ['Do I need to take photos?','Not for catalogue products: they already have photos and descriptions. To sell something of your own, take a photo with your phone. ShopNip fills in the title, and you add the price and stock.'],
 ['Can I sell alcohol or tobacco?','Yes, if you hold the right licence. Confirm your premises licence in Settings, and mark age-restricted products as 18+. Customers confirm they are 18 or over at checkout, and you check ID using Challenge 25 before handing over.'],
 ['How do customers pay?','Customers pay you directly on collection or delivery, so the money goes straight to you.'],
 ['Do I have to offer delivery?','No. Offer click & collect only, local delivery only, or both. If you deliver, you choose the radius in miles and the fee.'],
 ['How quickly should I respond to orders?','Your dashboard alerts you as soon as an order arrives. We recommend accepting or rejecting within 30 minutes during opening hours.'],
 ['Can I leave at any time?','Yes. There is no long contract. Switch products off, or ask us to close your shop, whenever you like.'],
 ['Who runs ShopNip?','ShopNip is a product of Suman Bros (Wholesale) Limited, a Watford wholesaler, built to help independent shops sell online without the cost of their own website.']];
function landing(){const signed=!!D.user,has=!!D.shop,cat=(D.cat||[]).filter(p=>p.images?.length),sample=[cat[120],cat[640],cat[1180],cat[1730]].filter(Boolean);
  const SU='#signup',LI='#login',RG=regURL();
  const primary=has?`<a class="btn coral lg" href="#dash">Open seller dashboard ${svg('arrow')}</a>`:signed?`<a class="btn coral lg" href="${RG}">Register your shop ${svg('arrow')}</a>`:`<a class="btn coral lg" href="${SU}">Start selling ${svg('arrow')}</a>`;
  const second=signed?'':`<a class="btn line lg" href="${SU}">Create a seller account</a>`;
  const card=signed?`<div class="hcard"><span class="ak">Seller account</span><h2>Welcome back</h2><p>Signed in as <b>${esc(D.user.email||'')}</b></p><a class="btn coral lg full" href="${has?'#dash':RG}">${has?'Go to your dashboard':'Register your shop'} ${svg('arrow')}</a>${has?'<div class="alt">Another shop? <a href="#" data-a="relogin">Sign in with a different account</a></div>':'<div class="alt">Already registered? <a class="btn line lg full" href="#" data-a="relogin">Seller sign in</a></div>'}</div>`
   :`<div class="hcard"><span class="ak">Seller account</span><h2>Seller sign in</h2><p>Manage your shop, products and orders.</p>
   ${D.ui.amsg?`<div class="amsg ${D.ui.aok?'ok':''}" role="status">${esc(D.ui.amsg)}</div>`:''}
   <form id="heroauth" data-authf data-mode="login" class="af"><label><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
    <label><span>Password</span><input name="pw" type="password" minlength="8" autocomplete="current-password" required></label>
    <button class="btn lg full" type="submit">Sign in</button></form>
   <div class="alt">New to ShopNip? <a href="${SU}">Create a seller account</a></div></div>`;
  return `<header class="lnav"><div class="wrap"><a class="brand" href="${home()}" aria-label="ShopNip for sellers"><span class="mark">S</span><span>Shop<b>Nip</b></span><small>Sellers</small></a>
   <nav aria-label="Seller page"><a href="#benefits" data-jump="benefits">Benefits</a><a href="#how" data-jump="how">How it works</a><a href="#fees" data-jump="fees">Pricing</a><a href="#faq" data-jump="faq">FAQ</a></nav><span class="sp"></span>
   ${has?`<a class="btn white sm" href="#dash">Seller dashboard</a>`:signed?`<a class="btn line sm" href="#" data-a="relogin">Seller sign in</a> <a class="btn white sm" href="${RG}">Register shop</a>`:`<a class="btn white sm" href="${LI}">Seller sign in</a>`}</div></header>
  <section class="lhero"><div class="wrap"><div><span class="eyebrow"><i></i>For local shop owners · No commission</span>
    <h1>Your shop, online in minutes. <em>£${+(CFG.SUBSCRIPTION_PRICE||10)}/month, 0% commission.</em></h1>
    <p class="lead">ShopNip puts independent shops in front of local customers. Set your prices and start taking click &amp; collect and delivery orders. Suman Bros trade customers can have products they already buy listed with photos.</p>
    <div class="ctas">${primary}${second}</div>
    <div class="proof"><span>${svg('check')}No commission on orders</span><span>${svg('check')}No setup fee</span><span>${svg('check')}Cancel any time</span></div></div>
   ${card}</div></section>
  <section class="lsec alt" id="benefits"><div class="wrap"><span class="kick">Why sell on ShopNip</span><h2>Everything a local shop needs to sell online</h2><p class="sub">No website to build, no catalogue to type up, no photos to take. ShopNip does the heavy lifting so you can serve customers.</p>
   <div class="ben">${BEN.map(([i,t,p])=>`<div><span class="ic">${svg(i)}</span><h3>${t}</h3><p>${p}</p></div>`).join('')}</div></div></section>
  <section class="lsec" id="how"><div class="wrap"><span class="kick">How it works</span><h2>Live in four simple steps</h2><p class="sub">Most shops are set up in about ten minutes, then approved within a working day.</p>
   <div class="steps">${HOW.map(([t,p])=>`<div><h3>${t}</h3><p>${p}</p></div>`).join('')}</div></div></section>
  <section class="lsec alt" id="fees"><div class="wrap"><span class="kick">Pricing</span><h2>£${+(CFG.SUBSCRIPTION_PRICE||10)} a month. 0% commission.</h2><p class="sub">Every order is yours to keep in full.</p>
   <div class="fees"><div class="plan hot"><h3>ShopNip for shops</h3><small>£${+(CFG.SUBSCRIPTION_PRICE||10)}/month · 0% commission · No setup fee · Cancel any time</small>
     <ul><li>${svg('check')}Your own shop page, found by local customers</li><li>${svg('check')}Suman Bros trade customers: usual products listed for you</li><li>${svg('check')}Add your own products from a photo</li><li>${svg('check')}Click &amp; collect and local delivery</li><li>${svg('check')}Order alerts by sound, text and phone call</li><li>${svg('check')}Unlimited products</li></ul></div></div>
   <p class="fnote">The £${+(CFG.SUBSCRIPTION_PRICE||10)} monthly service fee is set out in the <a href="/seller-terms" target="_blank" rel="noopener">ShopNip seller terms</a>.</p></div></section>
  <section class="lsec" id="faq"><div class="wrap"><span class="kick">FAQs</span><h2>Questions from shop owners</h2><p class="sub">Can’t find your answer? Email <a href="mailto:${esc(MAIL)}">${esc(MAIL)}</a>.</p>
   <div class="faq">${FAQ.map(([q,a],i)=>`<details ${i?'':'open'}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>
  <section class="lsec" style="padding-top:0"><div class="wrap"><div class="lcta"><div><h2>Ready to bring your shop online?</h2><p>There is no commission on your orders. It takes about ten minutes.</p></div>
   <div class="ctas">${has?`<a class="btn white lg" href="#dash">Open seller dashboard</a>`:signed?`<a class="btn white lg" href="${RG}">Register your shop</a>`:`<a class="btn coral lg" href="${SU}">Sign up</a><a class="btn line lg" href="${LI}">Sign in</a>`}</div></div></div></section>
  ${window.NBFooter?NBFooter({seller:1}):''}
  <div class="stick">${has?`<a class="btn coral" href="#dash">Seller dashboard</a>`:signed?`<a class="btn coral" href="${RG}">Register your shop</a>`:`<a class="btn ghost" href="${LI}">Sign in</a><a class="btn coral" href="${SU}">Start selling</a>`}</div>`}
// =================== DASHBOARD ===================
const TITLE={overview:'Overview',orders:'Orders',runs:'Today’s deliveries',products:'Products & stock',restock:'Restock from Suman Bros',regulars:'Regulars',deals:'Deals',settings:'Shop settings',billing:'Billing & Invoices (ShopNip)'};
const navItems=()=>{const n=[['overview','grid'],['orders','orders']];if(ownDriver())n.push(['runs','pin']);n.push(['products','box']);if(canRestock())n.push(['restock','sync']);n.push(['regulars','users'],['deals','tag'],['billing','pound'],['settings','cog']);return n};
const newCount=()=>D.O.filter(o=>o.status==='placed').length;
function gate(){const brand=`<a class="brand" href="${home()}"><span class="mark">S</span><span>Shop<b>Nip</b></span></a>`;
  if(!D.user)return `<div class="gate"><div class="card">${brand}<h2>Seller sign in</h2><p>Sign in with your shop owner account to manage orders, products and your shop.</p>
   <div class="btns"><a class="btn lg" href="#login">Sign in</a><a class="btn ghost lg" href="#signup">Create a seller account</a><a href="seller.html${MOCK?'?'+keep():''}" style="font-size:13px;color:var(--mut);margin-top:6px">Learn about selling on ShopNip</a></div></div></div>`;
  return onboard()}
function dash(p){
  if(!D.user)return gate();
  if(!D.shop)return onboard();
  const s=D.shop,n=newCount(),link=(k,ic)=>`<a href="#${k}" class="${p===k?'on':''}">${svg(ic)}${TITLE[k]}${k==='orders'&&n?`<span class="cnt">${n}</span>`:''}</a>`;
  const side=`<aside class="side" id="side"><div class="sb-h">${s?`<div class="shopcard sb-brand" style="margin:0;padding:0;background:none;border:0"><span class="lg">${s.logo_url?`<img src="${esc(s.logo_url)}" alt="">`:esc((s.name||'S')[0])}</span><div style="min-width:0"><b style="font-size:17px">${esc(s.name)}</b><small style="opacity:.65;font-size:11px;letter-spacing:.04em">ShopNip</small>${(()=>{const d=s.delivery_options||{},cl=d.closed_perm?'Permanently closed':(d.paused||d.busy)?'Temporarily closed':'';return `<small><i class="${esc(s.status)}"${cl?' style="background:#fbbf24"':''}></i>${esc(cl||statusLabel(s.status))}</small>`})()}</div></div>`:`<a class="brand" href="${home()}" style="color:#fff"><span class="mark">S</span><span>Shop<b>Nip</b></span><small>Seller</small></a>`}</div>
   <nav aria-label="Dashboard">${s?`<div class="grp">Shop</div>${navItems().map(([k,i])=>link(k,i)).join('')}`:''}</nav>
   <div class="sb-f">${s&&s.status==='approved'?`<a href="/index.html${MOCK?'?'+keep():''}#shop=${esc(s.id)}" target="_blank" rel="noopener">${svg('ext')}View my shop</a>`:''}<a href="#" data-a="logout">${svg('out')}Sign out</a><small>ShopNip, a Suman Bros product, built by NuvonHub</small></div></aside>`;
  const tb=`<header class="tb"><div class="in"><button class="ib menu-b" data-a="menu" aria-label="Menu">${svg('menu')}</button><h1>${TITLE[p]}</h1>
   ${s?`<a class="ib" href="#orders" aria-label="${n} new orders">${svg('bell')}${n?'<span class="dot"></span>':''}</a>`:''}<span class="av">${esc((D.user.email||'?')[0].toUpperCase())}</span><div class="who"><b>${esc(s?.name||'')}</b><small>${esc(D.user.email)}</small></div></div></header>`;
  const phone=ownDriver()?[['overview','grid','Overview'],['runs','pin','Deliveries'],['orders','orders','Orders'],['products','box','Products']]:[['overview','grid','Overview'],['orders','orders','Orders'],['products','box','Products'],['settings','cog','Settings']];
  const bn=s?`<nav class="bnav" aria-label="Dashboard sections">${phone.map(([k,i,l])=>`<a href="#${k}" class="${p===k?'on':''}">${svg(i)}${l}${k==='orders'&&n?`<span class="cnt">${n}</span>`:''}${k==='runs'&&D.O.filter(o=>o.fulfilment==='delivery'&&['accepted','picking','out_for_delivery'].includes(o.status)).length?`<span class="cnt">${D.O.filter(o=>o.fulfilment==='delivery'&&['accepted','picking','out_for_delivery'].includes(o.status)).length}</span>`:''}</a>`).join('')}<a href="#" data-a="menu" class="${['deals','settings','payouts','restock','regulars'].includes(p)?'on':''}">${svg('dots')}More</a></nav>`:'';
  return `<div class="dl">${side}<div class="side-bg" data-a="menu-close"></div><div class="main">${tb}<div class="pg">${statusBanner(p)}${(PAGES[p]||PAGES.overview)()}</div><footer class="dfoot">ShopNip, a Suman Bros product, built by NuvonHub</footer></div>${bn}${drawer()}${catModal()}</div>`}
function statusBanner(p){const s=D.shop;if(!s)return '';
  if(s.status==='pending')return `<div class="bnr">${svg('clock')}<div><b>Your shop is awaiting approval</b>We review new shops within a working day. You can set prices and stock now; customers will see your shop once it’s approved.</div></div>`;
  if(s.status==='rejected'||s.status==='suspended')return `<div class="bnr bad">${svg('alert')}<div><b>Your shop is ${statusLabel(s.status).toLowerCase()}</b>Customers can’t see your shop. Contact <a href="mailto:${esc(MAIL)}">${esc(MAIL)}</a>.</div></div>`;return ''}
function getPaidCard(){const s=D.shop;if(!s||!(window.NBPay&&NBPay.ON))return '';
  const ready=!!s.stripe_charges_enabled,pending=!!s.stripe_account_id&&!ready;
  const label=ready?'READY':pending?'Pending':'Not connected';
  const btn=ready?'Update Stripe details':pending?'Finish Stripe setup':'Connect Stripe';
  const copy=ready?'Customers can pay by card. The money is taken when you accept, and only for the final total.':pending?'Stripe still needs a few details. Finish setup, then we will refresh your status from Stripe.':'Connect Stripe so customers can pay by card. Pay at the shop stays available either way.';
  return `<div class="card" id="getpaid" style="margin:0 0 16px"><div class="chd"><h3>Get paid by card</h3><span class="chip ${ready?'ok':pending?'low':''}">${label}</span></div><div class="cb"><p class="mut" style="margin:0 0 10px">${copy}</p>${D.ui.stripeErr?`<div class="alert" role="alert" style="margin:0 0 10px">${esc(D.ui.stripeErr)}</div>`:''}<button class="btn" data-a="stripe" ${D.ui.stripeBusy?'disabled':''}>${D.ui.stripeBusy?'Opening Stripe…':btn}</button></div></div>`}
async function syncStripeStatus(){if(MOCK||!D.shop||!window.NBPay||!NBPay.ON||!NBPay.refreshConnect)return;
  try{const st=await NBPay.refreshConnect();if(!st)return;
    if('stripe_account_id' in st)D.shop.stripe_account_id=st.stripe_account_id;
    if('stripe_charges_enabled' in st)D.shop.stripe_charges_enabled=!!st.stripe_charges_enabled;
    D.ui.stripeErr='';rerender()}catch(er){D.ui.stripeErr=er.message||'Could not refresh Stripe status';rerender()}}
const PAGES={};
PAGES.overview=()=>{const O=D.O,L=D.L,t0=new Date();t0.setHours(0,0,0,0);const wk=new Date(t0);wk.setDate(wk.getDate()-((wk.getDay()+6)%7));
  const ok=o=>!DEAD.includes(o.status),today=O.filter(o=>Date.parse(o.created_at)>=+t0),rev=O.filter(o=>ok(o)&&Date.parse(o.created_at)>=+wk).reduce((a,o)=>a+ +o.total,0);
  const live=L.filter(l=>l.active&&+l.retail_price>0).length,low=L.filter(l=>l.active&&l.stock<=LOW),pend=O.filter(o=>o.status==='placed').length,prog=O.filter(o=>['accepted','picking','ready','out_for_delivery'].includes(o.status)).length,runs=O.filter(o=>o.fulfilment==='delivery'&&['accepted','picking','out_for_delivery'].includes(o.status)).length;
  const days=[...Array(7)].map((_,i)=>{const d=new Date(t0);d.setDate(d.getDate()-6+i);const e=+d+864e5;return{d,v:O.filter(o=>ok(o)&&Date.parse(o.created_at)>=+d&&Date.parse(o.created_at)<e).reduce((a,o)=>a+ +o.total,0)}}),mx=Math.max(1,...days.map(x=>x.v));
  const kpi=(c,ic,l,v,s,h,pf)=>`<a class="kpi ${c}" href="#${h}" ${pf?`data-pf="${pf}"`:''}><div class="kh">${l}<span class="ic">${svg(ic)}</span></div><b>${v}</b><small>${s}</small></a>`;
  const hi=new Date().getHours();
  return `<div class="ph"><div><h2>Good ${hi<12?'morning':hi<18?'afternoon':'evening'}</h2><p>Here’s what’s happening at ${esc(D.shop.name)} today.</p></div><div class="acts">${canRestock()?`<a class="btn sm" href="#restock">${svg('sync')}Restock from Suman Bros</a>`:''}<a class="btn ghost sm" href="#products">${svg('box')}Manage stock</a><a class="btn sm" href="#orders">${svg('orders')}View orders</a></div></div>
  <div class="kpis kpis-p1">${kpi('p','pound','Today’s sales',gbp(today.filter(ok).reduce((a,o)=>a+ +o.total,0)),today.filter(ok).length+' order'+(today.filter(ok).length===1?'':'s')+' today','orders')}
   ${kpi('c','orders','Orders to pack',O.filter(o=>OPEN.includes(o.status)).length,pend+' new · '+prog+' in progress','orders')}
   ${kpi(D.shop.stripe_charges_enabled?'':'w','tag','Card payouts',D.shop.stripe_charges_enabled?'Ready':'Setup needed',D.shop.stripe_charges_enabled?'Stripe payouts active':((D.shop.delivery_options||{}).delivery?'Setup needed (required for delivery orders)':'Connect Stripe to take cards'),'overview')}</div>
  <div class="kpis">${kpi('','orders','Orders today',today.length,today.length?gbp(today.reduce((a,o)=>a+ +o.total,0))+' order value':'No orders yet today','orders')}
   ${kpi('c','bell','Pending orders',pend,pend?'Waiting for you to accept':'All caught up','orders')}
   ${kpi('p','pound','Revenue this week',gbp0(rev),'Since Monday, excl. cancelled','orders')}
   ${kpi('','box','Live products',live.toLocaleString(),`${L.length.toLocaleString()} in your catalogue`,'products')}
   ${isFood()?'':kpi('w big','alert','Low stock',low.length,`Live items with ${LOW} or fewer`,'products','low')}</div>
  <div class="cards two"><div class="card"><div class="chd"><h3>Recent orders</h3><a href="#orders">View all</a></div>${O.length?`<table class="tbl resp"><thead><tr><th>Order</th><th>Customer</th><th>Type</th><th>Status</th><th class="num">Total</th></tr></thead><tbody>
    ${O.slice(0,6).map(o=>`<tr class="click ${o.status==='placed'?'isnew':''}" data-o="${esc(o.id)}"><td><b>${esc(o.order_number)}</b><div class="mut">${ago(o.created_at)}</div>${sellerClock(o)}</td><td data-l="Customer">${esc(o.customer_name)}</td><td class="mut" data-l="Type">${o.fulfilment==='delivery'?'Delivery':'Collect'}</td><td>${chip(o.status)}</td><td class="num"><b>${gbp(o.total)}</b></td></tr>`).join('')}</tbody></table>`:`<div class="empty">${svg('orders')}<b>No orders yet</b>When customers order, they’ll appear here with an alert.</div>`}</div>
   <div class="cards"><div class="card"><div class="chd"><h3>Sales, last 7 days</h3><span class="mut" style="font-size:13px;font-weight:700">${gbp(days.reduce((a,x)=>a+x.v,0))}</span></div><div class="cb"><div class="chart">${days.map((x,i)=>`<div class="${i===6?'today':''}" title="${gbp(x.v)}"><em>${x.v?gbp0(x.v):''}</em><i style="height:${Math.max(3,x.v/mx*100)}%"></i><small>${x.d.toLocaleDateString('en-GB',{weekday:'short'})}</small></div>`).join('')}</div></div></div>
    <div class="card"><div class="chd"><h3>Needs attention</h3></div><div class="cb" style="display:grid;gap:10px">
     ${pend?`<a class="tg" href="#orders" style="text-decoration:none"><span><b>${pend} new order${pend>1?'s':''}</b><small>Accept or reject so customers aren’t kept waiting</small></span>${svg('arrow')}</a>`:''}
     ${ownDriver()&&runs?`<a class="tg" href="#runs" style="text-decoration:none"><span><b>${runs} delivery${runs>1?'s':''} to run</b><small>Address, distance and the customer’s phone</small></span>${svg('arrow')}</a>`:''}
     ${prog?`<a class="tg" href="#orders" style="text-decoration:none"><span><b>${prog} in progress</b><small>Mark ready, out for delivery or complete</small></span>${svg('arrow')}</a>`:''}
     ${low.length&&!isFood()?`<a class="tg" href="#${canRestock()?'restock':'products'}" ${canRestock()?'':`data-pf="low"`} style="text-decoration:none"><span><b>${low.length} product${low.length>1?'s':''} low on stock</b><small>${esc(low.slice(0,2).map(l=>l.name.split(/[–,]/)[0].trim()).join(', '))}${low.length>2?'…':''}${canRestock()?' · Restock from Suman Bros':''}</small></span>${svg('arrow')}</a>`:''}
     ${!pend&&!prog&&!(low.length&&!isFood())?`<div class="empty" style="padding:16px">${svg('check')}<b>All clear</b>Nothing needs your attention.</div>`:''}</div></div></div></div>
  <div class="ov-setup">${availCompact()}${getPaidCard()}</div>`};
function availCompact(){const s=D.shop;if(!s)return '';const a=shopAvail();
  const opts=[['open','Open'],['temp','Temporarily closed'],['perm','Permanently closed']];
  const chip=a==='open'?'<span class="chip ok">OPEN</span>':a==='temp'?'<span class="chip low">TEMPORARILY CLOSED</span>':'<span class="chip">PERMANENTLY CLOSED</span>';
  const note={open:'Customers can order during your opening hours. Outside them your shop shows as closed automatically.',temp:'Shoppers see “Temporarily closed” and can’t order until you reopen.',perm:'Shoppers see “Permanently closed” and can’t order. Switch back to Open any time.'}[a];
  return `<div class="card" id="shopavail"><div class="chd"><h3>Shop availability</h3>${chip}</div><div class="cb"><div class="ov-seg" role="group" aria-label="Shop availability">${opts.map(([k,l])=>`<button type="button" class="${a===k?'on '+k:''}" data-avail="${k}" aria-pressed="${a===k}" ${D.ui.availBusy?'disabled':''}>${l}</button>`).join('')}</div><p class="mut ov-note">${note}</p></div></div>`}
const FIL={open:['Open',o=>OPEN.includes(o.status)],new:['New',o=>o.status==='placed'],done:['Completed',o=>o.status==='completed'],cancelled:['Cancelled',o=>DEAD.includes(o.status)],all:['All',()=>true]};
const nItems=o=>o.order_items.reduce((a,i)=>a+i.qty,0);
function itemLine(i){if(window.REL&&REL.paintOrderItem){const p=REL.paintOrderItem(i);return `<div class="oi">${i.image?`<img class="pimg" src="${esc(i.image)}" alt="" data-fb>`:''}<span>${p.label}</span><b>${gbp(p.amount)}</b></div>`}
  const gone=i.unavailable||(i.in_stock===false&&!i.swap_accepted);return `<div class="oi"><img class="pimg" src="${esc(i.image||'icon-192.png')}" alt="" data-fb><span>${i.qty} × ${gone?`<s>${esc(i.name)}</s>`:esc(i.name)}${i.in_stock===false?' <small class="mut">· out of stock'+(i.unavailable?' , refunded':'')+'</small>':''}${i.swap_name?`<br><small class="mut">Swap: ${esc(i.swap_name)} ${gbp(i.swap_price)}${i.swap_accepted?' ✓':''}</small>`:''}</span><b>${gbp((window.REL&&REL.lineAmount)?REL.lineAmount(i):(gone?0:i.unit_price*i.qty))}</b></div>`}

const actBtns=(o,cls='sm')=>nexts(o).map(([s,l])=>`<button class="btn ${cls} ${s==='rejected'?'ghost danger':''}" data-st="${s}" data-id="${esc(o.id)}">${l}</button>`).join('')+(['accepted','picking','ready','out_for_delivery'].includes(o.status)?`<button class="btn ghost ${cls} danger" data-st="cancelled" data-id="${esc(o.id)}">Cancel</button>`:'');
PAGES.orders=()=>{const u=D.ui,q=u.oq.toLowerCase(),L=D.O.filter(FIL[u.of][1]).filter(o=>!q||(o.order_number+' '+o.customer_name+' '+(o.customer_phone||'')).toLowerCase().includes(q));
  if(u.counter){const openO=D.O.filter(o=>OPEN.includes(o.status)).sort((a,b)=>(a.status==='placed'?0:1)-(b.status==='placed'?0:1)||(Date.parse(a.created_at)-Date.parse(b.created_at)));
    return `<div class="ct-wrap"><div class="ct-bar"><div><b style="font-size:20px">${esc(D.shop?.name||'ShopNip')} · Counter</b><span class="live" style="margin-left:12px"><i></i>Live</span></div><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span id="ctClock" class="ct-clk">${new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</span><button type="button" class="btn ghost sm" data-snsound>${soundOn()?'🔔 Sound: On':'🔕 Muted'}</button><button type="button" class="btn sm" data-a="counter-off">Exit counter mode</button></div></div>
    ${openO.length?`<div class="ct-grid">${openO.map(o=>`<div class="ct-card ${o.status==='placed'?'isnew':''}"><div class="ct-h"><div><b>${esc(o.order_number)}</b> <span class="chip ${o.status==='placed'?'low':'ok'}">${esc(LBL[o.status]||o.status)}</span></div><b>${gbp(o.total)}</b></div><div class="ct-m">${esc(o.customer_name)} · ${esc(o.customer_phone||'')} · <b>${o.fulfilment==='delivery'?'Delivery':'Click &amp; collect'}</b></div>${sellerClock(o)}<div class="ct-items">${(o.order_items||[]).map(i=>`<div>${i.qty} × ${esc(i.name)}</div>`).join('')}</div><div class="ct-acts">${actBtns(o,'lg')}</div></div>`).join('')}</div>`:'<div class="empty" style="padding:60px 20px;font-size:18px"><b>All clear — waiting for orders</b><br><span class="mut">New orders appear here automatically with a loud chime.</span></div>'}</div>`}
  return `<div class="ph"><div><h2>Orders</h2><p>${D.O.length} orders · customers pay by card or at the shop</p></div><div class="acts"><span class="live"><i></i>${MOCK?'Live updates (preview)':'Live: new orders appear automatically'}</span><button class="btn sm" data-a="counter-on">Counter mode</button>
   ${'Notification' in window&&Notification.permission==='default'?`<button class="btn ghost sm" data-a="notif">${svg('bell')}Enable alerts</button>`:''}${MOCK?`<button class="btn ghost sm" data-a="sim">${svg('plus')}Simulate order</button>`:''}</div></div>
  ${verifyBox()}
  <div class="tools"><div class="seg">${Object.entries(FIL).map(([k,[l,f]])=>`<button data-of="${k}" class="${u.of===k?'on':''}">${l}<em>${D.O.filter(f).length}</em></button>`).join('')}</div>
   <label class="srch">${svg('search')}<input id="oq" placeholder="Search order number, customer or phone" value="${esc(u.oq)}"></label></div>
  <div class="card">${L.length?`<table class="tbl resp ordtbl"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Fulfilment</th><th>Status</th><th class="num">Total</th><th>Actions</th></tr></thead><tbody>
   ${L.map(o=>`<tr class="click ${o.status==='placed'?'isnew':''} ${D.ui.newIds.has(o.id)?'flash':''}" data-o="${esc(o.id)}"><td><b>${esc(o.order_number)}</b>${o.kind==='restock'?' <span class="chip">Restock</span>':''}<div class="mut">${when(o.created_at)}</div></td>
    <td data-l="Customer"><b style="font-weight:600">${esc(o.customer_name)}</b><div class="mut">${esc(o.customer_phone||'')}</div></td>
    <td data-l="Items" class="mut">${nItems(o)} item${nItems(o)===1?'':'s'}</td><td data-l="Fulfilment" class="mut">${o.fulfilment==='delivery'?'Delivery':'Click & collect'}</td>
    <td data-l="Status">${chip(o.status)}${sellerClock(o)}${o.status==='rejected'&&o.reject_reason?`<div class="mut">Reason: ${esc(o.reject_reason)}</div>`:''}${o.cancel_reason&&window.CancelBox?`<div class="mut">${esc(CancelBox.label(o.cancel_reason))}${o.cancelled_role?' · '+(o.cancelled_role==='seller'?'shop':'customer'):''}</div>`:''}</td><td class="num" data-l="Total"><b>${gbp(o.total)}</b></td><td class="full"><div class="racts">${actBtns(o)||'<span class="mut">–</span>'}</div></td></tr>`).join('')}</tbody></table>`
   :`<div class="empty">${svg('orders')}<b>No ${FIL[u.of][0].toLowerCase()} orders</b>${u.oq?'Try a different search.':'New orders appear here instantly.'}</div>`}</div>`};
/* click & collect verification: customer quotes "SB-004 · PIN 4821" (older orders: "NB-1004"); the number alone also works */
const normQ=s=>(s||'').toUpperCase().replace(/\s+/g,'');
function numMatch(o,ref){if(!ref)return false;const on=normQ(o.order_number);if(on.replace(/-/g,'')===ref.replace(/-/g,''))return true;
  const tail=on.split('-').pop();return /^\d+$/.test(ref)&&/^\d+$/.test(tail)&&+tail===+ref}
function vMatch(q){q=normQ(q);if(!q)return [];const ref=q.replace(/PIN.*$/,'').replace(/[^A-Z0-9-]/g,'');const pin=(q.match(/PIN(\d{4})/)||[])[1];
  return D.O.filter(o=>o.fulfilment==='collect'&&!DEAD.includes(o.status)&&o.status!=='completed'&&(pin?o.collection_pin===pin&&(!ref||numMatch(o,ref)):(o.collection_pin&&o.collection_pin===q)||numMatch(o,ref)))}
function verifyBox(){const u=D.ui,m=u.vq?vMatch(u.vq):null;
  return `<div class="card vbox" style="margin-bottom:14px"><div class="cb"><h3 style="margin:0 0 4px">${svg('check')} Verify collection</h3><p class="mut" style="margin:0 0 10px">Ask the customer for their order number or 4-digit PIN.</p>
   <form data-a="vform" style="display:flex;gap:8px;flex-wrap:wrap"><input id="vq" placeholder="e.g. SB-004 or 4821" value="${esc(u.vq||'')}" autocomplete="off" inputmode="text" style="flex:1;min-width:180px;padding:10px 12px;border:1px solid #d5dbd9;border-radius:10px;font:inherit;font-size:16px;letter-spacing:.04em"><button class="btn">Find order</button>${u.vq?'<button type="button" class="btn ghost" data-a="vclear">Clear</button>':''}</form>
   ${m?(m.length?m.map(o=>`<div class="vres" style="margin-top:12px;padding:12px;border:2px solid #1f6f66;border-radius:12px;background:#effaf7">
     <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b style="font-size:18px">${esc(o.order_number)} · PIN ${esc(o.collection_pin||'—')}</b>${chip(o.status)}</div>
     <div class="mut">${esc(o.customer_name)} · ${esc(o.customer_phone||'')} · ${gbp(o.total)} to pay on collection</div>
     <ul style="margin:8px 0;padding-left:18px">${o.order_items.map(i=>`<li>${i.qty} × ${esc(i.name)}</li>`).join('')}</ul>
     ${o.status==='placed'?'<p class="mut">Accept this order first, then hand it over.</p>':`<button class="btn" data-collect="${esc(o.id)}">${svg('check')}Mark collected · complete</button>`}</div>`).join('')
     :`<p style="margin:12px 0 0;color:#e11d48">No open click &amp; collect order matches “${esc(u.vq)}”. Check the number or PIN with the customer.</p>`):''}</div></div>`}
async function collect(id){const o=D.O.find(x=>x.id===id);if(!o)return;if(o.awaiting_customer)return toast('This order is waiting for the customer to choose what happens to out-of-stock items');try{if(o.status==='accepted')await API.status(id,'ready');await API.status(id,'completed','Collected (verified)');D.O=await API.orders();D.ui.vq='';toast(o.order_number+' collected · completed');rerender()}catch(e){toast(e.message||'Could not complete order')}}
document.addEventListener('submit',e=>{if(e.target.dataset.a!=='vform')return;e.preventDefault();D.ui.vq=(document.getElementById('vq')?.value||'').trim();rerender()});
PAGES.runs=()=>{const start=new Date();start.setHours(0,0,0,0);
  const L=D.O.filter(o=>o.fulfilment==='delivery'&&!DEAD.includes(o.status)&&(o.status!=='completed'||Date.parse(o.created_at)>=+start)&&o.status!=='placed').slice().sort((a,b)=>Date.parse(a.promised_at||a.created_at)-Date.parse(b.promised_at||b.created_at));
  const card=o=>{const late=o.promised_at&&!['completed','rejected','cancelled'].includes(o.status)&&Date.now()>Date.parse(o.promised_at)+15*60000;
    const proof=o.status==='completed'?(o.proof_name||o.proof_photo?'<p class="mut">'+(o.proof_name?'Handed to '+esc(o.proof_name):'Doorstep photo saved')+'</p>'+(o.proof_photo?'<img src="'+esc(o.proof_photo)+'" alt="Doorstep photo">':''):''):'<div class="runa">'+(o.status!=='out_for_delivery'?'<button class="btn" data-st="out_for_delivery" data-id="'+esc(o.id)+'">Out for delivery</button>':'')+'<button class="btn" data-st="completed" data-id="'+esc(o.id)+'">Delivered</button></div>';
    return '<article class="run"><div class="runh"><b>'+esc(o.order_number)+'</b>'+chip(o.status)+'</div><p class="addr">'+esc(o.delivery_address||'')+(o.delivery_postcode?', '+esc(o.delivery_postcode):'')+'</p><p class="mut">'+(o.distance_miles!=null?(+o.distance_miles).toFixed(1)+' mi · ':'')+(o.promised_at?'Promised '+hmOf(o.promised_at):'')+(late?' · running late':'')+'</p><div class="runa"><a class="btn ghost" href="tel:'+esc(o.customer_phone)+'">'+svg('phone')+'Call '+esc(o.customer_phone||'')+'</a><a class="btn ghost" href="'+mapTo(o)+'" target="_blank" rel="noopener">'+svg('pin')+'Map</a></div>'+proof+'</article>'};
  const body=L.length?'<div class="runs">'+L.map(card).join('')+'</div>':'<div class="card"><div class="empty">'+svg('pin')+'<b>No deliveries to run</b>Accepted delivery orders for today show up here.</div></div>';
  return '<div class="ph"><div><h2>Today’s deliveries</h2><p>Your own driver. Address, distance and a map for each drop.</p></div></div>'+body};
function timeline(o){const steps=STEPS[o.fulfilment]||STEPS.collect,ev={};(o.order_events||[]).forEach(e=>ev[e.status]=e);const end=DEAD.includes(o.status),ix=steps.indexOf(o.status);
  let list=steps.map((s,i)=>({s,done:end?!!ev[s]:i<=ix,cur:!end&&i===ix,at:ev[s]?.at}));if(end){list=list.filter(x=>x.done);list.push({s:o.status,done:true,cur:true,bad:true,at:ev[o.status]?.at,note:ev[o.status]?.note||o.reject_reason})}
  return `<ol class="tl">${list.map(x=>`<li class="${x.done?'d':''} ${x.cur?'c':''} ${x.bad?'bad':''}"><i></i><b>${x.s==='placed'?'Placed':LBL[x.s]}</b>${x.at?`<small>${when(x.at)}</small>`:''}${x.note?`<small>“${esc(x.note)}”</small>`:''}</li>`).join('')}</ol>`}
/* --- Proof of delivery (inline in the order drawer) --- */
const POD={id:null,photo:null,name:'',note:''};
const podNeeds=o=>!!(o&&o.fulfilment==='delivery'&&['accepted','picking','out_for_delivery'].includes(o.status));
function podFor(o){if(POD.id!==o.id){POD.id=o.id;POD.photo=null;POD.name='';POD.note=''}return POD}
function podHTML(o){if(!podNeeds(o))return '';const p=podFor(o);
  return '<div class="card" id="podbox" data-id="'+esc(o.id)+'"><div class="chd"><h3>Proof of delivery</h3></div><div class="cb">'
   +'<p class="mut" style="margin:0 0 10px;font-size:13px">Add a doorstep photo, or the name of who took it, before you tap Delivered.</p>'
   +'<label class="mut" for="pod_p" style="display:block;font-weight:600">Doorstep photo</label>'
   +'<input type="file" id="pod_p" accept="image/*" capture="environment" style="display:block;margin:6px 0 8px;max-width:100%">'
   +(p.photo?'<div style="margin:0 0 10px"><img src="'+p.photo+'" alt="Doorstep photo preview" style="width:100%;max-height:220px;object-fit:contain;border-radius:12px;background:#f1f4f6"><button type="button" class="btn ghost sm" id="pod_clear" style="margin-top:6px">Remove photo</button></div>':'')
   +'<label class="mut" for="pod_n" style="display:block;font-weight:600;margin-top:6px">Who took it (recipient name)</label>'
   +'<input type="text" id="pod_n" class="inp" maxlength="60" autocomplete="off" placeholder="e.g. Sam, or neighbour at no. 12" value="'+esc(p.name)+'" style="display:block;width:100%;margin:6px 0 10px;padding:10px;border:1px solid #d7dde4;border-radius:10px;font:inherit;box-sizing:border-box">'
   +'<label class="mut" for="pod_note" style="display:block;font-weight:600">Signature / delivery note (optional)</label>'
   +'<input type="text" id="pod_note" class="inp" maxlength="60" autocomplete="off" placeholder="e.g. Signed by Sam, left in porch" value="'+esc(p.note)+'" style="display:block;width:100%;margin:6px 0 0;padding:10px;border:1px solid #d7dde4;border-radius:10px;font:inherit;box-sizing:border-box">'
   +'</div></div>'}
function podShrink(file){return new Promise((res,rej)=>{const r=new FileReader();r.onerror=rej;r.onload=()=>{const img=new Image();img.onerror=rej;img.onload=()=>{const k=Math.min(1,900/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',0.8))};img.src=r.result};r.readAsDataURL(file)})}
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.id)return;if(t.id==='pod_n')POD.name=t.value;if(t.id==='pod_note')POD.note=t.value});
document.addEventListener('change',async e=>{const t=e.target;if(!t||t.id!=='pod_p')return;const f=t.files&&t.files[0];if(!f)return;try{POD.photo=await podShrink(f);rerender()}catch(_){toast('Could not read that photo. Try another one.')}});
document.addEventListener('click',e=>{if(e.target&&e.target.closest&&e.target.closest('#pod_clear')){e.preventDefault();POD.photo=null;rerender()}});
addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-st="completed"]');if(!b)return;
  const o=D.O.find(x=>x.id===b.dataset.id);if(!podNeeds(o))return;
  const box=document.getElementById('podbox');if(!box||box.dataset.id!==String(o.id))return;
  e.preventDefault();e.stopImmediatePropagation();
  const p=podFor(o);const nm=(document.getElementById('pod_n')||{}).value,nt=(document.getElementById('pod_note')||{}).value;
  const who=[(nm!=null?nm:p.name),(nt!=null?nt:p.note)].map(x=>String(x||'').trim()).filter(Boolean).join(' \u00b7 ').slice(0,80);
  if(!p.photo&&!who){toast('Add a doorstep photo or the name of who took it before marking this delivered');box.scrollIntoView({behavior:'smooth',block:'center'});return}
  if(b.disabled)return;b.disabled=true;
  try{await API.deliver(o.id,{photo:p.photo||null,name:who||null});POD.id=null;POD.photo=null;POD.name='';POD.note='';
    D.O=await API.orders();toast('Delivered. Proof saved on the order.');render()}
  catch(er){b.disabled=false;toast((er&&er.message)||'Could not mark this delivered')}},true);
const r2=n=>Math.max(0,Math.round(n*100)/100);
const cardLeft=o=>r2((+o.amount_paid||0)-(+o.amount_refunded||0)-(+o.card_refunded_to_wallet||0));
// same sum as order_refundable_left(): wallet-refundable money that isn't card money
const walletLeft=o=>r2((o.status==='completed'&&o.payment_method!=='card'?(+o.total||0):(+o.wallet_applied||0))-((+o.refunded_to_wallet||0)-(+o.card_refunded_to_wallet||0))-(o.wallet_reversed?(+o.wallet_applied||0):0));
function cardRefundCard(o){const left=cardLeft(o),dest=D.ui.rdest==='wallet'?'wallet':'card',back=+o.amount_refunded||0,toW=+o.card_refunded_to_wallet||0;
  const done=(back?`<div class="kv"><span>Refunded to card</span><b>${gbp(back)}</b></div>`:'')+(toW?`<div class="kv"><span>Card payment refunded to wallet</span><b style="color:#15803d">${gbp(toW)}</b></div>`:'');
  if(!(left>0))return `<div class="card"><div class="chd"><h3>Refund</h3></div><div class="cb">${done}<p class="mut" style="margin:0">${back||toW?'The card payment has been fully refunded.':'Nothing has been taken on the card yet.'}</p></div></div>`;
  const opt=(v,t,s)=>`<label class="rdo${dest===v?' on':''}"><input type="radio" name="rdest" value="${v}" ${dest===v?'checked':''}><span><b>${t}</b><small>${s}</small></span></label>`;
  return `<div class="card rfc"><div class="chd"><h3>Refund</h3></div><div class="cb">${done}
   <p class="mut" style="margin:0 0 10px">The customer paid ${gbp(o.amount_paid)} by card. Choose where the refund goes. Up to ${gbp(left)}.</p>
   <div class="rdest" role="radiogroup" aria-label="Refund destination">${opt('card','Refund to card','Back to the customer’s card, usually within 5–10 days.')}${opt('wallet','Refund to ShopNip wallet','Instant credit the customer spends on ShopNip.')}</div>
   <div class="rfrow"><span class="mi"><i>£</i><input id="cr_amt" type="number" step="0.01" min="0.01" max="${left}" value="${left.toFixed(2)}" aria-label="Refund amount"></span><input id="cr_why" class="inp" maxlength="200" placeholder="Reason (optional, shown to customer)"><button class="btn sm" data-a="crefund" data-id="${esc(o.id)}">Refund ${gbp(left)}</button></div></div></div>`}
function drawer(){const o=D.ui.drawer&&D.O.find(x=>x.id===D.ui.drawer);if(!o)return '';const a=actBtns(o,'');
  return `<div class="drw on"><div class="bg" data-a="close"></div><div class="pn2" role="dialog" aria-label="Order ${esc(o.order_number)}"><div class="dh"><div style="flex:1"><h3>${esc(o.order_number)}${o.kind==='restock'?' <span class="chip">Restock</span>':''}</h3><small class="mut">${when(o.created_at)}</small>${sellerClock(o)}</div>${chip(o.status)}<button class="ib" data-a="close" aria-label="Close">${svg('x')}</button></div>
   <div class="db"><div class="card"><div class="cb">${timeline(o)}${o.status==='rejected'&&o.reject_reason?`<p class="mut" style="margin:8px 0 0">Reason: ${esc(o.reject_reason)}</p>`:''}</div></div>
    <div class="card"><div class="chd"><h3>Customer</h3><a href="tel:${esc(o.customer_phone)}">Call</a></div><div class="cb"><div class="kv"><span>Name</span><b>${esc(o.customer_name)}</b></div><div class="kv"><span>Phone</span><a href="tel:${esc(o.customer_phone)}">${esc(o.customer_phone)}</a></div>
     <div class="kv"><span>${o.fulfilment==='delivery'?'Deliver to':'Fulfilment'}</span><span style="color:var(--txt);text-align:right">${o.fulfilment==='delivery'?esc((o.delivery_address||'')+', '+(o.delivery_postcode||'')):'Click & collect in store'}</span></div>${o.fulfilment==='delivery'&&o.distance_miles!=null?`<div class="kv"><span>Distance</span><b>${(+o.distance_miles).toFixed(1)} mi</b></div>`:''}${o.fulfilment==='delivery'?`<div class="kv"><span>Map</span><a href="${mapTo(o)}" target="_blank" rel="noopener">Open directions</a></div>`:''}${o.promised_at?`<div class="kv"><span>Promised</span><b>${hmOf(o.promised_at)}</b></div>`:''}${o.proof_name||o.proof_photo?`<div class="kv"><span>Proof</span><span>${o.proof_name?esc(o.proof_name):'Doorstep photo'}</span></div>${o.proof_photo?`<img src="${esc(o.proof_photo)}" alt="Doorstep photo" style="width:100%;border-radius:12px;margin-top:8px">`:''}`:''}${o.fulfilment==='collect'&&o.collection_pin?`<div class="kv"><span>Collection PIN</span><b style="font-size:16px;letter-spacing:.06em">${esc(o.collection_pin)}</b></div>`:''}${o.note?`<div class="kv"><span>Note</span><span style="color:var(--txt);text-align:right">“${esc(o.note)}”</span></div>`:''}${window.CancelBox?CancelBox.html(o):''}</div></div>
    ${o.awaiting_customer?`<div class="card"><div class="cb"><p style="margin:0;color:#8a5300"><b>Waiting for the customer.</b> Something is out of stock and they asked to be asked first. Contact them, or wait for their answer. You can’t mark this ready or complete until they choose.</p></div></div>`:''}
    <div class="card"><div class="chd"><h3>Items · ${nItems(o)}</h3></div><div class="cb">${o.order_items.map(itemLine).join('')}
     <div class="kv"><span>Subtotal</span><span>${gbp(o.subtotal??o.total)}</span></div>${+o.delivery_fee?`<div class="kv"><span>Delivery</span><span>${gbp(o.delivery_fee)}</span></div>`:''}${+o.total_at_place&&+o.total<+o.total_at_place?`<div class="kv"><span>Originally</span><span><s>${gbp(o.total_at_place)}</s></span></div>`:''}<div class="kv tot"><span style="color:var(--txt)">Total · ${window.NBPay?NBPay.phrase(o):(o.payment_method==='card'?'card':'pay at the shop')}</span><span>${gbp(o.total)}</span></div>${window.NBPay?NBPay.extra(o):''}</div></div>${o.payment_method==='card'?cardRefundCard(o):''}${o.payment_method==='card'&&!(+o.wallet_applied)?'':`<div class="card wrefc"><div class="chd"><h3>Refund to ShopNip wallet</h3></div><div class="cb">${(()=>{const left=walletLeft(o);
     return `${+o.wallet_applied?`<div class="kv"><span>Paid from customer wallet${o.wallet_reversed?' (returned)':''}</span><span>${gbp(o.wallet_applied)}</span></div>`:''}${+o.refunded_to_wallet?`<div class="kv"><span>Already refunded to wallet</span><b style="color:#15803d">${gbp(o.refunded_to_wallet)}</b></div>`:''}
     ${o.status==='placed'?'<p class="mut" style="margin:0;font-size:13px">Accept or reject the order first. Refunds are for accepted, completed or cancelled orders.</p>':left>0?`<p class="mut" style="margin:0 0 8px;font-size:13px">Refunds are paid as ShopNip wallet credit the customer spends on ShopNip, never back to a card.</p>
     <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="mi"><i>£</i><input id="wr_amt" type="number" step="0.01" min="0.01" max="${left}" value="${left.toFixed(2)}" aria-label="Refund amount"></span><input id="wr_why" class="inp" maxlength="200" placeholder="Reason (shown to customer)" style="flex:1;min-width:160px;padding:9px 10px;border:1px solid #d7dde4;border-radius:10px;font:inherit">
     <button class="btn sm" data-a="wref" data-id="${esc(o.id)}">Refund to wallet</button></div><small class="mut">Up to ${gbp(left)}</small>`:(+o.refunded_to_wallet?'<p class="mut" style="margin:0;font-size:13px">Fully refunded.</p>':'<p class="mut" style="margin:0;font-size:13px">Nothing to refund yet: the customer hasn’t paid for this order.</p>')}`})()}</div></div>`}</div>
   ${podHTML(o)}${a?`<div class="df">${a}</div>`:''}</div></div>`}
const RF={need:['Needs restock',r=>r.reason==='out'||r.reason==='low'||r.reason==='selling'],usual:['Usual items',r=>r.reason!=='search'],all:['All',()=>true],basket:['In this order',r=>!!D.ui.rb[r.sku]]};
const RLAB={out:'Out of stock',low:'Low stock',selling:'Selling fast',usual:'Usual item',search:'Suman Bros list'};
function rWhy(r){const bits=[];if(r.reason==='out')bits.push('Out of stock');else if(r.reason==='low')bits.push((+r.stock||0)+' left, low stock');if(r.sold_30>0)bits.push(r.sold_30+' sold in 30 days');if(r.reason==='usual'&&!bits.length)bits.push('Your usual Suman Bros line');if(r.reason==='search'&&r.shop_listing_id)bits.push('In your shop');return bits.join(' · ')}
async function loadRestock(force){if(!canRestock())return;if(!force&&D.R&&!D.ui.rq)return;try{const [list,orders]=await Promise.all([API.restockSuggestions(D.ui.rq||null),API.restockOrders()]);D.R=list;D.RO=orders}catch(er){if(D.R==null)D.R=[];toast(er.message||'Could not load the restock list')}}
function ensureRestock(){if(D.ui.rload||D.R!=null)return;D.ui.rload=true;loadRestock(true).finally(()=>{D.ui.rload=false;rerender()})}
function regularName(n){const s=String(n||'').trim();if(!s||s.includes('@'))return (s[0]||'R').toUpperCase()+'.';const first=s.split(/\s+/)[0];if(/^[A-Za-z][A-Za-z''’\\-]{1,39}$/.test(first))return first.charAt(0).toUpperCase()+first.slice(1).toLowerCase();return (s[0]||'R').toUpperCase()+'.'}
async function loadRegulars(){if(!D.shop)return;try{D.G=await API.regulars()}catch(er){if(D.G==null)D.G=[];toast(er.message||'Could not load regulars')}}
function ensureRegulars(){if(D.ui.gload||D.G!=null)return;D.ui.gload=true;loadRegulars().finally(()=>{D.ui.gload=false;rerender()})}
PAGES.regulars=()=>{const u=D.ui,list=D.G,deals=D.L.filter(l=>l.active&&+l.compare_at_price>+l.retail_price).slice(0,8),n=list?list.length:0;
  return `<div class="ph"><div><h2>Regulars</h2><p>People who have ordered more than once and asked for texts from your shop. You see their first name and how often they order, nothing else.</p></div></div>
  <div class="card"><div class="chd"><h3>Opted-in regulars${list?` · ${n}`:''}</h3></div>${list==null?`<div class="empty">${svg('users')}<b>Loading regulars</b></div>`:!n?`<div class="empty">${svg('users')}<b>No opted-in regulars yet</b>Customers can switch this on at checkout or in their account. It stays off unless they choose it.</div>`:`<ul class="regl">${list.map(r=>`<li><b>${esc(r.name)}</b><span>${r.order_count} order${r.order_count===1?'':'s'}</span></li>`).join('')}</ul>`}</div>
  <div class="card" style="margin-top:16px"><div class="chd"><h3>Send a deal</h3><a href="#deals">Manage deals</a></div><div class="cb">${deals.length?`<div class="dealg">${deals.map(l=>`<label class="dealc gdeal ${u.gdeal===l.id?'on':''}"><input type="radio" name="gdeal" data-gdeal="${esc(l.id)}" ${u.gdeal===l.id?'checked':''}><img src="${esc(l.image||'icon-192.png')}" alt=""><div><b>${esc(l.name)}</b><div><s class="mut">${gbp(l.compare_at_price)}</s> <b class="cor">${gbp(l.retail_price)}</b></div></div></label>`).join('')}</div>
    <button class="btn" data-a="gdeal" ${!n||!u.gdeal||u.gbusy?'disabled':''}>${u.gbusy?'Sending…':'Text this deal to regulars'}</button>`:`<p class="mut" style="margin:0">Start a deal on the Deals page, then you can text it to opted-in regulars.</p>`}</div></div>
  <div class="card" style="margin-top:16px"><div class="chd"><h3>Or write a message</h3></div><div class="cb"><textarea id="gmsg" rows="3" maxlength="240" placeholder="A short message from your shop">${esc(u.gmsg)}</textarea><div class="mut" style="margin:6px 0 10px;font-size:12px">${(u.gmsg||'').length}/240 · Sent as an SMS through ShopNip. A link to your shop is added for you.</div>
   <button class="btn" data-a="gmsg" ${!n||!(u.gmsg||'').trim()||u.gbusy?'disabled':''}>${u.gbusy?'Sending…':'Text opted-in regulars'}</button></div></div>`};
function rBasket(){const b=D.ui.rb;const items=Object.keys(b).map(sku=>{const r=(D.R||[]).find(x=>x.sku===sku)||D.ui.rm[sku];return r&&b[sku]>0?{...r,qty:b[sku]}:null}).filter(Boolean);const n=items.reduce((a,i)=>a+i.qty,0),tot=items.reduce((a,i)=>a+i.qty*(+i.trade_price||0),0);return{items,n,tot}}
PAGES.restock=()=>{if(!canRestock())return PAGES.overview();const u=D.ui,q=u.rq,all=D.R,bask=rBasket(),fil=RF[u.rf]||RF.need;
  const list=all==null?null:(q?all:all.filter(fil[1]));
  const ok=D.shop.status==='approved';
  const row=r=>{const qty=u.rb[r.sku]||0,why=rWhy(r);return `<div class="rrow${qty?' on':''}"><img class="pimg" src="${esc(r.image||'icon-192.png')}" alt="" loading="lazy" data-fb><div class="rinf"><b>${esc(r.name)}</b><small class="mut">${esc(r.sku)} · <span class="chip ${r.reason==='out'?'out':r.reason==='low'?'low':r.reason==='selling'?'deal':'ok'}">${esc(RLAB[r.reason]||r.reason)}</span>${why?' · '+esc(why):''}</small></div><div class="rpr"><b>${gbp(r.trade_price)}</b><small>trade</small></div><div class="rqty">${qty?`<button type="button" class="iq" data-rdelta="-1" data-sku="${esc(r.sku)}" aria-label="Fewer">−</button><input type="number" min="0" max="999" inputmode="numeric" data-rqty="${esc(r.sku)}" value="${qty}" aria-label="Quantity"><button type="button" class="iq" data-rdelta="1" data-sku="${esc(r.sku)}" aria-label="More">+</button>`:`<button type="button" class="btn sm" data-radd="${esc(r.sku)}">Add ${r.suggested_qty||1}</button>`}</div></div>`};
  return `<div class="ph"><div><h2>Restock from Suman Bros</h2><p>Products running low or selling fast, plus your usual Suman Bros lines, at your trade price. Place the order and it goes to Suman Bros.</p></div></div>
  ${ok?'':`<div class="bnr">${svg('clock')}<div><b>Your shop is awaiting approval</b>You can build the list now. You can place the order once the shop is approved.</div></div>`}
  <div class="tools"><div class="seg">${Object.entries(RF).map(([k,[l,f]])=>`<button data-rf="${k}" class="${u.rf===k?'on':''}">${l}${all&&!q?`<em>${all.filter(f).length}</em>`:''}</button>`).join('')}</div>
   <label class="srch">${svg('search')}<input id="rq" placeholder="Search the Suman Bros list" value="${esc(q)}"></label></div>
  <div class="card rlist">${all==null?`<div class="empty">${svg('sync')}<b>Loading your restock list</b>Matching what you sell with Suman Bros.</div>`
    :!list.length?`<div class="empty">${svg('box')}<b>${q?'No matches on the Suman Bros list':'Nothing needs restocking right now'}</b>${q?'Try a different search.':'Your usual lines appear here when a product is low, selling fast, or already listed from Suman Bros. Use search to add anything else.'}</div>`
    :list.map(row).join('')}</div>
  ${D.RO&&D.RO.length?`<div class="card" style="margin-top:16px"><div class="chd"><h3>Your restock orders</h3></div><table class="tbl resp"><thead><tr><th>Order</th><th>When</th><th>Type</th><th>Status</th><th class="num">Total</th></tr></thead><tbody>
    ${D.RO.map(o=>`<tr><td><b>${esc(o.order_number)}</b><div class="mut">${(o.order_items||[]).length} item${(o.order_items||[]).length===1?'':'s'}</div></td><td class="mut" data-l="When">${ago(o.created_at)}</td><td class="mut" data-l="Type">${o.fulfilment==='delivery'?'Delivery to your shop':'Collect from Suman Bros'}</td><td data-l="Status">${chip(o.status)}</td><td class="num" data-l="Total"><b>${gbp(o.total)}</b></td></tr>`).join('')}</tbody></table></div>`:''}
  <div class="rbar${bask.n?' on':''}" ${bask.n?`style="display:flex"`:''}><div class="rful" role="group" aria-label="How you want the order"><button type="button" class="${u.rful==='delivery'?'on':''}" data-rful="delivery">Deliver to my shop</button><button type="button" class="${u.rful==='collect'?'on':''}" data-rful="collect">I’ll collect</button></div>
   <div class="rsum"><b>${bask.n} item${bask.n===1?'':'s'}</b><span>${gbp(bask.tot)}</span></div>
   <button class="btn coral" data-a="rplace" ${!bask.n||!ok||u.rbusy?'disabled':''}>${u.rbusy?'Placing…':'Place order with Suman Bros'}</button></div>`};
const PF={all:['All',l=>!l.discontinued],live:['Live',l=>!l.discontinued&&l.active],hidden:['Hidden',l=>!l.discontinued&&!l.active],low:['Low stock',l=>!l.discontinued&&l.stock>0&&l.stock<=LOW],out:['Out of stock',l=>!l.discontinued&&l.stock<=0],disc:['Discontinued',l=>!!l.discontinued],auto:['Auto-listed',l=>!l.discontinued&&!['manual','own'].includes(l.source)],own:['My own',l=>!l.discontinued&&l.source==='own'],nophoto:['No photo',l=>!l.discontinued&&!l.image]};
const MCS=()=>window.MasterCats||null;
function autoCat(p){const M=MCS();if(!M)return {};const r=M.resolve({name:p.name,category:p.category,brand:p.brand});return {master_category_slug:r.cat,subcategory_slug:r.sub,category_source:'auto'}}
function catOf(l){const M=MCS();return M?M.resolve(l):null}
function catChip(l){const M=MCS();if(!M)return '';const r=M.resolve(l),sub=M.subName(r.cat,r.sub)||M.catName(r.cat);
  return `<button type="button" class="pcat${l.category_source==='manual'?' mine':''}" data-pcat="${esc(l.id)}" title="${esc(M.catName(r.cat)+' › '+sub)}. Tap to change">${esc(sub)}</button>`}
function catFilter(u){const M=MCS();if(!M)return '';const n={};D.L.filter(PF[u.pf][1]).forEach(l=>{const c=M.resolve(l).cat;n[c]=(n[c]||0)+1});
  return `<select class="pcatf" data-pcatf aria-label="Filter by category"><option value="">All categories</option>${M.TREE.filter(c=>n[c.slug]).map(c=>`<option value="${c.slug}"${u.pcat===c.slug?' selected':''}>${esc(c.name)} (${n[c.slug]})</option>`).join('')}</select>`}
PAGES.products=()=>{const food=isFood();if(food&&['low','out'].includes(D.ui.pf))D.ui.pf='all';const u=D.ui,q=u.pq.toLowerCase(),all=D.L.filter(PF[u.pf][1]).filter(l=>!q||(l.name+' '+l.sku).toLowerCase().includes(q)).filter(l=>!u.pcat||catOf(l)?.cat===u.pcat),L=all.slice(0,u.pn);
  return `<div class="ph pph"><div><h2>${food?'Menu':'Products &amp; stock'}</h2><p>${food?'Edit your menu and prices inline. Changes save automatically. Tap a photo to add or change it.':'Edit prices and stock inline. Changes save automatically. Tap a photo to add or change it.'}</p></div><div class="acts"><button class="btn sm coral" data-a="lp-own">${svg('plus')}${food?'Add dish':'Add product'}</button><button class="btn sm" data-a="addcat">${svg('plus')}Add from catalogue</button><button class="btn sm ghost" data-a="scan-bc">📷 Scan barcode</button><button class="btn sm ghost" data-a="csv-export">↓ Export CSV</button><button class="btn sm ghost" data-a="csv-open">↑ Import CSV</button></div></div>
  <div class="tools ptools"><label class="srch">${svg('search')}<input id="pq" type="search" placeholder="Search name or SKU" value="${esc(u.pq)}" aria-label="Search products"></label>${catFilter(u)}
   <div class="seg" role="tablist" aria-label="Filter products">${Object.entries(PF).filter(([k])=>!(food&&['low','out'].includes(k))).map(([k,[l,f]])=>`<button data-pf="${k}" class="${u.pf===k?'on':''}" aria-pressed="${u.pf===k}">${l}<em>${D.L.filter(f).length}</em></button>`).join('')}</div></div>
  <div class="card pcard${food?' foodmenu':''}">${L.length?`<div class="pcount mut">Showing ${L.length} of ${all.length} product${all.length===1?'':'s'}</div><table class="tbl resp prod"><thead><tr><th>Product</th><th class="num">Trade</th><th>Price</th><th>Was</th>${food?'':'<th>Stock</th>'}<th class="num">Margin</th><th class="c">Live</th></tr></thead><tbody>
   ${L.map(l=>{const m=+l.retail_price>0?pct(+l.retail_price,+l.trade_price)+'%':'–';return `<tr data-l-id="${esc(l.id)}" class="${l.active?'':'off'}"><td class="full c-prod"><div class="pc"><label class="lp-pic" title="${l.image?'Change photo':'Add a photo'}"><img class="pimg" src="${esc(l.image||'icon-192.png')}" alt="" loading="lazy" data-fb><input type="file" accept="image/*" data-lp-photo="${esc(l.id)}" hidden><em>${l.image?'Change':'Add photo'}</em></label><div class="pinfo"><b>${esc(l.name)}</b><small class="mut"><span class="sku">${esc(l.sku)}</span>${catChip(l)}${l.source==='own'?'<span class="auto">My own</span>':l.source!=='manual'?'<span class="auto">Auto-listed</span>':''}<button type="button" class="lp-age ${l.age_restricted?'on':''}" data-lp-age="${esc(l.id)}" aria-pressed="${l.age_restricted?'true':'false'}" title="Age-restricted (18+)">18+</button><label class="pdisc" title="Hide permanently: no longer sold"><input type="checkbox" data-f="discontinued" ${l.discontinued?'checked':''}>Discontinued</label>${l.discontinued?'<span class="oos">Discontinued</span>':food?'':l.stock<=0?'<span class="oos">Out of stock</span>':l.stock<=LOW?'<span class="lowt">Low</span>':''}</small></div></div></td>
    <td class="num mut c-trade" data-l="Trade">${gbp(l.trade_price)}</td>
    <td class="c-in" data-l="Price"><span class="mi"><i>£</i><input type="number" step="0.01" min="0" inputmode="decimal" data-f="retail_price" value="${(+l.retail_price||0).toFixed(2)}" aria-label="Price for ${esc(l.name)}"></span></td>
    <td class="c-in" data-l="Was"><span class="mi"><i>£</i><input type="number" step="0.01" min="0" inputmode="decimal" data-f="compare_at_price" value="${l.compare_at_price?(+l.compare_at_price).toFixed(2):''}" placeholder="–" aria-label="Was price for ${esc(l.name)}"></span></td>
    ${food?'':`<td class="c-in" data-l="Stock"><span class="mi st"><input type="number" step="1" min="0" inputmode="numeric" data-f="stock" value="${+l.stock||0}" aria-label="Stock for ${esc(l.name)}"></span><div class="stqs">${[0,3,10,25].map(n=>`<button type="button" data-stq="${n}" class="stq${+l.stock===n?' on':''}" aria-label="Set stock to ${n}">${n}</button>`).join('')}</div></td>`}
     <td class="num mut c-mg" data-l="Margin">${m}</td>
    <td class="c-live" data-l="Live"><div class="lv"><label class="sw"><input type="checkbox" data-f="active" ${l.active?'checked':''} aria-label="Live"><i></i></label><button type="button" class="ib psv" data-a="psave" title="Save price &amp; stock" aria-label="Save price and stock">✓</button></div></td></tr>`}).join('')}</tbody></table>
   ${all.length>L.length?`<div class="more"><button class="btn ghost" data-a="pmore">Show more (${all.length-L.length} left)</button></div>`:''}`
   :`<div class="empty">${svg('box')}<b>No products here</b>${D.L.length?'Try a different filter or search.':'Add a product, or import a CSV. Download the template from Import CSV if you want the column names.'}</div>`}</div>`};
function catModal(){if(!D.ui.cat)return '';const have=new Set(D.L.map(l=>l.sku)),q=(D.ui.cq||'').toLowerCase(),R=q.length<2?[]:(D.cat||[]).filter(p=>(p.name+' '+p.sku+' '+(p.brand||'')).toLowerCase().includes(q)).slice(0,30);
  return `<div class="mod on"><div class="bg" data-a="close"></div><div class="box"><div class="dh"><h3 style="flex:1">Add from catalogue</h3><button class="ib" data-a="close" aria-label="Close">${svg('x')}</button></div>
   <div class="db"><label class="srch" style="max-width:none">${svg('search')}<input id="cq" placeholder="Search 2,000+ products by name, brand or SKU" value="${esc(D.ui.cq||'')}" autofocus></label>
   <div class="clist">${q.length<2?'<p class="mut" style="text-align:center;padding:20px">Type at least 2 letters to search.</p>':R.length?R.map(p=>`<div class="oi"><img class="pimg" src="${esc(p.images?.[0]||'icon-192.png')}" alt=""><span>${esc(p.name)}<small class="mut" style="display:block">${esc(p.sku)} · trade ${gbp(p.trade_price)}</small></span>${have.has(p.sku)?'<span class="mut" style="font-size:12px">In shop</span>':`<button class="btn sm" data-add="${esc(p.sku)}">Add</button>`}</div>`).join(''):'<p class="mut" style="text-align:center;padding:20px">No matches.</p>'}</div></div></div></div>`}
PAGES.deals=()=>{const on=D.L.filter(l=>+l.compare_at_price>+l.retail_price),cand=D.L.filter(l=>l.active&&!(+l.compare_at_price>+l.retail_price)).slice(0,8);
  const dop=(D.shop&&D.shop.delivery_options)||{};
  const actMap=(dop.coupons&&typeof dop.coupons==='object'&&!Array.isArray(dop.coupons))?dop.coupons:{};
  const pMap=(dop.coupons_paused&&typeof dop.coupons_paused==='object')?dop.coupons_paused:{};
  const cpRows=[...Object.entries(actMap).map(([k,v])=>({code:k,v,on:true})),...Object.entries(pMap).map(([k,v])=>({code:k,v,on:false}))].sort((a,b)=>a.code.localeCompare(b.code));
  const cpDesc=v=>typeof v==='number'?v+'% off':(v&&v.amount!=null?gbp(v.amount)+' off':(v&&v.pct?v.pct+'% off':'Discount'))+(v&&+v.min>0?' · min '+gbp(v.min):'');
  return `<div class="ph"><div><h2>Deals &amp; Coupons</h2><p>Run product discounts and checkout coupon codes for your customers.</p></div></div>
  <div class="card"><div class="chd"><h3>Coupon codes · ${cpRows.filter(x=>x.on).length} active</h3></div><div class="cb">
   <form id="cpform" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;align-items:end;margin-bottom:14px">
    <label class="fld"><span>Code</span><input name="code" required maxlength="24" placeholder="WELCOME5" style="text-transform:uppercase"></label>
    <label class="fld"><span>Type</span><select name="kind"><option value="pct">% off</option><option value="amount">£ off</option></select></label>
    <label class="fld"><span>Value</span><input name="val" type="number" step="0.01" min="0.01" required placeholder="10"></label>
    <label class="fld"><span>Min basket (£)</span><input name="min" type="number" step="0.01" min="0" placeholder="0"></label>
    <button class="btn sm" type="submit">Add coupon</button>
   </form>
   ${cpRows.length?cpRows.map(c=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--line)"><div><b>${esc(c.code)}</b> <span class="chip ${c.on?'ok':''}">${c.on?'Active':'Paused'}</span><div class="mut">${esc(cpDesc(c.v))}</div></div><div style="display:flex;gap:6px"><button type="button" class="btn ghost sm" data-cptog="${esc(c.code)}">${c.on?'Pause':'Enable'}</button><button type="button" class="btn ghost sm" data-cpdel="${esc(c.code)}">Delete</button></div></div>`).join(''):'<p class="mut" style="margin:0">No coupon codes yet. Customers can enter codes at checkout.</p>'}
  </div></div>
  <div class="card"><div class="chd"><h3>Live deals · ${on.length}</h3></div>${on.length?`<div class="dealg">${on.map(l=>`<div class="dealc"><img src="${esc(l.image||'icon-192.png')}" alt=""><div><b>${esc(l.name)}</b><div><s class="mut">${gbp(l.compare_at_price)}</s> <b class="cor">${gbp(l.retail_price)}</b> <span class="save">Save ${pct(+l.compare_at_price,+l.retail_price)}%</span></div></div><button class="btn ghost sm" data-end="${esc(l.id)}">End deal</button></div>`).join('')}</div>`:`<div class="empty">${svg('tag')}<b>No deals running</b>Start one below, or set a “was” price on the Products page.</div>`}</div>
  <div class="card"><div class="chd"><h3>Start a deal</h3><span class="mut" style="font-size:13px">10% off, showing your current price as the “was” price</span></div><div class="dealg">${cand.map(l=>`<div class="dealc"><img src="${esc(l.image||'icon-192.png')}" alt=""><div><b>${esc(l.name)}</b><div class="mut">${gbp(l.retail_price)} → <b class="cor">${gbp(Math.round(l.retail_price*90)/100)}</b></div></div><button class="btn sm" data-deal="${esc(l.id)}">Start</button></div>`).join('')||'<p class="mut cb">No live products to discount.</p>'}</div></div>
  <div class="card prm"><div class="cb"><span class="ic">${svg('mega')}</span><div><b>Want a featured spot or homepage banner?</b><p class="mut">Sponsored placements are managed by the ShopNip team.</p></div><a class="btn ghost sm" href="mailto:${esc(MAIL)}?subject=${encodeURIComponent('Featured spot for '+(D.shop?.name||'my shop'))}">Ask the team</a></div></div>`};
PAGES.settings=()=>{const s=D.shop,d=s.delivery_options||{};
  return `<div class="ph"><div><h2>Shop settings</h2><p>How customers find and contact your shop.</p></div></div>
  <form id="setf" class="fgrid"><div class="card fs"><div class="chd"><h3>Shop details</h3></div><div class="cb">
    <label class="fld"><span>Shop name</span><input name="name" required value="${esc(s.name||'')}"></label>
    <label class="fld"><span>Phone</span><input name="phone" type="tel" value="${esc(s.phone||'')}"></label>
    <label class="fld"><span>Address</span><input name="address" required value="${esc(s.address||'')}"></label>
    <label class="fld"><span>Postcode</span><input name="postcode" required value="${esc(s.postcode||'')}"><small class="mut" id="pcok">${s.lat?(s.location_source==='device'?'Precise location set ✓':'Location set from postcode ✓'):''}</small></label>
    <p class="mut"><button type="button" class="btn ghost sm" data-a="shophere">Use this device’s location</button> Saves the exact spot, not only the postcode centre.</p>
    <div class="fld"><span>Opening hours</span>${HoursPicker.html('opening_hours',s.opening_hours)}</div>
    <label class="fld"><span>Shop type</span><select name="shop_type">${[['conv','Convenience store'],['off','Off-licence'],['groc','Grocery / Supermarket'],['world','World / Halal foods'],['rest','Restaurant'],['take','Takeaway'],['cafe','Café & Coffee'],['bake','Bakery'],['butch','Butcher / Fishmonger'],['pharm','Pharmacy'],['flower','Florist & Gifts'],['stat','Stationery / Post Office']].map(([k,v])=>`<option value="${k}"${((d.shop_type||(window.MasterCats&&MasterCats.shopTypeOf(s))||'conv')===k)?' selected':''}>${v}</option>`).join('')}</select><small class="mut">Sets which product categories appear first for your shop.</small></label>
    <label class="fld"><span>Wholesale account email</span><input name="bluepark_customer_email" type="email" value="${esc(s.bluepark_customer_email||'')}"><small class="mut">Products ordered with this account are listed automatically. Changing it sends your shop for re-approval.</small></label></div></div>
   ${(()=>{const al=(d.order_alerts||{}),mob=esc(al.mobile||'');return `<div class="fs" style="grid-column:1/-1">${availCard()}</div><div class="card fs"><div class="chd"><h3>New order alerts</h3></div><div class="cb">
     <p class="mut" style="margin:0 0 12px">We’ll contact this number when a customer places an order, even if this app isn’t open.</p>
     <label class="fld"><span>Mobile number</span><input name="alert_mobile" type="tel" autocomplete="tel" inputmode="tel" placeholder="07700 900123" value="${mob}"></label>
     <label class="tg"><span><b>Text message (SMS)</b><small>A short text with the order total and a link to accept</small></span><span class="sw"><input type="checkbox" name="alert_sms" ${al.sms!==false?'checked':''}><i></i></span></label>
     <label class="tg"><span><b>WhatsApp</b><small>The same message on WhatsApp</small></span><span class="sw"><input type="checkbox" name="alert_whatsapp" ${al.whatsapp!==false?'checked':''}><i></i></span></label>
     <label class="tg"><span><b>Phone call</b><small>A short spoken message about the new order</small></span><span class="sw"><input type="checkbox" name="alert_call" ${al.call?'checked':''}><i></i></span></label>
     <small class="mut">Example: New ShopNip order SB-004: 3 items, £12.40, click &amp; collect. Open ShopNip Seller to accept.</small></div></div>`})()}
   <div class="cards"><div class="card fs"><div class="chd"><h3>Collection &amp; delivery</h3></div><div class="cb">
     <label class="tg"><span><b>Click &amp; collect</b><small>Customers collect and pay in store</small></span><span class="sw"><input type="checkbox" name="collect" ${d.collect!==false?'checked':''}><i></i></span></label>
     <label class="tg"><span><b>Delivery — if you have your own driver</b><small>Deliver orders using your own shop driver</small></span><span class="sw"><input type="checkbox" name="own_driver_delivery" ${d.own_driver_delivery?'checked':''}><i></i></span></label>
     <label class="tg"><span><b>Local delivery</b><small>You deliver; customers pay on delivery</small></span><span class="sw"><input type="checkbox" name="delivery" ${d.delivery?'checked':''}><i></i></span></label>
     <div class="row2"><label class="fld"><span>Radius (miles)</span><input name="delivery_radius_miles" type="number" min="0" step="0.5" value="${+(d.delivery_radius_miles??5)||0}"></label><label class="fld"><span>Delivery fee (£)</span><input name="delivery_fee" type="number" min="0" step="0.01" value="${(+(d.delivery_fee??0)).toFixed(2)}"></label></div>
     <label class="fld"><span>Take same-day delivery orders until (cut-off time)</span><select name="order_cutoff">${timeOpts(d.order_cutoff||'14:00')}</select><small class="mut">Orders placed after this move to your next delivery day.</small></label>
     <div class="row2"><label class="fld"><span>Deliver between (from)</span><select name="delivery_start">${timeOpts(d.delivery_start||'15:00')}</select></label><label class="fld"><span>and (to)</span><select name="delivery_end">${timeOpts(d.delivery_end||'19:00')}</select></label></div>
     <label class="fld"><span>Time to pack an order (minutes)</span><input name="prep_minutes" type="number" min="5" max="90" step="1" value="${+(d.prep_minutes||15)}"><small class="mut">Added to the drive time to give the customer a promised time.</small></label></div></div>
    <div class="card fs"><div class="chd"><h3>Branding</h3></div><div class="cb">
     <div class="upl"><span class="lgp">${s.logo_url?`<img src="${esc(s.logo_url)}" alt="">`:esc(s.name[0])}</span><div><b>Logo</b><small class="mut">Square, at least 256px</small></div><label class="btn ghost sm">Upload<input type="file" accept="image/*" data-up="logo" hidden></label></div>
     <div class="upl"><span class="cvp">${s.cover_url?`<img src="${esc(s.cover_url)}" alt="">`:''}</span><div><b>Cover image</b><small class="mut">Wide, shown on your shop page</small></div><label class="btn ghost sm">Upload<input type="file" accept="image/*" data-up="cover" hidden></label></div></div></div>${bannerCardHTML()}</div>
   <div class="savebar wide"><span class="mut">Status: <b>${statusLabel(s.status)}</b></span><button class="btn" type="submit">Save changes</button></div></form>`};
// ---------- shop banners: sellers request, admin approves (see shop_banner_requests) ----------
const BANNER_LINKS_BASE=[['deals','Shop deals'],['all','All products']];
const BANNER_LINKS={map:f=>BANNER_LINKS_BASE.concat(((window.MasterCats&&MasterCats.TREE)||[]).map(c=>['cat:'+c.slug,c.name])).map(f)};
const BREQ_STATUS={pending:['Waiting for review','pend'],approved:['Live on your shop page','ok'],rejected:['Not approved','no']};
(function(){const c=document.createElement('style');c.id='brcss';c.textContent=`
.bnf{display:grid;gap:10px;margin-top:12px;padding-top:14px;border-top:1px solid #E5E7EB}
.breq{display:grid;gap:8px;margin-bottom:6px}
.breqrow{display:flex;align-items:center;gap:12px;border:1px solid #E5E7EB;border-radius:12px;padding:8px 10px}
.breqrow>div{flex:1;min-width:0;display:grid;gap:2px}
.breqimg{width:56px;height:40px;border-radius:8px;background:#F1F5F9 center/cover no-repeat;flex:none}
.bnf-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}`;document.head.appendChild(c)})();
(function(){const c=document.createElement('style');c.id='sellux';c.textContent=`
.ov-setup{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:16px 0}
.ov-setup .card{margin:0!important}
.ov-setup .chd h3{font-size:14px}
.ov-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:4px;background:#F2F4F1;border-radius:12px}
.ov-seg button{border:0;background:transparent;border-radius:9px;padding:9px 6px;font:600 12.5px inherit;color:#475467;cursor:pointer;line-height:1.2}
.ov-seg button:hover{color:#101828}
.ov-seg button.on{background:#fff;box-shadow:0 1px 2px rgba(16,24,40,.08),0 2px 6px -2px rgba(16,24,40,.14);color:#0F5F57}
.ov-seg button.on.temp{color:#B54708}.ov-seg button.on.perm{color:#B42318}
.ov-note{margin:10px 0 0;font-size:12.5px;line-height:1.45}
@media(max-width:860px){.ov-setup{grid-template-columns:1fr}}
.pph{display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:14px;text-align:left!important}
.pph>div:first-child{text-align:left!important;margin:0!important}
.pph .acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-start!important}
@media(hover:hover) and (min-width:761px){.tbl.prod .lp-pic em{opacity:0;transition:opacity .12s}.tbl.prod .lp-pic:hover em{opacity:1}}
.pph .acts .btn{min-height:36px}
.ptools{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.ptools .srch{flex:1 1 260px;max-width:360px}
.ptools .seg{flex:1 1 420px;min-width:0;overflow-x:auto;flex-wrap:nowrap;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 92%,transparent)}
.ptools .seg::-webkit-scrollbar{display:none}
.ptools .seg button{white-space:nowrap;flex:none}
.pcard{overflow:visible!important}
.pcount{padding:10px 16px;font-size:12.5px;border-bottom:1px solid #EEF0EC}
.tbl.prod thead th{position:sticky;top:64px;z-index:5;background:#F8FAF8;font-size:11px;letter-spacing:.06em;color:#667085;border-bottom:1px solid #EAECF0}
.tbl.prod tbody tr{transition:background .12s}
.tbl.prod tbody tr:hover{background:#FAFBF9}
.tbl.prod tbody tr.off{opacity:.62}
.tbl.prod td{vertical-align:middle;padding-top:10px;padding-bottom:10px}
.tbl.prod .pc{display:flex;align-items:center;gap:12px}
.tbl.prod .lp-pic .pimg{width:46px;height:46px;border-radius:10px;object-fit:contain;background:#fff;border:1px solid #EEF0EC}
.tbl.prod .pinfo b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:13.5px;line-height:1.3;font-weight:600;color:#101828}
.tbl.prod .pinfo small{display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin-top:4px}
.tbl.prod .pinfo .sku{font-size:11.5px;color:#667085}
.tbl.prod .pinfo .auto{font-size:10.5px;font-weight:600;color:#475467;background:#F2F4F7;border-radius:999px;padding:1px 7px}
.tbl.prod .lp-age{font-size:10.5px;padding:1px 7px;border-radius:999px}
.pdisc{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#667085;cursor:pointer}
.pdisc input{width:12px;height:12px;margin:0}
.tbl.prod .mi{display:inline-flex;align-items:center;height:34px;border:1px solid #D0D5DD;border-radius:9px;background:#fff;padding:0 8px;transition:border-color .12s,box-shadow .12s}
.tbl.prod .mi:focus-within{border-color:#0F766E;box-shadow:0 0 0 3px rgba(15,118,110,.14)}
.tbl.prod .mi i{font-style:normal;color:#98A2B3;font-size:12.5px;margin-right:4px}
.tbl.prod .mi input{border:0!important;outline:0;box-shadow:none!important;width:62px;padding:0;background:transparent;font:600 13.5px inherit;text-align:right;font-variant-numeric:tabular-nums}
.tbl.prod .mi.st input{width:46px;text-align:center}
.stqs{display:flex;gap:3px;margin-top:5px}
.stq{border:0;background:#F2F4F7;color:#475467;border-radius:6px;padding:2px 7px;font:600 10.5px inherit;cursor:pointer}
.stq:hover{background:#E4E7EC}
.stq.on{background:#0F766E;color:#fff}
.snp-oos{border-radius:999px!important;padding:6px 12px!important;font-size:12px!important;white-space:nowrap}
.tbl.prod .lv{display:flex;align-items:center;gap:8px;justify-content:center}
.tbl.prod .psv{width:32px;height:32px;border-radius:9px}
@media(max-width:760px){.tbl.prod thead th{position:static}.ptools .srch{max-width:none}}
.pcat{border:1px dashed #B7C9C2;background:#F3F8F6;color:#0F5F57;border-radius:999px;padding:1px 8px;font:600 10.5px inherit;cursor:pointer;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pcat:hover{border-style:solid;background:#E6F2EE}
.pcat.mine{border-style:solid}
.pcatsel{font:500 12px inherit;border:1px solid #0F766E;border-radius:8px;padding:3px 6px;max-width:260px;background:#fff}
.pcatf{height:38px;border:1px solid #D0D5DD;border-radius:10px;padding:0 10px;font:500 13px inherit;background:#fff;color:#344054;max-width:240px}`;document.head.appendChild(c)})();
function bannerCardHTML(){
  const s=D.shop;if(!s)return '';
  if(D.breq===undefined){D.breq=null;API.bannerRequests(s.id).then(r=>{D.breq=r;rerender()}).catch(er=>{D.breq=[];toast(er.message||'Could not load shop banners')})}
  const reqs=D.breq;
  const list=reqs===null?'<p class="mut">Loading your banners…</p>':reqs.length?`<div class="breq">${reqs.map(r=>{const [lbl,cls]=BREQ_STATUS[r.status]||[r.status,''];return `<div class="breqrow"><span class="breqimg"${r.image?` style="background-image:url('${esc(r.image)}')"`:''}></span><div><b>${esc(r.title)}</b><small class="mut">${esc(lbl)}${r.status==='rejected'&&r.reject_reason?' · '+esc(r.reject_reason):''}</small></div>${r.status==='pending'?`<button type="button" class="btn ghost sm" data-brw="${esc(r.id)}">Withdraw</button>`:`<span class="pill ${cls}">${esc(lbl)}</span>`}</div>`}).join('')}</div>`:'';
  return `<div class="card fs"><div class="chd"><h3>Shop banners</h3></div><div class="cb">
    <p class="mut">Banners appear at the top of your shop page. ShopNip checks each one before it goes live.</p>
    ${list}
    <div class="bnf" id="bannerf">
      <label class="fld"><span>Headline</span><input name="br_title" maxlength="80" placeholder="e.g. Back to school stationery"></label>
      <label class="fld"><span>Supporting line (optional)</span><input name="br_subtitle" maxlength="160" placeholder="e.g. Pens, pads and folders, ready to collect today"></label>
      <div class="row2"><label class="fld"><span>Button text</span><input name="br_cta" maxlength="30" value="Shop now"></label>
        <label class="fld"><span>Button goes to</span><select name="br_link">${BANNER_LINKS.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label></div>
      <label class="fld"><span>Banner photo (wide, 1200px or more, under 5MB)</span><input type="file" name="br_file" accept="image/*"></label>
      <div class="bnf-foot"><small class="mut">Up to 3 can wait for review at once.</small><button class="btn" type="button" data-brsend="1">Send for review</button></div>
    </div></div></div>`;
}
document.addEventListener('click',async e=>{
  const w=e.target.closest('[data-brw]');
  if(w){e.preventDefault();if(!confirm('Withdraw this banner request?'))return;try{await API.withdrawBannerReq(w.dataset.brw);D.breq=(D.breq||[]).filter(r=>String(r.id)!==String(w.dataset.brw));toast('Banner withdrawn');rerender()}catch(er){toast(er.message||'Could not withdraw')}return}
  const b=e.target.closest('[data-brsend]');if(!b)return;e.preventDefault();
  const box=document.getElementById('bannerf');if(!box||!D.shop)return;
  const g=k=>{const el=box.querySelector('[name="'+k+'"]');return el?String(el.value||'').trim():''};
  const file=box.querySelector('[name="br_file"]')?.files?.[0];
  const title=g('br_title');
  if(title.length<3)return toast('Add a headline (at least 3 characters)');
  if((D.breq||[]).filter(r=>r.status==='pending').length>=3)return toast('You already have 3 banners waiting for review');
  if(file&&!file.type.startsWith('image/'))return toast('Banner photo must be an image');
  if(file&&file.size>5e6)return toast('Image must be under 5MB');
  b.disabled=true;b.textContent='Sending…';
  try{
    let image=null;if(file){toast('Uploading photo…');image=await API.upload(file,'banner')}
    const row=await API.submitBannerReq({shop_id:D.shop.id,title,subtitle:g('br_subtitle')||null,cta:g('br_cta')||'Shop now',link:g('br_link')||'deals',image,theme:'teal'});
    D.breq=[row,...(D.breq||[])];toast('Sent for review. We will let you know when it is live');rerender();
  }catch(er){toast(er.message||'Could not send banner');b.disabled=false;b.textContent='Send for review'}
});

// Shop availability: open / temporarily closed (delivery_options.paused, same flag as Pause / busy) / permanently closed (delivery_options.closed_perm)
function shopAvail(){const s=D.shop||{},d=s.delivery_options||{};return d.closed_perm?'perm':(d.paused||d.busy)?'temp':'open'}
function availCard(){const s=D.shop;if(!s)return '';const a=shopAvail();
  const opts=[['open','Open (normal hours)','Customers can order during your opening hours'],['temp','Temporarily closed','Paused for a while. Shoppers see “Temporarily closed” and can’t order until you reopen'],['perm','Permanently closed','Shoppers see “Permanently closed” and can’t order. Switch back to Open any time']];
  const chip=a==='open'?'<span class="chip ok">OPEN</span>':a==='temp'?'<span class="chip low">TEMPORARILY CLOSED</span>':'<span class="chip">PERMANENTLY CLOSED</span>';
  return '<div class="card" id="shopavail" style="margin:0 0 16px"><div class="chd"><h3>Shop availability</h3>'+chip+'</div><div class="cb"><div style="display:grid;gap:8px">'+opts.map(([k,l,h])=>'<button type="button" class="btn '+(a===k?'':'ghost')+'" data-avail="'+k+'" aria-pressed="'+(a===k)+'" style="display:block;text-align:left;width:100%;padding:10px 14px" '+(D.ui.availBusy?'disabled':'')+'><b>'+(a===k?'✓ ':'')+l+'</b><small style="display:block;font-weight:500;opacity:.8">'+h+'</small></button>').join('')+'</div><small class="mut" style="display:block;margin-top:8px">Outside your opening hours your shop shows as closed automatically.</small></div></div>'}
async function setAvail(k){const s=D.shop;if(!s||!['open','temp','perm'].includes(k)||shopAvail()===k)return;
  if(k==='perm'&&!confirm('Mark your shop as permanently closed? Shoppers will see “Permanently closed” and can’t place orders. You can switch back to Open any time.'))return;
  const dop={...(s.delivery_options||{}),paused:k!=='open',closed_perm:k==='perm'};
  D.ui.availBusy=true;
  try{const x=await API.saveShop({id:s.id,delivery_options:dop});D.shop={...s,...x,delivery_options:dop};
    toast(k==='open'?'Your shop is open (normal hours)':k==='temp'?'Your shop is temporarily closed':'Your shop is marked permanently closed')}
  catch(er){toast(er.message||'Could not update shop availability')}
  D.ui.availBusy=false;rerender()}
// Billing & Invoices (ShopNip monthly merchant plan)
function billingCard(){const s=D.shop||{};
  const dd=String(s.dd_status||'none').toLowerCase(),sub=String(s.sub_status||'none').toLowerCase();
  const paid=s.dd_last_paid_at?Date.parse(s.dd_last_paid_at):0,fail=s.dd_failed_at?Date.parse(s.dd_failed_at):0;
  const fd=v=>{const t=Date.parse(v);return v&&!isNaN(t)?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):''};
  let label='Direct Debit not set up',cls='low';
  if(dd==='failed'||(fail&&fail>=paid)||['past_due','unpaid','incomplete_expired'].includes(sub)){label='Payment failed';cls=''}
  else if(dd==='active'||(paid&&paid>fail)||sub==='active'){label='Active';cls='ok'}
  else if(sub==='trialing'||(s.sub_trial_ends_at&&Date.parse(s.sub_trial_ends_at)>Date.now())){label='Trial';cls=''}
  else if(dd==='pending'||dd==='submitted'){label='Direct Debit pending';cls='low'}
  const method=(dd!=='none'||s.dd_subscription_id||paid)?'Direct Debit (Bacs)':(sub!=='none'||s.stripe_subscription_id)?'Card':'Not set up yet';
  const trial=s.sub_trial_ends_at&&Date.parse(s.sub_trial_ends_at)>Date.now();
  const row=(l,v)=>'<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--line)"><span class="mut">'+l+'</span><b style="text-align:right">'+v+'</b></div>';
  return '<div class="ph"><div><h2>Billing &amp; Invoices (ShopNip)</h2><p>Your monthly ShopNip merchant plan, payment method and invoices.</p></div></div>'+
  '<div class="cards"><div class="card"><div class="chd"><h3>ShopNip Merchant Plan</h3><span class="chip '+cls+'">'+label+'</span></div><div class="cb">'+
  row('Plan','ShopNip Merchant Plan — £10.00 / month')+
  row('Billed by','ShopNip')+
  row('Payment method',method)+
  (trial?row('Trial ends',fd(s.sub_trial_ends_at)):'')+
  (s.sub_current_period_end?row('Next billing date',fd(s.sub_current_period_end)):'')+
  (s.dd_last_paid_at?row('Last payment',fd(s.dd_last_paid_at)):'')+
  (dd==='failed'&&s.dd_failed_at?row('Payment failed on',fd(s.dd_failed_at)):'')+
  '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">'+(dd!=='active'&&dd!=='pending'?'<button type="button" class="btn" data-a="dd-setup">Set up Direct Debit (£10/mo)</button>':'')+((dd==='active'||dd==='pending'||s.stripe_customer_id)?'<button type="button" class="btn ghost" data-a="dd-portal">Manage Direct Debit</button>':'')+'</div>'+
  '<p class="mut" style="margin:10px 0 0">Questions about billing? Email <a href="mailto:'+esc(MAIL)+'">'+esc(MAIL)+'</a>.</p></div></div>'+
  '<div class="card"><div class="chd"><h3>Invoices</h3></div><div class="cb"><div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><b>ShopNip Merchant Plan · '+new Date().toLocaleDateString('en-GB',{month:'long',year:'numeric'})+'</b><div class="mut">£10.00 · '+label+'</div></div><button type="button" class="btn sm" data-a="print-inv">Download / Print PDF Invoice</button></div></div></div></div>'}
PAGES.billing=()=>billingCard();
// =================== events / realtime ===================
function rerender(){const y=scrollY,a=document.activeElement,id=a?.id,pos=a?.selectionStart;render();if(id){const n=document.getElementById(id);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch{}}}scrollTo(0,y)}
// v138: loud multi-tone incoming-order chime (Web Audio, no file). Audio unlocks on the first click/tap in the dashboard.
 let sctx=null;function sAC(){try{if(!sctx)sctx=new (window.AudioContext||window.webkitAudioContext)();if(sctx.state==='suspended')sctx.resume()}catch{}return sctx}
 document.addEventListener('pointerdown',()=>sAC(),true);document.addEventListener('keydown',()=>sAC(),true);
 const soundOn=()=>{try{return localStorage.nb_seller_sound!=='off'}catch{return true}};
 function ding(force){if(!force&&!soundOn())return;try{const c=sAC();if(!c)return;const t0=c.currentTime+.02;
   [[0,880],[.18,1175],[.36,1568],[.72,880],[.90,1175],[1.08,1568]].forEach(([dt,f])=>{const o=c.createOscillator(),g=c.createGain(),t=t0+dt;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.6,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.32);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.34)})}catch{}}
 function newOrderBanner(o){document.getElementById('snNewOrd')?.remove();const d=document.createElement('div');d.id='snNewOrd';d.setAttribute('role','alert');
   d.style.cssText='position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:12px;background:#0f766e;color:#fff;padding:12px 16px;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.25);font:600 14px system-ui,sans-serif;max-width:calc(100vw - 24px)';
   d.innerHTML='<span style="font-size:22px">🔔</span><div><b>New order '+esc(o.order_number||'')+'</b><div style="font-weight:500;opacity:.9">'+esc(o.customer_name||'Customer')+' · '+gbp(o.total||0)+' · '+(o.fulfilment==='delivery'?'Delivery':'Click & collect')+'</div></div><button type="button" data-snopen="'+esc(o.id)+'" style="border:0;border-radius:10px;padding:8px 12px;font-weight:800;background:#fff;color:#0f766e;cursor:pointer">Open order</button><button type="button" data-snx aria-label="Dismiss" style="border:0;background:none;color:#fff;font-size:20px;cursor:pointer">×</button>';
   document.body.appendChild(d);clearTimeout(d._t);d._t=setTimeout(()=>d.remove(),30000)}
 document.addEventListener('click',e=>{const t=e.target.closest('[data-snopen],[data-snx],[data-snsound]');if(!t)return;
   if(t.hasAttribute('data-snx')){document.getElementById('snNewOrd')?.remove();return}
   if(t.hasAttribute('data-snsound')){e.preventDefault();const on=!soundOn();try{localStorage.nb_seller_sound=on?'on':'off'}catch{}if(on)ding(true);toast(on?'Sound alerts on':'Sound alerts muted');rerender();return}
   const id=t.dataset.snopen;document.getElementById('snNewOrd')?.remove();if(location.hash!=='#orders')location.hash='orders';setTimeout(()=>{D.ui.drawer=id;rerender()},60)});
 const _rrSound=render;render=function(){const x=_rrSound.apply(this,arguments);try{const tb=document.querySelector('header.tb .in');if(tb&&D.shop&&!tb.querySelector('[data-snsound]')){const b=document.createElement('button');b.type='button';b.className='btn ghost sm';b.setAttribute('data-snsound','');b.style.marginLeft='auto';b.textContent=soundOn()?'🔔 Sound alerts: On':'🔕 Sound alerts: Muted';b.title='Turn the incoming-order chime on or off';const bell=tb.querySelector('a.ib[href="#orders"]');if(bell)tb.insertBefore(b,bell);else tb.appendChild(b)}}catch(_){}return x};
function alertNew(o){ding();D.ui.newIds.add(o.id);toast('New order '+(o.order_number||'')+' · '+gbp(o.total));try{newOrderBanner(o)}catch(_){}
  try{if(Notification.permission==='granted'&&document.hidden)new Notification('New ShopNip order',{body:(o.order_number||'')+' · '+gbp(o.total),icon:'icon-192.png'})}catch{}}
async function onExpired(){try{if(window.REL&&REL.expireDue)await REL.expireDue();if(!MOCK)D.O=await API.orders();rerender()}catch(_){rerender()}}
function startSellerClocks(){if(window._nbSellClock)return;window._nbSellClock=setInterval(()=>{if(window.REL&&REL.paintAcceptClocks)REL.paintAcceptClocks();
  const due=[...document.querySelectorAll('[data-accept-clock]')].filter(el=>!el.dataset.zeroed&&+el.dataset.deadline&&+el.dataset.deadline<=Date.now());
  if(due.length){due.forEach(el=>el.dataset.zeroed='1');onExpired()}},1000)}
async function onLive(ev){const was=new Set(D.O.map(o=>o.id)),n=ev.new||{};try{D.O=await API.orders()}catch{}
  // v139: alert only when an order becomes visible to the shop (card orders: when the card gets authorised)
  const fresh=n.id&&!was.has(n.id)&&D.O.some(o=>o.id===n.id)&&!cardWait(n)&&(ev.eventType==='INSERT'||ev.eventType==='UPDATE');
  if(fresh&&n.status==='placed')alertNew(n);rerender()}
async function setStatus(id,st){let note=null,pack=null;if(st==='rejected'){note=window.REL&&REL.askRejectReason?await REL.askRejectReason():prompt('Reason for rejecting (shown to the customer)','Sorry, we can’t fulfil this order right now');if(note===null)return}
  else if(st==='cancelled'){pack=window.CancelBox?await CancelBox.ask('seller'):null;if(!pack)return;note=pack.note}
  try{await API.status(id,st,note,pack);D.O=await API.orders();if(DEAD.includes(st))D.L=await API.listings();toast('Order '+LBL[st].toLowerCase());rerender()}catch(e){toast(e.message||'Could not update order')}}
const saveT={};
function saveField(inp){const tr=inp.closest('[data-l-id]'),id=tr.dataset.lId,f=inp.dataset.f,l=D.L.find(x=>x.id===id);if(!l)return;
  if(f==='discontinued'){const on=inp.checked,ch=on?{discontinued:true,active:false,stock:0}:{discontinued:false};
    clearTimeout(saveT[id+f]);saveT[id+f]=setTimeout(async()=>{try{await API.updListing(id,ch);Object.assign(l,ch);toast(on?'Marked discontinued':'Restored from discontinued');rerender()}catch(e){
      if(/discontinued|column/i.test(e.message||'')){try{if(on){await API.updListing(id,{active:false,stock:0});Object.assign(l,{discontinued:true,active:false,stock:0});toast('Hidden & stock set to 0 (run DB migration to save Discontinued permanently)');rerender()}else{l.discontinued=false;rerender()}}catch(e2){toast(e2.message||'Could not save')}}else toast(e.message||'Could not save')}},0);return}
  let v=f==='active'?inp.checked:inp.value===''?null:+inp.value;if(f==='stock')v=Math.max(0,Math.round(v||0));if(f==='retail_price'&&!(v>0)){inp.value=+l.retail_price>0?(+l.retail_price).toFixed(2):'';return toast('Enter a price above £0')}
  if(f==='active'&&v&&!(+l.retail_price>0)){inp.checked=false;return toast('Set a price above £0 before switching this live')}
  if(f==='compare_at_price'&&v!==null&&v<=+l.retail_price){toast('“Was” price must be higher than the retail price');inp.value=l.compare_at_price?(+l.compare_at_price).toFixed(2):'';return}
  const ch=f==='active'&&v&&l.discontinued?{active:true,discontinued:false}:{[f]:v};
  clearTimeout(saveT[id+f]);saveT[id+f]=setTimeout(async()=>{try{await API.updListing(id,ch);Object.assign(l,ch);toast('Saved');if(f==='active'||f==='stock')rerender()}catch(e){toast(e.message||'Could not save')}},f==='active'?0:400)}
document.addEventListener('click',async e=>{const t=e.target.closest('a,button,[data-o],.bg,.iq');if(!t)return;const d=t.dataset;
  if(d.jump){e.preventDefault();document.getElementById(d.jump)?.scrollIntoView({behavior:'smooth'});return}
  if(d.pf&&t.tagName==='A'){D.ui.pf=d.pf;return}
  if(d.a==='menu'){e.preventDefault();$('#side')?.classList.toggle('open');document.body.classList.toggle('sbo');return}
  if(d.a==='menu-close'||t.closest('.side a')){$('#side')?.classList.remove('open');document.body.classList.remove('sbo');if(d.a==='menu-close')return}
  if(d.stq!=null){e.preventDefault();const tr=t.closest('[data-l-id]');if(!tr)return;const id=tr.dataset.lId,l=D.L.find(x=>x.id===id),n=+d.stq;if(!l)return;
    try{await API.updListing(id,{stock:n});l.stock=n;toast('Stock set to '+n);rerender()}catch(er){toast(er.message||'Could not save')}return}
  if(d.a==='psave'){e.preventDefault();const tr=t.closest('[data-l-id]');if(!tr)return;const id=tr.dataset.lId,l=D.L.find(x=>x.id===id);if(!l)return;
    const rp=+(tr.querySelector('[data-f=retail_price]')?.value||0),wpRaw=tr.querySelector('[data-f=compare_at_price]')?.value,st=tr.querySelector('[data-f=stock]')?Math.max(0,Math.round(+tr.querySelector('[data-f=stock]').value||0)):(isFood()?Math.max(+l.stock||0,9999):0);
    if(!(rp>0))return toast('Enter a price above £0');const wp=wpRaw===''||wpRaw==null?null:+wpRaw;if(wp!==null&&wp<=rp)return toast('“Was” price must be higher than retail price');
    try{await API.updListing(id,{retail_price:rp,compare_at_price:wp,stock:st});l.retail_price=rp;l.compare_at_price=wp;l.stock=st;toast('Saved');rerender()}catch(er){toast(er.message||'Could not save')}return}
  if(d.a==='dd-setup'||d.a==='dd-portal'){e.preventDefault();if(!sb||MOCK)return toast('Direct Debit is available on the live site');
    t.disabled=true;try{const {data,error}=await sb.functions.invoke('shop-direct-debit',{body:d.a==='dd-portal'?{portal:true}:{}});
      if(error)throw new Error(error.message||'Could not open Direct Debit');if(data&&data.error)throw new Error(data.error);
      if(data&&data.url)location.href=data.url;else toast(data&&data.already?'Direct Debit is already set up':'Direct Debit is not enabled yet');
    }catch(er){toast(er.message||'Could not open Direct Debit')}finally{t.disabled=false}return}
  if(d.a==='print-inv'){e.preventDefault();const s=D.shop||{},now=new Date(),per=now.toLocaleDateString('en-GB',{month:'long',year:'numeric'}),invNo='SN-'+now.getFullYear()+String(now.getMonth()+1).padStart(2,'0')+'-'+String(s.id||'SHOP').slice(0,6).toUpperCase();
    const stLbl=(s.dd_status==='active'||s.sub_status==='active')?'Paid / Active':(s.dd_status==='pending'?'Direct Debit pending':'Due / Not set up');
    const w=window.open('','_blank','width=780,height=900');if(!w)return toast('Allow pop-ups to print the invoice');
    w.document.write('<!doctype html><html><head><title>Invoice '+invNo+'</title><style>body{font:14px/1.5 system-ui,sans-serif;color:#0f172a;max-width:680px;margin:32px auto;padding:0 20px}h1{margin:0;color:#0f766e}table{width:100%;border-collapse:collapse;margin:24px 0}th,td{padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:left}.num{text-align:right}.box{display:flex;justify-content:space-between;gap:20px;margin:20px 0}.pill{display:inline-block;padding:3px 10px;border-radius:999px;background:#ecfdf5;color:#065f46;font-weight:700;font-size:12px}@media print{.noprint{display:none}}</style></head><body>'+
      '<div class="box"><div><h1>ShopNip</h1><div>Suman Bros (Wholesale) Limited<br>Crown House, Otterspool Way, Watford WD25 8HL<br>hello@shopnip.co.uk</div></div><div style="text-align:right"><b>INVOICE '+invNo+'</b><br>Date: '+now.toLocaleDateString('en-GB')+'<br>Period: '+per+'<br><span class="pill">'+stLbl+'</span></div></div>'+
      '<div style="margin:20px 0;padding:12px;background:#f8fafc;border-radius:10px"><b>Billed to:</b><br>'+esc(s.name||'Shop')+'<br>'+esc([s.address,s.postcode].filter(Boolean).join(', '))+'</div>'+
      '<table><thead><tr><th>Description</th><th>Period</th><th class="num">Amount</th></tr></thead><tbody><tr><td>ShopNip Merchant Plan (Monthly)</td><td>'+per+'</td><td class="num">£10.00</td></tr><tr><td colspan="2" class="num"><b>Total</b></td><td class="num"><b>£10.00</b></td></tr></tbody></table>'+
      '<p style="color:#64748b;font-size:12px">Payment method: UK Direct Debit (Bacs) · 0% commission on orders.</p><button class="noprint" onclick="window.print()" style="padding:10px 16px;background:#0f766e;color:#fff;border:0;border-radius:8px;font-weight:700;cursor:pointer">Print / Save as PDF</button></body></html>');
    w.document.close();setTimeout(()=>{try{w.print()}catch(_){}},250);return}
  if(d.cptog||d.cpdel){e.preventDefault();const code=d.cptog||d.cpdel,s=D.shop,dop=structuredClone(s.delivery_options||{});
    dop.coupons=(dop.coupons&&typeof dop.coupons==='object'&&!Array.isArray(dop.coupons))?dop.coupons:{};
    dop.coupons_paused=(dop.coupons_paused&&typeof dop.coupons_paused==='object')?dop.coupons_paused:{};
    if(d.cpdel){delete dop.coupons[code];delete dop.coupons_paused[code]}
    else if(dop.coupons[code]!=null){dop.coupons_paused[code]=dop.coupons[code];delete dop.coupons[code]}
    else if(dop.coupons_paused[code]!=null){dop.coupons[code]=dop.coupons_paused[code];delete dop.coupons_paused[code]}
    try{const x=await API.saveShop({id:s.id,delivery_options:dop});D.shop={...s,...x,delivery_options:dop};toast(d.cpdel?'Coupon deleted':'Coupon updated');rerender()}catch(er){toast(er.message||'Could not update coupon')}return}
  if(d.a==='close'){D.ui.drawer=null;D.ui.cat=false;rerender();return}
  if(d.avail){e.preventDefault();setAvail(d.avail);return}
  if(d.a==='stripe'){e.preventDefault();if(!window.NBPay){D.ui.stripeErr='Card payments are not loaded';return rerender()}
    D.ui.stripeBusy=true;D.ui.stripeErr='';rerender();
    try{await NBPay.connect();if(MOCK){D.ui.stripeBusy=false;rerender()}else{D.shop=await API.myShop();D.ui.stripeBusy=false;rerender()}}
    catch(er){D.ui.stripeBusy=false;D.ui.stripeErr=er.message||'Could not connect Stripe';toast(D.ui.stripeErr);rerender()}return}
  if(d.a==='crefund'){e.preventDefault();const amt=Math.round(+(document.getElementById('cr_amt')?.value||0)*100)/100,why=(document.getElementById('cr_why')?.value||'').trim(),o=D.O.find(x=>x.id===d.id);if(!o)return;
    const toWallet=(document.querySelector('input[name=rdest]:checked')||{}).value==='wallet',left=cardLeft(o),who=o.customer_name||'the customer';
    if(!(amt>0))return toast('Enter a refund amount');if(amt>left+0.001)return toast('You can refund at most '+gbp(left));
    if(!confirm(toWallet?`Refund ${gbp(amt)} to ${who}’s ShopNip wallet instead of their card? The money comes from your Stripe balance and the customer can spend it on ShopNip straight away.`:`Refund ${gbp(amt)} to ${who}’s card?`))return;
    t.disabled=true;try{if(toWallet)await API.cardToWallet(d.id,amt,why);else await NBPay.refund(d.id,amt);if(!MOCK)D.O=await API.orders();toast(gbp(amt)+(toWallet?' refunded to the customer’s ShopNip wallet':' refunded to the card'));rerender()}catch(er){toast(er.message||'Refund failed');t.disabled=false}return}
  if(d.a==='wref'){e.preventDefault();const amt=Math.round(+(document.getElementById('wr_amt')?.value||0)*100)/100,why=(document.getElementById('wr_why')?.value||'').trim(),o=D.O.find(x=>x.id===d.id);if(!o)return;
    if(!confirm(`Refund ${gbp(amt)} to ${o.customer_name||'the customer'}’s ShopNip wallet? This is store credit, not a card refund.`))return;t.disabled=true;try{await API.walletRefund(d.id,amt,why);D.O=await API.orders();toast(gbp(amt)+' refunded to the customer’s ShopNip wallet');rerender()}catch(er){toast(er.message||'Refund failed');t.disabled=false}return}
  if(d.a==='relogin'){e.preventDefault();try{await API.signOut()}catch(_){}try{window.clearUserLocalState&&clearUserLocalState();localStorage.setItem('nb_uid','guest')}catch(_){}D.user=null;D.shop=null;D.ui.amsg='';if(location.hash==='#login')render();else location.hash='login';return}
  if(d.a==='logout'){e.preventDefault();await API.signOut();try{window.clearUserLocalState&&clearUserLocalState();localStorage.setItem('nb_uid','guest')}catch(_){}if(MOCK)location.href='seller.html'+location.search;else{D.user=null;location.hash='';render()}return}
  if(d.a==='notif'){Notification.requestPermission().then(rerender);return}
  if(d.a==='sim'){const L=D.L.filter(l=>l.active),n=1000+D.O.length+1,it=[L[n%L.length],L[(n*3)%L.length]],sub=it[0].retail_price*2+it[1].retail_price,ts=new Date().toISOString();
    const o={id:'o'+n,order_number:'NB-'+n,shop_id:D.shop.id,customer_name:'New Customer',customer_phone:'07700 900999',fulfilment:'collect',status:'placed',subtotal:sub,delivery_fee:0,total:sub,payment_method:'pay_on_collection',created_at:ts,
      order_items:[{listing_id:it[0].id,sku:it[0].sku,name:it[0].name,image:it[0].image,unit_price:it[0].retail_price,qty:2},{listing_id:it[1].id,sku:it[1].sku,name:it[1].name,image:it[1].image,unit_price:it[1].retail_price,qty:1}],order_events:[{status:'placed',at:ts}]};
    M.O.unshift(o);try{window.P33&&P33.notifyShop(D.shop,o,{toast:true})}catch(_){ }onLive({eventType:'INSERT',new:o});return}
  if(d.st){e.stopPropagation();setStatus(d.id,d.st);return}
  if(d.collect){e.preventDefault();e.stopPropagation();collect(d.collect);return}
  if(d.a==='vclear'){e.preventDefault();D.ui.vq='';rerender();return}
  if(d.a==='shophere'){e.preventDefault();if(!navigator.geolocation)return toast('Type the postcode and we will use its centre');
    navigator.geolocation.getCurrentPosition(p=>{const i=document.querySelector('#setf [name=postcode]');if(i){i.dataset.lat=p.coords.latitude;i.dataset.lng=p.coords.longitude;i.dataset.src='device'}const ok=document.querySelector('#pcok');if(ok)ok.textContent='Precise location saved. Press Save changes.';toast('Precise location ready to save')},()=>toast('We could not get this device’s location. The postcode centre will be used.'));return}
  if(d.rf){D.ui.rf=d.rf;rerender();return}
  if(d.rful){D.ui.rful=d.rful;rerender();return}
  if(d.radd){const r=(D.R||[]).find(x=>x.sku===d.radd);if(!r)return;D.ui.rm={...D.ui.rm,[r.sku]:r};D.ui.rb={...D.ui.rb,[r.sku]:r.suggested_qty||1};rerender();return}
  if(d.rdelta){const sku=d.sku,row=(D.R||[]).find(x=>x.sku===sku);if(row)D.ui.rm={...D.ui.rm,[sku]:row};const n=Math.max(0,Math.min(999,(+D.ui.rb[sku]||0)+(+d.rdelta)));if(n)D.ui.rb={...D.ui.rb,[sku]:n};else{const b={...D.ui.rb};delete b[sku];D.ui.rb=b}rerender();return}
  if(d.a==='rplace'){e.preventDefault();const bask=rBasket();if(!bask.n||D.ui.rbusy)return;if(!confirm('Place this order with Suman Bros for '+gbp(bask.tot)+'? You pay on your Suman Bros account.'))return;
    D.ui.rbusy=true;rerender();try{const res=await API.placeRestock(bask.items.map(i=>({sku:i.sku,qty:i.qty})),D.ui.rful||'delivery');D.ui.rb={};D.ui.rm={};D.R=null;toast((res&&res.order_number||'Order')+' placed with Suman Bros · '+gbp(res&&res.total||bask.tot));await loadRestock(true)}catch(er){toast(er.message||'Could not place the order')}finally{D.ui.rbusy=false;rerender()}return}
  if(d.gdeal){D.ui.gdeal=d.gdeal;rerender();return}
  if(d.a==='gdeal'||d.a==='gmsg'){e.preventDefault();const n=(D.G||[]).length;if(!n||D.ui.gbusy)return;
    const deal=d.a==='gdeal'&&D.L.find(x=>x.id===D.ui.gdeal);const msg=d.a==='gmsg'?(D.ui.gmsg||'').trim():'';
    if(d.a==='gdeal'&&!deal)return toast('Choose a deal first');if(d.a==='gmsg'&&!msg)return toast('Write a short message first');
    if(!confirm(d.a==='gdeal'?('Text this deal to '+n+' opted-in regular'+(n===1?'':'s')+'?'):('Send this text to '+n+' opted-in regular'+(n===1?'':'s')+'?')))return;
    D.ui.gbusy=true;rerender();
    try{const res=await API.messageRegulars(d.a==='gdeal'?{listing_id:deal.id}:{message:msg});const sent=res&&res.sent!=null?res.sent:n;toast(sent?('Text sent to '+sent+' opted-in regular'+(sent===1?'':'s')):'No opted-in regulars could be texted')}
    catch(er){toast(er.message||'Could not send the text')}finally{D.ui.gbusy=false;rerender()}return}
  if(d.of){D.ui.of=d.of;rerender();return}if(d.pf){D.ui.pf=d.pf;D.ui.pn=60;rerender();return}
  if(d.a==='pmore'){D.ui.pn+=60;rerender();return}
  if(d.a==='addcat'){D.ui.cat=true;D.ui.cq='';rerender();catalog().then(rerender);return}
  if(d.add){const p=(D.cat||[]).find(x=>x.sku===d.add);if(!p)return;try{const l=await API.addListing({shop_id:D.shop.id,sku:p.sku,name:p.name,image:p.images?.[0]||null,category:p.category,trade_price:+p.trade_price||0,retail_price:Math.round((+p.trade_price||1)*1.6*20)/20,stock:0,active:false,source:'manual',...autoCat(p)});D.L.unshift(l);toast('Added. Set price and stock, then switch it live');rerender()}catch(er){toast(er.message)}return}
  if(d.deal||d.end){const id=d.deal||d.end,l=D.L.find(x=>x.id===id),ch=d.deal?{compare_at_price:l.retail_price,retail_price:Math.round(l.retail_price*90)/100}:{retail_price:+l.compare_at_price>0?+l.compare_at_price:l.retail_price,compare_at_price:null};
    try{await API.updListing(id,ch);Object.assign(l,ch);toast(d.deal?'Deal started':'Deal ended');rerender()}catch(er){toast(er.message)}return}
  if(d.o&&!e.target.closest('button,a')){D.ui.drawer=d.o;rerender()}});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='cr_amt'){const b=document.querySelector('[data-a="crefund"]');if(b)b.textContent='Refund '+gbp(Math.max(0,+t.value||0));return}if(t.id==='oq'){D.ui.oq=t.value;rerender()}else if(t.id==='pq'){D.ui.pq=t.value;D.ui.pn=60;rerender()}else if(t.id==='cq'){D.ui.cq=t.value;rerender()}
  else if(t.id==='gmsg'){D.ui.gmsg=t.value;clearTimeout(D.ui.gt);D.ui.gt=setTimeout(rerender,250)}
  else if(t.id==='rq'){D.ui.rq=t.value;clearTimeout(D.ui.rt);D.ui.rt=setTimeout(()=>{D.R=null;loadRestock(true).then(rerender)},280)}
  else if(t.dataset.rqty){const sku=t.dataset.rqty,n=Math.max(0,Math.min(999,+t.value||0));if(n)D.ui.rb={...D.ui.rb,[sku]:n};else{const b={...D.ui.rb};delete b[sku];D.ui.rb=b}clearTimeout(D.ui.rqto);D.ui.rqto=setTimeout(rerender,250)}});
document.addEventListener('change',async e=>{const t=e.target;if(t.dataset.gdeal){D.ui.gdeal=t.dataset.gdeal;rerender();return}
  if(t.name==='rdest'){D.ui.rdest=t.value;t.closest('.rdest')?.querySelectorAll('.rdo').forEach(l=>l.classList.toggle('on',l.contains(t)));return}if(t.dataset.f){saveField(t);return}
  if(t.name==='postcode'&&t.form?.id==='setf'){const pc=t.value.trim();try{const r=await fetch('https://api.postcodes.io/postcodes/'+encodeURIComponent(pc)).then(r=>r.json());if(r.result){t.dataset.lat=r.result.latitude;t.dataset.lng=r.result.longitude;t.dataset.src='postcode';t.value=r.result.postcode;$('#pcok').textContent='Location found from postcode ✓'}else $('#pcok').textContent='Postcode not found'}catch{}}
  if(t.dataset.up&&t.files[0]){const f=t.files[0];if(f.size>5e6)return toast('Image must be under 5MB');try{toast('Uploading…');const url=await API.upload(f,t.dataset.up),k=t.dataset.up+'_url';const s=await API.saveShop({id:D.shop.id,[k]:url});D.shop={...D.shop,...s,[k]:url};toast('Image updated');rerender()}catch(er){toast(er.message||'Upload failed')}}});
document.addEventListener('submit',async e=>{const f=e.target;if(f.id==='authf'||f.hasAttribute('data-authf')){e.preventDefault();const F=new FormData(f),su=f.dataset.mode==='signup',b=f.querySelector('button');b.disabled=true;b.textContent='Please wait…';D.ui.busy=true;D.ui.amsg='';
   try{const email=F.get('email').trim(),pw=F.get('pw');if(su){const w=(F.get('want')||'').trim();try{if(w)localStorage.nb_want=w;else delete localStorage.nb_want}catch(_){}}const r=su?await API.signUp(email,pw,(F.get('name')||'').trim()):await API.signIn(email,pw);
    if(su){try{window.nbTrackSignUp&&nbTrackSignUp()}catch(_){}}
    if(su&&!r.session){D.ui.busy=false;D.ui.aok=true;D.ui.amsg='Check your email and tap the link to confirm. It brings you back here to register your shop.';location.hash='login';render();return}
    await load();
    if(!su&&!D.shop&&!(await isAdmin())){try{await API.signOut()}catch(_){}try{window.clearUserLocalState&&clearUserLocalState();localStorage.setItem('nb_uid','guest')}catch(_){}
      D.user=null;D.shop=null;D.ui.busy=false;D.ui.aok=false;D.ui.amsg='No seller account found for this email. Please sign in with a seller account or register your shop.';
      if(location.hash!=='#login')location.hash='login';render();return}
    D.ui.busy=false;toast(su?'Seller account created':'Signed in');landSeller(su)}
   catch(er){D.ui.busy=false;D.ui.aok=false;D.ui.amsg=er.message||'Something went wrong';render()}return}
  if(f.id==='regf'){e.preventDefault();const F=new FormData(f),b=f.querySelector('button[type=submit]');b.disabled=true;b.textContent='Submitting…';
   try{const pc=(F.get('postcode')||'').trim();const j=await fetch('https://api.postcodes.io/postcodes/'+encodeURIComponent(pc.replace(/\s+/g,''))).then(r=>r.json()).catch(()=>({}));if(!j.result)throw new Error('We could not find that UK postcode.');
    const del=!!F.get('delivery'),col=!!F.get('collect');if(!col&&!del)throw new Error('Choose click & collect, delivery or both.');if(del){const ds=(F.get('delivery_start')||'').trim(),de=(F.get('delivery_end')||'').trim();if(ds&&de&&de<=ds)throw new Error('Delivery end time must be after the start time.');}
    const hrs=f.querySelector('[name=r_hours],#r_hours');    const r={name:F.get('name').trim(),address:F.get('address').trim(),postcode:j.result.postcode,lat:j.result.latitude,lng:j.result.longitude,location_source:'postcode',location_set_at:new Date().toISOString(),phone:(F.get('phone')||'').trim(),opening_hours:(hrs?hrs.value:(F.get('opening_hours')||'')).trim(),bluepark_customer_email:F.get('trade').trim().toLowerCase()||null,requested_products:(F.get('want')||'').trim()||null,terms_accepted_at:F.get('terms')?new Date().toISOString():null,terms_version:F.get('terms')?(CFG.SELLER_TERMS_VERSION||'2026-12'):null,delivery_options:{collect:col,delivery:del,delivery_radius_miles:del?3:0,delivery_fee:del?2.5:0,prep_minutes:15,order_cutoff:del?((F.get('order_cutoff')||'14:00').trim()):null,delivery_start:del?((F.get('delivery_start')||'15:00').trim()):null,delivery_end:del?((F.get('delivery_end')||'19:00').trim()):null}};
    if(!F.get('terms'))throw new Error('Tick I agree to the ShopNip seller terms to register your shop.');
    const tryCreate=async()=>{try{return await API.createShop(r)}catch(er){const m=er.message||'';if(/terms_/.test(m)&&('terms_accepted_at' in r)){delete r.terms_accepted_at;delete r.terms_version;return tryCreate()}if(/location_source|location_set_at/.test(m)){delete r.location_source;delete r.location_set_at;return tryCreate()}if(/requested_products/.test(m)&&('requested_products' in r)){delete r.requested_products;return tryCreate()}throw er}};
    const x=await tryCreate();
    try{delete localStorage.nb_want}catch(_){}D.ui.amsg='';await load().catch(()=>{});if(!D.shop)D.shop=x;toast('Shop submitted for approval');location.hash='overview'}
   catch(er){b.disabled=false;b.textContent='Submit for approval';D.ui.aok=false;D.ui.amsg=er.message||'Could not register';render()}return}
  if(f.id==='setf'){e.preventDefault();const F=new FormData(f),s=D.shop,pcI=f.postcode;
   const alertMobile=(F.get('alert_mobile')||'').trim();
   const order_alerts={sms:!!F.get('alert_sms'),whatsapp:!!F.get('alert_whatsapp'),call:!!F.get('alert_call'),mobile:alertMobile};
   if((order_alerts.sms||order_alerts.whatsapp||order_alerts.call)&&!(window.P33&&P33.toE164(alertMobile))){toast('Enter a UK mobile number for order alerts, for example 07700 900123');return}
   const ownDrv=!!F.get('own_driver_delivery'),delOn=!!(F.get('delivery')||ownDrv),dStart=(F.get('delivery_start')||'').trim(),dEnd=(F.get('delivery_end')||'').trim();if(delOn&&dStart&&dEnd&&dEnd<=dStart){toast('Delivery end time must be after the start time');return}
   const prep=Math.min(90,Math.max(5,+F.get('prep_minutes')||15));
   const r={id:s.id,name:F.get('name').trim(),phone:F.get('phone').trim(),address:F.get('address').trim(),postcode:F.get('postcode').trim().toUpperCase(),opening_hours:F.get('opening_hours').trim(),bluepark_customer_email:F.get('bluepark_customer_email').trim().toLowerCase(),
    delivery_options:{...(s.delivery_options||{}),shop_type:F.get('shop_type')||null,collect:!!F.get('collect'),own_driver_delivery:ownDrv,delivery:delOn,delivery_radius_miles:+F.get('delivery_radius_miles')||0,delivery_fee:+F.get('delivery_fee')||0,prep_minutes:prep,order_cutoff:(F.get('order_cutoff')||'').trim()||null,delivery_start:(F.get('delivery_start')||'').trim()||null,delivery_end:(F.get('delivery_end')||'').trim()||null,order_alerts}};
   if(pcI.dataset.lat){r.lat=+pcI.dataset.lat;r.lng=+pcI.dataset.lng;r.location_source=pcI.dataset.src||'device';r.location_set_at=new Date().toISOString()}
   else if(!s.lat){try{const g=await fetch('https://api.postcodes.io/postcodes/'+encodeURIComponent(r.postcode)).then(x=>x.json());if(g.result){r.lat=g.result.latitude;r.lng=g.result.longitude;r.postcode=g.result.postcode;r.location_source='postcode';r.location_set_at=new Date().toISOString()}}catch(_){}}
   if(r.bluepark_customer_email!==(s.bluepark_customer_email||'')){if(!confirm('Changing your wholesale email sends your shop for re-approval. Continue?'))return;r._tradeChanged=true}
   try{let x;try{x=await API.saveShop(r)}catch(er){if(!/location_source|location_set_at/.test(er.message||''))throw er;delete r.location_source;delete r.location_set_at;x=await API.saveShop(r)}D.shop={...s,...x};toast('Shop settings saved');rerender()}catch(er){toast(er.message||'Could not save')}}});
document.addEventListener('change',e=>{if(e.target&&e.target.matches('[data-reg-del]')){const b=document.getElementById('reg-del-sched');if(b)b.style.display=e.target.checked?'block':'none'}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(D.ui.drawer||D.ui.cat)){D.ui.drawer=null;D.ui.cat=false;rerender()}});
const _local=location.hostname==='127.0.0.1'||location.hostname==='localhost'||location.hostname==='::1';
if('serviceWorker' in navigator&&!MOCK&&!_local)navigator.serviceWorker.register('sw.js').catch(()=>{});
window.NBSeller={D,API,render,rerender,PAGES,TITLE,DASH,I,M,MOCK,sb,catalog,svg,esc,gbp,gbp0,toast,keep,LOW,DEAD,OPEN,LBL,chip,nexts,actBtns,when,ago,canRestock,SUMAN};
if(!MOCK)catalog().then(()=>{if(!page())rerender()});else catalog();
boot();
/* sign-out on index.html (shared Supabase session) signs this tab out too */
addEventListener('storage',e=>{if((e.key&&/^sb-.*auth-token$/.test(e.key)&&!e.newValue)||(e.key==='nb_mock_out'&&e.newValue))location.reload()});


// P1: quick-save on Enter/blur + coupon code submit
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.matches('[data-l-id] input[data-f]')){e.preventDefault();e.target.closest('[data-l-id]')?.querySelector('[data-a=psave]')?.click()}});
document.addEventListener('focusout',e=>{if(e.target&&e.target.matches('[data-l-id] input[data-f]'))saveField(e.target)});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pcat]');if(!b||!MCS())return;e.preventDefault();e.stopPropagation();
  const l=D.L.find(x=>x.id===b.dataset.pcat);if(!l)return;const r=MasterCats.resolve(l);
  const s=document.createElement('select');s.className='pcatsel';s.dataset.pcatsel=l.id;s.setAttribute('aria-label','Category for '+l.name);
  s.innerHTML=MasterCats.pairOptionsHTML(r.cat,r.sub,D.shop);b.replaceWith(s);s.focus();
  s.addEventListener('blur',()=>{if(!s.dataset.saving)rerender()},{once:true})},true);
document.addEventListener('change',async e=>{const t=e.target;
  if(t.matches&&t.matches('[data-pcatf]')){D.ui.pcat=t.value;rerender();return}
  if(!(t.matches&&t.matches('[data-pcatsel]')))return;
  const l=D.L.find(x=>x.id===t.dataset.pcatsel),[c,s]=String(t.value).split('/');if(!l||!c)return;
  t.dataset.saving='1';const ch={master_category_slug:c,subcategory_slug:s||null,category_source:'manual'};
  try{await API.updListing(l.id,ch);Object.assign(l,ch);if(MasterCats.isAgeRestrictedCat(c))l.age_restricted=true;
    toast('Moved to '+(MasterCats.subName(c,s)||MasterCats.catName(c)))}
  catch(er){toast(er.message||'Could not save the category')}
  rerender()},true);
document.addEventListener('submit',async e=>{if(e.target&&e.target.id==='cpform'){e.preventDefault();const fd=new FormData(e.target);
  const code=String(fd.get('code')||'').trim().toUpperCase().replace(/[^A-Z0-9_-]/g,'');const kind=fd.get('kind');const val=+fd.get('val'),min=Math.max(0,+fd.get('min')||0);
  if(!code||!(val>0))return toast('Enter a valid coupon code and value');
  const s=D.shop,dop=structuredClone(s.delivery_options||{});
  dop.coupons=(dop.coupons&&typeof dop.coupons==='object'&&!Array.isArray(dop.coupons))?dop.coupons:{};
  dop.coupons_paused=(dop.coupons_paused&&typeof dop.coupons_paused==='object')?dop.coupons_paused:{};
  delete dop.coupons_paused[code];
  dop.coupons[code]=kind==='amount'?{amount:val,...(min>0?{min}:{})}:{pct:Math.min(100,val),...(min>0?{min}:{})};
  try{const x=await API.saveShop({id:s.id,delivery_options:dop});D.shop={...s,...x,delivery_options:dop};toast('Coupon '+code+' added');rerender()}catch(er){toast(er.message||'Could not save coupon')}}});

// =================== P2: Barcode Scanner, Bulk CSV Import & Counter Mode ===================
let _snStream=null,_snScanT=null,_snWake=null,_snClk=null,_csvRows=[];
function stopScanner(){if(_snScanT){clearInterval(_snScanT);_snScanT=null}if(_snStream){_snStream.getTracks().forEach(t=>t.stop());_snStream=null}document.getElementById('p2ScanMod')?.remove()}
async function handleBarcode(raw){
  const code=String(raw||'').replace(/[^0-9A-Za-z-]/g,'').trim();if(!code)return;
  stopScanner();
  const hit=D.L.find(l=>(l.barcode&&String(l.barcode).trim()===code)||(l.sku&&String(l.sku).trim()===code));
  if(hit){
    D.ui.pf='all';D.ui.pq=hit.sku||hit.name;rerender();
    setTimeout(()=>{const tr=document.querySelector('[data-l-id="'+hit.id+'"]');if(tr){tr.classList.add('p2-hi');tr.scrollIntoView({behavior:'smooth',block:'center'});tr.querySelector('[data-f=stock]')?.focus();setTimeout(()=>tr.classList.remove('p2-hi'),3000)}},80);
    return toast('Found in your shop: '+hit.name);
  }
  toast('Looking up barcode '+code+'…');
  let foundName='';
  try{const cat=await catalog();const m=cat.find(p=>(p.barcode&&String(p.barcode)===code)||(p.sku&&String(p.sku)===code));if(m&&m.name)foundName=m.name}catch(_){}
  if(!foundName&&/^\d{8,14}$/.test(code)){
    try{const ac=new AbortController();const tm=setTimeout(()=>ac.abort(),3500);
      const r=await fetch('https://world.openfoodfacts.org/api/v0/product/'+encodeURIComponent(code)+'.json',{signal:ac.signal}).then(x=>x.json());clearTimeout(tm);
      if(r&&r.status===1&&r.product){foundName=[r.product.brands,r.product.product_name,r.product.quantity].filter(Boolean).join(' ').trim().slice(0,120)}
    }catch(_){}
  }
  const ownBtn=document.querySelector('[data-a="lp-own"]');
  if(ownBtn){ownBtn.click();setTimeout(()=>{const bc=document.getElementById('lp_bc');const nm=document.getElementById('lp_name');if(bc)bc.value=code;if(nm&&foundName&&!nm.value){nm.value=foundName;nm.dispatchEvent(new Event('input',{bubbles:true}))}toast(foundName?'Pre-filled: '+foundName:'Barcode '+code+' ready — enter product details')},120)}
  else toast('Scanned '+code+(foundName?' ('+foundName+')':''));
}
async function openScanner(){
  stopScanner();
  const m=document.createElement('div');m.id='p2ScanMod';m.className='mod on';
  m.innerHTML='<div class="bg" data-p2="scan-x"></div><div class="box" style="max-width:480px"><div class="dh"><h3 style="flex:1">Scan UK EAN barcode</h3><button class="ib" data-p2="scan-x" aria-label="Close">×</button></div><div class="db" style="display:grid;gap:12px"><video id="p2Vid" autoplay playsinline muted style="width:100%;max-height:260px;background:#0f172a;border-radius:12px;object-fit:cover"></video><p id="p2ScanSt" class="mut" style="margin:0;font-size:13px">Starting rear camera…</p><form id="p2BcForm" style="display:flex;gap:8px"><input id="p2BcIn" inputmode="numeric" placeholder="Or type EAN / barcode manually" style="flex:1;padding:10px 12px;border:1px solid #d0d5dd;border-radius:10px;font:inherit"><button class="btn sm" type="submit">Lookup</button></form></div></div>';
  document.body.appendChild(m);
  const st=document.getElementById('p2ScanSt'),vid=document.getElementById('p2Vid');
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){if(st)st.textContent='Camera not available — enter barcode manually below.';return}
  try{
    _snStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}});
    if(vid)vid.srcObject=_snStream;
    if('BarcodeDetector' in window){
      const det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128']});
      if(st)st.textContent='Point camera at a barcode…';
      _snScanT=setInterval(async()=>{if(!vid||vid.readyState<2)return;try{const res=await det.detect(vid);if(res&&res[0]&&res[0].rawValue)handleBarcode(res[0].rawValue)}catch(_){}},250);
    }else if(st){st.textContent='Live camera active, but this browser lacks BarcodeDetector — type the barcode numbers below.'}
  }catch(_){if(st)st.textContent='Camera permission denied — type the barcode numbers below.'}
}
function parseCSV(text){
  const rows=[];let cur=[],cell='',q=false;const s=String(text||'').replace(/\r\n/g,'\n').replace(/\r/g,'\n');
  for(let i=0;i<s.length;i++){const ch=s[i];
    if(q){if(ch==='"'&&s[i+1]==='"'){cell+='"';i++}else if(ch==='"')q=false;else cell+=ch}
    else{if(ch==='"')q=true;else if(ch===','){cur.push(cell.trim());cell=''}else if(ch==='\n'){cur.push(cell.trim());if(cur.some(Boolean))rows.push(cur);cur=[];cell=''}else cell+=ch}}
  if(cell.length||cur.length){cur.push(cell.trim());if(cur.some(Boolean))rows.push(cur)}
  return rows;
}
const CSV_COLS=['name','price','stock','category','sku','barcode','was_price'];
function csvCell(v){const s=String(v??'');return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
function downloadCsv(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function exportCsv(){
  const rows=D.L.filter(l=>!l.discontinued);
  const lines=[CSV_COLS.join(',')].concat(rows.map(l=>[l.name,l.retail_price,l.stock,l.category||'',l.sku,l.barcode||'',l.compare_at_price||''].map(csvCell).join(',')));
  downloadCsv((D.shop&&D.shop.name?D.shop.name.replace(/[^\w]+/g,'-').toLowerCase():'shop')+'-products.csv',lines.join('\n'));
  toast(rows.length?'Exported '+rows.length+' product'+(rows.length===1?'':'s'):'No products to export');
}
function buildCsvPreview(text){
  const rows=parseCSV(text);if(rows.length<2){_csvRows=[];return '<p class="mut">Need a header row and at least 1 product row.</p>'}
  const hdr=rows[0].map(h=>h.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,''));
  const alias={name:['name','product','title','product_name'],price:['price','retail_price','selling_price'],stock:['stock','quantity','qty'],category:['category'],sku:['sku','code','product_code'],barcode:['barcode','ean'],was_price:['was_price','was','compare_at_price']};
  const idx=k=>{for(const n of alias[k]){const i=hdr.indexOf(n);if(i>=0)return i}return -1};
  const have=new Map(D.L.map(l=>[String(l.sku||'').toLowerCase(),l]));
  const out=[],errs=[];
  for(let r=1;r<rows.length;r++){
    const a=rows[r],g=k=>{const i=idx(k);return i>=0?(a[i]||'').trim():''};
    const name=g('name'),price=+(g('price').replace(/[^0-9.]/g,'')),wasRaw=g('was_price').replace(/[^0-9.]/g,''),was=wasRaw?+wasRaw:null;
    const stock=isFood()&&!String(g('stock')||'').trim()?9999:Math.max(0,Math.round(+(g('stock')||0))),cat=g('category')||'General';
    let sku=(g('sku')||'').slice(0,48);
    if(!sku&&name)sku=('CSV-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,32)+'-'+r).slice(0,48);
    const bc=g('barcode').replace(/\D/g,'').slice(0,24)||null;
    if(!name){errs.push('Row '+(r+1)+': missing name');continue}
    if(!(price>0)){errs.push('Row '+(r+1)+' ('+name+'): price must be more than £0');continue}
    const prev=have.get(sku.toLowerCase());
    out.push({id:prev&&prev.id,shop_id:D.shop.id,name,retail_price:price,compare_at_price:(was&&was>price)?was:null,stock,category:cat,sku,barcode:bc,active:true,source:prev?prev.source:'own',updated_at:new Date().toISOString(),...autoCat({name,category:cat})});
  }
  _csvRows=out;
  const upd=out.filter(x=>x.id).length,add=out.length-upd;
  return '<p><b>'+add+' new</b>'+(upd?' · <b>'+upd+' updated</b>':'')+(errs.length?' · <span style="color:#b42318">'+errs.length+' skipped</span>':'')+'</p>'+
    (errs.length?'<div class="alert" style="max-height:90px;overflow:auto;font-size:12px">'+errs.slice(0,8).map(esc).join('<br>')+'</div>':'')+
    (out.length?'<div style="max-height:180px;overflow:auto"><table class="tbl"><thead><tr><th>Name</th><th>Price</th><th>Stock</th><th></th></tr></thead><tbody>'+out.slice(0,25).map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+gbp(x.retail_price)+'</td><td>'+x.stock+'</td><td class="mut">'+(x.id?'Update':'New')+'</td></tr>').join('')+'</tbody></table></div>':'')+
    (out.length?'<button class="btn full" style="margin-top:10px" data-p2="csv-go">Import '+out.length+' product'+(out.length===1?'':'s')+'</button>':'');
}
function openCsvModal(){
  document.getElementById('p2CsvMod')?.remove();_csvRows=[];
  const m=document.createElement('div');m.id='p2CsvMod';m.className='mod on';
  m.innerHTML='<div class="bg" data-p2="csv-x"></div><div class="box" style="max-width:600px"><div class="dh"><h3 style="flex:1">Import products</h3><button class="ib" data-p2="csv-x" aria-label="Close">×</button></div><div class="db" style="display:grid;gap:12px"><p class="mut" style="margin:0;font-size:13px">Use a spreadsheet with these columns: <b>name, price, stock, category, sku, barcode, was_price</b>. Only name and price are required. A matching SKU updates that product; a new SKU adds one.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn ghost sm" data-p2="csv-tpl">Download template</button><button type="button" class="btn ghost sm" data-a="csv-export">Export current products</button></div><input type="file" id="p2CsvFile" accept=".csv,text/csv"><div id="p2CsvPrev"><p class="mut" style="margin:0;font-size:13px">Choose a CSV file to preview it before importing.</p></div></div></div>';
  document.body.appendChild(m);
}
async function setCounterMode(on){
  D.ui.counter=!!on;
  document.body.classList.toggle('counter-mode',!!on);
  if(_snClk){clearInterval(_snClk);_snClk=null}
  if(on){
    try{if('wakeLock' in navigator&&navigator.wakeLock)_snWake=await navigator.wakeLock.request('screen')}catch(_){}
    _snClk=setInterval(()=>{const c=document.getElementById('ctClock');if(c)c.textContent=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit'})},1000);
  }else{
    try{if(_snWake){await _snWake.release();_snWake=null}}catch(_){}
  }
  rerender();
}
document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-a="scan-bc"],[data-a="csv-open"],[data-a="csv-export"],[data-a="counter-on"],[data-a="counter-off"],[data-p2]');
  if(!t)return;
  if(t.dataset.a==='scan-bc'){e.preventDefault();openScanner();return}
  if(t.dataset.a==='csv-open'){e.preventDefault();openCsvModal();return}
  if(t.dataset.a==='csv-export'){e.preventDefault();exportCsv();return}
  if(t.dataset.a==='counter-on'){e.preventDefault();setCounterMode(true);return}
  if(t.dataset.a==='counter-off'){e.preventDefault();setCounterMode(false);return}
  const p2=t.dataset.p2;
  if(p2==='scan-x'){e.preventDefault();stopScanner();return}
  if(p2==='csv-x'){e.preventDefault();document.getElementById('p2CsvMod')?.remove();return}
  if(p2==='csv-tpl'){e.preventDefault();downloadCsv('shopnip-products-template.csv','name,price,stock,category,sku,barcode,was_price\nA4 Lined Notebook 160pp,2.49,24,Stationery,NB-A4-160,5012345678900,2.99\nBIC Cristal Pens 10 Pack,3.20,40,Stationery,BIC-10-BLK,3086123456789,\n');return}
  if(p2==='csv-go'){e.preventDefault();if(!_csvRows.length)return;t.disabled=true;t.textContent='Importing…';
    try{let done=0;
      for(const row of _csvRows){
        const {id,...body}=row;
        if(MOCK||!sb){if(id)await API.updListing(id,body);else await API.addListing(body)}
        else if(id){const {error}=await sb.from('shop_listings').update(body).eq('id',id).eq('shop_id',D.shop.id);if(error)throw error}
        else{const {error}=await sb.from('shop_listings').insert(body);if(error)throw error}
        done++;
      }
      D.L=await API.listings();document.getElementById('p2CsvMod')?.remove();toast('Imported '+done+' product'+(done===1?'':'s'));rerender();
    }catch(er){toast(er.message||'CSV import failed');t.disabled=false;t.textContent='Import '+_csvRows.length+' products'}return}
});
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='p2BcForm'){e.preventDefault();handleBarcode(document.getElementById('p2BcIn')?.value)}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='p2CsvFile'&&e.target.files[0]){const fr=new FileReader();fr.onload=()=>{const el=document.getElementById('p2CsvPrev');if(el)el.innerHTML=buildCsvPreview(fr.result)};fr.readAsText(e.target.files[0])}});
})();
