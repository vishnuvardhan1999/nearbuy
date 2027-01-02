/* ShopNip site footer: Shop, For shops, Help & Legal. */
(function(){
var esc=function(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')};
function col(t,links){return '<div class="sf-col"><h2>'+t+'</h2><ul>'+links.map(function(l){
  var go=window.NB_SPA&&/^\/(?!seller)/.test(l[1])&&l[1].indexOf('#')<0?' data-go="'+l[1]+'"':'';
  return '<li><a href="'+l[1]+'"'+go+(l[2]?' '+l[2]:'')+'>'+esc(l[0])+'</a></li>';
}).join('')+'</ul></div>'}
function html(opts){
  var sell=window.SELLER_URL?SELLER_URL('login'):'/seller.html#login';
  var reg=window.SELLER_URL?SELLER_URL('register'):'/seller.html#register';
  var badges=(!opts||!opts.seller)&&window.NBBadges?NBBadges.html({where:'footer'}):'';
  return '<footer class="sf" role="contentinfo"><div class="sf-in">'+
   col('Shop',[['All products','/products'],['Local shops','/#shops'],['Categories','/products']])+
   col('For shops',[['Seller login',sell],['Register your shop',reg]])+
   col('Help & Legal',[['Contact','mailto:sales@sumanbros.com'],['Privacy','/privacy'],['Terms','/terms'],['Refunds','/faq']])+
   '</div>'+badges+'<div class="sf-bar"><span>© '+new Date().getFullYear()+' ShopNip · Operated by Suman Bros (Wholesale) Limited, Watford, UK</span><span class="sf-pay">Payments secured by Stripe</span></div></footer>'}
var css=document.createElement('style');css.textContent=
'.sf{background:#fff;color:#374151;margin-top:32px;border-top:1px solid #e5e7eb;font:inherit;font-size:14px}'+
'.sf a{color:#374151;text-decoration:none}.sf a:hover{color:#0f766e;text-decoration:underline}'+
'.sf-in{max-width:1200px;margin:0 auto;padding:28px 16px 16px;display:grid;gap:24px;grid-template-columns:repeat(3,minmax(0,1fr))}'+
'.sf-col h2{margin:0 0 10px;font-size:13px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#111827}'+
'.sf-col ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}'+
'.sf-bar{border-top:1px solid #e5e7eb;max-width:1200px;margin:0 auto;padding:14px 88px 88px 16px;display:flex;flex-wrap:wrap;gap:8px 20px;justify-content:space-between;color:#6b7280;font-size:13px}'+
'@media(max-width:760px){.sf-in{grid-template-columns:1fr;gap:20px;padding:24px 16px 8px}.sf-bar{flex-direction:column;padding-bottom:90px}}';
document.head.appendChild(css);
window.NBFooter=html;
if(typeof window.foot==='function'||'foot' in window){try{foot=function(){return html()}}catch(e){window.foot=function(){return html()}}}
})();
