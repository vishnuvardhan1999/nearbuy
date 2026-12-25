// ShopNip · menu.js: restaurant and takeaway menus. Loaded after p3/lp on index.html and after lp on seller.html.
// Customer: options picker (size, extras, sauces) before adding to basket, and the 14 UK allergens on the product sheet.
// Seller: "Options & allergens" editor on each product row.
// The database checks every choice and prices the extras (migration 20261222240000_menu_options_allergens.sql).
(()=>{
const ALG=[['celery','Celery'],['gluten','Cereals containing gluten'],['crustaceans','Crustaceans'],['eggs','Eggs'],['fish','Fish'],['lupin','Lupin'],['milk','Milk'],['molluscs','Molluscs'],['mustard','Mustard'],['nuts','Tree nuts'],['peanuts','Peanuts'],['sesame','Sesame'],['soya','Soya'],['sulphites','Sulphites']];
const ALN=Object.fromEntries(ALG);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'£'+(+n||0).toFixed(2);
const say=m=>{const f=(window.NBSeller&&NBSeller.toast)||(window.P2&&P2.toast);if(f)return f(m);
  let t=document.getElementById('toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');document.body.appendChild(t)}
  t.textContent=m;t.className='on';clearTimeout(t._h);t._h=setTimeout(()=>t.className='',2600)};
const groupsOf=l=>Array.isArray(l&&l.options)?l.options.filter(g=>g&&g.name&&Array.isArray(g.choices)&&g.choices.length):[];
const live=c=>c&&c.name&&!c.off;
/* Same rules as menu_line() in the database. */
function line(l,picks){let extra=0;const labels=[];
  for(const g of groupsOf(l)){const p=(picks||[]).find(x=>x.g===g.name);for(const n of (p&&p.c)||[]){const c=g.choices.find(c=>c.name===n&&live(c));if(c){extra+=Math.max(0,+c.price||0);labels.push(n)}}}
  return {extra:Math.round(extra*100)/100,label:labels.join(', ')}}
const css=`.nbm{position:fixed;inset:0;z-index:9000;display:flex;align-items:flex-end;justify-content:center}.nbm-bg{position:absolute;inset:0;background:rgba(15,23,42,.55)}
.nbm-card{position:relative;background:#fff;width:min(560px,100%);max-height:92vh;display:flex;flex-direction:column;border-radius:20px 20px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.25)}
@media(min-width:700px){.nbm{align-items:center}.nbm-card{border-radius:20px}}
.nbm-h{display:flex;gap:12px;align-items:center;padding:16px 18px 10px}.nbm-h img{width:56px;height:56px;border-radius:12px;object-fit:cover;flex:none;background:#f1f5f9}.nbm-h h3{margin:0;font-size:18px;line-height:1.25;flex:1}.nbm-h small{display:block;color:#64748b;font-weight:600;margin-top:2px}
.nbm-x{border:0;background:#f1f5f9;border-radius:999px;width:36px;height:36px;font-size:16px;cursor:pointer;flex:none}
.nbm-b{overflow:auto;padding:0 18px 12px}.nbm-g{border:0;margin:14px 0 0;padding:0}.nbm-g legend{font-weight:800;font-size:15px;padding:0;display:flex;gap:8px;align-items:center;width:100%}
.nbm-g legend em{font-style:normal;font-size:11px;font-weight:800;border-radius:999px;padding:3px 8px;background:#f1f5f9;color:#475569}.nbm-g legend em.req{background:#fef3c7;color:#92400e}.nbm-g.bad legend em.req{background:#fee2e2;color:#b91c1c}
.nbm-c{display:flex;align-items:center;gap:12px;padding:12px 2px;border-bottom:1px solid #f1f5f9;cursor:pointer;min-height:48px}.nbm-c input{width:22px;height:22px;flex:none;accent-color:#0f766e}.nbm-c span{flex:1}.nbm-c b{font-weight:700;color:#0f766e;font-size:14px}
.nbm-al{margin:12px 0 0;padding:10px 12px;border-radius:12px;background:#fff7ed;border:1px solid #fed7aa;color:#7c2d12;font-size:13px}.nbm-al b{display:block;margin-bottom:2px}
.nbm-f{display:flex;gap:12px;align-items:center;padding:12px 18px calc(12px + env(safe-area-inset-bottom));border-top:1px solid #eef2f7}.nbm-f .qty{display:flex;align-items:center;gap:10px}.nbm-f .qty button{width:40px;height:40px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;font-size:18px;cursor:pointer}
.nbm-f .btn{flex:1;min-height:48px}.bk-opt{margin:2px 0 0;font-size:13px;color:#475569}
.nbm-alg{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.nbm-alg span{font-size:12px;font-weight:700;border-radius:999px;padding:4px 9px;background:#fff7ed;color:#9a3412;border:1px solid #fed7aa}
.nbm-co{border:1px solid #fed7aa;background:#fff7ed;border-radius:14px;padding:10px 14px;margin:12px 0;color:#7c2d12;font-size:14px}
.nbm-ed .grp{border:1px solid #e2e8f0;border-radius:14px;padding:12px;margin:0 0 12px;display:grid;gap:8px}.nbm-ed .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.nbm-ed input[type=text],.nbm-ed input[type=number],.nbm-ed select{font:inherit;padding:9px 10px;border:1px solid #d7dde4;border-radius:10px;min-height:40px;box-sizing:border-box}
.nbm-ed .ch{display:grid;grid-template-columns:1fr 92px auto auto;gap:6px;align-items:center}.nbm-ed .ch input[type=text]{width:100%}.nbm-ed .ch input[type=number]{width:100%}
.nbm-ed .al{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px}.nbm-ed .al label{display:flex;gap:8px;align-items:center;font-size:14px;min-height:36px}
.nbm-ed .mini{border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:6px 10px;cursor:pointer;font:600 13px inherit;min-height:36px}.nbm-ed .mini.danger{color:#b91c1c;border-color:#fecaca}
.nbm-tag{margin-left:6px;border:1px solid #cbd5e1;background:#fff;color:#64748b;border-radius:999px;font:700 11px/1 inherit;padding:3px 7px;cursor:pointer;min-height:22px}.nbm-tag.on{background:#0f766e;border-color:#0f766e;color:#fff}`;
function addCss(){if(document.getElementById('nbmcss'))return;const s=document.createElement('style');s.id='nbmcss';s.textContent=css;document.head.appendChild(s)}
function close(){const m=document.getElementById('nbm');if(m)m.remove();document.body.style.overflow=''}
window.NBMenu={line,allergens:ALG};
addCss();
if(window.NBSeller)seller();else customer();

/* =============================== CUSTOMER =============================== */
function customer(){
const MENU={};
const info=lid=>{if(!lid)return null;const k=String(lid);if(MENU[k])return MENU[k];const l=((typeof S!=='undefined'&&S.L)||[]).find(x=>String(x.id)===k);return l&&(l.options||l.allergens)?{options:l.options,allergens:l.allergens}:null};
const hasOpts=lid=>groupsOf(info(lid)).length>0;
async function load(){if(typeof sb==='undefined'||!sb||new URLSearchParams(location.search).get('mock')==='1')return;
  try{const {data,error}=await sb.from('shop_listings').select('id,options,allergens').eq('active',true).or('options.not.is.null,allergens.not.is.null').limit(3000);
    if(error||!data)return;data.forEach(r=>{MENU[String(r.id)]={options:r.options,allergens:r.allergens}})}catch(_){}}
setTimeout(load,800);
const algHTML=a=>Array.isArray(a)&&a.length?`<div class="nbm-al"><b>Contains allergens</b>${a.map(k=>esc(ALN[k]||k)).join(', ')}. Tell the shop about any allergy in your order note.</div>`:'';

function open(p,fromEl){const m0=info(p.listing_id)||{},G=groupsOf(m0),base=+p.price||0;let q=1;close();
  const el=document.createElement('div');el.id='nbm';el.className='nbm';
  el.innerHTML=`<div class="nbm-bg" data-nbm-x></div><div class="nbm-card" role="dialog" aria-modal="true" aria-label="${esc(p.name)}">
   <div class="nbm-h"><img src="${esc((p.images&&p.images[0])||p.image||'icon-192.png')}" alt=""><h3>${esc(p.name)}<small>From ${money(base)}</small></h3><button class="nbm-x" data-nbm-x aria-label="Close">✕</button></div>
   <form class="nbm-b" id="nbmf">${G.map((g,gi)=>{const min=Math.max(0,+g.min||0),max=Math.max(1,+g.max||1),one=max===1;
     return `<fieldset class="nbm-g" data-g="${gi}"><legend>${esc(g.name)}<em class="${min?'req':''}">${min?(one?'Required':`Choose ${min}${max>min?'–'+max:''}`):(one?'Optional':`Up to ${max}`)}</em></legend>
     ${g.choices.filter(live).map(c=>`<label class="nbm-c"><input type="${one?'radio':'checkbox'}" name="g${gi}" value="${esc(c.name)}"><span>${esc(c.name)}</span>${+c.price>0?`<b>+${money(c.price)}</b>`:''}</label>`).join('')}</fieldset>`}).join('')}
   ${algHTML(m0.allergens)}</form>
   <div class="nbm-f"><div class="qty"><button type="button" data-nbm-q="-1" aria-label="Less">−</button><span id="nbmq">1</span><button type="button" data-nbm-q="1" aria-label="More">+</button></div>
    <button type="button" class="btn" data-nbm-add>Add to basket · <span id="nbmt">${money(base)}</span></button></div></div>`;
  document.body.appendChild(el);document.body.style.overflow='hidden';
  const picks=()=>G.map((g,gi)=>({g:g.name,c:[...el.querySelectorAll(`[name="g${gi}"]:checked`)].map(i=>i.value)})).filter(x=>x.c.length);
  const total=()=>{const r=line(m0,picks());el.querySelector('#nbmt').textContent=money((base+r.extra)*q);return r};
  el.addEventListener('change',e=>{const f=e.target.closest('.nbm-g');if(!f)return;const g=G[+f.dataset.g],max=Math.max(1,+g.max||1);
    if(max>1){const on=f.querySelectorAll('input:checked');if(on.length>max){e.target.checked=false;say(`Choose up to ${max}`)}}f.classList.remove('bad');total()});
  el.addEventListener('click',e=>{if(e.target.closest('[data-nbm-x]')){close();return}
    const qb=e.target.closest('[data-nbm-q]');if(qb){q=Math.max(1,Math.min(99,q+ +qb.dataset.nbmQ));el.querySelector('#nbmq').textContent=q;total();return}
    if(!e.target.closest('[data-nbm-add]'))return;
    const pk=picks();const miss=G.findIndex(g=>{const n=(pk.find(x=>x.g===g.name)||{c:[]}).c.length;return n<Math.max(0,+g.min||0)});
    if(miss>-1){const f=el.querySelector(`.nbm-g[data-g="${miss}"]`);f.classList.add('bad');f.scrollIntoView({behavior:'smooth',block:'center'});return say(`Choose your ${G[miss].name.toLowerCase()}`)}
    const r=line(m0,pk);const item={...p,price:Math.round((base+r.extra)*100)/100,opts:pk.length?pk:null,optLabel:r.label};
    if(window.P3&&P3.add(item,q,fromEl))close()});
  total()}
window.NBMenu.open=open;window.NBMenu.hasOpts=hasOpts;

/* Items with options open the picker instead of going straight into the basket. Window capture runs before p3's document handler. */
addEventListener('click',e=>{if(!window.P3)return;
  const sh=document.getElementById('sheet');
  const addX=e.target.closest('[data-x="add"]');
  if(addX&&sh&&sh._p&&hasOpts(sh._p.listing_id)){e.preventDefault();e.stopImmediatePropagation();const p=sh._p;sh.className='';document.body.style.overflow='';open(p,addX);return}
  const add=e.target.closest('.add[data-sku]')||(e.target.closest('[data-step="1"]')&&e.target.closest('.step'));
  if(!add)return;const lid=add.dataset.lid||add.closest('[data-lid]')?.dataset.lid;if(!hasOpts(lid))return;
  const l=(S.L||[]).find(x=>String(x.id)===String(lid));const p=l?{listing_id:l.id,sku:l.sku,name:l.name,images:[l.image].filter(Boolean),image:l.image,price:+l.retail_price,shop_id:l.shop_id,stock:l.stock,category:l.category}:null;
  if(!p)return;e.preventDefault();e.stopImmediatePropagation();open(p,add)},true);

/* Allergens on the product sheet */
function paint(){const sh=document.getElementById('sheet');if(!sh||!sh.classList.contains('on')||!sh._p||sh.querySelector('.nbm-alg'))return;
  const m=info(sh._p.listing_id);const a=m&&m.allergens;const at=sh.querySelector('.sh-pr');if(!at)return;
  if(Array.isArray(a)&&a.length)at.insertAdjacentHTML('afterend',`<div class="nbm-alg" aria-label="Allergens">${a.map(k=>`<span>${esc(ALN[k]||k)}</span>`).join('')}</div>`);
  else if(groupsOf(m).length)at.insertAdjacentHTML('afterend','<div class="nbm-alg"></div>');
  if(groupsOf(m).length){const b=sh.querySelector('[data-x="add"]');if(b)b.firstChild.textContent='Choose options · '}}
let q=0;new MutationObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;paint()})}).observe(document.body,{childList:true,subtree:true});

/* Checkout: remind about allergies when the basket has menu items */
const _co=typeof V!=='undefined'&&V.checkout;if(_co)V.checkout=function(...a){const h=_co.apply(this,a);
  const menu=(S.basket||[]).some(b=>{const m=info(b.listing_id);return b.opts||(m&&(groupsOf(m).length||(m.allergens||[]).length))});if(!menu)return h;
  const box='<div class="nbm-co"><b>Food allergy or intolerance?</b> Tell the shop in the order note before you order, and check the allergens on each item.</div>';
  const i=h.indexOf('<button type="submit"');return i>-1?h.slice(0,i)+box+h.slice(i):h+box};
}

/* =============================== SELLER =============================== */
function seller(){
const NB=window.NBSeller,{D,API,svg}=NB,rr=()=>NB.rerender();
const listing=id=>D.L.find(l=>String(l.id)===String(id));
function tag(){document.querySelectorAll('tr[data-l-id]:not([data-nbm])').forEach(tr=>{tr.dataset.nbm='1';const l=listing(tr.dataset.lId);if(!l)return;
  const at=tr.querySelector('.lp-age')||tr.querySelector('.pinfo small');if(!at)return;const n=groupsOf(l).length+((l.allergens||[]).length?1:0);
  at.insertAdjacentHTML(at.classList.contains('lp-age')?'afterend':'beforeend',`<button type="button" class="nbm-tag ${n?'on':''}" data-nbm-edit="${esc(l.id)}" title="Options and allergens">Options${n?' ✓':''}</button>`)})}
let q=0;const app=document.getElementById('app')||document.body;new MutationObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;tag()})}).observe(app,{childList:true,subtree:true});

let ED=null;
const blank=()=>({name:'',min:0,max:1,choices:[{name:'',price:0}]});
function draw(){const el=document.querySelector('#nbm .nbm-b');if(!el||!ED)return;
  el.innerHTML=`<p class="mut" style="margin:0 0 12px">Add choices customers pick before adding <b>${esc(ED.l.name)}</b>, such as size, extras or sauces. Prices are added on top of ${money(ED.l.retail_price)}.</p>
  ${ED.g.map((g,gi)=>`<div class="grp" data-gi="${gi}"><div class="row"><input type="text" data-k="name" placeholder="Group name, e.g. Size" value="${esc(g.name)}" maxlength="40" style="flex:1;min-width:160px">
     <label class="row" style="gap:6px"><input type="checkbox" data-k="req" ${g.min>0?'checked':''}> Required</label>
     <label class="row" style="gap:6px">Customer picks up to <select data-k="max">${[1,2,3,4,5,6,8,10].map(n=>`<option ${+g.max===n?'selected':''}>${n}</option>`).join('')}</select></label>
     <button type="button" class="mini danger" data-ed="delg">Remove group</button></div>
   ${g.choices.map((c,ci)=>`<div class="ch" data-ci="${ci}"><input type="text" data-k="cname" placeholder="Choice, e.g. Large" value="${esc(c.name)}" maxlength="40"><input type="number" data-k="cprice" min="0" step="0.05" inputmode="decimal" placeholder="+£" value="${+c.price||''}" aria-label="Extra price">
     <label class="row" style="gap:4px;font-size:13px" title="Untick when sold out"><input type="checkbox" data-k="con" ${c.off?'':'checked'}> On</label><button type="button" class="mini danger" data-ed="delc" aria-label="Remove choice">✕</button></div>`).join('')}
   <div><button type="button" class="mini" data-ed="addc">+ Add choice</button></div></div>`).join('')}
  <button type="button" class="mini" data-ed="addg" style="margin-bottom:16px">+ Add option group</button>
  <h4 style="margin:6px 0 8px">Allergens in this item</h4><p class="mut" style="margin:0 0 8px;font-size:13px">UK law: tell customers about any of the 14 major allergens before they order.</p>
  <div class="al">${ALG.map(([k,n])=>`<label><input type="checkbox" data-al="${k}" ${ED.a.includes(k)?'checked':''}> ${esc(n)}</label>`).join('')}</div>`}
function openEd(id){const l=listing(id);if(!l)return;close();
  ED={l,g:groupsOf(l).map(g=>({name:g.name,min:+g.min>0?1:0,max:Math.max(1,+g.max||1),choices:g.choices.map(c=>({name:c.name,price:+c.price||0,off:!!c.off}))})),a:[...(l.allergens||[])]};
  const el=document.createElement('div');el.id='nbm';el.className='nbm nbm-ed';
  el.innerHTML=`<div class="nbm-bg" data-nbm-x></div><div class="nbm-card" role="dialog" aria-modal="true" aria-label="Options and allergens"><div class="nbm-h"><h3>Options &amp; allergens</h3><button class="nbm-x" data-nbm-x aria-label="Close">✕</button></div>
   <div class="nbm-b"></div><div class="nbm-f"><button type="button" class="btn ghost" data-nbm-x>Cancel</button><button type="button" class="btn" data-ed="save">Save</button></div></div>`;
  document.body.appendChild(el);document.body.style.overflow='hidden';draw()}
function readForm(){const el=document.getElementById('nbm');if(!el||!ED)return;
  el.querySelectorAll('.grp').forEach(gd=>{const g=ED.g[+gd.dataset.gi];g.name=gd.querySelector('[data-k=name]').value.trim();g.min=gd.querySelector('[data-k=req]').checked?1:0;g.max=+gd.querySelector('[data-k=max]').value||1;
    gd.querySelectorAll('.ch').forEach(cd=>{const c=g.choices[+cd.dataset.ci];c.name=cd.querySelector('[data-k=cname]').value.trim();c.price=Math.max(0,Math.round((+cd.querySelector('[data-k=cprice]').value||0)*100)/100);c.off=!cd.querySelector('[data-k=con]').checked})});
  ED.a=[...el.querySelectorAll('[data-al]:checked')].map(i=>i.dataset.al)}
async function save(btn){readForm();const g=ED.g.map(g=>({...g,choices:g.choices.filter(c=>c.name)})).filter(g=>g.name||g.choices.length);
  for(const x of g){if(!x.name)return say('Give every option group a name');if(!x.choices.length)return say(`Add at least one choice to ${x.name}`);
    const names=x.choices.map(c=>c.name.toLowerCase());if(new Set(names).size!==names.length)return say(`Each choice in ${x.name} needs a different name`);
    if(x.min>0&&!x.choices.some(c=>!c.off))return say(`${x.name} is required, so at least one choice must be on`)}
  if(new Set(g.map(x=>x.name.toLowerCase())).size!==g.length)return say('Each option group needs a different name');
  const ch={options:g.length?g.map(x=>({name:x.name,min:x.min,max:Math.max(x.max,x.min||1),choices:x.choices.map(c=>({name:c.name,price:c.price,...(c.off?{off:true}:{})}))})):null,allergens:ED.a.length?ED.a:null};
  btn.disabled=true;try{await API.updListing(ED.l.id,ch);Object.assign(ED.l,ch);close();ED=null;say('Options and allergens saved');rr()}
  catch(e){btn.disabled=false;say(/options|allergens|column/i.test(e.message||'')?'This needs the latest database update.':(e.message||'Could not save'))}}
addEventListener('click',e=>{const t=e.target.closest('[data-nbm-edit],[data-nbm-x],[data-ed]');if(!t)return;
  if(t.dataset.nbmEdit){e.preventDefault();e.stopImmediatePropagation();return openEd(t.dataset.nbmEdit)}
  if(t.hasAttribute('data-nbm-x')){e.preventDefault();close();ED=null;return}
  if(!ED)return;e.preventDefault();const a=t.dataset.ed;if(a==='save')return save(t);readForm();
  const gi=+(t.closest('.grp')||{}).dataset?.gi,ci=+(t.closest('.ch')||{}).dataset?.ci;
  if(a==='addg')ED.g.push(blank());else if(a==='delg')ED.g.splice(gi,1);else if(a==='addc')ED.g[gi].choices.push({name:'',price:0});else if(a==='delc'){ED.g[gi].choices.splice(ci,1)}
  draw()},true);
}
})();
