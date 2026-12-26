// ShopNip · lp.js: launch pack. Loaded last on seller.html (after seller.js, p27, p31) and on index.html (after p3).
// Seller: seller terms gate · Add your own product from a photo · add or change any listing photo · 18+ flag ·
//         premises licence · Challenge 25 ID check before handover · Your plan (no commission; fee in seller terms).
// Customer: 18+ badge on products, Challenge 25 notice and "I am 18 or over" tick at checkout.
// The database enforces the same rules (migration 20261121200000_launch_pack.sql); this file gives the friendly UI.
(()=>{
const CFG=window.APP_CONFIG||{},TV=CFG.SELLER_TERMS_VERSION||'2026-12',PRICE=+(CFG.SUBSCRIPTION_PRICE||10);
const KIND={alcohol:'Alcohol',tobacco:'Tobacco',vape:'Vapes and nicotine',knife:'Blades and lighter refills',energy:'Energy drink',other:'Other 18+'};
const LAW=['alcohol','tobacco','vape'];
const CATS=['Soft drinks','Energy drinks','Water','Beer & cider','Wine','Spirits','Crisps & snacks','Confectionery','Biscuits & cakes','Bakery','Dairy & eggs','Chilled','Frozen','Tins & jars','Rice, pasta & noodles','Cooking & baking','Breakfast','World foods','Fruit & veg','Meat & fish','Tea & coffee','Household','Toiletries & health','Baby','Pet','Tobacco & vapes','Stationery','Cards & gifts','Party & balloons','Other'];
/* Same rules as age_kind_guess() in the database, so the checkout knows when the 18+ tick is needed. */
function guess(name,cat){const t=(' '+(name||'')+' '+(cat||'')+' ').toLowerCase();
  const alc=/(^|[^a-z])(wine|beer|lager|cider|ale|stout|vodka|whisky|whiskey|gin|rum|brandy|tequila|liqueur|prosecco|champagne|spirits?|alcohol|alcopop|baileys|smirnoff|jack daniel|budweiser|stella artois|carlsberg|heineken|corona|guinness|kopparberg|strongbow|jagermeister|bacardi)([^a-z]|$)/;
  const notAlc=/(wine gum|non[- ]?alcoholic|alcohol[- ]free|0\.0%|ginger|gingerbread|root beer|rum ?(and|&) ?raisin|wine vinegar|rum baba|cider vinegar|beer[- ]battered)/;
  if(alc.test(t)&&!notAlc.test(t))return 'alcohol';
  if(/(^|[^a-z])(cigarettes?|cigars?|tobacco|rolling papers?|rizla|cigarillos?|hand ?rolling)([^a-z]|$)/.test(t))return 'tobacco';
  if(/(^|[^a-z])(vapes?|e-?liquids?|e-?cig(arette)?s?|nicotine|elf ?bar|lost mary|disposable pod)([^a-z]|$)/.test(t))return 'vape';
  if(/(^|[^a-z])(energy drinks?|red bull|monster energy|relentless|rockstar energy|prime energy|boost energy|lucozade energy)([^a-z]|$)/.test(t))return 'energy';
  if(/(^|[^a-z])(lighter refill|butane|lighter gas|knife|knives|razor blades?|craft blades?|stanley blades?)([^a-z]|$)/.test(t))return 'knife';
  return null}
const forced=k=>['alcohol','tobacco','vape','knife'].includes(k);
const MCx=()=>window.MasterCats&&MasterCats.pairOptionsHTML?MasterCats:null;
const isAlc=c=>!!c&&(MCx()?MasterCats.isAlcohol(c):c==='alcohol');
/* Category picker: "cat/sub", pre-filled from the title until the seller changes it. */
function catPick(name,hint){const M=MCx();if(!M)return;const el=document.getElementById('lp_cat');if(!el||el.dataset.touched)return;
  const r=M.resolve({name:name||'',category:hint||''});el.value=r.cat+'/'+r.sub}
function catText(){const el=document.getElementById('lp_cat');if(!el)return '';const v=el.value||'';if(!MCx()||!v.includes('/'))return v;const [c,s]=v.split('/');return MasterCats.subName(c,s)+' '+MasterCats.catName(c)}
const C25='Age-restricted: ID may be checked (Challenge 25)';
const css=`.lp-agree{display:flex;gap:10px;align-items:flex-start;margin:6px 0 12px;font-size:14px;text-align:left}.lp-agree input{width:20px;height:20px;margin-top:1px;flex:none}
.lp-terms{align-items:center;flex-wrap:wrap}.lp-terms .lp-agree{margin:8px 0}
.lp-pic{position:relative;display:inline-block;cursor:pointer;flex:none}.lp-pic em{position:absolute;left:0;right:0;bottom:0;font-style:normal;font-size:10px;font-weight:700;text-align:center;color:#fff;background:rgba(15,23,42,.65);border-radius:0 0 10px 10px;padding:1px 0}
.lp-age{margin-left:6px;border:1px solid #cbd5e1;background:#fff;color:#64748b;border-radius:999px;font:700 11px/1 inherit;padding:3px 7px;cursor:pointer;min-height:22px}.lp-age.on{background:#7f1d1d;border-color:#7f1d1d;color:#fff}
.lp-mod .box{max-width:520px;overflow:hidden}#lpmod .box>.db{padding:18px 22px 22px;overflow:auto}
.lp-own{display:grid;gap:14px}.lp-own .fld{display:grid;gap:6px}.lp-own .fld>span{font-size:13px;font-weight:600;color:#334155}.lp-own .fld>span small{font-weight:500}
.lp-own input,.lp-own select{font:inherit;font-size:15px;padding:11px 13px;border:1px solid #d7dde4;border-radius:12px;min-height:46px;width:100%;box-sizing:border-box;background:#fff;color:#0f172a;transition:border-color .15s,box-shadow .15s}
.lp-own input:focus,.lp-own select:focus{outline:0;border-color:#0f766e;box-shadow:0 0 0 3px rgba(15,118,110,.14)}
.lp-own .row2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#lpmod .lp-ownbox{max-width:560px;border-radius:24px}#lpmod .lp-ownbox .dh{padding:18px 22px}#lpmod .lp-ownbox .dh h3{margin:0;font-size:19px;font-weight:800;letter-spacing:-.02em}.lp-sub{margin:3px 0 0;font-size:13px;color:#64748b}
#lpownf{display:flex;flex-direction:column;flex:1;min-height:0}#lpownf>.db{flex:1;min-height:0;overflow:auto;padding:18px 22px 20px}
#lpownf>.df{display:flex;gap:10px;padding:14px 22px;border-top:1px solid #e9edf2;background:#fff}#lpownf>.df .btn{min-height:48px;border-radius:999px;font-weight:700;padding:0 22px}#lpownf>.df .coral{flex:1}
.lp-shot{display:flex;gap:14px;align-items:center;background:#f4fbf9;border:1.5px dashed #9fd8ce;border-radius:16px;padding:14px}
.lp-ph{flex:none;width:88px;height:88px;border-radius:14px;background:#fff;display:grid;place-items:center;overflow:hidden;color:#0f766e;box-shadow:0 1px 3px rgba(15,23,42,.08)}.lp-ph img{width:100%;height:100%;object-fit:cover}.lp-ph img:not([hidden])+.lp-phi{display:none}
.lp-shotc{min-width:0}.lp-shotc b{display:block;font-size:15px;color:#0f172a}.lp-shotc p{margin:2px 0 10px;font-size:13px;line-height:1.4;color:#64748b}
.lp-btns{display:flex;gap:8px;flex-wrap:wrap}.lp-btns .btn{min-height:40px;border-radius:999px;cursor:pointer}
.lp-pfx{position:relative;display:block}.lp-pfx i{position:absolute;left:13px;top:50%;transform:translateY(-50%);font-style:normal;font-weight:600;color:#64748b;pointer-events:none}.lp-own .lp-pfx input{padding-left:28px}
#lp_more{border:1px solid #e9edf2;border-radius:14px;padding:0 14px}#lp_more>summary{list-style:none;display:flex;align-items:center;gap:8px;padding:13px 0;font-weight:700;font-size:14px;color:#0f172a;cursor:pointer}#lp_more>summary::-webkit-details-marker{display:none}
#lp_more>summary small{font-weight:500;color:#64748b;font-size:12.5px;flex:1}#lp_more>summary:after{content:'+';font-size:20px;line-height:1;color:#64748b}#lp_more[open]>summary:after{content:'\\2013'}#lp_more>.lp-own{padding-bottom:14px}
@media (max-width:600px){#lpmod.lp-mod{padding:0;place-items:end center}#lpmod .box{width:100%;max-width:none;max-height:94vh;border-radius:22px 22px 0 0}#lpownf>.db,#lpmod .box>.db{padding:16px}#lpownf>.df{padding:12px 16px calc(12px + env(safe-area-inset-bottom))}.lp-ph{width:72px;height:72px}}
.lp-c25{background:#fef2f2;border:1px solid #fecaca;color:#7f1d1d;border-radius:12px;padding:10px 12px;margin:0 0 12px;font-size:14px}.lp-c25.ok{background:#f0fdf4;border-color:#bbf7d0;color:#14532d}
.lp-chip{display:inline-block;margin-left:6px;background:#7f1d1d;color:#fff;border-radius:999px;font-size:10px;font-weight:800;padding:2px 6px;vertical-align:middle}
.lp-plan .pr{font-size:34px;font-weight:800}.lp-plan .pr small{font-size:14px;font-weight:600;color:#64748b}.lp-plan ul{list-style:none;padding:0;margin:12px 0;display:grid;gap:6px}.lp-plan li:before{content:"✓ ";color:#0f766e;font-weight:800}
.lp-18{position:absolute;top:6px;left:6px;z-index:2;background:#7f1d1d;color:#fff;border-radius:999px;font:800 11px/1 inherit;padding:4px 7px}.pim{position:relative}
.lp-18t{display:block;margin:8px 0;padding:8px 10px;border-radius:10px;background:#fef2f2;color:#7f1d1d;font-size:13px;font-weight:600}
.lp-age-co{border:1px solid #fecaca;background:#fef2f2;border-radius:14px;padding:12px 14px;margin:12px 0;color:#7f1d1d}.lp-age-co p{margin:4px 0 8px;font-size:14px}.lp-age-co label{display:flex;gap:10px;align-items:center;font-weight:700;color:#0f172a;min-height:44px}.lp-age-co input{width:22px;height:22px}`;
function addCss(){if(document.getElementById('lpcss'))return;const s=document.createElement('style');s.id='lpcss';s.textContent=css;document.head.appendChild(s)}
/* Downscale a photo to a JPEG blob (and data URL) so uploads stay small on phone data. */
function shrink(file,max){return new Promise((ok,no)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const r=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);const dataUrl=c.toDataURL('image/jpeg',.82);c.toBlob(b=>b?ok({blob:b,dataUrl,canvas:c}):no(new Error('Could not read that photo')),'image/jpeg',.82)};img.onerror=()=>{URL.revokeObjectURL(u);no(new Error('Could not read that photo'))};img.src=u})}
async function scanBarcode(canvas){try{if(!('BarcodeDetector' in window))return '';const d=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e']});const r=await d.detect(canvas);return (r&&r[0]&&r[0].rawValue||'').replace(/\D/g,'')}catch(_){return ''}}
const shortId=()=>Math.random().toString(36).slice(2,6).toUpperCase()+Date.now().toString(36).slice(-4).toUpperCase();
addCss();
if(window.NBSeller)seller();else customer();

/* =============================== SELLER =============================== */
function seller(){
const NB=window.NBSeller,{D,API,PAGES,TITLE,MOCK,sb,svg,esc,toast}=NB,rr=()=>NB.rerender();
const termsOk=()=>!!(D.shop&&D.shop.terms_accepted_at),licOk=()=>!!(D.shop&&(D.shop.alcohol_licence_confirmed_at||(D.shop.alcohol_enabled&&(D.shop.licence_declaration_accepted||D.shop.licence_declaration_accepted_at))));
const day=t=>t?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
const listing=id=>D.L.find(l=>String(l.id)===String(id)),order=id=>D.O.find(o=>String(o.id)===String(id));
async function saveShop(ch){const s=await API.saveShop({id:D.shop.id,...ch});D.shop={...D.shop,...(s||{}),...(MOCK?ch:{})};return D.shop}
const missingCol=e=>/age_restricted|age_kind|barcode|terms_|alcohol_licence|sub_status|column/i.test((e&&e.message)||'');

/* --- 2. seller terms banner on every dashboard page --- */
function termsBanner(){if(!D.shop||termsOk())return '';
  return `<div class="bnr lp-terms" id="lpterms">${svg('alert')}<div style="flex:1"><b>Accept the seller terms to switch products live</b>Please read the <a href="/seller-terms" target="_blank" rel="noopener">ShopNip seller terms</a>. You can set prices and stock now, but products can't go live until you agree.
   <label class="lp-agree"><input type="checkbox" id="lp_tick"> <span>I agree to the <a href="/seller-terms#agree" target="_blank" rel="noopener">ShopNip seller terms</a></span></label><button class="btn sm" data-a="lp-terms">Agree and continue</button></div></div>`}
/* --- 11. Your plan: no commission; monthly service fee is in the seller terms --- */
TITLE.plan='Your plan';
const DDQ=MOCK?new URLSearchParams(location.search).get('dd'):null,DDON=CFG.DIRECT_DEBIT===true||(MOCK&&!!DDQ);
PAGES.plan=()=>{const s=D.shop||{},on=CFG.SHOP_SUBSCRIPTION===true,st=s.sub_status||'none',dd=DDON?(DDQ&&MOCK?DDQ:(s.dd_status||'none')):null;
  const list=`<ul><li>No commission on any order</li><li>Unlimited products, your usual wholesale products listed for you</li><li>Add your own products from a photo</li><li>Click &amp; collect and local delivery</li><li>Order alerts by sound, text and phone call</li><li>Cancel any time</li></ul>`;
  let state;
  if(DDON){const bank=`Your bank details are entered on Stripe's secure page. ShopNip never sees them.`,ok=s.status==='approved'||MOCK,tk=!!s.terms_accepted_at||MOCK;
    if(dd==='active')state=`<p style="margin:0 0 6px"><span class="chip ok">Direct Debit active</span></p><p style="margin:0 0 10px">${s.dd_last_paid_at||MOCK?`Last payment received ${day(s.dd_last_paid_at||new Date())}. `:''}Your monthly service fee is collected by Direct Debit, as set out in the seller terms.</p><button class="btn ghost" data-a="lp-ddmanage">Manage Direct Debit</button>`;
    else if(dd==='pending')state=`<p style="margin:0 0 6px"><span class="chip low">Direct Debit pending</span></p><p style="margin:0 0 10px">Your Direct Debit is set up. Your bank takes a few working days to confirm the first payment, and this page updates by itself.</p><button class="btn ghost" data-a="lp-ddmanage">Manage Direct Debit</button>`;
    else if(dd==='failed')state=`<div class="alert" role="alert" style="margin:0 0 10px">Your last Direct Debit payment didn't go through. Please set up Direct Debit again, or contact us if you need help.</div><button class="btn" data-a="lp-dd">Set up Direct Debit again</button>`;
    else state=`<p style="margin:0 0 6px"><span class="chip">Direct Debit not set up</span></p><p style="margin:0 0 10px">Your monthly service fee is collected by UK Direct Debit from your business bank account, as set out in the <a href="/seller-terms" target="_blank" rel="noopener">seller terms</a>. ${bank}</p>${!ok?`<p class="mut" style="margin:0">You can set this up once your shop is approved.</p>`:!tk?`<p class="mut" style="margin:0">Accept the seller terms first. It's at the top of the Products page.</p>`:`<button class="btn coral" data-a="lp-dd">Set up Direct Debit</button>`}`}
  else if(!on)state=`<p class="mut" style="margin:0">You're not being charged. The monthly service fee is set out in the <a href="/seller-terms" target="_blank" rel="noopener">ShopNip seller terms</a>, and we'll contact you before collection starts.</p>`;
  else if(st==='trialing')state=`<p style="margin:0 0 10px"><b>Current period</b> until ${day(s.sub_trial_ends_at)}. The monthly service fee is set out in the seller terms.</p><button class="btn ghost" data-a="lp-portal">Manage billing</button>`;
  else if(st==='active')state=`<p style="margin:0 0 10px"><b>Active.</b> Next payment ${day(s.sub_current_period_end)}.</p><button class="btn ghost" data-a="lp-portal">Manage billing</button>`;
  else if(st==='past_due'||st==='unpaid')state=`<div class="alert" role="alert" style="margin:0 0 10px">Your last payment didn't go through. Update your details to keep your shop live.</div><button class="btn" data-a="lp-portal">Update payment</button>`;
  else state=`<p style="margin:0 0 10px">${s.sub_trial_ends_at?'Restart your plan to keep your shop live.':'Set up billing when you are ready. The monthly service fee is set out in the seller terms.'}</p><button class="btn coral" data-a="lp-sub">${s.sub_trial_ends_at?'Restart my plan':'Set up billing'}</button>`;
  return `<div class="ph"><div><h2>Your plan</h2><p>No commission on your orders. Every order is yours to keep in full.</p></div></div>
  <div class="card"><div class="cb lp-plan"><p class="mut" style="margin:4px 0 0">No commission · No setup fee · The monthly service fee is set out in the <a href="/seller-terms" target="_blank" rel="noopener">seller terms</a></p>${list}${state}</div></div>`};
async function ddCall(body){if(MOCK)return toast('Direct Debit opens on Stripe\u2019s secure page on the live site');
  const {data,error}=await sb.functions.invoke('shop-direct-debit',{body});if(error)throw error;if(data&&data.error)throw new Error(data.error);
  if(data&&data.url){location.href=data.url;return}if(data&&data.enabled===false)return toast('Direct Debit isn\u2019t switched on yet');toast('Your Direct Debit is already set up')}
if(!MOCK&&/[?&]dd=(done|cancel|back)/.test(location.search)){const r=(location.search.match(/dd=(\w+)/)||[])[1];history.replaceState(null,'',location.pathname+location.hash);
  setTimeout(async()=>{try{const x=await API.myShop();if(x){D.shop=x;rr()}}catch(_){}if(r==='done')toast('Thanks. Your Direct Debit is being set up.')},1500)}
async function subCall(body){if(MOCK)return toast('Billing opens in Stripe on the live site');
  const {data,error}=await sb.functions.invoke('shop-subscription',{body});if(error)throw error;if(data&&data.error)throw new Error(data.error);
  if(data&&data.url){location.href=data.url;return}if(data&&data.enabled===false)return toast('Billing isn’t switched on for your shop yet');toast('Your plan is already active')}
/* --- 4. Settings: premises licence and terms record --- */
const _set=PAGES.settings;PAGES.settings=(...a)=>{const h=_set(...a),s=D.shop;if(!s)return h;
  const ah=(s.delivery_options||{}).alcohol_hours||{};
  const lic=licOk()?`<p style="margin:0 0 10px">${svg('check')} Premises licence confirmed on ${day(s.alcohol_licence_confirmed_at)}${s.alcohol_licence_number?` · licence ${esc(s.alcohol_licence_number)}`:''}.</p>
     <p class="mut" style="margin:0 0 8px">Alcohol sale hours, exactly as on your premises licence. Outside these hours customers can't order alcohol from you.</p>
     <div class="row2" style="margin-bottom:10px"><label class="fld"><span>From</span><input type="time" id="lp_ahf" value="${esc(ah.from||'')}"></label><label class="fld"><span>Until</span><input type="time" id="lp_aht" value="${esc(ah.to||'')}"></label></div>
     <button class="btn sm" data-a="lp-alch">Save alcohol hours</button> <button class="btn ghost sm danger" data-a="lp-unlic">I no longer hold a licence</button>`
   :`<p class="mut" style="margin:0 0 10px">You need this before you can list alcohol. Tobacco, vapes and other 18+ products don't need it, but you must still check ID.</p>
     <label class="fld"><span>Premises licence number</span><input id="lp_licno" maxlength="60" placeholder="e.g. WAT/PL/0123"></label>
     <label class="lp-agree"><input type="checkbox" id="lp_lictick"> <span>I confirm this shop holds a premises licence that allows the sale of alcohol, and our staff and drivers follow Challenge 25.</span></label><button class="btn sm" data-a="lp-lic">Confirm licence</button>`;
  const terms=termsOk()?`<p class="mut" style="margin:0">${svg('check')} You accepted the <a href="/seller-terms" target="_blank" rel="noopener">seller terms</a> on ${day(s.terms_accepted_at)}${s.terms_version?` (version ${esc(s.terms_version)})`:''}.</p>`:termsBanner().replace('id="lpterms"','');
  return h+`<div class="cards" style="margin-top:16px"><div class="card fs lp-lic"><div class="chd"><h3>Alcohol licence</h3></div><div class="cb">${lic}</div></div><div class="card fs"><div class="chd"><h3>Seller terms</h3></div><div class="cb">${terms}</div></div></div>`};
/* wrap every dashboard page with the terms banner (settings shows its own) */
Object.keys(PAGES).forEach(k=>{if(k==='settings')return;const f=PAGES[k];PAGES[k]=(...a)=>termsBanner()+f(...a)});
/* products page filter labels for the new filters */

/* --- 3. Add your own product --- */
let OWN=null;
function closeMod(){const m=document.getElementById('lpmod');if(m)m.remove();OWN=null}
const lpFood=()=>!!(D.shop&&window.nbIsFoodShop&&nbIsFoodShop(D.shop));
function openOwn(){closeMod();OWN={blob:null,dataUrl:null,origBlob:null,origUrl:null,cleanBlob:null,cleanUrl:null,useClean:true,auto:''};
  const m=document.createElement('div');m.id='lpmod';m.className='mod on lp-mod';
  m.innerHTML=`<div class="bg" data-lp-close></div><div class="box lp-ownbox" role="dialog" aria-label="Add your own product"><div class="dh"><div style="flex:1;min-width:0"><h3>${lpFood()?'Add a dish':'Add your own product'}</h3><p class="lp-sub">Snap a photo and we'll fill in the details.</p></div><button class="ib" data-lp-close aria-label="Close">${svg('x')}</button></div>
  <form id="lpownf" novalidate><div class="db lp-own">
   <div class="lp-shot"><div class="lp-ph"><img id="lp_prev" alt="" hidden><svg class="lp-phi" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></div>
    <div class="lp-shotc"><b>Product photo</b><p id="lp_msg">Snap the front of the pack. We'll fill in the title.</p>
    <div class="lp-btns"><label class="btn sm">Take a photo<input type="file" accept="image/*" capture="environment" id="lp_cam" hidden></label><label class="btn ghost sm">Upload<input type="file" accept="image/*" id="lp_file" hidden></label><button type="button" class="btn ghost sm" id="lp_bgtog" hidden>Use original</button></div></div></div>
   <label class="fld"><span>${lpFood()?'Dish name':'Product name'}</span><input name="name" id="lp_name" required maxlength="120" placeholder="e.g. Coca-Cola 500ml"></label>
   <div class="row2"><label class="fld"><span>Price</span><span class="lp-pfx"><i>£</i><input name="price" type="number" step="0.01" min="0.01" inputmode="decimal" required placeholder="0.00"></span></label>${lpFood()?'':`<label class="fld"><span>Stock <small class="mut">(optional)</small></span><input name="stock" type="number" step="1" min="0" inputmode="numeric" placeholder="10"></label>`}</div>
   ${MCx()?`<label class="fld"><span>Category <small class="mut">(picked from the name)</small></span><select name="mcatpair" id="lp_cat">${MasterCats.pairOptionsHTML('other','miscellaneous',D.shop)}</select></label>`:''}
   <details id="lp_more"><summary>More options <small>Barcode, 18+, visibility</small></summary><div class="lp-own">
   <label class="fld"><span>Barcode</span><input name="barcode" id="lp_bc" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="Numbers under the barcode"></label>
   ${MCx()?'':`<label class="fld"><span>Category</span><select name="category" id="lp_cat">${CATS.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label>`}
   <label class="tg"><span><b>Age-restricted (18+)</b><small id="lp_agehint">Alcohol, tobacco, vapes, lighter refills and blades. Customers confirm they're 18+ and you check ID.</small></span><span class="sw"><input type="checkbox" name="age" id="lp_age"><i></i></span></label>
   <label class="fld" id="lp_kindw" hidden><span>Type</span><select name="age_kind" id="lp_kind">${Object.entries(KIND).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
   <label class="tg"><span><b>Show in my shop now</b><small>${termsOk()?'Customers can order it straight away.':'Accept the seller terms first. Until then it is saved as hidden.'}</small></span><span class="sw"><input type="checkbox" name="live" ${termsOk()?'checked':''}><i></i></span></label>
   </div></details>
   <div class="alert" id="lp_err" role="alert" hidden></div></div>
   <div class="df"><button type="button" class="btn ghost" data-lp-close>Cancel</button><button class="btn ghost" type="submit" data-again="1" id="lp_again">Save &amp; add another</button><button class="btn coral" type="submit">${lpFood()?'Add dish':'Add product'}</button></div></form></div>`;
  document.body.appendChild(m);
  if(matchMedia('(pointer:coarse)').matches)document.getElementById('lp_cam').click()}
function setAge(kind){const a=document.getElementById('lp_age'),k=document.getElementById('lp_kind'),w=document.getElementById('lp_kindw');if(!a)return;
  if(kind){a.checked=true;k.value=kind;w.hidden=false;document.getElementById('lp_agehint').textContent=kind==='energy'?'Looks like an energy drink. Many shops sell these to 16+ only; untick if you do not age-check them.':'Looks age-restricted ('+KIND[kind].toLowerCase()+'). Customers confirm 18+ and you check ID.'}
  else{w.hidden=!a.checked}}
function fill(r){if(!r)return;const n=document.getElementById('lp_name');if(!n)return;
  if(r.title&&(!n.value||n.value===OWN.auto)){n.value=r.title;OWN.auto=r.title}
  if(MCx())catPick(n.value,r.category);
  else if(r.category&&CATS.includes(r.category))document.getElementById('lp_cat').value=r.category;
  if(r.barcode&&!document.getElementById('lp_bc').value)document.getElementById('lp_bc').value=r.barcode;
  setAge(r.age_kind||guess(n.value,catText()))}
async function lookup(body){if(MOCK)return null;try{const {data,error}=await sb.functions.invoke('product-from-photo',{body});if(error||!data||data.error)return null;return data}catch(_){return null}}
let _bgMod=null;
async function cleanStudioPhoto(blob){
  if(!_bgMod)_bgMod=await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm');
  const cut=await _bgMod.removeBackground(blob,{output:{format:'image/png'}});
  return new Promise((ok,no)=>{
    const img=new Image(),u=URL.createObjectURL(cut);
    img.onload=()=>{
      URL.revokeObjectURL(u);
      const tc=document.createElement('canvas');tc.width=img.width;tc.height=img.height;
      const tx=tc.getContext('2d');tx.drawImage(img,0,0);
      const d=tx.getImageData(0,0,tc.width,tc.height).data;
      let x0=tc.width,y0=tc.height,x1=0,y1=0;
      for(let y=0;y<tc.height;y++)for(let x=0;x<tc.width;x++){if(d[(y*tc.width+x)*4+3]>20){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
      if(x1<=x0||y1<=y0){x0=0;y0=0;x1=tc.width-1;y1=tc.height-1}
      const bw=x1-x0+1,bh=y1-y0+1,S=1000,pad=Math.round(S*0.1),avail=S-pad*2;
      const sc=Math.min(avail/bw,avail/bh),dw=Math.round(bw*sc),dh=Math.round(bh*sc);
      const out=document.createElement('canvas');out.width=S;out.height=S;
      const ox=out.getContext('2d');ox.fillStyle='#ffffff';ox.fillRect(0,0,S,S);
      ox.drawImage(tc,x0,y0,bw,bh,Math.round((S-dw)/2),Math.round((S-dh)/2),dw,dh);
      const dataUrl=out.toDataURL('image/jpeg',.9);
      out.toBlob(b=>b?ok({blob:b,dataUrl}):no(new Error('Could not process photo')),'image/jpeg',.9);
    };
    img.onerror=()=>{URL.revokeObjectURL(u);no(new Error('Could not process photo'))};
    img.src=u;
  });
}
let _ocrP=null;
function loadOcr(){
  if(window.Tesseract)return Promise.resolve(window.Tesseract);
  if(!_ocrP)_ocrP=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';s.onload=()=>window.Tesseract?ok(window.Tesseract):no(new Error('OCR unavailable'));s.onerror=()=>no(new Error('OCR unavailable'));document.head.appendChild(s)});
  return _ocrP;
}
async function ocrTitle(dataUrl){
  const T=await loadOcr();
  const res=await T.recognize(dataUrl,'eng');
  const lines=String(res?.data?.text||'').split(/\r?\n/).map(l=>l.replace(/[^a-zA-Z0-9&%'.\- ]+/g,' ').replace(/\s+/g,' ').trim()).filter(l=>l.length>=3&&/[a-zA-Z]{2,}/.test(l));
  const picked=[];let len=0;
  for(const l of lines){if(picked.length>=3||len+l.length>65)break;picked.push(l);len+=l.length+1}
  return picked.join(' ').trim().slice(0,80);
}
async function onPhoto(file){const msg=document.getElementById('lp_msg'),tog=document.getElementById('lp_bgtog');if(!file||!OWN)return;if(file.size>15e6)return msg.textContent='That photo is too large. Try another.';
  const curOwn=OWN;if(tog)tog.hidden=true;
  msg.textContent='Reading the photo…';
  try{const big=await shrink(file,1280);if(OWN!==curOwn)return;
    OWN.origBlob=big.blob;OWN.origUrl=big.dataUrl;OWN.cleanBlob=null;OWN.cleanUrl=null;OWN.useClean=true;
    OWN.blob=big.blob;OWN.dataUrl=big.dataUrl;
    const p=document.getElementById('lp_prev');p.src=big.dataUrl;p.hidden=false;
    const bc=await scanBarcode(big.canvas);if(bc&&!document.getElementById('lp_bc').value)document.getElementById('lp_bc').value=bc;
    const small=await shrink(file,768);
    const bgJob=cleanStudioPhoto(small.blob).then(res=>{
      if(OWN!==curOwn)return;
      OWN.cleanBlob=res.blob;OWN.cleanUrl=res.dataUrl;
      if(OWN.useClean){OWN.blob=res.blob;OWN.dataUrl=res.dataUrl;const pr=document.getElementById('lp_prev');if(pr)pr.src=res.dataUrl}
      if(tog){tog.hidden=false;tog.textContent=OWN.useClean?'Use original':'Clean background'}
    }).catch(()=>{});
    let r=await lookup({image:small.dataUrl,barcode:document.getElementById('lp_bc').value||''});
    if(OWN!==curOwn)return;
    if(!r||!r.title){
      msg.textContent='Reading text on the pack…';
      try{const t=await ocrTitle(small.dataUrl);if(OWN===curOwn&&t)r={title:t,category:'',source:'ocr'}}catch(_){}
    }
    if(OWN!==curOwn)return;
    if(r&&r.title){fill(r);msg.textContent='Title filled in · cleaning background…';document.querySelector('#lpownf [name=price]')?.focus()}
    else{msg.textContent='We couldn’t read the title. Type it below, or enter the barcode numbers.';document.getElementById('lp_name').focus()}
    await bgJob;
    if(OWN===curOwn&&OWN.cleanBlob&&r&&r.title)msg.textContent='Title filled in & background cleaned. Add your price.'}
  catch(e){msg.textContent=e.message||'Could not read that photo'}}
async function saveOwn(f,again){const F=new FormData(f),err=document.getElementById('lp_err'),b=f.querySelector('button[type=submit]:not([data-again])');const ba=document.getElementById('lp_again');const fail=m=>{err.textContent=m;err.hidden=false};
  err.hidden=true;const name=String(F.get('name')||'').trim().replace(/\s+/g,' '),price=Math.round(+F.get('price')*100)/100,stockRaw=String(F.get('stock')||'').trim(),stock=stockRaw===''?(lpFood()?9999:10):Math.max(0,Math.round(+stockRaw||0));
  let bc=String(F.get('barcode')||'').replace(/\D/g,'');if(bc&&(bc.length<6||bc.length>14))return fail('Barcodes are 8 to 14 numbers. Check it, or leave it blank.');
  if(name.length<2)return fail('Add a title for this product.');if(!(price>0))return fail('Enter a price above £0.');
  if(bc&&D.L.some(l=>l.barcode===bc||l.sku===bc))return fail('This barcode is already in your shop. Find it under Products to change its price or stock.');
  const age=!!F.get('age'),kind=age?String(F.get('age_kind')||'other'):null;let live=!!F.get('live');const notes=[];
  if(live&&!termsOk()){live=false;notes.push('Saved as hidden. Accept the seller terms to switch it live.')}
  const pair=String(F.get('mcatpair')||'');const [pCat,pSub]=pair.includes('/')?pair.split('/'):['',''];
  const mcat=pCat||document.getElementById('lp_mcat')?.value||'';
  if(live&&(kind==='alcohol'||isAlc(mcat))&&!licOk()){live=false;notes.push('Saved as hidden. Enable alcohol and accept the licence declaration in Settings.')}
  if(live&&(mcat==='tobacco-vapes'||kind==='tobacco'||kind==='vape')&&!(D.shop.tobacco_vapes_enabled&&(D.shop.licence_declaration_accepted||D.shop.licence_declaration_accepted_at||D.shop.alcohol_licence_confirmed_at))){live=false;notes.push('Saved as hidden. Enable tobacco & vapes and accept the licence declaration in Settings.')}
  b.disabled=true;b.textContent='Adding…';if(ba)ba.disabled=true;
  try{let image=null;if(OWN&&OWN.blob)image=await API.upload(new File([OWN.blob],'product.jpg',{type:'image/jpeg'}),'product');
    if(!image&&window._snpPhoto)image=window._snpPhoto;
    const msub=pSub||String(F.get('subcategory')||''),shelf=String(F.get('shelf_id')||'')||null;
    const mcatSave=String(F.get('master_category')||mcat||'');
    const catLabel=(window.MasterCats&&mcatSave)?(msub&&MasterCats.subName(mcatSave,msub))||MasterCats.catName(mcatSave):String(F.get('category')||'Other');
    const touched=!!document.getElementById('lp_cat')?.dataset.touched;
    const row={shop_id:D.shop.id,sku:'OWN-'+shortId(),name,image,category:catLabel,trade_price:null,retail_price:price,stock,active:live,source:'own',age_restricted:age||(window.MasterCats&&MasterCats.isAgeRestrictedCat(mcatSave)),age_kind:kind,barcode:bc||null,master_category_slug:mcatSave||null,subcategory_slug:msub||null,category_source:mcatSave?(touched?'manual':'auto'):null};
    if(shelf)row.shelf_id=shelf;
    let l;try{l=await API.addListing({...row})}catch(e){if(!missingCol(e)&&!/master_|shelf_|subcategory|category_source/i.test(e.message||''))throw e;const r2={...row};delete r2.age_restricted;delete r2.age_kind;delete r2.barcode;delete r2.master_category_slug;delete r2.subcategory_slug;delete r2.shelf_id;delete r2.category_source;l=await API.addListing(r2)}
    D.L.unshift({...row,...l});
    if(again){
      b.disabled=false;b.textContent=lpFood()?'Add dish':'Add product';if(ba)ba.disabled=false;
      f.reset();OWN={blob:null,dataUrl:null,origBlob:null,origUrl:null,cleanBlob:null,cleanUrl:null,useClean:true,auto:''};
      const pr=document.getElementById('lp_prev');if(pr){pr.hidden=true;pr.removeAttribute('src')}
      const tg=document.getElementById('lp_bgtog');if(tg)tg.hidden=true;
      const mg=document.getElementById('lp_msg');if(mg)mg.textContent='Added ✓ Take the next photo, or type the details.';
      err.hidden=true;toast((notes[0]||(live?'Added and live in your shop':'Added as hidden'))+'. Ready for the next one');rr();
      document.getElementById('lp_cam')?.closest('label')?.focus?.();
      return;
    }
    closeMod();toast(notes[0]||(live?'Added and live in your shop':'Added as hidden'));rr()}
  catch(e){b.disabled=false;b.textContent=lpFood()?'Add dish':'Add product';if(ba)ba.disabled=false;fail(e.message||'Could not add the product')}}

/* --- 6. add or change a photo on any listing --- */
async function onListingPhoto(inp){const l=listing(inp.dataset.lpPhoto),file=inp.files&&inp.files[0];if(!l||!file)return;
  try{toast('Uploading photo…');const s=await shrink(file,1280);const url=await API.upload(new File([s.blob],'product.jpg',{type:'image/jpeg'}),'product');await API.updListing(l.id,{image:url});l.image=url;toast('Photo saved');rr()}
  catch(e){toast(e.message||'Could not save the photo')}}
/* --- 4. 18+ toggle on a listing --- */
async function toggleAge(id){const l=listing(id);if(!l)return;let ch;
  if(l.age_restricted){if(LAW.includes(l.age_kind)&&!confirm(`This is marked as ${KIND[l.age_kind].toLowerCase()}, which is 18+ by law. Remove the 18+ flag only if that's wrong. Continue?`))return;ch={age_restricted:false,age_kind:null}}
  else{const k=guess(l.name,l.category);ch={age_restricted:true,age_kind:k&&k!=='energy'?k:(k||'other')}}
  try{await API.updListing(l.id,ch);Object.assign(l,ch);toast(ch.age_restricted?'Marked 18+. Customers confirm their age and you check ID':'18+ flag removed');rr()}
  catch(e){toast(missingCol(e)?'This needs the latest database update.':(e.message||'Could not save'))}}

/* --- 4. Challenge 25 before handover --- */
const needsId=o=>!!(o&&o.age_check_required&&!o.id_checked_at);
function idSheet(o){closeMod();const items=(o.order_items||[]).filter(i=>i.age_restricted).map(i=>esc(i.name)).join(', ');
  const m=document.createElement('div');m.id='lpmod';m.className='mod on lp-mod';
  m.innerHTML=`<div class="bg" data-lp-close></div><div class="box" role="dialog" aria-label="Challenge 25 check"><div class="dh"><h3 style="flex:1">Challenge 25 check</h3><button class="ib" data-lp-close aria-label="Close">${svg('x')}</button></div>
   <div class="db"><p>Order <b>${esc(o.order_number||'')}</b> has age-restricted items${items?`: <b>${items}</b>`:''}.</p>
   <p>If the customer looks under 25, ask for photo ID: a passport, photocard driving licence or a card with the PASS hologram. They must be 18 or over.</p>
   <div style="display:grid;gap:10px;margin-top:14px"><button class="btn lg" data-lp-idok="${esc(o.id)}">ID checked: 18 or over</button><button class="btn ghost lg danger" data-lp-idno="${esc(o.id)}">No valid ID: don’t hand over</button></div></div></div>`;
  document.body.appendChild(m)}
async function idOk(id){const o=order(id);if(!o)return;
  try{if(!MOCK){const {error}=await sb.rpc('confirm_id_check',{p_order:o.id});if(error)throw error}o.id_checked_at=new Date().toISOString();closeMod();toast('ID check saved');
    rr();setTimeout(()=>{const b=document.querySelector(`[data-st="completed"][data-id="${CSS.escape(String(o.id))}"]`);if(b)b.click()},50)}
  catch(e){toast(e.message||'Could not save the ID check')}}
async function idNo(id){const o=order(id);if(!o)return;if(!confirm('Cancel this order and refund the customer? Don’t hand over any of it.'))return;
  try{await API.status(o.id,'cancelled','Challenge 25: no valid ID was shown, so the order could not be handed over.',{reason:'other'});D.O=await API.orders();D.L=await API.listings();closeMod();toast('Order cancelled. Anything the customer paid is refunded.');rr()}
  catch(e){toast(e.message||'Could not cancel the order')}}
function paintC25(){if(!document.body.classList.contains('dash'))return;
  const dr=document.querySelector('.drw.on .db');if(dr&&!dr.querySelector('.lp-c25')){const o=order(D.ui.drawer);if(o&&o.age_check_required)dr.insertAdjacentHTML('afterbegin',o.id_checked_at?`<div class="lp-c25 ok"><b>Challenge 25: ID checked</b> at ${new Date(o.id_checked_at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}.</div>`:`<div class="lp-c25"><b>Challenge 25 check required.</b> This order has 18+ items. Check photo ID before handing it over.</div>`)}
  document.querySelectorAll('article.run:not([data-lp])').forEach(a=>{a.dataset.lp='1';const b=a.querySelector('[data-id]');const o=b&&order(b.dataset.id);if(o&&o.age_check_required)a.querySelector('.runh')?.insertAdjacentHTML('afterend',`<div class="lp-c25${o.id_checked_at?' ok':''}">${o.id_checked_at?'<b>ID checked</b>':'<b>Challenge 25 check required.</b> Check photo ID at the door. Never leave 18+ items on a doorstep.'}</div>`)});
  document.querySelectorAll('tr[data-o]:not([data-lp])').forEach(tr=>{tr.dataset.lp='1';const o=order(tr.dataset.o);if(o&&o.age_check_required)tr.querySelector('td b')?.insertAdjacentHTML('afterend','<span class="lp-chip" title="Challenge 25 check required">18+</span>')})}
let q=0;new MutationObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;paintC25()})}).observe(document.getElementById('app'),{childList:true,subtree:true});

/* --- events (window capture runs before seller.js and rel.js handlers) --- */
addEventListener('click',async e=>{const t=e.target.closest('[data-a],[data-lp-age],[data-lp-close],[data-lp-idok],[data-lp-idno],[data-st="completed"],#lp_bgtog');if(!t)return;
  if(t.id==='lp_bgtog'){e.preventDefault();if(!OWN||!OWN.cleanBlob)return;OWN.useClean=!OWN.useClean;OWN.blob=OWN.useClean?OWN.cleanBlob:OWN.origBlob;OWN.dataUrl=OWN.useClean?OWN.cleanUrl:OWN.origUrl;const pr=document.getElementById('lp_prev');if(pr)pr.src=OWN.dataUrl;t.textContent=OWN.useClean?'Use original':'Clean background';return}
  if(t.matches('[data-lp-close]')){e.preventDefault();closeMod();return}
  if(t.dataset.lpIdok){e.preventDefault();e.stopImmediatePropagation();return idOk(t.dataset.lpIdok)}
  if(t.dataset.lpIdno){e.preventDefault();e.stopImmediatePropagation();return idNo(t.dataset.lpIdno)}
  if(t.dataset.lpAge){e.preventDefault();e.stopImmediatePropagation();return toggleAge(t.dataset.lpAge)}
  if(t.dataset.st==='completed'){const o=order(t.dataset.id);if(needsId(o)){e.preventDefault();e.stopImmediatePropagation();idSheet(o)}return}
  const a=t.dataset.a;if(!a||!a.startsWith('lp-'))return;e.preventDefault();e.stopImmediatePropagation();
  try{
    if(a==='lp-own'){openOwn();return}
    if(a==='lp-terms'){const tick=t.closest('.bnr,.cb')?.querySelector('input[type=checkbox]');if(!tick||!tick.checked)return toast('Tick I agree to the ShopNip seller terms first');
      t.disabled=true;await saveShop({terms_accepted_at:new Date().toISOString(),terms_version:TV});toast('Thanks. You can now switch products live.');rr();return}
    if(a==='lp-lic'){const no=(document.getElementById('lp_licno')?.value||'').trim(),tk=document.getElementById('lp_lictick');if(!tk||!tk.checked)return toast('Tick the box to confirm your premises licence');if(no.length<3)return toast('Enter your premises licence number');
      await saveShop({alcohol_licence_number:no,alcohol_licence_confirmed_at:new Date().toISOString()});toast('Premises licence confirmed');rr();return}
    if(a==='lp-alch'){const f=document.getElementById('lp_ahf')?.value||'',to=document.getElementById('lp_aht')?.value||'';
      if(!!f!==!!to)return toast('Enter both times, or clear both to use your opening hours');if(f&&f===to)return toast('The start and end times can’t be the same');
      const dopt={...(D.shop.delivery_options||{})};if(f)dopt.alcohol_hours={from:f,to};else delete dopt.alcohol_hours;
      await saveShop({delivery_options:dopt});toast(f?`Alcohol sold ${f}–${to}`:'Alcohol hours cleared');rr();return}
    if(a==='lp-unlic'){if(!confirm('Your alcohol products will be switched off. Continue?'))return;await saveShop({alcohol_licence_confirmed_at:null});D.L=await API.listings();toast('Licence removed. Alcohol products are switched off.');rr();return}
    if(a==='lp-sub'){t.disabled=true;await subCall({});t.disabled=false;return}
    if(a==='lp-dd'){t.disabled=true;await ddCall({});t.disabled=false;return}
    if(a==='lp-ddmanage'){t.disabled=true;await ddCall({portal:true});t.disabled=false;return}
    if(a==='lp-portal'){t.disabled=true;await subCall({portal:true});t.disabled=false;return}
  }catch(er){t.disabled=false;toast(missingCol(er)?'This needs the latest database update.':(er.message||'Something went wrong'))}},true);
addEventListener('change',e=>{const t=e.target;
  if(t.dataset&&t.dataset.f==='active'&&t.checked){const tr=t.closest('[data-l-id]'),l=tr&&listing(tr.dataset.lId);
    const stop=m=>{e.stopImmediatePropagation();t.checked=false;toast(m)};
    if(!termsOk()){stop('Accept the seller terms first. It’s at the top of this page.');document.getElementById('lpterms')?.scrollIntoView({behavior:'smooth',block:'center'});return}
    if(l&&!(+l.retail_price>0))return stop('Set a price above £0 before switching this live');
    if(l&&(l.age_kind==='alcohol'||isAlc(l.master_category_slug))&&!licOk())return stop('Enable alcohol and accept the licence declaration in Settings before selling alcohol');
    if(l&&(l.master_category_slug==='tobacco-vapes'||l.age_kind==='tobacco'||l.age_kind==='vape')&&!(D.shop.tobacco_vapes_enabled&&(D.shop.licence_declaration_accepted||D.shop.licence_declaration_accepted_at)))return stop('Enable tobacco & vapes and accept the licence declaration in Settings first');
    return}
  if(t.dataset&&t.dataset.lpPhoto){e.stopImmediatePropagation();onListingPhoto(t);return}
  if(t.id==='lp_cam'||t.id==='lp_file'){onPhoto(t.files&&t.files[0]);return}
  if(t.id==='lp_age'){setAge(t.checked?(document.getElementById('lp_kind').value||'other'):null);return}
  if(t.id==='lp_cat'){t.dataset.touched='1';const n=document.getElementById('lp_name');const k=guess(n&&n.value,catText());if(k)setAge(k);return}
  if(t.id==='lp_bc'){const v=t.value.replace(/\D/g,'');t.value=v;const n=document.getElementById('lp_name');if(v.length>=8&&n&&!n.value){document.getElementById('lp_msg').textContent='Looking up the barcode…';lookup({barcode:v}).then(r=>{if(r&&r.title){fill(r);document.getElementById('lp_msg').textContent='Title filled in from the barcode. Check it, then add your price.'}else document.getElementById('lp_msg').textContent='Barcode not found. Type the title below.'})}}},true);
addEventListener('input',e=>{if(e.target.id!=='lp_name')return;catPick(e.target.value);if(!document.getElementById('lp_age').checked){const k=guess(e.target.value,catText());if(k)setAge(k)}},true);
addEventListener('submit',e=>{if(e.target.id==='lpownf'){e.preventDefault();e.stopImmediatePropagation();saveOwn(e.target,e.submitter?.dataset?.again==='1')}},true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('lpmod'))closeMod()});
}

/* =============================== CUSTOMER =============================== */
function customer(){
if(typeof S==='undefined'||typeof V==='undefined')return;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let ticked=false;
let force=false;
function lineRestricted(b){const l=(S.L||[]).find(x=>b.listing_id&&String(x.id)===String(b.listing_id));
  if(l&&'age_restricted' in l)return !!l.age_restricted;const p=(S.products||[]).find(x=>x.sku===b.sku);return force||forced(guess(b.name,b.category||(p&&p.category)))}
function productRestricted(p){if(!p)return false;const l=p.listing_id&&(S.L||[]).find(x=>String(x.id)===String(p.listing_id));
  if(l&&'age_restricted' in l)return !!l.age_restricted;return forced(guess(p.name,p.category))}
const restrictedInBasket=()=>(S.basket||[]).filter(lineRestricted);
function lineAlcohol(b){const l=(S.L||[]).find(x=>b.listing_id&&String(x.id)===String(b.listing_id));
  if(l&&l.age_kind)return l.age_kind==='alcohol';const p=(S.products||[]).find(x=>x.sku===b.sku);return guess(b.name,b.category||(p&&p.category))==='alcohol'}
const alcoholInBasket=()=>(S.basket||[]).filter(lineAlcohol);
const londonHM=()=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
function alcoholHoursOk(shop){const h=shop&&shop.delivery_options&&shop.delivery_options.alcohol_hours;if(!h||!h.from||!h.to)return {ok:true};
  const n=londonHM();const ok=h.from<h.to?(n>=h.from&&n<h.to):(n>=h.from||n<h.to);return {ok,from:h.from,to:h.to}}
const coShop=()=>window.P3&&P3.checkoutShop?P3.checkoutShop():null;
window.LPAge={need:()=>restrictedInBasket().length>0,ok:()=>ticked||!!document.getElementById('c_age18')?.checked,alcohol:()=>alcoholInBasket().length>0};
const _co=V.checkout;if(_co)V.checkout=function(...a){let h=_co.apply(this,a);if(/18 or over at checkout/.test(h))force=true;const R=restrictedInBasket();if(!R.length)return h;
  const AL=alcoholInBasket(),hrs=AL.length?alcoholHoursOk(coShop()):{ok:true};
  const alc=AL.length?`<p class="lp-alc">${hrs.ok?'':`<b>Alcohol can only be sold ${esc(hrs.from)}–${esc(hrs.to)} at this shop.</b> Remove ${AL.map(b=>esc(b.name)).join(', ')} to order now. `}Alcohol is delivered only to the delivery address, never to a public place, and is never left on a doorstep.</p>`:'';
  const box=`<div class="lp-age-co" id="lpage"><b>${C25}</b><p>Your basket has items only sold to people aged 18 or over: ${R.map(b=>esc(b.name)).join(', ')}. Bring photo ID if you look under 25. If valid ID isn't shown, those items won't be handed over and you'll be refunded.</p>${alc}<label><input type="checkbox" id="c_age18" ${ticked?'checked':''}> I confirm I am 18 or over</label></div>`;
  const i=h.indexOf('<button type="submit"');return i>-1?h.slice(0,i)+box+h.slice(i):h+box};
addEventListener('change',e=>{if(e.target.id==='c_age18')ticked=e.target.checked},true);
addEventListener('submit',e=>{const f=e.target&&e.target.closest&&e.target.closest('[data-form="order"]');if(!f||!alcoholInBasket().length)return;
  const hrs=alcoholHoursOk(coShop());
  if(hrs.ok)return;const why=`Alcohol can only be sold ${hrs.from}–${hrs.to} at this shop. Remove it from your basket to order now.`;e.preventDefault();e.stopImmediatePropagation();
  const box=document.getElementById('lpage');if(box){box.scrollIntoView({behavior:'smooth',block:'center'});box.style.outline='3px solid #dc2626'}
  if(typeof toast==='function')toast(why)},true);
addEventListener('submit',e=>{const f=e.target&&e.target.closest&&e.target.closest('[data-form="order"]');if(!f||!window.LPAge.need()||window.LPAge.ok())return;
  e.preventDefault();e.stopImmediatePropagation();const box=document.getElementById('lpage');if(box){box.scrollIntoView({behavior:'smooth',block:'center'});box.style.outline='3px solid #dc2626'}
  if(typeof toast==='function')toast('Please confirm you are 18 or over to buy age-restricted items')},true);
/* 18+ badges on product cards and the product sheet */
function paint(){document.querySelectorAll('.pc[data-psku]:not([data-lp18])').forEach(c=>{c.dataset.lp18='1';const lid=c.dataset.lid,sku=c.dataset.psku;
    const p=(S.products||[]).find(x=>(lid&&String(x.listing_id)===lid)||x.sku===sku)||{listing_id:lid,name:c.querySelector('img')?.alt||''};
    if(productRestricted(p))c.querySelector('.pim')?.insertAdjacentHTML('afterbegin',`<span class="lp-18" title="${C25}">18+</span>`)});
  const sh=document.getElementById('sheet');if(sh&&sh.classList.contains('on')&&sh._p&&!sh.querySelector('.lp-18t')&&productRestricted(sh._p)){const at=sh.querySelector('h2,h3');if(at)at.insertAdjacentHTML('afterend',`<span class="lp-18t">${C25}</span>`)}}
let q=0;new MutationObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;paint()})}).observe(document.body,{childList:true,subtree:true});
}
})();
