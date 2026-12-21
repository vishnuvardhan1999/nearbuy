// ShopNip · reward points for shoppers (index.html, loaded after p28.js).
// Balance comes from public.reward_ledger via shopper_points_balance(); 1 pt per £1 spent (added when an order is completed).
// 100 pts = £1 ShopNip wallet credit (redeem_shopper_points). Wallet credit is spent at checkout with "Use wallet balance".
// Upgrades the existing p28 "local rewards" card in Your account, and adds a points preview + redeem option at checkout.
(()=>{
const CFG=window.APP_CONFIG||{},MOCK=new URLSearchParams(location.search).get('mock')==='1';
const sb=window.sb||null;
const P={bal:null,rows:null,uid:null,busy:false,err:false,redeeming:false,msg:''};
const gbp=n=>'£'+(+n||0).toFixed(2);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const user=()=>window.P2&&P2.A&&P2.A.user;
const rerender=()=>{try{if(typeof render==='function')render()}catch(_){}};
const page=()=>{try{return typeof cur!=='undefined'&&cur?cur[0]:''}catch(_){return ''}};

const css=document.createElement('style');css.textContent=`
.rwx{margin-top:10px;font-size:14px}.rwx .val{font-weight:800;color:#0f766e}
.rwx .rd{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}
.rwx select{border:1px solid #e7e9ee;border-radius:10px;padding:8px 10px;font:inherit}
.rwx .msg{margin-top:6px;font-size:13px;color:#0f766e}.rwx .msg.bad{color:#b42318}
.rwco{border:1px solid #99f6e4;background:#f0fdfa;border-radius:14px;padding:12px 14px;margin-top:10px;font-size:14px}
.rwco b.v{color:#0f766e}
`;document.head.appendChild(css);

async function load(force){const u=user();if(!u){P.bal=null;P.rows=null;P.uid=null;return}
  if(P.busy||(!force&&P.uid===u.id))return;P.busy=true;
  try{if(MOCK||!sb){P.bal=0;P.rows=[]}
   else{const [b,l]=await Promise.all([sb.rpc('shopper_points_balance'),sb.from('reward_ledger').select('points,reason,created_at,meta,shops(name)').eq('audience','shopper').eq('user_id',u.id).order('created_at',{ascending:false}).limit(20)]);
    if(b.error)throw b.error;if(l.error)throw l.error;P.bal=+b.data||0;P.rows=l.data||[]}
   P.err=false}catch(e){P.err=true;P.bal=null}
  P.uid=u.id;P.busy=false;decorate()}

const LABEL={order_earned:'Order completed',order_redeemed:'Redeemed for wallet credit',manual_bonus:'Bonus',order_reversed:'Order cancelled, points removed'};
function block(){const bal=P.bal,val=bal==null?0:Math.floor(Math.max(0,bal)/100);
  const opts=[];for(let p=100;p<=Math.max(0,bal||0)&&opts.length<20;p+=100)opts.push(p);
  const recent=(P.rows||[]).filter(r=>r.points<0||r.reason!=='order_earned');
  return `<div class="rwx" id="rwx">
   ${bal==null?(P.err?'<span>Points balance unavailable right now.</span>':''):`<div>Worth <span class="val">${gbp(val)}</span> in ShopNip wallet credit · 1 pt per £1 spent · 100 pts = £1 off</div>`}
   ${opts.length?`<div class="rd"><select id="rwx_amt" aria-label="Points to redeem">${opts.map(p=>`<option value="${p}">${p} pts → ${gbp(p/100)}</option>`).join('')}</select><button type="button" class="p28btn" data-rwx="redeem" ${P.redeeming?'disabled':''}>${P.redeeming?'Redeeming…':'Redeem for wallet credit'}</button></div>`:bal!=null?`<div class="rd"><small>Collect 100 points to redeem £1 of wallet credit.</small></div>`:''}
   ${recent.length?`<ul class="p28list">${recent.slice(0,3).map(r=>`<li><span>${esc(LABEL[r.reason]||r.reason)}<small> · ${new Date(r.created_at).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</small></span><b>${r.points>0?'+':''}${r.points}</b></li>`).join('')}</ul>`:''}
   ${P.msg?`<div class="msg ${P.bad?'bad':''}" role="status">${esc(P.msg)}</div>`:''}</div>`}

function checkoutBlock(){const bal=P.bal;if(bal==null)return '';
  const val=Math.floor(Math.max(0,bal)/100),opts=[];for(let p=100;p<=Math.max(0,bal)&&opts.length<20;p+=100)opts.push(p);
  return `<div class="rwco" id="rwco"><b>ShopNip reward points:</b> ${bal.toLocaleString('en-GB')} pts${val?` (worth <b class="v">${gbp(val)}</b>)`:''} · 100 pts = £1 off
   ${opts.length?`<div class="rd" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><select id="rwco_amt" aria-label="Points to redeem">${opts.map(p=>`<option value="${p}">${p} pts → ${gbp(p/100)} wallet credit</option>`).join('')}</select><button type="button" class="p28btn" data-rwx="redeemco" ${P.redeeming?'disabled':''}>${P.redeeming?'Redeeming…':'Redeem'}</button></div><small>Redeemed points become ShopNip wallet credit. Tick “Use wallet balance” below to take it off this order.</small>`:`<br><small>Earn 1 point per £1 spent, added when your order is completed. Collect 100 points to get £1 off.</small>`}
   ${P.msg?`<div class="msg ${P.bad?'bad':''}" role="status">${esc(P.msg)}</div>`:''}</div>`}

function decorate(){const u=user();if(!u)return;
  const card=document.getElementById('p28rw');
  if(card){load();const big=card.querySelector('.big');if(big&&P.bal!=null)big.textContent=P.bal.toLocaleString('en-GB');
    const old=document.getElementById('rwx');if(old)old.remove();
    if(P.uid===u.id)card.insertAdjacentHTML('beforeend',block())}
  const form=document.querySelector('form[data-form="order"]');
  if(form){load();const pay=form.querySelector('.panel h3.ft')&&[...form.querySelectorAll('.panel')].find(p=>/^Payment$/.test((p.querySelector('h3.ft')||{}).textContent||''));
    const old=document.getElementById('rwco');if(old)old.remove();
    if(pay&&P.uid===u.id&&P.bal!=null)pay.insertAdjacentHTML('beforeend',checkoutBlock())}}

async function redeem(sel){const n=+((document.getElementById(sel)||{}).value||0);if(!n||P.redeeming)return;
  P.redeeming=true;P.msg='';decorate();
  try{if(MOCK||!sb)throw new Error('Redeeming works on the live site.');
    const {data,error}=await sb.rpc('redeem_shopper_points',{p_points:n,p_order_id:null});if(error)throw error;
    P.bad=false;P.msg=`${n} points redeemed. ${gbp(data&&data.credit)} added to your ShopNip wallet.`;
    try{if(window.WAL&&WAL.load)await WAL.load()}catch(_){}
    P.redeeming=false;await load(true);rerender();setTimeout(decorate,50)}
  catch(e){P.redeeming=false;P.bad=true;P.msg=e.message||'Could not redeem points';decorate()}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-rwx]');if(!t)return;e.preventDefault();redeem(t.dataset.rwx==='redeemco'?'rwco_amt':'rwx_amt')});

const app=document.getElementById('app')||document.body;
let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;setTimeout(()=>{queued=false;decorate()},30)}).observe(app,{childList:true,subtree:true});
addEventListener('hashchange',()=>setTimeout(decorate,50));
setTimeout(decorate,300);
window.NBRewards=P;
})();
