// ShopNip · seller onboarding wizard (seller.html, loaded after seller.js + lp.js).
// 4 steps: 1 Account -> 2 Shop & delivery -> 3 Terms & £10 fee -> 4 Bank (Stripe) & Direct Debit -> dashboard.
// Replaces the old one-page #register form and the #signup account form. #onboarding opens step 4 for a shop.
// Also adds the seller's Suman Bros Trade Reward Points card (reward_ledger) to Overview and Restock.
(()=>{
const S=window.NBSeller;if(!S)return;
const {D,API,MOCK,sb,esc,svg,toast}=S;const CFG=window.APP_CONFIG||{};
const FEE=+(CFG.SUBSCRIPTION_PRICE||10);
const home=()=>'/'+(MOCK?'?mock=1':'');
const brand=()=>`<a class="brand" href="${home()}"><span class="mark">S</span><span>Shop<b>Nip</b></span><small class="fs">for sellers</small></a>`;
const W={step:0,d:null,busy:false,msg:'',stripeErr:'',stripeBusy:false,dd:{loaded:false,enabled:null,status:null,busy:false},pts:undefined,ptsShop:null,shown:0};
const KEY='nb_wiz_draft';
const loadDraft=()=>{if(W.d)return W.d;try{W.d=JSON.parse(sessionStorage.getItem(KEY)||'null')}catch(_){}if(!W.d||typeof W.d!=='object')W.d={};return W.d};
const saveDraft=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(W.d||{}))}catch(_){}};
const clearDraft=()=>{W.d={};try{sessionStorage.removeItem(KEY)}catch(_){}};

const css=document.createElement('style');css.textContent=`
.wiz .card{max-width:640px}
.wz-steps{list-style:none;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:0;margin:16px 0 18px}
.wz-steps li{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11.5px;font-weight:700;color:#64748b;text-align:center}
.wz-steps li i{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-style:normal;background:#eef2f1;color:#475569;font-weight:800;border:2px solid #e2e8f0}
.wz-steps li.on{color:#0f766e}.wz-steps li.on i{background:#0f766e;color:#fff;border-color:#0f766e}
.wz-steps li.done i{background:#ecfdf9;color:#0f766e;border-color:#99f6e4}
.wz-steps li.done span,.wz-steps li.on span{color:#0f172a}
.wz-nav{display:flex;gap:10px;margin-top:6px}.wz-nav .btn{flex:1;width:auto;margin-top:0}
.wz-nav .btn.ghost{flex:0 0 auto;min-width:96px}
.wz-fee{background:#f4fbf9;border:1px solid #cdeee7;border-radius:14px;padding:14px 16px}
.wz-fee h3{margin:0;font-size:16px}.wz-fee ul{margin:8px 0 0;padding-left:18px;color:#334155;font-size:14px;display:grid;gap:4px}
.wz-fee .pr{font-size:28px;font-weight:800;color:#0f766e}.wz-fee .pr small{font-size:13px;color:#64748b;font-weight:600}
.wz-card{border:1px solid #e2e8f0;border-radius:14px;padding:14px 16px;background:#fff}
.wz-card h3{margin:0;font-size:16px}.wz-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px}
.wz-card p{margin:0 0 10px;font-size:14px;color:#475569}
.wz-chip{display:inline-block;font-size:12px;font-weight:800;padding:3px 10px;border-radius:999px;background:#f1f5f9;color:#475569;white-space:nowrap}
.wz-chip.ok{background:#dcfce7;color:#166534}.wz-chip.wait{background:#fef3c7;color:#92400e}
.wz-note{background:#fffbeb;border:1px solid #fde68a;color:#78350f;border-radius:12px;padding:10px 12px;font-size:13.5px;margin:0 0 10px}
.wz-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.wz-pend{background:#f0fdfa;border:1px solid #99f6e4;border-radius:14px;padding:12px 14px;font-size:14px;color:#134e4a}
.wz-del{background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;gap:10px}
.af select,.wz-del select,.fld select{width:100%;box-sizing:border-box;appearance:none;-webkit-appearance:none;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23475569' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 13px center;border:1px solid #e2e8f0;border-radius:12px;padding:11px 38px 11px 14px;font:inherit;font-size:14.5px;font-weight:500;color:#0f172a;cursor:pointer;transition:border-color .15s ease,box-shadow .15s ease}
.af select:hover,.wz-del select:hover,.fld select:hover{border-color:#cbd5e1}
.af select:focus,.wz-del select:focus,.fld select:focus{outline:none;border-color:#0f766e;box-shadow:0 0 0 3px rgba(15,118,110,.14)}
.af label.wz-ck{display:flex;gap:10px;align-items:flex-start;font-weight:500}.af label.wz-ck input{margin-top:3px;width:18px;height:18px;flex:0 0 auto}
.srp{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.srp .big{font-size:32px;font-weight:800;color:#0f766e;line-height:1}
.srp .bar{height:10px;background:#eef2f1;border-radius:999px;overflow:hidden;margin:8px 0 4px}.srp .bar i{display:block;height:100%;background:linear-gradient(90deg,#14b8a6,#0f766e)}
@media(max-width:520px){.wz-steps li span{font-size:10.5px}.wz-grid2{grid-template-columns:1fr}}
`;document.head.appendChild(css);

// ---------- routing ----------
const hash=()=>location.hash.slice(1).split('?')[0];
function wanted(){const h=hash();return (h==='onboarding'||h==='register'||h==='signup')?h:''}
function currentStep(){const w=wanted();if(!w)return 0;
  if(D.ui.busy)return 0;
  if(w==='signup'){if(!D.user)return 1;if(!D.shop)return W.step===3?3:2;return D.shop.status==='pending'?4:0}
  if(!D.user)return -1;
  if(!D.shop)return W.step===3?3:2;
  if(w==='onboarding')return 4;
  if(w==='register'&&D.shop.status==='pending'&&!D.shop.stripe_account_id)return 4;
  return 0}
function timeOpts(val){const v=val||'';let o='';let has=false;for(let h=6;h<24;h++){for(const m of [0,30]){const k=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');const ap=h>=12?'pm':'am',h12=h%12||12,lbl=h12+':'+String(m).padStart(2,'0')+' '+ap;if(k===v)has=true;o+='<option value="'+k+'"'+(k===v?' selected':'')+'>'+lbl+'</option>'}}if(v&&!has)o='<option value="'+esc(v)+'" selected>'+esc(v)+'</option>'+o;return o}
function steps(n){const L=['Account','Shop & delivery','Terms & £'+FEE+' fee','Bank & Direct Debit'];
  return `<ol class="wz-steps" aria-label="Sign-up progress">${L.map((l,i)=>{const k=i+1;return `<li class="${k<n?'done':k===n?'on':''}" ${k===n?'aria-current="step"':''}><i>${k<n?'✓':k}</i><span>${k}. ${esc(l)}</span></li>`}).join('')}</ol>`}
const msg=()=>W.msg?`<div class="amsg" role="alert">${esc(W.msg)}</div>`:'';

// ---------- step views ----------
function step1(){let want='';try{want=localStorage.nb_want||''}catch(_){}
  return `<span class="ak">Seller account</span><h2>Create your seller account</h2>
  <p>Step 1 of 4. Start with your email and password, so your progress is saved if you come back later. There is no commission on your orders, and every shop is reviewed before it goes live.</p>${D.ui.amsg?`<div class="amsg ${D.ui.aok?'ok':''}" role="status">${esc(D.ui.amsg)}</div>`:''}
  <form id="authf" data-mode="signup" class="af">
   <label><span>Your name</span><input name="name" autocomplete="name" required></label>
   <label><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
   <label><span>Password</span><input name="pw" type="password" minlength="8" autocomplete="new-password" required></label>
   <label><span>What products would you like listed in your shop? <small>(optional)</small></span><textarea name="want" rows="3" maxlength="2000" placeholder="e.g. balloons, greeting cards, exercise books, parcel tape">${esc(want)}</textarea></label>
   <button class="btn coral lg" type="submit">Create account and continue</button>
   <p class="agree">By creating an account you agree to the <a href="/terms" target="_blank" rel="noopener">Terms of Use</a> and <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>. You agree to the seller terms in step 3.</p></form>
  <div class="alt">Already selling on ShopNip? <a href="#login">Seller sign in</a></div>`}

function step2(){const d=loadDraft(),HP=window.HoursPicker,v=(k,f='')=>esc(d[k]??f),ck=(k,def)=>((k in d)?!!d[k]:def)?'checked':'';
  let want=d.want;if(want==null){try{want=localStorage.nb_want||''}catch(_){want=''}}
  const del=!!(d.delivery||d.own_driver_delivery);
  return `<span class="ak">Signed in as ${esc(D.user.email||'')}</span><h2>Your shop &amp; delivery</h2>
  <p>Step 2 of 4. Tell us about your shop and how customers get their orders.</p>${msg()}
  <form id="wiz2" class="af">
   <label><span>Shop name</span><input name="name" required maxlength="80" placeholder="e.g. Corner News &amp; Stationers" value="${v('name')}"></label>
   <label><span>Street address</span><input name="address" required autocomplete="street-address" value="${v('address')}"></label>
   <div class="wz-grid2"><label><span>Postcode</span><input name="postcode" required autocomplete="postal-code" style="text-transform:uppercase" value="${v('postcode')}"></label>
   <label><span>Phone</span><input name="phone" type="tel" autocomplete="tel" value="${v('phone')}"></label></div>
   <div class="fl"><span>Opening hours</span>${HP?HP.html('r_hours',d.opening_hours||''):`<input name="opening_hours" placeholder="Mon–Sat 9am–6pm" value="${v('opening_hours')}">`}</div>
   <label class="wz-ck"><input type="checkbox" name="collect" ${ck('collect',true)}> <span>Click &amp; collect</span></label>
   <label class="wz-ck"><input type="checkbox" name="own_driver_delivery" data-wiz-del ${ck('own_driver_delivery',false)}> <span>Delivery — if you have your own driver</span></label>
   <label class="wz-ck"><input type="checkbox" name="delivery" data-wiz-del ${ck('delivery',false)}> <span>Local delivery</span></label>
   <div id="wiz-del" class="wz-del" style="display:${del?'grid':'none'}">
     <div class="wz-grid2"><label><span>Delivery radius (miles)</span><input name="delivery_radius_miles" type="number" min="0.5" max="30" step="0.5" value="${v('delivery_radius_miles','3')}"></label>
     <label><span>Delivery fee (£)</span><input name="delivery_fee" type="number" min="0" max="50" step="0.01" value="${v('delivery_fee','2.50')}"></label></div>
     <label><span>Take same-day orders until (cut-off time)</span><select name="order_cutoff">${timeOpts(v('order_cutoff','14:00'))}</select></label>
     <div class="wz-grid2"><label><span>Deliver between (from)</span><select name="delivery_start">${timeOpts(v('delivery_start','15:00'))}</select></label>
     <label><span>and (to)</span><select name="delivery_end">${timeOpts(v('delivery_end','19:00'))}</select></label></div>
     <small style="color:#64748b;font-size:12px">Orders placed after the cut-off time go into your next delivery window. You can edit these anytime in Shop settings.</small>
   </div>
   <label><span>Wholesale / Suman Bros trade account email (optional, only if you buy wholesale from Suman Bros)</span><input name="trade" type="email" value="${v('trade')}"></label>
   <label><span>What products would you like listed in your shop? <small>(optional)</small></span><textarea name="want" rows="3" maxlength="2000" placeholder="e.g. balloons, greeting cards, exercise books, parcel tape">${esc(want||'')}</textarea></label>
   <div class="wz-card" style="margin-top:8px"><div class="wz-hd"><h3>Age-restricted goods</h3></div>
    <p>Leave these off unless you sell alcohol or tobacco and vapes. The shop is solely responsible for Challenge 25 checks.</p>
    <label class="wz-ck"><input type="checkbox" name="alcohol_enabled" ${ck('alcohol_enabled',false)}> <span>This shop sells alcohol (18+)</span></label>
    <label class="wz-ck"><input type="checkbox" name="tobacco_vapes_enabled" ${ck('tobacco_vapes_enabled',false)}> <span>This shop sells tobacco &amp; vapes (18+)</span></label>
    <label><span>Premises licence number <small>(required if you sell alcohol)</small></span><input name="premises_licence_number" maxlength="80" value="${v('premises_licence_number')}" placeholder="e.g. WAT/PL/0123"></label>
    <label><span>Licensing authority (local council)</span><input name="licensing_authority" maxlength="120" value="${v('licensing_authority')}" placeholder="e.g. Watford Borough Council"></label>
    <label class="wz-ck"><input type="checkbox" name="licence_declaration_accepted" ${ck('licence_declaration_accepted',false)}> <span>I confirm this shop holds every UK licence required for any age-restricted goods it lists, and is solely responsible for Challenge 25 age verification on collection and delivery.</span></label>
   </div>
   <div class="wz-nav"><button class="btn coral lg" type="submit">Next: terms &amp; £${FEE} fee</button></div></form>
  <div class="alt">Wrong account? <a href="#" data-a="relogin">Sign out and use another seller account</a></div>`}

function step3(){const d=loadDraft();
  return `<span class="ak">${esc(d.name||'Your shop')}</span><h2>Terms &amp; £${FEE}/month service fee</h2>
  <p>Step 3 of 4. Please read and tick both boxes to continue.</p>${msg()}
  <div class="wz-fee"><div class="wz-hd"><h3>ShopNip monthly service fee</h3><div class="pr">£${FEE}<small>/month</small></div></div>
   <ul><li><b>0% commission</b> on your orders. Every order is yours to keep in full.</li><li>No setup fee and no charge per product.</li><li>Paid to <b>Suman Bros (Wholesale) Limited</b>, which runs ShopNip, by UK Direct Debit once Direct Debit is switched on.</li><li>Cancel any time.</li></ul></div>
  <form id="wiz3" class="af" style="margin-top:14px">
   <label class="wz-ck lp-agree"><input type="checkbox" name="terms" required ${d.terms?'checked':''}> <span>I agree to the <a href="/seller-terms#agree" target="_blank" rel="noopener">ShopNip Seller Terms</a>.</span></label>
   <label class="wz-ck lp-agree"><input type="checkbox" name="fee" required ${d.fee?'checked':''}> <span>I agree to the <b>£${FEE}/month ShopNip service fee</b> payable to Suman Bros, collected by UK Direct Debit (auto-debit) from my business bank account under the Direct Debit Guarantee.</span></label>
   <div class="wz-nav"><button class="btn ghost lg" type="button" data-wz="back2">Back</button><button class="btn coral lg" type="submit" ${W.busy?'disabled':''}>${W.busy?'Saving…':'Next: bank &amp; Direct Debit'}</button></div></form>`}

function stripeState(){const s=D.shop||{};if(s.stripe_charges_enabled)return ['ok','Connected ✓'];if(s.stripe_account_id)return ['wait','Setup started · finish on Stripe'];return ['','Not set up yet']}
function ddState(){const s=D.shop||{},k=s.dd_status||W.dd.status||'none';
  if(k==='active')return ['ok','Direct Debit active ✓'];if(k==='pending')return ['wait','Direct Debit pending ✓'];if(k==='failed')return ['','Direct Debit failed'];return ['','Not set up yet']}
function step4(){const s=D.shop,st=s.dd_status||W.dd.status||'none';
  const [sc,sl]=stripeState(),[dc,dl]=ddState();
  const stripeDone=!!(s.stripe_charges_enabled||s.stripe_account_id);
  let ddBody;
  if(st==='active'||st==='pending')ddBody=`<p style="margin:0">Your Direct Debit is set up. Nothing else to do here.</p>`;
  else if(MOCK)ddBody=`<p class="wz-note">Mock mode: Direct Debit opens on Stripe's secure page on the live site.</p>`;
  else if(!W.dd.loaded)ddBody=`<p style="margin:0">Checking Direct Debit…</p>`;
  else if(W.dd.enabled!==true)ddBody=`<p class="wz-note">Direct Debit isn't switched on yet. Your agreement to the £${FEE}/month fee is saved, and we'll contact you before collection starts. You can finish this step now.</p>`;
  else if(!['approved','pending'].includes(s.status))ddBody=`<p class="wz-note">You can set up Direct Debit for the £${FEE}/month fee once we approve your shop. We'll remind you on your dashboard.</p>`;
  else ddBody=`<button class="btn coral" data-wz="dd" ${W.dd.busy?'disabled':''}>${W.dd.busy?'Opening Stripe…':st==='failed'?'Set up Direct Debit again':'Set up UK Direct Debit'}</button>`;
  return `<span class="ak">${esc(s.name||'Your shop')}</span><h2>Bank account &amp; Direct Debit</h2>
  <p>Step 4 of 4. Set up how you get paid and how the monthly fee is collected. You can also do this later from your dashboard.</p>${msg()}
  <div class="af">
  <div class="wz-card"><div class="wz-hd"><h3>Bank account for payouts &amp; refunds</h3><span class="wz-chip ${sc}">${esc(sl)}</span></div>
   <p>Connect Stripe so customers can pay by card. You enter your bank details and ID on Stripe's secure pages; ShopNip never sees them. Card payments are paid out to your bank, and refunds are handled through Stripe.</p>
   ${W.stripeErr?`<div class="amsg" role="alert">${esc(W.stripeErr)}</div>`:''}
   <button class="btn ${stripeDone?'ghost':''}" data-wz="stripe" ${W.stripeBusy?'disabled':''}>${W.stripeBusy?'Opening Stripe…':stripeDone?'Continue Stripe setup':'Set up bank account with Stripe'}</button></div>
  <div class="wz-card"><div class="wz-hd"><h3>Auto-debit for the £${FEE}/month Suman Bros fee</h3><span class="wz-chip ${dc}">${esc(dl)}</span></div>
   <p>UK Direct Debit via Stripe. Your bank details are entered on Stripe's secure page.</p>${ddBody}</div>
  <div class="wz-pend"><b>${s.status==='approved'?'Your shop is approved.':s.status==='pending'?'Your shop is submitted and awaiting approval.':'Your shop status: '+esc(s.status||'')}</b> ${s.status==='pending'?'We review every shop, usually within a working day. You can set prices and stock in your dashboard now.':''}</div>
  <div class="wz-nav"><a class="btn coral lg" href="#overview" data-wz="finish">Go to Seller Dashboard</a></div></div>`}

function paint(n){document.body.className='auth';
  const titles={1:'Create your seller account',2:'Your shop & delivery',3:'Terms & service fee',4:'Bank account & Direct Debit'};
  document.title=titles[n]+' · ShopNip for sellers';
  const body=n===1?step1():n===2?step2():n===3?step3():step4();
  document.getElementById('app').innerHTML=`<div class="gate sauth wiz"><div class="card">${brand()}${steps(n)}${body}</div></div>`;
  if(n===4){loadDD();refreshStripe()}}

// returning from Stripe / Direct Debit: come back to step 4
function resumeFromStripe(){let back=false;try{back=sessionStorage.getItem('nb_wiz_return')==='1'}catch(_){}
  if(!back||!D.shop)return;
  try{sessionStorage.removeItem('nb_wiz_return')}catch(_){}
  if(/[?&]dd=/.test(location.search))history.replaceState(null,'',location.pathname+location.hash);
  if(location.hash!=='#onboarding')history.replaceState(null,'',location.pathname+location.search+'#onboarding')}

let painting=false;
function takeover(){if(painting)return false;
  resumeFromStripe();
  const n=currentStep();if(!n)return false;
  if(n===-1){location.hash='signup';return false}
  if(W.shown!==n){W.msg='';W.shown=n}
  painting=true;try{paint(n)}finally{painting=false}
  return true}
const _render=S.render;
S.render=function(...a){if(takeover())return;return _render.apply(this,a)};
S.rerender();

// ---------- data helpers ----------
async function loadDD(){if(W.dd.loaded||W.dd.busy)return;
  if(MOCK){W.dd.loaded=true;W.dd.enabled=CFG.DIRECT_DEBIT===true;return}
  if(!sb||!D.shop)return;W.dd.busy=true;
  try{const {data,error}=await sb.functions.invoke('shop-direct-debit',{body:{status:true}});
    if(error||!data){W.dd.enabled=null}else{W.dd.enabled=!!data.enabled;if(data.dd_status)W.dd.status=data.dd_status}}
  catch(_){W.dd.enabled=null}
  W.dd.loaded=true;W.dd.busy=false;if(currentStep()===4)paint(4)}
let stripeChecked=false;
async function refreshStripe(){if(stripeChecked||MOCK||!D.shop||!(window.NBPay&&NBPay.refreshConnect))return;stripeChecked=true;
  try{const st=await NBPay.refreshConnect();if(!st)return;let ch=false;
    if('stripe_account_id' in st&&st.stripe_account_id!==D.shop.stripe_account_id){D.shop.stripe_account_id=st.stripe_account_id;ch=true}
    if('stripe_charges_enabled' in st&&!!st.stripe_charges_enabled!==!!D.shop.stripe_charges_enabled){D.shop.stripe_charges_enabled=!!st.stripe_charges_enabled;ch=true}
    if(ch&&currentStep()===4)paint(4)}catch(_){}}

function readStep2(f){const F=new FormData(f),d=loadDraft();
  ['name','address','postcode','phone','trade','want','delivery_radius_miles','delivery_fee','order_cutoff','delivery_start','delivery_end','opening_hours','premises_licence_number','licensing_authority'].forEach(k=>{if(F.has(k))d[k]=String(F.get(k)||'').trim()});
  const hrs=f.querySelector('[name=r_hours],#r_hours');if(hrs)d.opening_hours=(hrs.value||'').trim();
  d.collect=!!F.get('collect');d.own_driver_delivery=!!F.get('own_driver_delivery');d.delivery=!!F.get('delivery');
  d.alcohol_enabled=!!F.get('alcohol_enabled');d.tobacco_vapes_enabled=!!F.get('tobacco_vapes_enabled');d.licence_declaration_accepted=!!F.get('licence_declaration_accepted');
  saveDraft();return d}

async function createShop(){const d=loadDraft();
  const pc=String(d.postcode||'').trim();const j=await fetch('https://api.postcodes.io/postcodes/'+encodeURIComponent(pc.replace(/\s+/g,''))).then(r=>r.json()).catch(()=>({}));
  if(!j.result)throw new Error('We could not find that UK postcode. Go back and check it.');
  const ownDrv=!!d.own_driver_delivery,del=!!(d.delivery||ownDrv),col=!!d.collect;if(!col&&!del)throw new Error('Choose click & collect, delivery or both.');
  if(del){const ds=d.delivery_start||'',de=d.delivery_end||'';if(ds&&de&&de<=ds)throw new Error('Delivery end time must be after the start time. Go back and fix it.')}
  const now=new Date().toISOString();
  const rad=Math.max(0.5,Math.min(30,+d.delivery_radius_miles||3)),fee=Math.max(0,Math.min(50,d.delivery_fee===''||d.delivery_fee==null?2.5:+d.delivery_fee||0));
  const r={name:String(d.name||'').trim(),address:String(d.address||'').trim(),postcode:j.result.postcode,lat:j.result.latitude,lng:j.result.longitude,location_source:'postcode',location_set_at:now,phone:String(d.phone||'').trim(),opening_hours:String(d.opening_hours||'').trim(),
    bluepark_customer_email:String(d.trade||'').trim().toLowerCase()||null,requested_products:String(d.want||'').trim()||null,
    terms_accepted_at:now,terms_version:CFG.SELLER_TERMS_VERSION||'2026-12',
    alcohol_enabled:!!d.alcohol_enabled,tobacco_vapes_enabled:!!d.tobacco_vapes_enabled,
    premises_licence_number:String(d.premises_licence_number||'').trim()||null,licensing_authority:String(d.licensing_authority||'').trim()||null,
    licence_declaration_accepted:!!d.licence_declaration_accepted,
    delivery_options:{collect:col,own_driver_delivery:ownDrv,delivery:del,delivery_radius_miles:del?rad:0,delivery_fee:del?fee:0,prep_minutes:15,
      order_cutoff:del?(d.order_cutoff||'14:00'):null,delivery_start:del?(d.delivery_start||'15:00'):null,delivery_end:del?(d.delivery_end||'19:00'):null,
      service_fee_accepted_at:now,service_fee_amount:FEE,service_fee_payee:'Suman Bros'}};
  if(!r.name||!r.address)throw new Error('Shop name and address are required. Go back and fill them in.');
  const tryCreate=async()=>{try{return await API.createShop(r)}catch(er){const m=er.message||'';
    if(/terms_/.test(m)&&('terms_accepted_at' in r)){delete r.terms_accepted_at;delete r.terms_version;return tryCreate()}
    if(/location_source|location_set_at/.test(m)){delete r.location_source;delete r.location_set_at;return tryCreate()}
    if(/requested_products/.test(m)&&('requested_products' in r)){delete r.requested_products;return tryCreate()}
    if(/alcohol_enabled|tobacco_vapes|premises_licence|licensing_authority|licence_declaration/.test(m)){['alcohol_enabled','tobacco_vapes_enabled','premises_licence_number','licensing_authority','licence_declaration_accepted'].forEach(k=>delete r[k]);return tryCreate()}
    throw er}};
  const x=await tryCreate();try{localStorage.removeItem('nb_want')}catch(_){}
  await API.myShop().then(s=>{if(s)D.shop=s}).catch(()=>{});if(!D.shop)D.shop=x;
  clearDraft();return x}

// ---------- events ----------
document.addEventListener('submit',async e=>{const f=e.target;
  if(f.id==='wiz2'){e.preventDefault();const d=readStep2(f);W.msg='';
    if(!d.collect&&!d.delivery&&!d.own_driver_delivery){W.msg='Choose click & collect, delivery or both.';return paint(2)}
    if((d.alcohol_enabled||d.tobacco_vapes_enabled)&&!d.licence_declaration_accepted){W.msg='Tick the age-restricted goods declaration before enabling alcohol or tobacco and vapes.';return paint(2)}
    if(d.alcohol_enabled&&String(d.premises_licence_number||'').trim().length<3){W.msg='Enter your premises licence number before enabling alcohol.';return paint(2)}
    if((d.delivery||d.own_driver_delivery)&&d.delivery_start&&d.delivery_end&&d.delivery_end<=d.delivery_start){W.msg='Delivery end time must be after the start time.';return paint(2)}
    const j=await fetch('https://api.postcodes.io/postcodes/'+encodeURIComponent(String(d.postcode||'').replace(/\s+/g,''))).then(r=>r.json()).catch(()=>({}));
    if(!j.result){W.msg='We could not find that UK postcode.';return paint(2)}
    d.postcode=j.result.postcode;saveDraft();W.step=3;W.shown=3;paint(3);scrollTo(0,0);return}
  if(f.id==='wiz3'){e.preventDefault();const F=new FormData(f),d=loadDraft();d.terms=!!F.get('terms');d.fee=!!F.get('fee');saveDraft();
    if(!d.terms){W.msg='Tick to agree to the ShopNip Seller Terms.';return paint(3)}
    if(!d.fee){W.msg='Tick to agree to the £'+FEE+'/month service fee to Suman Bros.';return paint(3)}
    if(D.shop){W.step=0;location.hash='onboarding';return}
    W.busy=true;W.msg='';paint(3);
    try{await createShop();W.busy=false;W.step=0;toast('Shop submitted for approval');location.hash='onboarding';S.rerender()}
    catch(er){W.busy=false;W.msg=er.message||'Could not register your shop';paint(3)}
    return}
},true);

document.addEventListener('click',async e=>{const t=e.target.closest('[data-wz]');if(!t)return;const a=t.dataset.wz;
  if(a==='back2'){e.preventDefault();W.step=2;W.shown=2;W.msg='';paint(2);scrollTo(0,0);return}
  if(a==='finish'){try{sessionStorage.removeItem('nb_wiz_return')}catch(_){}W.step=0;return}
  if(a==='stripe'){e.preventDefault();if(!window.NBPay||!NBPay.connect){W.stripeErr='Stripe setup is not loaded. Refresh the page and try again.';return paint(4)}
    W.stripeBusy=true;W.stripeErr='';paint(4);
    try{sessionStorage.setItem('nb_wiz_return','1')}catch(_){}
    try{await NBPay.connect();if(MOCK){W.stripeBusy=false;paint(4)}}
    catch(er){W.stripeBusy=false;try{sessionStorage.removeItem('nb_wiz_return')}catch(_){}W.stripeErr=er.message||'Could not open Stripe';paint(4)}return}
  if(a==='dd'){e.preventDefault();if(MOCK||!sb)return toast('Direct Debit opens on Stripe’s secure page on the live site');
    W.dd.busy=true;paint(4);
    try{const {data,error}=await sb.functions.invoke('shop-direct-debit',{body:{}});
      if(error)throw error;
      if(data&&data.enabled===false){W.dd.enabled=false;W.dd.loaded=true;W.dd.busy=false;return paint(4)}
      if(data&&data.error)throw new Error(data.error);
      if(data&&data.url){try{sessionStorage.setItem('nb_wiz_return','1')}catch(_){}location.href=data.url;return}
      W.dd.busy=false;D.shop=await API.myShop()||D.shop;paint(4)}
    catch(er){W.dd.busy=false;let m=er.message||'Could not open Direct Debit set-up';try{if(er.context&&er.context.json){const j=await er.context.json();if(j&&j.error)m=j.error}}catch(_){}W.msg=/approved first/i.test(m)?'You can set up Direct Debit once we approve your shop. You can finish this step now.':m;paint(4)}return}
});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.matches&&t.matches('[data-wiz-del]')){const b=document.getElementById('wiz-del');if(b)b.style.display=t.checked?'grid':'none'}});
document.addEventListener('input',e=>{const t=e.target,f=t.form;if(!f||f.id!=='wiz2')return;const d=loadDraft();
  if(t.type==='checkbox'){if(t.name)d[t.name]=t.checked}
  else if(t.name==='r_hours'||t.id==='r_hours')d.opening_hours=t.value;
  else if(t.name)d[t.name]=t.value;saveDraft()});
addEventListener('hashchange',()=>{if(!wanted()){W.step=0;W.shown=0}});

// ---------- seller trade reward points ----------
async function loadPts(){const s=D.shop;if(!s||W.ptsShop===s.id)return;W.ptsShop=s.id;
  if(MOCK||!sb){W.pts=0;return}
  try{const {data,error}=await sb.rpc('seller_points_balance');if(error)throw error;W.pts=+data||0}
  catch(_){try{const {data,error}=await sb.from('reward_ledger').select('points').eq('shop_id',s.id).eq('audience','seller');if(error)throw error;W.pts=(data||[]).reduce((a,r)=>a+(+r.points||0),0)}catch(__){W.pts=null}}
  if(['overview','restock'].includes(location.hash.slice(1)))S.rerender()}
function ptsCard(){const s=D.shop;if(!s)return '';loadPts();const p=W.pts,goal=1000;
  const pos=p==null?0:Math.max(0,p),inGoal=pos%goal,pct=pos>0&&inGoal===0?100:Math.round(inGoal/goal*100),credits=Math.floor(pos/goal);
  return `<div class="card" id="sellerpts" style="margin:0 0 16px"><div class="chd"><h3>Suman Bros Trade Reward Points</h3><span class="chip ok">1 pt per £1</span></div><div class="cb">
   <div class="srp"><div><div class="big">${p===undefined?'…':p==null?'–':p.toLocaleString('en-GB')}</div><small class="mut">points</small></div>
   <div style="flex:1;min-width:200px"><div class="bar"><i style="width:${pct}%"></i></div>
   <small class="mut">${p==null?'':`${(goal-inGoal).toLocaleString('en-GB')} points to your next £${FEE} service fee credit · `}${credits?`${credits} × £${FEE} credit earned · `:''}1,000 pts = £${FEE} credit</small></div></div>
   <p class="mut" style="margin:10px 0 0;font-size:13.5px">Earn 1 point for every £1 you spend on Suman Bros restock orders through ShopNip, added when the restock order is completed.</p></div></div>`}
function unfinishedCard(){const s=D.shop;if(!s||s.status!=='pending')return '';
  if(s.stripe_account_id)return '';
  return `<div class="bnr" id="wizresume">${svg('alert')}<div style="flex:1"><b>Finish setting up your shop</b>Add your bank account with Stripe for card payouts and check your Direct Debit step. <a href="#onboarding">Continue setup</a></div></div>`}
['overview','restock'].forEach(k=>{const f=S.PAGES[k];if(!f)return;S.PAGES[k]=function(...a){const h=f.apply(this,a);if(!D.shop)return h;return k==='overview'?unfinishedCard()+h+ptsCard():ptsCard()+h}});

window.NBWizard={W,takeover};
})();
