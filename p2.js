// ShopNip · Phase 2: auth, shop registration, owner dashboard, public shop page.
// Loaded after app.js and reuses its globals (S, V, sb, $, esc, gbp, svg, route, render, miles, lookupPostcode).
// ?mock=1 runs everything against in-memory data (for local screenshots); nothing is sent to Supabase.
(function(){
const Q=new URLSearchParams(location.search),MOCK=Q.get('mock')==='1';
const DUP='This email already has an account: just sign in, and you can shop with it.';
const fromAuth=/access_token=|type=signup/.test(location.hash);   // captured before supabase-js strips the hash
const A={user:null,profile:null,shop:null,listings:[],catalog:null,tab:'login',msg:'',delStep:0};
const toast=m=>{let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';document.body.appendChild(t)}t.textContent=m;t.className='on';clearTimeout(t._h);t._h=setTimeout(()=>t.className='',2600)};
const pct=(r,t)=>t>0?Math.round((r-t)/r*100):0;   // margin % of retail price
async function catalog(){if(!A.catalog)A.catalog=await (await fetch('products.json')).json();return A.catalog}

// ---------- data layer (Supabase or mock) ----------
const M={users:{},shops:[],listings:[]};
const DB=MOCK?{
  async session(){if(M.user)return{user:M.user};if(localStorage.nb_mock_out)return null;const a=Q.get('as');return a&&a!=='none'?{user:{id:'u1',email:'owner@example.com',user_metadata:{loc:parseL(localStorage.nb_mock_acct_loc)}}}:null},
  async signUp(e,p,role,name,loc){delete localStorage.nb_mock_out;if(Q.get('dup')===e)throw new Error('User already registered');if(loc)localStorage.nb_mock_acct_loc=JSON.stringify(loc);A.user=M.user={id:'u9',email:e,user_metadata:{loc}};M.name=name;return{}}, async signIn(e){delete localStorage.nb_mock_out;A.user=M.user={id:'u1',email:e,user_metadata:{loc:parseL(localStorage.nb_mock_acct_loc)}};return{}}, async signOut(){M.user=null;localStorage.nb_mock_out='1'}, async deleteAccount(){M.user=null;localStorage.nb_mock_out='1'},
  async saveLoc(loc){localStorage.nb_mock_acct_loc=JSON.stringify(loc)},
  async profile(){if(M.user)return{role:M.user.id==='u1'&&!M.name?'owner':'shopper',full_name:M.name||''};return{role:Q.get('as')==='shopper'?'shopper':'owner',full_name:'Priya Shah'}},
  async myShop(){return M.shops.find(s=>s.owner_id===A.user?.id)||null},
  async listings(){return M.listings}, async saveShop(s){s.id=s.id||'s1';s.owner_id='u1';s.status=s.status||'pending';const i=M.shops.findIndex(x=>x.id===s.id);i<0?M.shops.push(s):M.shops[i]={...M.shops[i],...s};return s},
  async upload(f){return URL.createObjectURL(f)},
  async addListing(l){l.id='l'+Math.random().toString(36).slice(2,7);M.listings.unshift(l);return l},
  async updListing(id,ch){Object.assign(M.listings.find(l=>l.id===id),ch)}, async delListing(id){M.listings=M.listings.filter(l=>l.id!==id)},
  async bulk(ids,ch){ids.forEach((id,i)=>Object.assign(M.listings.find(l=>l.id===id),ch[i]))},
  async shop(id){return M.shops.find(s=>s.id===id)}, async shopListings(id){return M.listings.filter(l=>l.active)},
  async backfill(){return 0}
}:{
  async session(){if(!sb)return null;const s=(await sb.auth.getSession()).data.session;if(!s)return null;
    /* the cached session can hold stale user_metadata (e.g. postcode saved on another device); fetch the current user */
    try{const {data}=await sb.auth.getUser();if(data?.user)return{...s,user:data.user}}catch(e){}return s},
  async signUp(email,password,role,full_name,loc){const {data,error}=await sb.auth.signUp({email,password,options:{data:{role,full_name,...(loc?{loc}:{})},emailRedirectTo:location.origin+'/#account'}});if(error){if(/already (registered|exists)/i.test(error.message))throw new Error(DUP);throw error}return data},
  async saveLoc(loc){const {error}=await sb.auth.updateUser({data:{loc}});if(error)throw error},
  async signIn(email,password){const {data,error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;return data},
  async signOut(){await sb.auth.signOut()},
  async deleteAccount(){if(!sb||!sb.functions)throw new Error('Please sign in to delete your account');
    const {data,error}=await sb.functions.invoke('delete-account',{body:{confirm:'DELETE'}});
    if(error){let msg=error.message||'Could not delete the account';try{const j=await error.context.json();if(j&&j.error)msg=j.error}catch(_){}
      throw new Error(msg)}
    if(data&&data.error)throw new Error(data.error);
    try{await sb.auth.signOut()}catch(_){}
    return data||{}},
  async profile(){const {data}=await sb.from('profiles').select('role,full_name').eq('id',A.user.id).maybeSingle();return data||{role:A.user.user_metadata?.role||'shopper'}},
  async myShop(){const {data,error}=await sb.from('shops').select('*').eq('owner_id',A.user.id).maybeSingle();if(error)throw error;return data},
  async listings(){const cols='id,shop_id,sku,retail_price,stock,active,updated_at,name,image,category,source,compare_at_price,supplier,low_stock_threshold,reorder_qty,age_restricted,age_kind,barcode,discontinued,master_category_slug,subcategory_slug,category_source,shelf_id,options,allergens';const {data,error}=await sb.from('shop_listings').select(cols).eq('shop_id',A.shop.id).order('updated_at',{ascending:false});if(error)throw error;const rows=data||[];try{const t=await sb.rpc('my_trade_prices');if(!t.error&&Array.isArray(t.data)){const m=Object.fromEntries(t.data.map(x=>[x.listing_id,x.trade_price]));rows.forEach(r=>{if(m[r.id]!=null)r.trade_price=m[r.id]})}}catch(_){}return rows},
  async saveShop(s){const q=s.id?sb.from('shops').update(s).eq('id',s.id):sb.from('shops').insert({...s,owner_id:A.user.id});const {data,error}=await q.select().single();if(error)throw error;return data},
  async upload(f,kind){const ext=(f.name.split('.').pop()||'jpg').toLowerCase(),path=`${A.user.id}/${kind}-${Date.now()}.${ext}`;
    const {error}=await sb.storage.from('shop-media').upload(path,f,{upsert:true,contentType:f.type});if(error)throw error;return sb.storage.from('shop-media').getPublicUrl(path).data.publicUrl},
  async addListing(l){const cols='id,shop_id,sku,retail_price,stock,active,updated_at,name,image,category,source,compare_at_price,supplier,low_stock_threshold,reorder_qty,age_restricted,age_kind,barcode,discontinued,master_category_slug,subcategory_slug,category_source,shelf_id,options,allergens';const {data,error}=await sb.from('shop_listings').insert(l).select(cols).single();if(error)throw error;return {...data,trade_price:l.trade_price??data.trade_price}},
  async updListing(id,ch){const {error}=await sb.from('shop_listings').update({...ch,updated_at:new Date().toISOString()}).eq('id',id);if(error)throw error},
  async delListing(id){const {error}=await sb.from('shop_listings').delete().eq('id',id);if(error)throw error},
  async bulk(ids,ch){for(let i=0;i<ids.length;i++)await this.updListing(ids[i],ch[i])},
  async shop(id){const base='id,name,address,postcode,lat,lng,phone,opening_hours,logo_url,cover_url,brand_color,delivery_options,active,status,created_at';
    const load=async sel=>{let {data,error}=await sb.from('shops').select(sel).eq('id',id).maybeSingle();
      // Anon cannot read stripe_account_id. Retry without Stripe columns on any select error.
      if(error&&sel!==base)return load(base);
      if(data)return data;
      const sl=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      if(id&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)){
        const {data:all}=await sb.from('shops').select(sel).eq('status','approved').limit(500);
        return (all||[]).find(x=>sl(x.name)===id||sl(x.name)+'-'+String(x.id).slice(0,8)===id)||null}
      return null};
    return load(base+',stripe_charges_enabled')},
  async shopListings(id){const {data:ok}=await sb.from('shops').select('id').eq('id',id).eq('status','approved').eq('active',true).maybeSingle();if(!ok)return [];const {data}=await sb.from('shop_listings').select('id,shop_id,sku,retail_price,stock,active,updated_at,name,image,category,source,compare_at_price,age_restricted,age_kind,barcode,master_category_slug,subcategory_slug,shelf_id,options,allergens').eq('shop_id',id).eq('active',true).gt('retail_price',0).order('name');return data||[]},
  async backfill(id){const {data}=await sb.rpc('backfill_shop_listings',{p_shop:id});return data||0}
};
async function refresh(){
  const s=await DB.session();A.user=s?.user||null;A.profile=null;A.shop=null;A.listings=[];A.regList=null;
  if(!A.user)return;
  try{A.profile=await DB.profile();A.shop=await DB.myShop();if(A.shop)A.listings=await DB.listings()}catch(e){console.warn(e);A.msg=e.message}
}
// ---------- mock seed ----------
async function seedMock(){
  const c=await catalog();const pick=k=>c.filter(p=>p.images.length&&p.name.toLowerCase().includes(k));
  if(Q.get('as')&&Q.get('as')!=='none'&&Q.get('shop')!=='none'){
    M.shops.push({id:'s1',owner_id:Q.get('as')==='shopper'?'u-owner':'u1',name:'Corner News & Stationers',address:'12 High Street, Leicester',postcode:'LE1 5YA',lat:52.634,lng:-1.133,phone:'0116 123 4567',
      opening_hours:'Mon-Fri 10am-6pm, Sat closed, Sun 10am-2pm',status:Q.get('status')||'approved',active:true,bluepark_customer_email:'orders@cornernews.co.uk',
      delivery_options:{collect:true,delivery:true,delivery_by:'shopnip',delivery_radius_miles:3,delivery_fee:2.5,order_alerts:{sms:true,whatsapp:true,call:false,mobile:'07700 900123'}},logo_url:null,cover_url:null,stripe_charges_enabled:Q.get('card')==='1',stripe_account_id:Q.get('card')==='1'?'acct_test':null});
    [...pick('pencil').slice(0,2),...pick('balloon').slice(0,2),...pick('glue').slice(0,1),...pick('notebook').slice(0,2),...pick('gift bag').slice(0,1)].forEach((p,i)=>
      M.listings.push({id:'l'+i,shop_id:'s1',sku:p.sku,name:p.name,image:p.images[0],category:p.category,trade_price:p.trade_price,retail_price:+(p.trade_price*(i%3?1.5:1.8)).toFixed(2),stock:[24,6,0,12,40,3,18,9][i],compare_at_price:i%3===1?+(p.trade_price*2.1).toFixed(2):null,active:i!==2,source:i<5?'wholesale':'manual'}));
    M.shops.push({id:'s2',owner_id:'u2',name:'Village Post Office Store',address:'1 Church Lane, Oadby',postcode:'LE2 5AA',status:'pending',bluepark_customer_email:'vpo@example.com',created_at:'2026-10-23',delivery_options:{collect:true}});
  }
}
// ---------- views ----------
const field=(id,label,attrs='',val='')=>`<label class="fl"><span>${label}</span><input id="${id}" ${attrs} value="${esc(val)}"></label>`;
const msg=()=>A.msg?`<div class="alert">${esc(A.msg)}</div>`:'';
function regularsAccountHTML(){
  if(!A.user)return '';
  if(A.regList==null&&!A.regLoad){A.regLoad=true;(window.NBReg?NBReg.mine():Promise.resolve([])).then(list=>{A.regList=list||[]}).catch(()=>{A.regList=[]}).finally(()=>{A.regLoad=false;if(typeof route==='function'&&/^#?account/.test(location.hash||''))route('account')})}
  if(A.regList==null)return `<div class="panel pa-reg"><h3 class="ft">Texts from your shops</h3><p class="hint">Loading…</p></div>`;
  if(!A.regList.length)return `<div class="panel pa-reg"><h3 class="ft">Texts from your shops</h3><p class="hint">When you order, you can choose to get texts from that shop about their own deals and messages. It stays off unless you switch it on.</p></div>`;
  return `<div class="panel pa-reg"><h3 class="ft">Texts from your shops</h3><p class="hint">Optional, and off unless you switch it on. The shop’s Regulars list shows only your first name and how often you order.</p>
   ${A.regList.map(s=>`<label class="tog"><input type="checkbox" data-regshop="${esc(s.shop_id)}" ${s.opted_in?'checked':''}><span><b>${esc(s.name)}</b><small>${s.order_count} order${s.order_count===1?'':'s'}</small></span></label>`).join('')}</div>`}
V.account=function(){
  if(!LIVE&&!MOCK)return `<section class="sec"><div class="sh"><h2>Account</h2></div><div class="panel">Accounts need Supabase configured in config.js.</div></section>`;
  if(!A.user){const su=A.tab==='signup';
    const sellerHref=window.SELLER_URL?SELLER_URL(su?'signup':'login'):'seller.html#'+(su?'signup':'login');
    return `<section class="sn-auth">
      <div class="sn-auth-hero">
        <div class="sn-auth-hero-in">
          <span class="sn-auth-pill">ShopNip · Local UK High Street</span>
          <p>Order from independent shops near you for same-day pickup or local delivery.</p>
        </div>
      </div>
      <div class="sn-auth-card">
        <h2>${su?'Create your ShopNip account':'Login to your account'}</h2>
        <p class="sn-auth-sub">${su?'Checkout quickly and earn 1 reward point for every £1 spent':'Checkout quickly and earn ShopNip Reward Points'}</p>
        <form class="form sn-auth-form" data-form="${su?'signup':'login'}">${msg()}
          ${su?field('f_name','Your name','autocomplete="name" placeholder="Full name" required'):''}
          ${field('f_email','Email','type="email" autocomplete="email" placeholder="you@example.com" required')}
          <label class="fl sn-pw-fl"><span>Password</span><div class="sn-pw-wrap"><input id="f_pw" type="password" minlength="8" autocomplete="${su?'new':'current'}-password" placeholder="${su?'At least 8 characters':'Your password'}" required><button type="button" class="sn-pw-eye" data-pweye aria-label="Show password"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button></div></label>
          <button class="sn-auth-btn primary" type="submit">&rarr; ${su?'Create Account':'Login'}</button>
          ${su?'<p class="agree">By creating an account you agree to the <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.</p>':'<div class="sn-auth-forgot"><button type="button" class="sn-link-btn" data-pwreset>Forgotten your password?</button></div>'}
        </form>
        ${su?`<div class="sn-auth-div"></div><p class="sn-auth-sw">Already have an account? <button type="button" class="sn-link-btn" data-act="tab" data-v="login">Login here</button></p>`:`<div class="sn-auth-div"></div>
          <div class="sn-auth-create">
            <h3>Create a ShopNip Account</h3>
            <div class="sn-auth-perks">
              <div><span class="sn-perk-ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></span><b>Earn Rewards</b><small>1 pt per £1 spent</small></div>
              <div><span class="sn-perk-ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg></span><b>Fast Checkout</b><small>Saved details</small></div>
              <div><span class="sn-perk-ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg></span><b>Local Deals</b><small>Nearby offers</small></div>
            </div>
            <button type="button" class="sn-auth-btn coral" data-act="tab" data-v="signup">&rarr; Create Account</button>
          </div>`}
      </div>
      <p class="sn-auth-seller">Own a local shop? <a href="${sellerHref}">Seller ${su?'sign up':'login'} &rarr;</a></p>
      ${window.Ninja?`<div class="sn-auth-ninja">${Ninja.toggleRow()}</div>`:''}
    </section>`}
  const owner=A.profile?.role==='owner'||!!A.shop,nm=A.profile?.full_name||'',ck=window.CK?CK.get():{};
  const OR=window.P3?.orders?.()||{list:[],loaded:true};if(!OR.loaded&&OR.load)setTimeout(OR.load);
  const ol=OR.list||[],last=ol[0],SL={placed:'Placed',accepted:'Accepted',ready:'Ready to collect',out_for_delivery:'Out for delivery',completed:'Completed',rejected:'Declined',cancelled:'Cancelled'};
  const ordSub=!OR.loaded?'Loading…':ol.length?`${ol.length} order${ol.length>1?'s':''} · Latest ${esc(last.order_number||'')}: ${esc(SL[last.status]||last.status||'')}`:'No orders yet';
  const dash=window.SELLER_URL?SELLER_URL('overview'):'seller.html#overview',land=window.SELLER_URL?SELLER_URL(''):'seller.html';
  const savedAddr=window.NBAddr?NBAddr.summary():(ck.addr||'');const det=[ck.name,ck.phone,savedAddr].filter(Boolean).join(' · ')||'Add your name, phone and full delivery address for faster checkout';
  return `<section class="sec narrow pa"><style>
.pa .pc2{display:flex;gap:16px;align-items:center;padding:20px;border-radius:18px;background:linear-gradient(135deg,#0f3d3a,#1f6f66);color:#fff;margin-bottom:14px}
.pa .pc2 .av{width:58px;height:58px;border-radius:50%;background:#fff;color:#0f3d3a;display:grid;place-items:center;font-size:24px;font-weight:800;flex:none}
.pa .pc2 b{display:block;font-size:19px}.pa .pc2 small{opacity:.85;font-size:14px;word-break:break-all}
.pa .atg{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}@media(max-width:640px){.pa .atg{grid-template-columns:1fr}}
.pa .at{display:flex;gap:12px;align-items:flex-start;text-align:left;width:100%;padding:16px;border:1px solid #e6e9ee;border-radius:14px;background:#fff;font:inherit;color:#0f172a;cursor:pointer;text-decoration:none}
.pa .at:hover{border-color:#1f6f66;box-shadow:0 6px 18px rgba(15,23,42,.08)}.pa .at svg{width:26px;height:26px;flex:none;stroke:#1f6f66;fill:none;stroke-width:1.8}
.pa .at b{display:block;font-size:15px}.pa .at small{display:block;color:#64748b;font-size:13px;margin-top:3px;line-height:1.35}
.pa .shopc{margin-top:14px;padding:16px;border-radius:14px;background:#fff6f2;border:1px solid #ffd9cc;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.pa .shopc b{display:block}.pa .shopc small{color:#64748b}.pa .cdf{margin-top:12px}.pa .foot{text-align:center;margin-top:18px;font-size:13px;color:#64748b}.pa .foot a{color:#64748b}
</style><div class="sh"><h2>Your account</h2></div>${msg()}
   <div class="pc2"><span class="av">${esc((nm||A.user.email)[0].toUpperCase())}</span><div><b>${esc(nm||A.user.email.split('@')[0])}</b><small>${esc(A.user.email)}</small></div></div>
   <div class="atg">
    <button class="at" data-t="orders">${svg('orders')}<span><b>Your orders</b><small>${ordSub}</small></span></button>
    <button class="at" data-act="details">${svg('account')}<span><b>Saved delivery address</b><small>${esc(det)}</small></span></button>
    <button class="at" data-act="loc">${svg('pin')}<span><b>Delivery postcode</b><small>${S.pc?esc(S.pc)+' · saved to your account · Change':'Add your postcode to see shops near you'}</small></span></button>
    <a class="at" href="#contact" data-t="contact">${svg('account')}<span><b>Help &amp; contact</b><small>FAQs, or email the ShopNip team</small></span></a>
    ${window.Ninja?Ninja.toggleRow():''}
   </div>
   ${A.editDet?`<form class="panel form cdf" data-form="contact" id="saved-address"><h3 class="ft">Saved details &amp; delivery address</h3>
    ${field('cd_name','Name','autocomplete="name"',ck.name||nm)}${field('cd_phone','Phone','type="tel" autocomplete="tel"',ck.phone)}${window.NBAddr?`<p class="hint" style="margin:10px 0 0">Delivery address</p>${NBAddr.formHTML('cd_',NBAddr.withDraft('cd_',{...NBAddr.get(),pc:NBAddr.get().pc||S.pc||''}))}<p class="hint">Saved for faster checkout. You can change it any time.</p>`:field('cd_addr','Delivery address','autocomplete="street-address"',ck.addr)}
    <div class="two"><button class="btn">Save details</button><button type="button" class="btn ghost" data-act="details">Cancel</button></div></form>`:''}
   ${regularsAccountHTML()}
   ${owner?`<div class="shopc"><div><b>Your shop</b><small>${A.shop?esc(A.shop.name)+' · '+statusLabel(A.shop.status):'Manage your shop on ShopNip'}</small></div><a class="btn" href="${dash}" target="_blank" rel="noopener">Go to my shop dashboard</a></div>`:''}
   <button class="btn ghost full" data-act="logout" style="margin-top:16px">Log out</button>
   ${A.delStep?`<div class="panel" id="delacc" style="margin-top:16px;border-color:#fecaca">
    <h3 class="ft">Delete account</h3>
    <p class="hint">This permanently deletes your ShopNip sign-in, saved address and personal details. Order records the law requires us to keep are anonymised. This cannot be undone.</p>
    <label class="fl"><span>Type DELETE to confirm</span><input id="del_confirm" autocomplete="off" spellcheck="false" placeholder="DELETE"></label>
    <button class="btn full" data-act="delgo" style="background:#b91c1c;margin-top:12px">Permanently delete my account</button>
    <button type="button" class="btn ghost full" data-act="delcancel" style="margin-top:8px">Cancel</button>
   </div>`:`<p class="foot"><button type="button" class="sn-link-btn" data-act="delask">Delete account</button> · this cannot be undone</p>`}
   ${owner?'':`<p class="foot">Own a shop? <a href="${land}">Sell on ShopNip</a></p>`}</section>`};
const statusLabel=s=>({pending:'Pending approval',approved:'Live',rejected:'Not approved',suspended:'Suspended'}[s]||s);
V.register=function(){
  if(!A.user){setTimeout(()=>location.replace(window.SELLER_URL?SELLER_URL('signup'):'seller.html#signup'));return '<div class="empty">Opening seller sign up…</div>'}
  const s=A.shop||{},d=s.delivery_options||{collect:true};
  return `<section class="sec narrow"><div class="sh"><h2>${s.id?'Edit shop details':'Register your shop'}</h2></div>
  <p class="sub">${s.id?'Changes to your trade email send the shop back for review.':'Tell shoppers about your shop. We review every new shop before it goes live, usually within a day.'}</p>
  <form class="form" data-form="shop">${msg()}
   <div class="panel"><h3 class="ft">Your shop</h3>
    ${field('s_name','Shop name','required maxlength="80" placeholder="e.g. Corner News & Stationers"',s.name)}
    ${field('s_addr','Street address','required autocomplete="street-address" placeholder="12 High Street, Town"',s.address)}
    <div class="two">${field('s_pc','Postcode','required autocomplete="postal-code" placeholder="LE1 5YA" style="text-transform:uppercase"',s.postcode)}${field('s_phone','Phone','type="tel" autocomplete="tel" placeholder="0116 123 4567"',s.phone)}</div>
    <p class="hint"><button type="button" class="btn ghost" data-act="shophere">Use this shop’s location</button> <span id="s_hereok">${s.location_source==='device'?'Precise location saved':''}</span></p>
    <div class="fl"><span>Opening hours</span>${HoursPicker.html('s_hours',s.opening_hours)}</div></div>
   <div class="panel"><h3 class="ft">How customers get their order</h3>
    <label class="tog"><input type="checkbox" id="s_col" ${d.collect!==false?'checked':''}><span><b>Click &amp; collect</b><small>Customers pick up in store</small></span></label>
    <label class="tog"><input type="checkbox" id="s_del" ${d.delivery?'checked':''}><span><b>Local delivery</b><small>You deliver nearby</small></span></label>
    <div class="two" id="delx">${field('s_rad','Delivery radius (miles)','type="number" min="0.5" max="25" step="0.5"',d.delivery_radius_miles??3)}${field('s_fee','Delivery fee (£)','type="number" min="0" step="0.01"',d.delivery_fee??2.5)}</div>
    ${field('s_prep','Time to pack an order (minutes)','type="number" min="5" max="90" step="1"',d.prep_minutes??15)}<p class="hint">Added to the drive time so customers see a promised time.</p></div>
   <div class="panel"><h3 class="ft">Wholesale account</h3>
    ${field('s_trade','Trade account email','type="email" required placeholder="The email you order wholesale with"',s.bluepark_customer_email)}
    <p class="hint">Products you buy wholesale with this email are added to your shop automatically after they ship.</p>
    <label class="fl"><span>What products would you like listed in your shop? <small>(optional)</small></span><textarea id="s_want" rows="3" maxlength="2000" placeholder="e.g. balloons, greeting cards, exercise books, parcel tape">${esc(s.requested_products||(()=>{try{return localStorage.nb_want||''}catch(_){return ''}})())}</textarea></label></div>
   <div class="panel"><h3 class="ft">Photos</h3><div class="two">
    <label class="up"><input type="file" id="s_logo" accept="image/*" hidden><span class="upi" id="pv_logo">${s.logo_url?`<img src="${esc(s.logo_url)}" alt="Shop logo">`:svg('plus')}</span><b>Logo</b><small>Square, 400px+</small></label>
    <label class="up"><input type="file" id="s_cover" accept="image/*" hidden><span class="upi wide" id="pv_cover">${s.cover_url?`<img src="${esc(s.cover_url)}" alt="Shop cover photo">`:svg('plus')}</span><b>Cover photo</b><small>Shop front, 1200×600</small></label></div></div>
   ${s.terms_accepted_at?'':`<label class="tog"><input type="checkbox" id="s_terms" ${s.id?'':'required'}><span><b>I agree to the <a href="/seller-terms#agree" target="_blank" rel="noopener">ShopNip seller terms</a></b><small>Products can only go live once you have agreed.</small></span></label>`}
   <button class="btn full big" id="s_submit">${s.id?'Save changes':'Submit for approval'}</button></form></section>`};
V.myshop=function(){
  if(!A.shop)return V.register();const s=A.shop,L=A.listings;
  const live=L.filter(l=>l.active).length,low=L.filter(l=>l.stock<=3).length;
  const st=s.status==='approved'?'':`<div class="banner ${s.status}">${s.status==='pending'?'⏳ Your shop is awaiting approval. You can set up listings now; shoppers will see them once approved.':'Your shop is '+statusLabel(s.status).toLowerCase()+'. Contact support.'}</div>`;
  return `<section class="sec"><div class="dash-h"><div class="dash-logo">${s.logo_url?`<img src="${esc(s.logo_url)}" alt="${esc(s.name)} logo">`:esc(s.name[0])}</div><div><h2>${esc(s.name)}</h2><small>${esc(s.postcode||'')} · <span class="st ${s.status}">${statusLabel(s.status)}</span></small></div>
   <button class="icon-btn" data-act="go" data-v="register" aria-label="Edit shop">${svg('account')}</button></div>${st}
   <div class="stats"><div><b>${L.length}</b><small>Products</small></div><div><b>${live}</b><small>Live</small></div><div><b>${low}</b><small>Low stock</small></div></div>
   <div class="acts"><button class="btn" data-act="go" data-v="addprod">${svg('plus')} Add products</button><button class="btn ghost" data-act="margin">Set margin</button>${s.status==='approved'?`<button class="btn ghost" data-act="viewshop">View shop</button>`:''}</div>
   <div id="marginbox" class="panel hidden"><h3 class="ft">Bulk set margin</h3><p class="hint">Sets retail price so your margin is this % of the selling price. Prices round to the nearest 5p.</p>
    <div class="two"><label class="fl"><span>Margin %</span><input id="m_pct" type="number" min="0" max="90" value="35"></label>
    <label class="fl"><span>Apply to</span><select id="m_scope"><option value="all">All products</option><option value="active">Live products</option><option value="new">Wholesale imports</option></select></label></div>
    <div id="m_prev" class="hint"></div><button class="btn full" data-act="applymargin">Apply</button></div>
   <div class="sh" style="margin-top:24px"><h2>Listings</h2><input id="lf" class="mini" placeholder="Filter" value="${esc(A.lf||'')}"></div>
   ${L.length?`<div class="lst">${L.filter(l=>!A.lf||l.name.toLowerCase().includes(A.lf.toLowerCase())).map(lrow).join('')}</div>`:
   `<div class="noshops"><div class="ic">${svg('orders')}</div><h4>No products yet</h4><p>Products you buy wholesale appear here automatically after they ship. You can also add them yourself.</p><button class="btn" data-act="go" data-v="addprod">Add products</button></div>`}
  </section>`};
const lrow=l=>{const m=pct(l.retail_price,l.trade_price);return `<div class="li ${l.active?'':'off'}" data-id="${esc(l.id)}">
 <img src="${esc(l.image||'icon-192.png')}" alt="" data-fb><div class="lb"><div class="ln">${esc(l.name)}</div>
 <div class="lm"><span>Trade ${l.trade_price!=null?gbp(l.trade_price):'–'}</span>${l.source==='wholesale'?'<span class="src">Auto</span>':''}</div>
 <div class="lc"><label class="pf2">£<input type="number" step="0.01" min="0" value="${(+l.retail_price).toFixed(2)}" data-f="retail_price" aria-label="Retail price"></label>
 <span class="mg ${m<20?'lo':m>=35?'hi':''}">${m}%</span>
 <label class="sk was" title="Optional 'was' price, shown struck through with a discount badge">Was<input type="number" step="0.01" min="0" placeholder="–" value="${l.compare_at_price!=null?(+l.compare_at_price).toFixed(2):''}" data-f="compare_at_price"></label>
 <label class="sk">Stock<input type="number" min="0" step="1" value="${l.stock}" data-f="stock"></label>
 <label class="sw" title="Live"><input type="checkbox" data-f="active" ${l.active?'checked':''}><i></i></label></div></div></div>`};
V.addprod=function(){const q=(A.aq||'').toLowerCase(),have=new Set(A.listings.map(l=>l.sku));
  const res=A.catalog?A.catalog.filter(p=>!q||(p.name+' '+p.sku).toLowerCase().includes(q)).slice(0,40):[];
  return `<section class="sec"><div class="sh"><h2>Add products</h2><a href="#" data-act="go" data-v="myshop">Done</a></div>
  <div class="search in"><svg viewBox="0 0 24 24">${'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'}</svg><input id="aq" placeholder="Search the catalogue by name or SKU" value="${esc(A.aq||'')}"></div>
  <p class="hint">${A.catalog.length.toLocaleString()} products in the catalogue. New listings start at trade × 1.5; change it any time.</p>
  <div class="lst">${res.map(p=>`<div class="li"><img src="${esc(p.images[0]||'icon-192.png')}" alt="" data-fb><div class="lb"><div class="ln">${esc(p.name)}</div>
   <div class="lm"><span>SKU ${esc(p.sku)}</span><span>Trade ${gbp(p.trade_price)}</span></div></div>
   ${have.has(p.sku)?'<span class="added">Listed</span>':`<button class="add" data-act="addsku" data-v="${esc(p.sku)}" aria-label="Add">${svg('plus')}</button>`}</div>`).join('')}</div></section>`};
V.shop=function(id){const s=A.view;if(!s||s.id!==id){loadShop(id);return '<div class="empty">Loading shop…</div>'}
  const d=s.delivery_options||{},dist=S.me&&s.lat!=null?miles(S.me,s).toFixed(1)+' mi away':'';
  let hs=window.ShopHours?ShopHours.status(s.opening_hours):null;
  {const dd=s.delivery_options||{},off=dd.closed_perm?'Permanently closed':(dd.paused||dd.busy)?'Temporarily closed':'';if(off)hs={...(hs||{}),open:false,unknown:false,openingSoon:false,closingSoon:false,label:off,notice:off==='Permanently closed'?'This shop is permanently closed.':'This shop is temporarily closed and isn’t taking orders right now.'}}
  const clk='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v5l3 2"/></svg>';
  const hsCls=hs?(hs.unknown?'unknown':(hs.openingSoon||hs.closingSoon)?'soon':hs.open?'live':'closed'):'';
  const note=hs?`<div class="hours-status ${hsCls}" role="status"><span class="hs-pill">${clk}${esc(hs.label)}</span>${hs.notice?`<p>${esc(hs.notice)}</p>`:''}</div>`:'';
  return `<div class="shero" style="${s.cover_url?`background-image:url('${esc(s.cover_url)}')`:''}"><button class="back" data-t="home" aria-label="Back">‹</button></div>
  <section class="sinfo"><div class="dash-logo big">${s.logo_url?`<img src="${esc(s.logo_url)}" alt="${esc(s.name)} logo">`:esc(s.name[0])}</div><h1>${esc(s.name)}</h1>
   <div class="meta">${dist?`<span>${dist}</span><span class="dot"></span>`:''}<span>${esc(s.postcode||'')}</span></div>
   <div class="tags">${d.collect!==false?'<span class="tg">Click & collect</span>':''}${d.delivery?`<span class="tg">Delivery ${+d.delivery_radius_miles?'within '+(+d.delivery_radius_miles)+' mi':''}${d.delivery_fee!=null?' · '+gbp(d.delivery_fee):''}</span>`:''}</div>
   
   ${note}
   <div class="panel"><div class="line"><span>Address</span><span>${esc(s.address||'')}</span></div>${weekLine(s.opening_hours)}${s.phone?`<div class="line"><span>Phone</span><a href="tel:${esc(s.phone)}">${esc(s.phone)}</a></div>`:''}</div></section>
  <section class="sec"><div class="sh"><h2>${A.viewL.length} products</h2></div><div class="grid">${A.viewL.map(l=>pcard({listing_id:l.id,sku:l.sku,name:l.name,images:[l.image||'icon-192.png'],price:l.retail_price,shop_id:s.id})).join('')||'<div class="empty">No products yet</div>'}</div></section>`};
function weekLine(txt){
  if(!window.ShopHours)return '';
  const p=ShopHours.parse(txt);if(!p.usable)return '';
  const td=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date().getDay()];
  const rows=ShopHours.weekRows(p.w,null).map(r=>{const t=String(r.label).slice(0,3)===td,c=/closed/i.test(r.hours);return `<div class="wh-r${t?' today':''}${c?' shut':''}"><span>${esc(r.label)}${t?' <em>Today</em>':''}</span><b>${esc(r.hours)}</b></div>`}).join('');
  return `<div class="wh-sum"><div class="wh-h">Opening hours</div><div class="wh-rows">${rows}</div></div>`;
}
async function loadShop(id){
  if(id&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)){
    const sl=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    const hit=((window.S&&S.shops)||[]).find(s=>sl(s.name)===id||sl(s.name)+'-'+String(s.id).slice(0,8)===id||String(s.id)===id);
    if(hit)id=hit.id}
  A.view=await DB.shop(id);A.viewL=A.view?await DB.shopListings(A.view.id):[];
  if(A.view&&S.L){const have=new Set(A.viewL.map(l=>l.sku));S.L.filter(x=>x.shop_id===A.view.id&&x.cat_only&&!have.has(x.sku)).forEach(x=>A.viewL.push(x))}
  A.viewL.forEach(l=>{if(!S.products.find(p=>p.sku===l.sku&&p.shop_id===l.shop_id))S.products.push({listing_id:l.id,stock:l.stock,sku:l.sku,name:l.name,images:[l.image||l.images?.[0]],price:l.retail_price||l.price,shop_id:l.shop_id})});
  if(!A.view){$('#view').innerHTML='<div class="empty">Shop not found</div>';return}if(cur[0]==='shop')render()}

// ---------- actions ----------
async function go(v){A.msg='';if(v==='addprod')await catalog();
  route(v);document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t==='account'))}
async function busy(btn,fn){const t=btn?.innerHTML;if(btn){btn.disabled=true;btn.innerHTML='Please wait…'}try{await fn()}catch(e){A.msg=e.message||String(e);render();toast(A.msg)}finally{if(btn&&document.body.contains(btn)){btn.disabled=false;btn.innerHTML=t}}}
document.addEventListener('submit',async e=>{const f=e.target.closest('[data-form]');if(!f)return;if(f.dataset.form==='order')return;e.preventDefault();const btn=f.querySelector('button.btn:last-of-type')||f.querySelector('.btn');A.msg='';
  const v=id=>(f.querySelector('#'+id)?.value||'').trim();
  if(f.dataset.form==='contact'){if(v('cd_phone')&&!/^[0-9+\s()-]{10,16}$/.test(v('cd_phone'))){toast('Enter a valid UK mobile number, for example 07700 900123.');return}if(window.NBAddr&&f.querySelector('#cd_house')){const ap=NBAddr.readForm('cd_');if(NBAddr.has(ap)&&ap.pc&&!NBAddr.validPc(ap.pc)){toast('Enter a full UK postcode, for example WD18 0QF.');return}NBAddr.save(ap,{name:v('cd_name'),phone:v('cd_phone')});NBAddr.clearDraft('cd_')}else window.CK&&CK.set({name:v('cd_name'),phone:v('cd_phone'),addr:v('cd_addr')});window.NBPhone&&NBPhone.save(v('cd_phone'));A.editDet=false;toast('Details saved');return route('account')}
  if(f.dataset.form==='login')return busy(btn,async()=>{await DB.signIn(v('f_email'),v('f_pw'));await refresh();A.authPage=false;route(window.P3&&P3.after?'account':'shops');toast('Logged in')});
  if(f.dataset.form==='signup')return busy(btn,async()=>{const role='shopper';let r,loc=null;
    if(f.querySelector('#f_pc')){const g=await lookupPostcode(v('f_pc')).catch(()=>{throw new Error('We could not find that UK postcode. Please check it and try again.')});loc={pc:g.pc,lat:g.lat,lng:g.lng}}
    try{r=await DB.signUp(v('f_email'),v('f_pw'),role,v('f_name'),loc)}catch(err){if(/already (registered|exists)|already has an account/i.test(err.message)){A.tab='login';A.msg=DUP;route('account');setTimeout(()=>{const i=document.querySelector('#f_email');if(i)i.value=v('f_email')||''});return}throw err}
    try{window.nbTrackSignUp&&nbTrackSignUp()}catch(_){}
    // If Supabase 'Confirm email' is off, signUp returns a session: log straight in. Otherwise fall back to the email step.
    if(!MOCK&&!r.session){A.tab='login';A.msg='Check your email to confirm your account, then log in.';return route('account')}
    await refresh();if(MOCK)A.profile={role,full_name:v('f_name')};A.authPage=false;route(window.P3&&P3.after?'account':'shops');toast('Welcome to ShopNip')});
  if(f.dataset.form==='shop')return busy($('#s_submit'),async()=>{
    const pc=await lookupPostcode(v('s_pc')).catch(()=>{throw new Error('We could not find that UK postcode.')});
    const pin=f.querySelector('#s_pc');const precise=pin&&pin.dataset.lat;
    const rec={name:v('s_name'),address:v('s_addr'),postcode:pc.pc,lat:precise?+pin.dataset.lat:pc.lat,lng:precise?+pin.dataset.lng:pc.lng,location_source:precise?(pin.dataset.src||'device'):'postcode',location_set_at:new Date().toISOString(),phone:v('s_phone'),opening_hours:v('s_hours'),bluepark_customer_email:v('s_trade').toLowerCase(),requested_products:v('s_want')||null,
      delivery_options:{...(A.shop?.delivery_options||{}),collect:$('#s_col').checked,delivery:$('#s_del').checked,delivery_radius_miles:+v('s_rad')||0,delivery_fee:+v('s_fee')||0,prep_minutes:Math.min(90,Math.max(5,+v('s_prep')||15))}};
    if(!rec.delivery_options.collect&&!rec.delivery_options.delivery)throw new Error('Choose click & collect, delivery or both.');
    const tk=$('#s_terms');if(!A.shop&&!(tk&&tk.checked))throw new Error('Tick I agree to the ShopNip seller terms to register your shop.');
    if(tk&&tk.checked){rec.terms_accepted_at=new Date().toISOString();rec.terms_version=(window.APP_CONFIG||{}).SELLER_TERMS_VERSION||'2026-12'}
    if(A.shop?.id)rec.id=A.shop.id;
    for(const k of ['logo','cover']){const file=$('#s_'+k).files[0];if(file){if(file.size>5e6)throw new Error('Images must be under 5 MB.');rec[k+'_url']=await DB.upload(file,k)}}
    const isNew=!A.shop;const save=async()=>{try{return await DB.saveShop(rec)}catch(er){if(/location_source|location_set_at/.test(er.message||'')){delete rec.location_source;delete rec.location_set_at;return DB.saveShop(rec)}if(/requested_products/.test(er.message||'')){delete rec.requested_products;return DB.saveShop(rec)}if(/terms_/.test(er.message||'')&&('terms_accepted_at' in rec)){delete rec.terms_accepted_at;delete rec.terms_version;return DB.saveShop(rec)}throw er}};
    A.shop=await save();/* location columns: 20261111220000_precise_deliveries.sql */
    if(isNew){const n=await DB.backfill(A.shop.id);A.listings=await DB.listings();toast(n?`Shop submitted. ${n} products added from your wholesale orders.`:'Shop submitted for approval')}else toast('Saved');
    route('myshop')})});
document.addEventListener('click',async e=>{const el=e.target.closest('[data-act]');if(!el)return;e.preventDefault();const a=el.dataset.act,val=el.dataset.v;
  if(a==='details'){A.editDet=!A.editDet;return route('account')}
  if(a==='loc')return askPostcode(true);
  if(a==='shophere'){if(!navigator.geolocation){toast('Type the postcode and we will use its centre');return}
    navigator.geolocation.getCurrentPosition(p=>{const i=document.querySelector('#s_pc');if(i){i.dataset.lat=p.coords.latitude;i.dataset.lng=p.coords.longitude;i.dataset.src='device'}const ok=document.querySelector('#s_hereok');if(ok)ok.textContent='Precise location saved. Submit the form to keep it.';toast('Precise location ready to save')},()=>toast('We could not get this device’s location. The postcode centre will be used.'));return}
  if(a==='tab'){A.tab=val;A.msg='';return route('account')}
  if(a==='go')return go(val);
  if(a==='logout'){await DB.signOut();try{window.clearUserLocalState&&clearUserLocalState();localStorage.setItem('nb_uid','guest')}catch(_){}A.user=null;A.shop=null;A.profile=null;A.regList=null;A.editDet=false;A.delStep=0;toast('Logged out');return route('account')}
  if(a==='delask'){A.delStep=1;A.msg='';return route('account')}
  if(a==='delcancel'){A.delStep=0;A.msg='';return route('account')}
  if(a==='delgo'){const typed=(($('#del_confirm')||{}).value||'').trim();if(typed!=='DELETE'){toast('Type DELETE in capital letters to confirm');return}
    if(!confirm('Delete your ShopNip account now? This cannot be undone.'))return;
    return busy(el,async()=>{await DB.deleteAccount();try{window.clearUserLocalState&&clearUserLocalState();localStorage.setItem('nb_uid','guest')}catch(_){}
      A.user=null;A.shop=null;A.profile=null;A.regList=null;A.editDet=false;A.delStep=0;toast('Your account has been deleted');route('home')})}
  if(a==='viewshop'){location.hash='shop='+A.shop.id;return route('shop',A.shop.id)}
  if(a==='margin'){$('#marginbox').classList.toggle('hidden');return mprev()}
  if(a==='applymargin')return busy(el,async()=>{const r=marginRows();await DB.bulk(r.map(x=>x.l.id),r.map(x=>({retail_price:x.p})));r.forEach(x=>x.l.retail_price=x.p);toast(`Updated ${r.length} prices`);render()});
  if(a==='addsku')return busy(null,async()=>{const p=A.catalog.find(x=>x.sku===val);const l=await DB.addListing({shop_id:A.shop.id,sku:p.sku,name:p.name,image:p.images[0]||null,category:p.category,trade_price:p.trade_price,retail_price:+(p.trade_price*1.5).toFixed(2),stock:0,active:true,source:'manual'});
    A.listings.unshift(l);toast('Added. Set stock in My shop');render()});
});
const r05=n=>Math.max(0.05,Math.round(n*20)/20);
function marginRows(){const m=Math.min(90,Math.max(0,+$('#m_pct').value||0))/100,sc=$('#m_scope').value;
  return A.listings.filter(l=>l.trade_price>0&&(sc==='all'||(sc==='active'&&l.active)||(sc==='new'&&l.source==='wholesale'))).map(l=>({l,p:r05(l.trade_price/(1-m))}))}
function mprev(){const r=marginRows();$('#m_prev').textContent=r.length?`${r.length} products. Example: ${r[0].l.name.slice(0,40)}… ${gbp(r[0].l.retail_price)} → ${gbp(r[0].p)}`:'No products with a trade price.'}
document.addEventListener('input',e=>{const t=e.target;
  if(t.id==='m_pct'||t.id==='m_scope')return mprev();
  if(t.id==='aq'){A.aq=t.value;clearTimeout(A._t);A._t=setTimeout(()=>{const p=t.selectionStart;render();const n=$('#aq');n.focus();n.setSelectionRange(p,p)},200);return}
  if(t.id==='lf'){A.lf=t.value;clearTimeout(A._t);A._t=setTimeout(()=>{render();const n=$('#lf');n.focus()},250);return}
  if(t.dataset.f==='retail_price'){const row=t.closest('.li'),l=A.listings.find(x=>String(x.id)===row.dataset.id);const m=pct(+t.value,l.trade_price);const g=row.querySelector('.mg');g.textContent=m+'%';g.className='mg '+(m<20?'lo':m>=35?'hi':'')}
  if(t.id==='s_logo'||t.id==='s_cover'){const f=t.files[0];if(f)$('#pv_'+t.id.slice(2)).innerHTML=`<img src="${URL.createObjectURL(f)}" alt="Upload preview">`}});
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset.f)return;const row=t.closest('.li'),l=A.listings.find(x=>String(x.id)===row.dataset.id);
  const val=t.type==='checkbox'?t.checked:t.dataset.f==='compare_at_price'&&(t.value===''||+t.value<=0)?null:t.dataset.f==='stock'?Math.max(0,parseInt(t.value)||0):Math.max(0,+(+t.value).toFixed(2));
  try{await DB.updListing(l.id,{[t.dataset.f]:val});l[t.dataset.f]=val;if(t.type==='checkbox')row.classList.toggle('off',!val);toast('Saved')}catch(err){toast(err.message)}});
/* saved checkout contact details are per user id (never global, so they can't leak between accounts in one browser) */
window.CK={k(){const u=A.user?.id;return u?'nb_contact:'+u:'nb_contact:guest'},
  get(){const k=this.k();if(A.user&&!localStorage[k]){const old=localStorage.nb_contact||localStorage['nb_contact:guest'];if(old)localStorage[k]=old;delete localStorage.nb_contact;delete localStorage['nb_contact:guest']}
    let o;try{o=JSON.parse(localStorage[k]||'{}')}catch(e){o={}}
    if(!o.phone&&A.user?.user_metadata?.phone)o.phone=A.user.user_metadata.phone;
    return o},
  set(o){delete localStorage.nb_contact;const cur=this.get()||{};const nx={...cur,...(o||{})};if(o&&o.addr!=null&&o.house==null&&String(o.addr).trim()!==String(cur.addr||'').trim()){delete nx.house;delete nx.street;delete nx.line2;delete nx.town;delete nx.addrPc;delete nx.notes;delete nx.addrAt}localStorage[this.k()]=JSON.stringify(nx)},
  clear(){delete localStorage[this.k()];delete localStorage.nb_contact;delete localStorage['nb_contact:guest']}};
/* mobile number is saved once on the account (auth user_metadata.phone) and in this user's local contact details */
window.NBPhone={
  get(){return String((window.CK&&CK.get().phone)||A.user?.user_metadata?.phone||'').trim()},
  save(p){p=String(p||'').trim();if(!/^[0-9+\s()-]{10,16}$/.test(p))return;
    if(window.CK&&CK.get().phone!==p)CK.set({phone:p});
    const u=A.user;if(!u||u.user_metadata?.phone===p)return;
    u.user_metadata={...(u.user_metadata||{}),phone:p};
    if(window.sb&&!MOCK)sb.auth.updateUser({data:{phone:p}}).catch(()=>{})}};
/* sign-out on seller.html (same Supabase session in localStorage) signs this tab out too */
addEventListener('storage',e=>{if((e.key&&/^sb-.*auth-token$/.test(e.key)&&!e.newValue)||(e.key==='nb_mock_out'&&e.newValue)){try{window.clearUserLocalState&&clearUserLocalState();localStorage.setItem('nb_uid','guest')}catch(_){}A.user=null;A.shop=null;A.profile=null;if(typeof route==='function')route(cur?.[0]||'home')}});
/* delivery location is per user (guest choice carries to the next sign-in). Never set without the user's action: no default, no IP lookup, no auto geolocation.
   The old browser-wide nb_pc/nb_me keys leaked one person's postcode to the next account, so they are dropped, not migrated. */
if(localStorage.nb_pc||localStorage.nb_me){delete localStorage.nb_pc;delete localStorage.nb_me;S.me=null;S.pc=''}
/* A signed-in customer's postcode lives on their account (auth user_metadata.loc), so it follows them across devices and only
   changes from Account settings. Guests keep theirs in this browser; it is adopted by the account they next sign in to if that account has none. */
const parseL=s=>{try{return JSON.parse(s||'null')}catch(e){return null}};
window.LOC={last:undefined,k(){return 'nb_loc:'+(A.user?.id||'guest')},
  account(){const l=A.user?.user_metadata?.loc;return l&&l.lat!=null&&l.pc?{me:{lat:+l.lat,lng:+l.lng},pc:l.pc}:null},
  get(){if(!A.user)return parseL(localStorage['nb_loc:guest']);const k=this.k(),a=this.account();
    if(a){localStorage[k]=JSON.stringify(a);return a}
    const old=parseL(localStorage[k])||parseL(localStorage['nb_loc:guest']);if(old&&old.me&&old.pc){localStorage[k]=JSON.stringify(old);delete localStorage['nb_loc:guest'];this.save(old.me,old.pc);return old}return null},
  set(me,pc){if(A.user)return this.save(me,pc);localStorage['nb_loc:guest']=JSON.stringify({me,pc})},
  async save(me,pc){const loc={pc,lat:me.lat,lng:me.lng};try{localStorage[this.k()]=JSON.stringify({me,pc})}catch(e){}A.user.user_metadata={...(A.user.user_metadata||{}),loc};try{await DB.saveLoc(loc)}catch(e){toast('We couldn’t save your postcode to your account. Please try again.')}},
  clear(){delete localStorage['nb_loc:guest'];delete localStorage[this.k()]},
  hdr(){const e=document.getElementById('pc');if(e)e.textContent=S.pc?S.pc+' · Change':'Enter postcode'},
  apply(){const u=A.user?.id||'guest';if(u===this.last)return this.hdr();const first=this.last===undefined;this.last=u;const l=this.get();
    if(l){S.me=l.me;S.pc=l.pc}else if(!first){S.me=null;S.pc=''}this.hdr();if(window.P4)P4.regroup();if(cur?.[0]==='home')render()}};
window.setMe=setMe=function(me,pc){S.me=me;S.pc=pc;LOC.set(me,pc);LOC.hdr();closeLoc();if(window.P4)P4.regroup();render();if(A.user)toast('Delivery postcode saved to your account')};
function closeLoc(){document.getElementById('locm')?.remove()}
/* signed-in customers change their postcode only from Account settings; anywhere else sends them there with the dialog open */
window.askPostcode=askPostcode=function(fromAccount){closeLoc();
  
  const acct=!!A.user,d=document.createElement('div');d.id='locm';d.innerHTML=`<style>
#locm{position:fixed;inset:0;z-index:90;display:grid;place-items:center;background:rgba(10,20,20,.5);padding:16px}#locm .lcard{display:block;background:#fff;border-radius:18px;max-width:420px;width:100%;padding:24px;box-shadow:0 24px 60px rgba(0,0,0,.25);position:relative}
#locm h3{margin:0 0 6px;font-size:20px}#locm p{margin:0 0 14px;color:#64748b;font-size:14px}#locm .lrow{display:flex;gap:8px}#locm input{flex:1;padding:12px 14px;border:1px solid #d5dbd9;border-radius:12px;font:inherit;}
#locm .lor{text-align:center;color:#94a3b8;font-size:13px;margin:14px 0}#locm .x{position:absolute;right:12px;top:10px;border:0;background:none;font-size:20px;cursor:pointer}#locm .err{color:#e11d48;font-size:13px;margin-top:8px}</style>
<div class="lcard" role="dialog" aria-label="Your delivery address"><button class="x" data-lx aria-label="Close">✕</button><h3>Your delivery address</h3><p>${acct?'Saved to your account so shops and drivers know exactly which house to deliver to.':'Enter your full delivery address so we can show nearby shops and deliver to your door.'}</p>
<button class="btn ghost full" type="button" data-lgeo>Use my current location</button>
<form data-locf class="lrow" style="margin-top:10px"><input id="loc_pc" autocomplete="postal-code" placeholder="Enter postcode (e.g. WD18 0QF)" value="${esc(S.pc||'')}"><button class="btn" type="submit">Search</button></form>
<div class="err" id="loc_err"></div>
${window.NBAddr?`<div class="lor">or update your full delivery address</div><div class="loc-addr is-req" id="loc_addr">${NBAddr.formHTML('la_',{...NBAddr.get(),pc:NBAddr.get().pc||S.pc||''})}<button type="button" class="btn full" style="margin-top:12px" data-lsaveaddr>Save delivery address</button><div class="err" id="loc_addr_err"></div></div>`:''}</div>`;document.body.appendChild(d);setTimeout(()=>d.querySelector('#loc_pc')?.focus())};
document.addEventListener('click',e=>{const sb2=e.target.closest('[data-lsaveaddr]');if(sb2&&window.NBAddr){e.preventDefault();const ap=NBAddr.readForm('la_');const why=NBAddr.problem(ap);const er=document.getElementById('loc_addr_err');if(why){if(er)er.textContent=why;return}(async()=>{sb2.disabled=true;try{if(typeof lookupPostcode==='function'&&ap.pc){const g=await lookupPostcode(ap.pc);if(g&&typeof setLoc==='function')await setLoc(g.pc||ap.pc,g.lat,g.lng);}NBAddr.save(ap);NBAddr.clearDraft('la_');window.__nbAddrOpen=false;closeLoc();toast('Delivery address saved');if(typeof render==='function')render();}catch(err){if(er)er.textContent=err?.message||'Could not verify that UK postcode';}finally{sb2.disabled=false;}})();return}
  if(e.target.id==='locm'||e.target.closest('[data-lx]')){window.__nbAddrOpen=false;closeLoc();return}
  if(e.target.closest('[data-lgeo]')){if(!navigator.geolocation){$('#loc_err').textContent='Location is not available in this browser. Please type your postcode.';return}
    navigator.geolocation.getCurrentPosition(async p=>{const me={lat:p.coords.latitude,lng:p.coords.longitude};setMe(me,await reversePc(me.lat,me.lng))},()=>{$('#loc_err').textContent='We could not get your location. Please type your postcode.'})}},true);
document.addEventListener('submit',async e=>{if(!e.target.closest('[data-locf]'))return;e.preventDefault();e.stopPropagation();const v=$('#loc_pc').value.trim();if(!v)return;
  try{const r=await lookupPostcode(v);setMe({lat:r.lat,lng:r.lng},r.pc);if(typeof route==='function')route('home')}catch(err){$('#loc_err').textContent='Sorry, we could not find that postcode.'}},true);
window.P2={A,DB,M,MOCK,Q,refresh,toast,go,async init(){if(MOCK)await seedMock();await refresh();
  /* dual role: customer login on index.html always stays on the customer site, even for shop owners */if(sb&&!MOCK)sb.auth.onAuthStateChange(async(ev)=>{if(ev==='SIGNED_IN'||ev==='SIGNED_OUT'||ev==='USER_UPDATED'){try{if(window.nbCheckUser){const s0=await DB.session();if(nbCheckUser(s0&&s0.user?s0.user.id:null)&&window.S){S.basket=[];try{localStorage.nb_basket='[]'}catch(_){}}}}catch(_){}await refresh();window.LOC&&LOC.apply();dispatchEvent(new Event('nb:auth'));if(['account','myshop','home'].includes(cur?.[0]))render()}});
  const v=Q.get('view')||(location.hash==='#account'?'account':'');if(v){if(v==='addprod'){await catalog();A.aq=Q.get('q')||'pen'}if(v==='signup')A.tab='signup';if(['signup','login','signin'].includes(v))A.authPage=true;window.P2_START=['signup','login','signin'].includes(v)?'account':v}},
  register(){go('register')}};
})();

// ShopNip upgraded login/signup helpers & styles
document.addEventListener('click',async e=>{
  const eye=e.target.closest('[data-pweye]');
  if(eye){const i=document.getElementById('f_pw');if(i){const show=i.type==='password';i.type=show?'text':'password';eye.setAttribute('aria-label',show?'Hide password':'Show password')}return}
  const rst=e.target.closest('[data-pwreset]');
  if(rst){e.preventDefault();const em=(document.getElementById('f_email')?.value||'').trim();
    if(!em){A.msg='Enter your email address above first, then tap Forgotten your password.';A.msgKind='err';render();document.getElementById('f_email')?.focus();return}
    if(typeof sb==='undefined'||!sb){A.msg='Password reset is unavailable right now.';A.msgKind='err';render();return}
    try{const {error}=await sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+'/account'});if(error)throw error;A.msg='We sent a password reset link to '+em+'. Check your inbox.';A.msgKind='ok';render()}
    catch(err){A.msg=err.message||'Could not send reset link. Please try again.';A.msgKind='err';render()}}
});
(function(){if(document.getElementById('snauthcss'))return;const s=document.createElement('style');s.id='snauthcss';s.textContent=`
.sn-auth{padding:0 0 36px}
.sn-auth-hero{width:100vw;margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw);padding:26px 16px 64px;text-align:center;color:#fff;background:radial-gradient(55% 120% at 88% 12%,rgba(255,107,74,.28) 0%,transparent 58%),linear-gradient(135deg,#094a45 0%,#0f766e 58%,#115e59 100%)}
.sn-auth-hero-in{max-width:460px;margin:0 auto}
.sn-auth-pill{display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.26);font:700 12px/1.1 inherit;color:#ecfdf5}
.sn-auth-hero p{margin:10px 0 0;font-size:14px;line-height:1.4;color:rgba(236,253,245,.92)}
.sn-auth-card{position:relative;z-index:2;max-width:440px;margin:-44px auto 0;background:#ffffff;border:1px solid #e2eaee;border-radius:20px;padding:24px 22px 22px;box-shadow:0 16px 40px rgba(15,23,42,.1)}
.sn-auth-card h2{margin:0;text-align:center;font-size:22px;font-weight:800;letter-spacing:-.02em;color:#0f172a}
.sn-auth-sub{margin:6px 0 18px;text-align:center;font-size:13.5px;color:#64748b}
.sn-auth-form{gap:12px}
.sn-auth-form .fl span{font-size:12.5px;font-weight:700;color:#334155}
.sn-auth-form input{height:46px;border:1.5px solid #dbe4ea;border-radius:12px;padding:0 14px;font-size:15px;background:#fff;transition:border-color .15s,box-shadow .15s}
.sn-auth-form input:focus{outline:none;border-color:#0f766e;box-shadow:0 0 0 3px rgba(15,118,110,.13)}
.sn-pw-wrap{position:relative;display:flex;align-items:center}
.sn-pw-wrap input{width:100%;padding-right:44px}
.sn-pw-eye{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:34px;height:34px;border:0;background:transparent;color:#64748b;display:grid;place-items:center;cursor:pointer;border-radius:8px}
.sn-pw-eye:hover{color:#0f766e;background:#f0fdfa}
.sn-auth-btn{width:100%;height:48px;border:0;border-radius:12px;font:800 15px/1 inherit;letter-spacing:-.01em;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:transform .12s,background .15s,box-shadow .15s}
.sn-auth-btn.primary{background:#0f766e;color:#fff;box-shadow:0 8px 20px rgba(15,118,110,.22)}
.sn-auth-btn.primary:hover{background:#0b5f59;transform:translateY(-1px)}
.sn-auth-btn.coral{background:#ff6b4a;color:#fff;box-shadow:0 8px 20px rgba(255,107,74,.26)}
.sn-auth-btn.coral:hover{background:#e85636;transform:translateY(-1px)}
.sn-auth-forgot{text-align:center;margin-top:4px}
.sn-link-btn{border:0;background:none;padding:2px 4px;font:600 13px/1.3 inherit;color:#0f766e;text-decoration:underline;cursor:pointer}
.sn-auth-div{height:1px;background:#eef2f5;margin:18px 0}
.sn-auth-create h3{margin:0 0 14px;text-align:center;font-size:17px;font-weight:800;color:#0f172a}
.sn-auth-perks{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px;text-align:center}
.sn-perk-ic{width:38px;height:38px;margin:0 auto 6px;border-radius:12px;background:#fff4f0;color:#ff6b4a;display:grid;place-items:center}
.sn-auth-perks b{display:block;font-size:12.5px;color:#0f172a}
.sn-auth-perks small{display:block;font-size:11px;color:#64748b;margin-top:2px}
.sn-auth-sw{margin:0;text-align:center;font-size:13.5px;color:#475569}
.sn-auth-seller{margin:16px auto 0;text-align:center;font-size:13.5px;color:#475569}
.sn-auth-seller a{color:#0f766e;font-weight:700;text-decoration:none}
.sn-auth-seller a:hover{text-decoration:underline}
.sn-auth-ninja{max-width:440px;margin:14px auto 0}
@media(max-width:480px){.sn-auth-card{margin:-40px 10px 0;padding:20px 16px}}
`;document.head.appendChild(s)})();
