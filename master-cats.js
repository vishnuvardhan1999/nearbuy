/* ShopNip Master Categories. Controlled by ShopNip, not free-text by shops.
   Custom shop shelves are shop-only and never used as global search categories. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root){
    root.MasterCats=api;
    root.MASTER_CATS=api.TREE;
  }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const TREE=[
    {slug:'groceries-snacks',name:'Groceries & Snacks',age_restricted:false,subs:[
      ['crisps-savoury','Crisps & Savoury'],['chocolate-sweets','Chocolate & Sweets'],['biscuits-cakes','Biscuits & Cakes'],
      ['bread-bakery','Bread & Bakery'],['tinned-dry','Tinned & Dry Goods'],['breakfast-cereals','Breakfast & Cereals']]},
    {slug:'drinks-chilled',name:'Drinks & Chilled',age_restricted:false,subs:[
      ['soft-drinks','Soft Drinks'],['water-juices','Water & Juices'],['energy-drinks','Energy Drinks'],
      ['milk-dairy','Milk & Dairy'],['ready-meals','Ready Meals & Sandwiches'],['ice-cream-frozen','Ice Cream & Frozen']]},
    {slug:'alcohol',name:'Alcohol (18+)',age_restricted:true,subs:[
      ['beer-cider','Beer & Cider'],['wine','Wine'],['spirits','Spirits'],['ready-to-drink','Ready-to-Drink']]},
    {slug:'tobacco-vapes',name:'Tobacco & Vapes (18+)',age_restricted:true,subs:[
      ['vapes-eliquids','Vapes & E-Liquids'],['cigarettes-rolling','Cigarettes & Rolling'],['tobacco-accessories','Accessories']]},
    {slug:'stationery-office',name:'Stationery & Office',age_restricted:false,subs:[
      ['pens-writing','Pens & Writing'],['notebooks-paper','Notebooks & Paper'],['envelopes-mailing','Envelopes & Mailing'],
      ['packaging-boxes','Packaging & Boxes'],['school-supplies','School Supplies'],['printer-ink-tech','Printer Ink & Tech']]},
    {slug:'cards-gifts-party',name:'Cards, Gifts & Party',age_restricted:false,subs:[
      ['greeting-cards','Greeting Cards'],['gift-bags-wrap','Gift Bags & Wrap'],['balloons-party','Balloons & Party'],['candles-seasonal','Candles & Seasonal']]},
    {slug:'household-cleaning',name:'Household & Cleaning',age_restricted:false,subs:[
      ['cleaning-supplies','Cleaning Supplies'],['laundry','Laundry'],['kitchen-disposables','Kitchen & Disposables'],
      ['bin-bags-foil','Bin Bags & Foil'],['air-fresheners','Air Fresheners']]},
    {slug:'health-beauty',name:'Health & Beauty',age_restricted:false,subs:[
      ['toiletries','Toiletries'],['first-aid-medicine','First Aid & Medicine'],['personal-care','Personal Care'],['feminine-care','Feminine Care']]},
    {slug:'hardware-diy',name:'Hardware & DIY',age_restricted:false,subs:[
      ['batteries-bulbs','Batteries & Bulbs'],['tape-adhesives','Tape & Adhesives'],['tools-fixings','Tools & Fixings'],['car-bike','Car & Bike']]},
    {slug:'pet-baby',name:'Pet & Baby',age_restricted:false,subs:[
      ['dog-cat-food','Dog & Cat Food'],['pet-accessories','Pet Accessories'],['nappies-wipes','Nappies & Wipes'],['baby-food','Baby Food']]},
    {slug:'other',name:'Other Essentials',age_restricted:false,subs:[
      ['news-magazines','News & Magazines'],['topups-accessories','Top-Ups & Accessories'],['miscellaneous','Miscellaneous']]}
  ];
  const BY_SLUG=Object.fromEntries(TREE.map(c=>[c.slug,c]));
  const NAME_TO_SLUG=Object.fromEntries(TREE.map(c=>[c.name.toLowerCase(),c.slug]));
  TREE.forEach(c=>{NAME_TO_SLUG[c.slug]=c.slug;NAME_TO_SLUG[c.name.replace(/\s*\(18\+\)\s*/,'').toLowerCase()]=c.slug});

  const RULES=[
    ['alcohol',/\b(beer|cider|lager|ale|stout|wine|prosecco|champagne|vodka|whisky|whiskey|gin|rum|brandy|spirit|alcohol|alcopop|rtd)\b/],
    ['tobacco-vapes',/\b(vape|e-?liquid|e-?cig|nicotine|cigarette|tobacco|rolling paper|rizla|cigar)\b/],
    ['drinks-chilled',/\b(soft drink|cola|lemonade|juice|water|energy drink|milk|dairy|sandwich|ready meal|ice cream|frozen|chilled)\b/],
    ['groceries-snacks',/\b(crisp|snack|chocolate|sweet|biscuit|cake|bread|bakery|tinned|cereal|breakfast|confection)\b/],
    ['stationery-office',/\b(pen|pencil|stationery|notebook|notepad|envelope|mailing|packaging|bubble wrap|school|printer|ink|paper|file|folder|diary)\b/],
    ['cards-gifts-party',/\b(card|gift|wrap|ribbon|balloon|party|candle|banner|bunting)\b/],
    ['household-cleaning',/\b(clean|laundry|detergent|kitchen|disposable|bin bag|foil|air fresh|household|napkin|cup|plate)\b/],
    ['health-beauty',/\b(toiletr|shampoo|soap|first aid|medicine|plaster|beauty|feminine|sanitary|toothpaste|deodorant)\b/],
    ['hardware-diy',/\b(batter|bulb|tape|adhesive|glue|tool|screw|nail|car |bike|diy|hardware)\b/],
    ['pet-baby',/\b(dog|cat food|pet|napp(?:y|ies)|wipe|baby)\b/],
    ['other',/\b(magazine|newspaper|top-?up|lottery)\b/]
  ];
  const SUB_RULES=[
    ['crisps-savoury',/\b(crisp|snack|nut|popcorn)\b/],['chocolate-sweets',/\b(chocolate|sweet|confection)\b/],
    ['biscuits-cakes',/\b(biscuit|cake)\b/],['bread-bakery',/\b(bread|bakery|roll)\b/],
    ['tinned-dry',/\b(tin|tinned|pasta|rice|jar)\b/],['breakfast-cereals',/\b(cereal|breakfast|porridge)\b/],
    ['soft-drinks',/\b(soft drink|cola|lemonade|fanta|sprite)\b/],['water-juices',/\b(water|juice)\b/],
    ['energy-drinks',/\b(energy)\b/],['milk-dairy',/\b(milk|dairy|yoghurt|yogurt|cheese|egg)\b/],
    ['ready-meals',/\b(sandwich|ready meal)\b/],['ice-cream-frozen',/\b(ice cream|frozen)\b/],
    ['beer-cider',/\b(beer|cider|lager|ale|stout)\b/],['wine',/\b(wine|prosecco|champagne)\b/],
    ['spirits',/\b(vodka|whisky|whiskey|gin|rum|brandy|spirit)\b/],['ready-to-drink',/\b(alcopop|rtd|ready.to.drink)\b/],
    ['vapes-eliquids',/\b(vape|e-?liquid|e-?cig|nicotine)\b/],['cigarettes-rolling',/\b(cigarette|tobacco|rolling|rizla|cigar)\b/],
    ['pens-writing',/\b(pen|pencil|marker|highlighter)\b/],['notebooks-paper',/\b(notebook|notepad|paper|exercise book|pad)\b/],
    ['envelopes-mailing',/\b(envelope|mailing)\b/],['packaging-boxes',/\b(packaging|box|bubble|mailing bag)\b/],
    ['school-supplies',/\b(school|ruler|geometry|crayon|colouring)\b/],['printer-ink-tech',/\b(printer|ink|toner)\b/],
    ['greeting-cards',/\b(greeting card|card)\b/],['gift-bags-wrap',/\b(gift|wrap|ribbon)\b/],
    ['balloons-party',/\b(balloon|party|banner)\b/],['candles-seasonal',/\b(candle|seasonal)\b/],
    ['cleaning-supplies',/\b(clean|bleach|wipe)\b/],['laundry',/\b(laundry|detergent)\b/],
    ['kitchen-disposables',/\b(kitchen|disposable|cup|plate|napkin)\b/],['bin-bags-foil',/\b(bin bag|foil)\b/],
    ['air-fresheners',/\b(air fresh)\b/],['toiletries',/\b(toiletr|shampoo|soap|toothpaste)\b/],
    ['first-aid-medicine',/\b(first aid|medicine|plaster|paracetamol)\b/],['personal-care',/\b(beauty|deodorant|razor)\b/],
    ['feminine-care',/\b(feminine|sanitary|tampon)\b/],['batteries-bulbs',/\b(batter|bulb)\b/],
    ['tape-adhesives',/\b(tape|adhesive|glue)\b/],['tools-fixings',/\b(tool|screw|nail|fixing)\b/],
    ['car-bike',/\b(car |bike|motor)\b/],['dog-cat-food',/\b(dog|cat food|pet food)\b/],
    ['pet-accessories',/\b(pet)\b/],['nappies-wipes',/\b(napp(?:y|ies)|wipe)\b/],['baby-food',/\b(baby food|baby)\b/],
    ['news-magazines',/\b(magazine|newspaper|news)\b/],['topups-accessories',/\b(top-?up)\b/]
  ];

  function hay(p){
    return (' '+(p&&p.name||'')+' '+(p&&p.category||'')+' '+(p&&p.brand||'')+' '+(p&&p.subcategory_slug||'')+' ').toLowerCase();
  }
  function catBySlug(slug){return BY_SLUG[slug]||BY_SLUG.other}
  function catName(slug){return catBySlug(slug).name}
  function subName(catSlug,subSlug){
    const c=catBySlug(catSlug);const hit=(c.subs||[]).find(s=>s[0]===subSlug);return hit?hit[1]:'';
  }
  function slugFromName(name){
    const k=String(name||'').toLowerCase().replace(/\s+/g,' ').trim();
    return NAME_TO_SLUG[k]||NAME_TO_SLUG[k.replace(/\s*\(18\+\)\s*/,'')]||'';
  }
  function guessCat(text){
    const t=' '+String(text||'').toLowerCase()+' ';
    if(/\b(wine gum|non[- ]?alcoholic|alcohol[- ]free|ginger beer|root beer)\b/.test(t)===false){
      if(RULES[0][1].test(t))return 'alcohol';
    }
    for(let i=1;i<RULES.length;i++)if(RULES[i][1].test(t))return RULES[i][0];
    return 'other';
  }
  function guessSub(catSlug,text){
    const t=' '+String(text||'').toLowerCase()+' ';
    const allowed=new Set((catBySlug(catSlug).subs||[]).map(s=>s[0]));
    for(const [slug,re] of SUB_RULES)if(allowed.has(slug)&&re.test(t))return slug;
    return (catBySlug(catSlug).subs[0]||['miscellaneous'])[0];
  }
  function resolve(p){
    if(!p)return {cat:'other',sub:'miscellaneous'};
    let cat=p.master_category_slug||slugFromName(p.category)||'';
    if(!BY_SLUG[cat])cat=guessCat(hay(p));
    let sub=p.subcategory_slug||'';
    const allowed=new Set((catBySlug(cat).subs||[]).map(s=>s[0]));
    if(!allowed.has(sub))sub=guessSub(cat,hay(p));
    return {cat,sub};
  }
  function displayName(p){return catName(resolve(p).cat)}
  function isAgeRestrictedCat(slug){return !!(BY_SLUG[slug]&&BY_SLUG[slug].age_restricted)}
  function listingRestricted(p){
    if(!p)return false;
    if(p.age_restricted)return true;
    const cat=p.master_category_slug||resolve(p).cat;
    return isAgeRestrictedCat(cat);
  }
  function optionsHTML(selected){
    return TREE.map(c=>'<option value="'+c.slug+'"'+(c.slug===selected?' selected':'')+'>'+c.name+'</option>').join('');
  }
  function subOptionsHTML(catSlug,selected){
    return (catBySlug(catSlug).subs||[]).map(([slug,name])=>'<option value="'+slug+'"'+(slug===selected?' selected':'')+'>'+name+'</option>').join('');
  }
  function applyToListing(l){
    if(!l)return l;
    const r=resolve(l);
    l.master_category_slug=l.master_category_slug||r.cat;
    l.subcategory_slug=l.subcategory_slug||r.sub;
    l._rawCategory=l._rawCategory||l.category;
    l.category=catName(r.cat);
    if(isAgeRestrictedCat(r.cat)){l.age_restricted=true;if(!l.age_kind)l.age_kind=r.cat==='alcohol'?'alcohol':(r.sub==='vapes-eliquids'?'vape':'tobacco')}
    return l;
  }
  function shopCanList(shop,catSlug){
    if(!isAgeRestrictedCat(catSlug))return {ok:true};
    if(!shop)return {ok:false,reason:'Shop not loaded'};
    const declared=!!(shop.licence_declaration_accepted||shop.licence_declaration_accepted_at||shop.alcohol_licence_confirmed_at);
    if(catSlug==='alcohol'){
      const on=shop.alcohol_enabled===true||!!shop.alcohol_licence_confirmed_at;
      if(!on||!declared)return {ok:false,reason:'Enable Alcohol in Settings and accept the licence declaration before listing alcohol.'};
    }
    if(catSlug==='tobacco-vapes'){
      const on=shop.tobacco_vapes_enabled===true;
      if(!on||!declared)return {ok:false,reason:'Enable Tobacco & Vapes in Settings and accept the licence declaration before listing these products.'};
    }
    return {ok:true};
  }

  return {TREE,BY_SLUG,catBySlug,catName,subName,slugFromName,guessCat,guessSub,resolve,displayName,
    isAgeRestrictedCat,listingRestricted,optionsHTML,subOptionsHTML,applyToListing,shopCanList};
});
