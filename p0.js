// ShopNip v145 · checkout summary upgrade (driver tip, coupon, bag fee, ETA) + Apple Pay / Google Pay express button.
// Adds to the existing checkout (p3.js). Also blocks card orders under Stripe's UK minimum (£0.30) and fills the saved mobile number.
(function(){
'use strict';
const gbp=n=>'£'+(Number(n)||0).toFixed(2);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const X={tip:0,code:'',applied:null,msg:'',msgOk:false,shop:null};
const shop=()=>{try{return window.P3&&P3.checkoutShop()}catch(_){return null}};
const basket=()=>{try{return JSON.parse(localStorage.nb_basket||'[]')}catch(_){return []}};
const subtotal=()=>{try{const n=+P3.subtotal();if(isFinite(n))return n}catch(_){}return basket().reduce((a,b)=>a+(+b.price||0)*(+b.qty||0),0)};
const ful=()=>{const r=document.querySelector('form[data-form="order"] input[name=ful]:checked');return r?r.value:'collect'};
const num=(v,d)=>{const n=+v;return v!=null&&v!==''&&isFinite(n)?n:d};
function coupons(s){const c=s&&s.delivery_options&&s.delivery_options.coupons,out={};
  if(Array.isArray(c))c.forEach(e=>{if(e&&e.code)out[String(e.code).toUpperCase()]=e});
  else if(c&&typeof c==='object')Object.keys(c).forEach(k=>out[k.toUpperCase()]=c[k]);
  return out}
function checkCoupon(s,code){code=String(code||'').trim().toUpperCase();if(!code)return {ok:false,msg:'Enter a coupon code'};
  const all=coupons(s);if(!Object.keys(all).length)return {ok:false,msg:'This shop has no coupon codes right now'};
  const c=all[code];if(c==null)return {ok:false,msg:'That coupon code isn’t valid for this shop'};
  const sub=subtotal();let disc=0;
  if(typeof c==='number')disc=Math.round(sub*c)/100;
  else if(typeof c==='object'){
    if(c.until&&Date.parse(c.until)<Date.now())return {ok:false,msg:'That coupon has expired'};
    if(+c.min>sub)return {ok:false,msg:'This coupon needs a basket of at least '+gbp(c.min)};
    disc=c.amount!=null?+c.amount:Math.round(sub*(+c.pct||0))/100}
  disc=Math.min(Math.max(disc||0,0),sub);
  if(disc<=0)return {ok:false,msg:'That coupon code isn’t valid for this shop'};
  return {ok:true,code,disc,msg:'Coupon '+code+' applied · you save '+gbp(disc)}}
function extras(){const s=shop()||{},d=s.delivery_options||{},del=ful()==='delivery';
  const bag=Math.max(0,num(d.bag_fee,0)),tip=del?X.tip:0;
  let disc=0;if(X.applied){const r=checkCoupon(s,X.applied.code);if(r.ok)disc=r.disc;else{X.applied=null;X.msg=r.msg;X.msgOk=false}}
  return {s,d,del,bag,tip,disc,adj:tip+bag-disc}}
function etaText(E){const prep=Math.min(90,Math.max(5,num(E.d.prep_minutes,15)));
  if(!E.del)return 'Ready in about '+prep+' min after the shop accepts';
  const line=[...document.querySelectorAll('.checkout-sum .line')].find(l=>/Promised by|^\s*Trip/.test(l.textContent));
  const b=line&&line.querySelector('b');
  if(b&&/\d/.test(b.textContent))return (/Trip/.test(line.textContent)?'By end of window ':'Promised by ')+b.textContent.trim();
  return 'About '+prep+'–'+(prep+25)+' min after the shop accepts'}
function decorate(){
  const f=document.querySelector('form[data-form="order"]');if(!f||f.querySelector('#p0sum'))return;
  const sum=f.querySelector('.checkout-sum .panel');if(!sum)return;
  const s=shop();if(s&&X.shop&&s.id!==X.shop){X.tip=0;X.applied=null;X.code='';X.msg=''}if(s)X.shop=s.id;
  const E=extras();
  const box=document.createElement('div');box.id='p0sum';
  box.innerHTML=
    (E.bag>0?'<div class="line"><span>Bag fee</span><span>'+gbp(E.bag)+'</span></div>':'')+
    (E.del?'<div class="p0tip"><span class="p0lbl">Driver tip <small>(optional)</small></span><div class="p0seg" role="group" aria-label="Driver tip">'+[0,1,2,3].map(t=>'<button type="button" data-p0tip="'+t+'" class="'+(X.tip===t?'on':'')+'" aria-pressed="'+(X.tip===t)+'">'+(t?'£'+t:'None')+'</button>').join('')+'</div></div>':'')+
    '<div class="p0cp"><label class="p0lbl" for="p0code">Coupon code</label><div class="p0cpr"><input id="p0code" autocomplete="off" maxlength="32" placeholder="Enter code" value="'+esc(X.code)+'"'+(X.applied?' readonly':'')+'><button type="button" class="btn ghost sm" data-p0="'+(X.applied?'cprm':'cp')+'">'+(X.applied?'Remove':'Apply')+'</button></div><p class="p0msg '+(X.msgOk?'ok':'bad')+'" role="status">'+esc(X.msg)+'</p></div>'+
    '<div class="line p0eta"><span>Estimated time</span><b>'+esc(etaText(E))+'</b></div>'+
    '<div id="p0adj"></div>'+
    '<div id="p0wal"></div>';
  const tot=sum.querySelector('.line.tot');if(tot)sum.insertBefore(box,tot);else sum.appendChild(box);
  // label the existing delivery row clearly
  sum.querySelectorAll('.line > span:first-child').forEach(sp=>{if(sp.textContent.trim()==='Delivery')sp.textContent='Delivery fee'});
  const pb=f.querySelector('#placebtn');
  if(pb&&!f.querySelector('#p0x')){const x=document.createElement('div');x.id='p0x';x.hidden=true;x.innerHTML='<div id="p0xbtn"></div><p class="p0or"><span>or pay another way below</span></p>';pb.parentNode.insertBefore(x,pb)}
  const ph=f.querySelector('#c_phone');
  if(ph&&!ph.value.trim()&&window.NBPhone){const v=NBPhone.get();if(v)ph.value=v}
  paint();mountExpress();
}
function enforceDeliveryCard(f){
  const del=ful()==='delivery';
  const shopInp=f.querySelector('input[name=pay][value=shop]');
  const cardInp=f.querySelector('input[name=pay][value=card]');
  const panel=shopInp&&shopInp.closest('.panel');
  if(shopInp){const lbl=shopInp.closest('label');if(lbl)lbl.style.display=del?'none':'';shopInp.disabled=del}
  if(del&&cardInp&&!cardInp.checked){cardInp.checked=true;cardInp.dispatchEvent(new Event('change',{bubbles:true}))}
  if(panel){
    let note=panel.querySelector('.p0delpay');
    if(del&&cardInp){if(!note){note=document.createElement('p');note.className='hint p0delpay';note.style.margin='8px 0 0';note.textContent='Delivery orders are paid by card.';panel.appendChild(note)}}
    else if(note)note.remove();
  }
}
function paint(){const f=document.querySelector('form[data-form="order"]');const box=document.getElementById('p0sum');if(!f||!box)return;
  enforceDeliveryCard(f);
  const E=extras(),tot=f.querySelector('.checkout-sum .line.tot');if(!tot)return;
  const bs=tot.querySelectorAll('b');if(bs.length<2)return;
  if(tot.dataset.p0base==null){const base=parseFloat(bs[bs.length-1].textContent.replace(/[^0-9.]/g,''));if(!isFinite(base))return;tot.dataset.p0base=String(base)}
  const adjEl=document.getElementById('p0adj');
  if(adjEl)adjEl.innerHTML=(E.tip>0?'<div class="line"><span>Driver tip</span><span>'+gbp(E.tip)+'</span></div>':'')+(E.disc>0?'<div class="line p0disc"><span>Coupon '+esc(X.applied.code)+'</span><span>−'+gbp(E.disc)+'</span></div>':'');
  const base=+tot.dataset.p0base;
  // v139: wallet. When ticked, p3 already takes the wallet off the base total, so add that back to get the full
  // order total, then apply the wallet to the full total (incl. tip / bag fee, less coupon). Unticked: no wallet.
  const uw=document.getElementById('usewallet');
  const wbal=window.WAL&&WAL.state?Math.max(0,+WAL.state.balance||0):0;
  const won=!uw||uw.checked;
  let p3wal=0;
  if(uw&&uw.checked&&wbal>0){const wl=f.querySelector('.checkout-sum .line.wline:not(.p0disc) span:last-child');
    p3wal=wl?Math.abs(parseFloat(wl.textContent.replace(/[^0-9.]/g,''))||0):Math.min(wbal,base)}
  const gross=Math.max(0,base+p3wal+E.adj);
  const wuse=won&&wbal>0?Math.min(wbal,gross):0;
  let due=Math.max(0,gross-wuse);
  const wb=document.getElementById('p0wal');
  if(wb){
    const old=f.querySelector('.checkout-main .wopt');
    if(old){old.classList.add('p0wopt');wb.appendChild(old)}
    let info=wb.querySelector('.p0winfo');
    if(!info){info=document.createElement('div');info.className='line p0winfo';wb.appendChild(info)}
    info.innerHTML=window.WAL&&!wb.querySelector('.wopt')?'<span>ShopNip wallet balance</span><b>'+gbp(wbal)+'</b>':'';
    let ap=document.getElementById('p0wap');
    const adjEl=document.getElementById('p0adj');
    if(!ap){ap=document.createElement('div');ap.id='p0wap';ap.className='line wline p0disc'}
    if(adjEl&&adjEl.nextSibling!==ap)adjEl.parentNode.insertBefore(ap,adjEl.nextSibling);
    f.querySelectorAll('.checkout-sum .line.wline:not(.p0disc)').forEach(l=>{l.hidden=true;const pv=l.previousElementSibling;if(pv&&/Order total/.test(pv.textContent))pv.hidden=true});
    if(wuse>0){ap.innerHTML='<span>ShopNip wallet</span><span>-'+gbp(wuse)+'</span>';ap.hidden=false}else{ap.hidden=true}
  }
  bs[bs.length-1].textContent=gbp(due);
  const bar=f.querySelector('.checkout-bar .bk-bar-in b');if(bar)bar.textContent=gbp(due);
  f.querySelectorAll('.placebtn').forEach(b=>{if(!b.disabled&&/Place order/.test(b.textContent))b.textContent='Place order · '+gbp(due)});
  if(expressPR){try{expressPR.update({total:{label:(E.s&&E.s.name)||'ShopNip',amount:Math.round(due*100)}})}catch(_){}}
  const w=document.getElementById('p0x');if(w&&expressMounted)w.hidden=due<0.30;
  dueNow=due;
}
let dueNow=0;
function tagNote(a){if(!a)return a;let n=String(a.note||'').replace(/\s*\[\[(tip|coupon):[^\]]+\]\]/g,'');
  if(a.fulfilment==='delivery'&&X.tip>0)n+='\n[[tip:'+X.tip+']]';
  if(X.applied&&checkCoupon(shop(),X.applied.code).ok)n+='\n[[coupon:'+X.applied.code+']]';
  a.note=n.trim()||null;return a}
// checkout submits through the internal placeOrder(), so tag the note at the RPC call instead (covers checkout, wallet and chat orders)
function hookPlace(){const c=window.sb;if(!c||typeof c.rpc!=='function'||c.rpc._p0)return;
  const orig=c.rpc;const w=function(name,args){try{if((name==='place_order'||name==='place_order_wallet')&&args&&document.getElementById('p0sum')){const a={note:args.p_note,fulfilment:args.p_fulfilment};tagNote(a);args=Object.assign({},args,{p_note:a.note})}}catch(_){}
    return orig.call(this,name,args)};w._p0=1;try{c.rpc=w}catch(_){}}

// ---------- Apple Pay / Google Pay express ----------
let stripeP=null,expressPR=null,expressMounted=false,expressBusy=false;
function loadStripe(){if(window.Stripe)return Promise.resolve(window.Stripe);if(stripeP)return stripeP;
  stripeP=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://js.stripe.com/v3/';s.onload=()=>ok(window.Stripe);s.onerror=()=>no(new Error('stripe'));document.head.appendChild(s)});return stripeP}
async function mountExpress(){
  const host=document.getElementById('p0xbtn'),wrap=document.getElementById('p0x');if(!host||!wrap)return;
  const s=shop();const ready=!!(window.NBPay&&NBPay.shopReady&&NBPay.shopReady(s));
  const d=(s&&s.delivery_options)||{};
  if(!ready||!NBPay.PK||!window.isSecureContext||d.paused||d.closed_perm||d.busy){wrap.hidden=true;return}
  if(host.dataset.on===String(s.id)){wrap.hidden=!expressMounted||dueNow<0.30;return}
  host.dataset.on=String(s.id);expressMounted=false;wrap.hidden=true;
  try{
    const Stripe=await loadStripe();const stripe=Stripe(NBPay.PK);
    const amt=Math.max(30,Math.round((dueNow||extras().adj+subtotal())*100));
    const pr=stripe.paymentRequest({country:'GB',currency:'gbp',total:{label:s.name||'ShopNip',amount:amt},requestPayerName:false,requestPayerPhone:false});
    const can=await pr.canMakePayment();
    if(!can||!(can.applePay||can.googlePay))return;
    if(!document.getElementById('p0xbtn'))return;
    expressPR=pr;
    const btn=stripe.elements().create('paymentRequestButton',{paymentRequest:pr,style:{paymentRequestButton:{type:'buy',theme:'dark',height:'48px'}}});
    host.innerHTML='';btn.mount(host);expressMounted=true;wrap.hidden=false;paint();
    pr.on('paymentmethod',ev=>expressPay(stripe,ev));
  }catch(_){wrap.hidden=true}
}
function showErr(m){const f=document.querySelector('form[data-form="order"]')||document.querySelector('.checkout-pad');if(!f){alert(m);return}
  let a=f.querySelector('.alert.p0err');if(!a){a=document.createElement('div');a.className='alert p0err';a.setAttribute('role','alert');f.insertBefore(a,f.firstChild)}a.textContent=m;scrollTo(0,0)}
function readOrder(){
  const v=id=>(document.getElementById(id)?.value||'').trim();const f=ful();
  const bk=basket();const a={shop:bk[0]&&bk[0].shop_id,items:bk.map(b=>({listing_id:b.listing_id,sku:b.sku,qty:b.qty,...(b.opts?{options:b.opts}:{})})),fulfilment:f,name:v('c_name'),phone:v('c_phone'),address:v('c_addr'),postcode:v('c_pc').toUpperCase(),addrParts:null,note:v('c_note'),delivery_window:f==='delivery'?v('c_window'):'',lat:null,lng:null,useWallet:!!(window.WAL&&(!document.getElementById('usewallet')||document.getElementById('usewallet').checked)&&(+WAL.state.balance||0)>0),pay:'card',regulars:!!document.getElementById('c_regulars')?.checked};
  if(!a.shop)throw new Error('Your basket is empty');
  if(!a.name)throw new Error('Please enter your name before paying.');
  if(!a.phone)throw new Error('Mobile number is required.');
  if(!/^[0-9+\s()-]{10,16}$/.test(a.phone))throw new Error('Enter a valid UK mobile number, for example 07700 900123.');
  if(f==='delivery'&&window.NBAddr&&document.getElementById('c_house')){a.addrParts=NBAddr.readForm('c_',{pcId:'c_pc'});const why=NBAddr.problem(a.addrParts);if(why)throw new Error(why);a.address=NBAddr.line(a.addrParts);a.postcode=NBAddr.normPc(a.addrParts.pc);if(a.addrParts.notes)a.note=[a.note,'Delivery notes: '+a.addrParts.notes].filter(Boolean).join('\n')}
  else if(f==='delivery'&&(!a.address||!a.postcode))throw new Error('Please enter your delivery address and postcode.');
  return a}
async function expressPay(stripe,ev){
  if(expressBusy){try{ev.complete('fail')}catch(_){}return}expressBusy=true;
  let r=null;
  try{
    const a=readOrder();
    r=await P3.place(a);
    const due=r.amount_due!=null?+r.amount_due:+r.total;
    if(!(due>0.009)){ev.complete('success');expressBusy=false;return finish()}
    const pi=await NBPay.start(r);if(!pi||!pi.client_secret)throw new Error('Could not start the card payment');
    let c=await stripe.confirmCardPayment(pi.client_secret,{payment_method:ev.paymentMethod.id},{handleActions:false});
    if(c.error){try{ev.complete('fail')}catch(_){}throw new Error(c.error.message||'Your payment was declined')}
    ev.complete('success');
    if(c.paymentIntent&&c.paymentIntent.status==='requires_action'){c=await stripe.confirmCardPayment(pi.client_secret);if(c.error)throw new Error(c.error.message||'Payment authentication failed')}
    expressBusy=false;try{if(r._snAlert){r._snAlert();r._snAlert=null}}catch(_){}finish(r);
  }catch(err){
    expressBusy=false;try{ev.complete('fail')}catch(_){}
    const m=(err&&err.message)||'Could not pay with Apple Pay / Google Pay';
    if(r&&r.id){showErr(m+' Your order is saved but not paid yet. Open it in Your orders to pay by card, or contact the shop.');go('orders')}
    else showErr(m);
  }
}
function go(v,a){try{if(window.P25&&P25.go)return P25.go(v==='placed'?'/orders':'/'+v)}catch(_){}
  try{if(typeof route==='function')return a!==undefined?route(v,a):route(v)}catch(_){}
  location.href=v==='orders'?'/orders':'/orders'}
function finish(r){X.tip=0;X.applied=null;X.code='';X.msg='';
  try{if(typeof S!=='undefined'){S.basket=[];saveB()}}catch(_){}
  try{if(typeof route==='function')return route('placed',r)}catch(_){}
  location.href='/orders'}

document.addEventListener('click',e=>{
  const t=e.target.closest('[data-p0tip],[data-p0]');if(!t)return;
  if(t.dataset.p0tip!=null){e.preventDefault();X.tip=+t.dataset.p0tip||0;
    t.parentNode.querySelectorAll('[data-p0tip]').forEach(b=>{const on=+b.dataset.p0tip===X.tip;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
    paint();return}
  if(t.dataset.p0==='cp'||t.dataset.p0==='cprm'){e.preventDefault();
    if(t.dataset.p0==='cprm'){X.applied=null;X.code='';X.msg=''}
    else{X.code=(document.getElementById('p0code')?.value||'').trim();const r=checkCoupon(shop(),X.code);X.msg=r.msg;X.msgOk=r.ok;if(r.ok)X.applied={code:r.code}}
    document.getElementById('p0sum')?.remove();decorate()}
});
// Stripe's UK minimum card charge is £0.30. Window capture runs before p3's document-level submit handler.
const CARD_MIN=0.30;
function cardDue(f){if(document.getElementById('p0sum'))return dueNow;
  const t=f.querySelector('.checkout-sum .line.tot b:last-child');const n=t?parseFloat(t.textContent.replace(/[^0-9.]/g,'')):NaN;return isFinite(n)?n:dueNow}
window.addEventListener('submit',e=>{
  const f=e.target&&e.target.closest?e.target.closest('form[data-form="order"]'):null;if(!f)return;
  const pay=f.querySelector('input[name=pay]:checked');if(!pay||pay.value!=='card')return;
  const due=cardDue(f);if(!(due>0.009&&due<CARD_MIN))return;
  e.preventDefault();e.stopImmediatePropagation();
  showErr('Card payments need to be at least '+gbp(CARD_MIN)+' and this order is '+gbp(due)+' to pay by card. '+(ful()==='delivery'?'Add another item to reach '+gbp(CARD_MIN)+'.':'Add another item, or choose Pay at the store for Click & collect.'));
},true);
document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='p0code'&&e.key==='Enter'){e.preventDefault();document.querySelector('[data-p0="cp"]')?.click()}});
document.addEventListener('change',e=>{if(e.target&&(e.target.id==='usewallet'||e.target.name==='pay'||e.target.name==='ful'))setTimeout(()=>{const b=document.getElementById('p0sum');if(b&&!b.isConnected){}paint()},0)});

const css='#p0sum .p0lbl{display:block;font-weight:700;font-size:14px;margin:10px 0 6px}#p0sum .p0lbl small{font-weight:500;color:#667085}.p0seg{display:flex;gap:6px}.p0seg button{flex:1;border:1px solid #d0d5dd;background:#fff;border-radius:10px;padding:8px 4px;font-weight:700;cursor:pointer}.p0seg button.on{background:#0f766e;border-color:#0f766e;color:#fff}.p0cpr{display:flex;gap:6px}.p0cpr input{flex:1;min-width:0;border:1px solid #d0d5dd;border-radius:10px;padding:8px 10px;text-transform:uppercase}.p0msg{margin:4px 0 0;font-size:13px}.p0msg:empty{display:none}.p0msg.ok{color:#047857}.p0msg.bad{color:#b42318}.p0eta b{text-align:right}.p0disc{color:#047857}#p0x{margin:0 0 10px}#p0xbtn{min-height:48px}.p0or{display:flex;align-items:center;gap:8px;color:#667085;font-size:12px;margin:10px 0 0}.p0or:before,.p0or:after{content:"";flex:1;height:1px;background:#e4e7ec}#p0wal .wopt{margin:10px 0 4px}#p0wal .p0winfo{font-size:14px}';
const st=document.createElement('style');st.id='p0css';st.textContent=css;document.head.appendChild(st);

function run(){hookPlace();try{decorate()}catch(e){console.warn('p0',e)}}
if(typeof render==='function'&&!render._p0){const _r=render;render=function(){const x=_r.apply(this,arguments);setTimeout(run,0);return x};render._p0=1}
let mo=false;new MutationObserver(()=>{if(mo)return;mo=true;setTimeout(()=>{mo=false;if(!window.sb||!sb.rpc||!sb.rpc._p0)hookPlace();if(document.querySelector('form[data-form="order"]')&&!document.getElementById('p0sum'))run()},0)}).observe(document.documentElement,{childList:true,subtree:true});
setTimeout(run,300);
})();
