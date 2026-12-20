// ShopNip · saved UK delivery address (house/flat, street, line 2, town, postcode, delivery notes)
// Stored per user: localStorage nb_addr:<user id> + the existing per-user CK contact record + auth user_metadata.addr (signed in).
(function(){
  const PC=/^(GIR ?0AA|[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})$/i;
  const clean=s=>String(s==null?'':s).replace(/\s+/g,' ').trim();
  const E=s=>window.esc?esc(s):String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const user=()=>window.P2&&P2.A&&P2.A.user||null;
  function normPc(pc){const s=clean(pc).toUpperCase().replace(/\s+/g,'');return s.length>=5?s.slice(0,-3)+' '+s.slice(-3):s}
  const validPc=pc=>PC.test(clean(pc));
  function parts(o){o=o||{};return {house:clean(o.house),street:clean(o.street),line2:clean(o.line2),town:clean(o.town),pc:o.pc?normPc(o.pc):'',notes:clean(o.notes).slice(0,200)}}
  const has=a=>!!(a&&(a.house||a.street||a.town));
  // formatted street address WITHOUT postcode (orders keep the postcode in delivery_postcode)
  const line=a=>{a=parts(a);return [a.house,a.street,a.line2,a.town].filter(Boolean).join(', ')};
  const full=a=>{a=parts(a);return [line(a),a.pc].filter(Boolean).join(', ')};
  function key(){const u=user();return u?'nb_addr:'+u:'nb_addr:guest'}
  function readLocal(){try{const k=key();if(user()&&!localStorage[k]&&localStorage['nb_addr:guest']){localStorage[k]=localStorage['nb_addr:guest'];delete localStorage['nb_addr:guest']}return JSON.parse(localStorage[k]||'null')}catch(e){return null}}
  function get(){
    const ck=window.CK?CK.get()||{}:{};
    const meta=user()&&user().user_metadata&&user().user_metadata.addr;
    const loc=readLocal();
    const src=[meta,loc,ck].filter(has).sort((a,b)=>(+b.addrAt||0)-(+a.addrAt||0))[0]||null;
    const legacy=clean(ck.addr);
    // a single-line address saved later (e.g. by the chat order assistant) replaces the structured one
    if(src&&legacy&&legacy!==line(src)&&!ck.addrAt&&src===ck)return {house:'',street:legacy,line2:'',town:'',pc:'',notes:clean(ck.notes)};
    if(src&&legacy&&legacy!==line(src)&&src!==ck&&!src.addrAt)return {house:'',street:legacy,line2:'',town:'',pc:'',notes:''};
    if(src)return parts(src);
    if(legacy)return {house:'',street:legacy,line2:'',town:'',pc:'',notes:''};
    return parts({});
  }
  function save(a,extra){
    const p=parts(a),at=Date.now(),packed={...p,line:line(p),addrAt:at};
    try{localStorage[key()]=JSON.stringify(packed)}catch(e){}
    if(window.CK){const cur=CK.get()||{};CK.set({...cur,...(extra||{}),addr:packed.line||'',house:p.house,street:p.street,line2:p.line2,town:p.town,addrPc:p.pc,notes:p.notes,addrAt:at})}
    const u=user();
    if(u&&window.sb&&!(window.P2&&P2.MOCK)){u.user_metadata={...(u.user_metadata||{}),addr:packed};sb.auth.updateUser({data:{addr:packed}}).catch(()=>{})}
    return packed;
  }
  function summary(){const a=get();return has(a)?full(a):''}
  function fld(id,label,attrs,val,cls){return '<label class="fl '+(cls||'')+'"><span>'+label+'</span><input id="'+id+'" '+attrs+' value="'+E(val||'')+'"></label>'}
  // p = id prefix ('c_' checkout, 'cd_' account, 'la_' location modal). pcId lets checkout keep its existing c_pc postcode logic.
  function formHTML(p,a,o){a=parts(a);o=o||{};const r=o.required?'required ':'';const pcId=o.pcId||p+'pc';
    return '<div class="addr-grid" data-addrp="'+p+'">'+
      fld(p+'house','House / flat number &amp; building name',r+'autocomplete="address-line1" maxlength="80" placeholder="e.g. 14 or Flat 2B, Oak House"',a.house,'span2')+
      fld(p+'street','Street / address line 1',r+'autocomplete="address-line2" maxlength="100" placeholder="e.g. High Street"',a.street,'span2')+
      fld(p+'line2','Address line 2 <small>(optional)</small>','autocomplete="address-line3" maxlength="100" placeholder="e.g. Estate / business park"',a.line2,'span2')+
      fld(p+'town','Town / city',r+'autocomplete="address-level2" maxlength="60" placeholder="e.g. Watford"',a.town)+
      fld(pcId,'Delivery postcode',r+'autocomplete="postal-code" maxlength="8" placeholder="e.g. WD18 0QF" style="text-transform:uppercase"',a.pc)+
      '<label class="fl span2"><span>Delivery notes / instructions <small>(optional)</small></span><textarea id="'+p+'notes" rows="2" maxlength="200" placeholder="e.g. Leave at porch / ring bell">'+E(a.notes)+'</textarea></label>'+
    '</div>'}
  function readForm(p,o){o=o||{};const g=id=>{const el=document.getElementById(id);return el?el.value:''};
    return parts({house:g(p+'house'),street:g(p+'street'),line2:g(p+'line2'),town:g(p+'town'),pc:g(o.pcId||p+'pc'),notes:g(p+'notes')})}
  function problem(a){a=parts(a);
    if(!a.house)return 'Enter your house or flat number (and building name if you have one).';
    if(!a.street)return 'Enter your street / address line 1.';
    if(!a.town)return 'Enter your town or city.';
    if(!a.pc)return 'Enter your delivery postcode.';
    if(!validPc(a.pc))return 'Enter a full UK postcode, for example WD18 0QF.';
    return ''}
  // keep what the customer typed when checkout re-renders (e.g. after the postcode lookup)
  const draft={};
  document.addEventListener('input',e=>{const t=e.target;if(!t||!t.id)return;const m=/^(c_|cd_|la_)(house|street|line2|town|pc|notes)$/.exec(t.id);if(m)draft[t.id]=t.value},true);
  function withDraft(p,a,o){a=parts(a);o=o||{};const pcId=o.pcId||p+'pc';
    [['house',p+'house'],['street',p+'street'],['line2',p+'line2'],['town',p+'town'],['notes',p+'notes'],['pc',pcId]].forEach(([k,id])=>{if(draft[id]!=null)a[k]=draft[id]});
    return a}
  function clearDraft(p){Object.keys(draft).forEach(k=>{if(k.indexOf(p)===0)delete draft[k]})}
  window.NBAddr={get,save,line,full,summary,normPc,validPc,formHTML,readForm,problem,withDraft,clearDraft,has,parts};
})();
