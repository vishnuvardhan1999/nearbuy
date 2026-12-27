/* ShopNip Master Categories. Controlled by ShopNip, not free-text by shops.
   The live tree is the `categories` table (edited in Admin → Categories); this file is the
   built-in copy used before it loads and the keyword rules that suggest a category.
   Custom shop shelves are shop-only and never used as global search categories. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root){
    root.MasterCats=api;
    root.MASTER_CATS=api.TREE;
  }
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  /* kind drives licensing and Challenge 25: alcohol | tobacco | vape | other. art = fallback tile image. */
  const BASE=[
    {slug:'fruit-veg',name:'Fruit & Veg',art:'groceries-snacks',subs:[
      ['fresh-fruit','Fresh Fruit'],['fresh-veg','Fresh Vegetables'],['salad-herbs','Salad & Herbs'],['potatoes-onions','Potatoes, Onions & Garlic']]},
    {slug:'milk-dairy-eggs',name:'Milk, Dairy & Eggs',art:'drinks-chilled',subs:[
      ['milk','Milk'],['plant-based-dairy','Plant Milk & Dairy-Free'],['cheese','Cheese'],['yoghurts-desserts','Yoghurts & Desserts'],
      ['cream-butter','Butter, Spreads & Cream'],['eggs','Eggs']]},
    {slug:'meat-fish',name:'Meat, Fish & Deli',art:'groceries-snacks',subs:[
      ['fresh-meat-poultry','Fresh Meat & Poultry'],['bacon-sausages','Bacon & Sausages'],['cooked-meats','Cooked Meats & Deli'],
      ['fish-seafood','Fish & Seafood'],['meat-free','Meat-Free & Vegan']]},
    {slug:'food-to-go',name:'Food to Go & Ready Meals',art:'drinks-chilled',subs:[
      ['sandwiches-wraps','Sandwiches & Wraps'],['ready-meals','Ready Meals'],['pies-pastries','Pies, Pasties & Sausage Rolls'],
      ['salads-snack-pots','Salads, Dips & Snack Pots'],['hot-food','Hot Food']]},
    {slug:'bakery',name:'Bread & Bakery',art:'groceries-snacks',subs:[
      ['bread','Bread'],['rolls-wraps','Rolls, Bagels & Wraps'],['croissants-pastries','Croissants, Crumpets & Pastries']]},
    {slug:'frozen',name:'Frozen',art:'drinks-chilled',subs:[
      ['ice-cream','Ice Cream & Lollies'],['frozen-meals-pizza','Frozen Pizza & Ready Meals'],['frozen-meat-fish','Frozen Meat & Fish'],
      ['frozen-veg-chips','Frozen Veg & Chips'],['frozen-desserts','Frozen Desserts'],['ice','Ice']]},
    {slug:'food-cupboard',name:'Food Cupboard',art:'groceries-snacks',subs:[
      ['breakfast-cereals','Cereals & Breakfast'],['tea-coffee','Tea, Coffee & Hot Drinks'],['tinned-food','Tins & Cans'],
      ['pasta-rice-noodles','Pasta, Rice & Noodles'],['soups','Soups'],['cooking-sauces','Cooking Sauces, Gravy & Stock'],
      ['condiments','Table Sauces & Condiments'],['herbs-spices','Herbs, Spices & Seasoning'],['baking-ingredients','Baking, Flour, Sugar & Oil'],
      ['spreads','Jams, Honey & Spreads'],['world-foods','World Foods'],['free-from','Free From']]},
    {slug:'crisps-snacks',name:'Crisps, Snacks & Nuts',art:'groceries-snacks',subs:[
      ['crisps','Crisps'],['nuts-seeds','Nuts & Seeds'],['popcorn-pretzels','Popcorn & Pretzels'],['meat-snacks','Meat Snacks'],
      ['crackers','Crackers & Rice Cakes']]},
    {slug:'chocolate-sweets',name:'Chocolate & Sweets',art:'groceries-snacks',subs:[
      ['chocolate-bars','Chocolate Bars'],['sharing-chocolate','Sharing Bags & Blocks'],['sweets','Sweets'],['mints-gum','Mints & Chewing Gum'],
      ['boxed-chocolates','Boxed Chocolates & Gifts'],['seasonal-confectionery','Easter & Christmas Treats']]},
    {slug:'biscuits-cakes',name:'Biscuits & Cakes',art:'groceries-snacks',subs:[
      ['biscuits','Biscuits'],['snack-cakes','Cakes & Snack Cakes'],['cereal-bars','Cereal & Protein Bars']]},
    {slug:'soft-drinks',name:'Soft Drinks',art:'drinks-chilled',subs:[
      ['fizzy-drinks','Fizzy Drinks'],['water','Water'],['juices-smoothies','Juices & Smoothies'],['energy-drinks','Energy Drinks'],
      ['sports-drinks','Sports & Protein Drinks'],['squash','Squash & Cordials'],['mixers','Mixers & Tonic'],['milk-drinks','Milkshakes & Iced Coffee']]},
    {slug:'beer-cider',name:'Beer & Cider (18+)',age_restricted:true,kind:'alcohol',art:'alcohol',subs:[
      ['lager','Lager'],['ale-stout','Ales, Bitters & Stouts'],['craft-beer','Craft & World Beer'],['cider','Cider'],['low-no-alcohol','Low & No Alcohol']]},
    {slug:'wine',name:'Wine (18+)',age_restricted:true,kind:'alcohol',art:'alcohol',subs:[
      ['red-wine','Red Wine'],['white-wine','White Wine'],['rose-wine','Rosé Wine'],['sparkling-wine','Champagne & Sparkling'],
      ['fortified-wine','Port, Sherry & Fortified']]},
    {slug:'spirits',name:'Spirits & Liqueurs (18+)',age_restricted:true,kind:'alcohol',art:'alcohol',subs:[
      ['vodka','Vodka'],['gin','Gin'],['whisky','Whisky & Bourbon'],['rum','Rum'],['brandy-cognac','Brandy & Cognac'],
      ['tequila-other','Tequila & Other Spirits'],['liqueurs','Liqueurs & Aperitifs'],['ready-to-drink','Pre-Mixed Cans & RTDs']]},
    {slug:'tobacco-vapes',name:'Tobacco & Vapes (18+)',age_restricted:true,kind:'tobacco',art:'tobacco-vapes',subs:[
      ['cigarettes','Cigarettes'],['rolling-tobacco','Rolling Tobacco'],['papers-filters','Papers & Filters'],['cigars','Cigars'],
      ['vape-kits','Vape Kits & Pods',{kind:'vape'}],['e-liquids','E-Liquids',{kind:'vape'}],['nicotine-pouches','Nicotine Pouches',{kind:'other'}],
      ['lighters-matches','Lighters & Smoking Accessories',{kind:'other'}]]},
    {slug:'household-cleaning',name:'Household & Cleaning',art:'household-cleaning',subs:[
      ['cleaning-supplies','Cleaning Sprays & Bleach'],['washing-up','Washing Up & Dishwasher'],['laundry','Laundry'],
      ['toilet-kitchen-roll','Toilet Roll, Tissues & Kitchen Roll'],['bin-bags','Bin Bags & Carrier Bags'],['foil-cling','Foil, Cling Film & Food Bags'],
      ['food-storage','Food Containers & Foil Trays'],['disposables','Disposable Cups, Plates & Cutlery'],['air-fresheners','Air Fresheners'],
      ['kitchenware','Kitchenware & Utensils']]},
    {slug:'health-beauty',name:'Health & Beauty',art:'health-beauty',subs:[
      ['medicines','Medicines & Pain Relief'],['first-aid','Plasters & First Aid'],['vitamins','Vitamins & Supplements'],['oral-care','Dental Care'],
      ['bath-shower','Bath, Shower & Soap'],['hair-care','Hair Care'],['deodorants','Deodorants'],['shaving','Shaving & Hair Removal'],
      ['skincare','Skin Care & Sun Care'],['feminine-care','Feminine Care'],['sexual-health','Condoms & Sexual Health'],['makeup','Make-Up & Nails']]},
    {slug:'baby-toddler',name:'Baby & Toddler',art:'pet-baby',subs:[
      ['nappies-wipes','Nappies & Wipes'],['baby-food','Baby Food & Milk'],['baby-toiletries','Baby Toiletries & Accessories']]},
    {slug:'pet-supplies',name:'Pet Supplies',art:'pet-baby',subs:[
      ['dog-food','Dog Food & Treats'],['cat-food','Cat Food & Treats'],['cat-litter','Cat Litter'],['other-pets','Small Animal, Bird & Fish'],
      ['pet-accessories','Pet Accessories']]},
    {slug:'stationery-office',name:'Stationery & Office',art:'stationery-office',subs:[
      ['pens','Pens'],['pencils','Pencils, Sharpeners & Erasers'],['colouring','Colouring Pencils, Crayons & Felt Tips'],
      ['markers-highlighters','Markers & Highlighters'],['notebooks','Notebooks & Exercise Books'],['notepads','Notepads & Sticky Notes'],
      ['paper-card','Copier Paper & Card'],['files-folders','Files, Folders & Filing'],['envelopes','Envelopes'],['labels-tags','Labels & Tags'],
      ['tapes-glue','Tape, Glue & Adhesives'],['desk-essentials','Desk Essentials'],['maths-geometry','Maths & Geometry'],
      ['pencil-cases','Pencil Cases & School Bags'],['ink-refills','Printer Ink & Refills'],['diaries-calendars','Diaries & Calendars']]},
    {slug:'packaging-post',name:'Packaging & Post',art:'stationery-office',subs:[
      ['parcel-tape','Parcel & Packing Tape'],['mailing-bags','Mailing Bags'],['padded-envelopes','Padded & Bubble Envelopes'],
      ['boxes','Cardboard Boxes'],['bubble-wrap','Bubble Wrap & Void Fill'],['postal-tubes','Postal Tubes'],['grip-seal','Grip Seal Bags'],
      ['string-twine','String & Twine']]},
    {slug:'arts-crafts',name:'Arts & Crafts',art:'stationery-office',subs:[
      ['paints','Paints'],['paint-brushes','Paint Brushes'],['sketch-pads','Sketch Pads & Art Paper'],['craft-essentials','Craft Essentials'],
      ['activity-books','Activity & Colouring Books']]},
    {slug:'cards-gifts-party',name:'Cards, Gifts & Party',art:'cards-gifts-party',subs:[
      ['greeting-cards','Greeting Cards'],['gift-bags','Gift Bags'],['gift-wrap','Gift Wrap, Bows & Ribbons'],['latex-balloons','Balloons'],
      ['number-balloons','Number & Age Balloons'],['balloon-accessories','Balloon Pumps, Helium & Accessories'],['party-tableware','Party Tableware'],
      ['party-decorations','Banners, Bunting & Decorations'],['badges','Badges'],['party-poppers','Party Poppers, Blowers & Crackers'],
      ['candles','Candles'],['seasonal','Christmas & Seasonal'],['toys-games','Toys & Games']]},
    {slug:'hardware-diy',name:'Hardware & Electrical',art:'hardware-diy',subs:[
      ['batteries','Batteries'],['light-bulbs','Light Bulbs & Torches'],['phone-accessories','Phone Chargers & Cables'],
      ['plugs-extensions','Plugs, Adaptors & Extensions'],['tools-fixings','Tools, Tape & Fixings'],['car-bike','Car & Bike'],
      ['umbrellas-travel','Umbrellas & Travel']]},
    {slug:'takeaway-hot-food',name:'Takeaway & Hot Food',art:'drinks-chilled',subs:[
      ['starters-sides','Starters & Sides'],['mains-curries','Mains & Curries'],['pizza','Pizza'],['burgers-kebabs','Burgers & Kebabs'],
      ['fried-chicken','Fried Chicken'],['fish-chips','Fish & Chips'],['pasta-noodles','Pasta & Noodles'],['wraps-sandwiches','Wraps & Sandwiches'],
      ['meal-deals','Meal Deals & Combos'],['desserts-waffles','Desserts & Waffles'],['barista-coffee','Barista Coffee & Hot Drinks'],
      ['milkshakes-smoothies','Milkshakes & Smoothies'],['dips-sauces','Dips & Sauces']]},
    {slug:'world-halal',name:'World & Halal Foods',art:'groceries-snacks',subs:[
      ['south-asian','South Asian'],['halal-meat','Halal Meat & Poultry'],['polish-eastern','Polish & Eastern European'],
      ['african-caribbean','African & Caribbean'],['oriental-asian','Oriental & East Asian'],['mediterranean-middle-east','Mediterranean & Middle Eastern']]},
    {slug:'flowers-plants',name:'Flowers & Plants',art:'cards-gifts-party',subs:[
      ['bouquets','Bouquets'],['plants','Plants'],['flower-gift-bundles','Gift & Flower Bundles']]},
    {slug:'other',name:'Other Essentials',art:'other',subs:[
      ['news-magazines','Newspapers & Magazines'],['topups','Mobile Top-Ups & Gift Cards'],['miscellaneous','Miscellaneous']]}
  ];
  /* Old slugs, kept so saved banner links, demo data and old rows still resolve. */
  const ALIASES={
    'groceries-snacks':'food-cupboard','drinks-chilled':'soft-drinks','alcohol':'beer-cider','pet-baby':'pet-supplies',
    'crisps-savoury':'crisps','chocolate-sweets':'chocolate-bars','biscuits-cakes':'biscuits','bread-bakery':'bread','tinned-dry':'tinned-food',
    'soft-drinks':'fizzy-drinks','water-juices':'juices-smoothies','milk-dairy':'milk','ice-cream-frozen':'ice-cream',
    'beer-cider':'lager','wine':'red-wine','spirits':'vodka','vapes-eliquids':'vape-kits','cigarettes-rolling':'cigarettes',
    'tobacco-accessories':'lighters-matches','pens-writing':'pens','notebooks-paper':'notebooks','envelopes-mailing':'envelopes',
    'packaging-boxes':'boxes','school-supplies':'maths-geometry','printer-ink-tech':'ink-refills','gift-bags-wrap':'gift-bags',
    'balloons-party':'latex-balloons','candles-seasonal':'candles','kitchen-disposables':'disposables','bin-bags-foil':'bin-bags',
    'toiletries':'bath-shower','first-aid-medicine':'medicines','personal-care':'deodorants','batteries-bulbs':'batteries',
    'tape-adhesives':'tools-fixings','dog-cat-food':'dog-food','baby-food-old':'baby-food','topups-accessories':'topups'
  };

  const TREE=[];
  let BY_SLUG={},NAME_TO_SLUG={},SUB_PARENT={},SUB_BY_NAME={},KIND={};
  function norm(t){return String(t||'').toLowerCase().replace(/\s*\(18\+\)\s*/,' ').replace(/\s+/g,' ').trim()}
  function index(){
    BY_SLUG={};NAME_TO_SLUG={};SUB_PARENT={};SUB_BY_NAME={};
    TREE.forEach(c=>{
      BY_SLUG[c.slug]=c;NAME_TO_SLUG[c.slug]=c.slug;NAME_TO_SLUG[norm(c.name)]=c.slug;
      (c.subs||[]).forEach(s=>{SUB_PARENT[s[0]]=c.slug;SUB_BY_NAME[norm(s[1])]=s[0];SUB_BY_NAME[s[0]]=s[0]});
    });
  }
  function load(list){
    TREE.splice(0,TREE.length,...list.map(c=>({slug:c.slug,name:c.name,age_restricted:!!c.age_restricted,kind:c.kind||KIND[c.slug]||(c.age_restricted?'other':null),
      art:c.art||(BASE.find(b=>b.slug===c.slug)||{}).art||'other',subs:(c.subs||[]).map(s=>[s[0],s[1]])})));
    index();
  }
  BASE.forEach(c=>{if(c.kind)KIND[c.slug]=c.kind;c.subs.forEach(s=>{if(s[2]&&s[2].kind)KIND[s[0]]=s[2].kind})});
  load(BASE);

  /* Ordered: the first matching rule wins, so specific phrases sit above general words. */
  const NOT_ALC=/\b(wine gums?|bourbon (biscuits?|creams?)|ginger beer|root beer|rum (and|&) raisin|cider vinegar|wine vinegar|(wine|beer|gin|shot) glass(es)?|wine (bottle )?bags?|bottle bags?|bottle opener)\b/;
  const W=(s,re,alc)=>[s,re,!!alc];
  const SUB_RULES=[
    W('low-no-alcohol',/\b(alcohol[- ]free|non[- ]alcoholic|low alcohol|0\.0%?)\b/),
    W('medicines',/\bnicotine (gum|patch(es)?|lozenges?|spray)\b/),
    W('topups',/\b(top[- ]?ups?|gift cards?|vouchers?|paysafe|phone credit)\b/),
    W('desk-essentials',/\b(rubber bands|elastic bands|desk essentials|desk tidy|cork ?boards?|notice ?boards?|chalk ?boards?|correction (fluid|tape)|tipp-?ex)\b/),
    W('padded-envelopes',/\bbubble mail(ers?| ?bags?)\b/),
    W('notepads',/\b(reporters? pads?|memo notes|sticky memo)\b/),
    W('files-folders',/\b(stud wallets?|zippy bags?|zip wallets?)\b/),
    W('paper-card',/\b(multi-?purpose paper|coloured paper|paper - a4|a4 (white|coloured) paper)\b/),
    W('gift-wrap',/\b(kraft wrapping|brown paper|wrapping rolls?)\b/),
    W('tapes-glue',/\b(pritt|glu(e)? dots|sticky dots)\b/),
    W('craft-essentials',/\bstickers?\b/),
    W('tools-fixings',/\b(utility knife|craft knife|stanley knife)\b/),
    W('paper-card',/\b(record cards?|index cards?|flash cards?)\b/),
    W('car-bike',/\b(learner plates?|l[- ]plates?)\b/),
    W('boxes',/\bparcel box(es)?\b/),
    W('mailing-bags',/\bparcel bags?\b/),
    W('craft-essentials',/\bsewing\b/),
    W('paper-card',/\b(copier paper|printer paper|a4 paper|card ?stock|coloured card|paper reams?|reams?)\b/),
    W('phone-accessories',/\b(sim cards?|memory cards?|sd cards?|chargers?|charging cables?|usb|lightning cables?|type-?c|power banks?|earphones?|headphones?|phone cases?|screen protectors?)\b/),
    W('sweets',/\b(wine gums?|jelly babies|fruit pastilles)\b/),
    W('mixers',/\b(ginger ale|tonic( water)?|soda water|mixers?)\b/),
    W('fizzy-drinks',/\b(ginger beer|root beer)\b/),
    // Alcohol
    W('ready-to-drink',/\b(alcopops?|rtds?|pre-?mixe?d?|hard seltzers?|wkd|smirnoff ice)\b/,1),
    W('cider',/\b(ciders?|strongbow|thatchers|kopparberg|rekorderlig|bulmers)\b/,1),
    W('craft-beer',/\b(craft beers?|ipa|pale ale|brewdog|camden)\b/,1),
    W('ale-stout',/\b(ales?|bitter|stouts?|porter|guinness)\b/,1),
    W('lager',/\b(lagers?|beers?|pilsner|stella|carling|peroni|budweiser|heineken|corona|fosters|san miguel|kronenbourg|cobra)\b/,1),
    W('sparkling-wine',/\b(prosecco|champagne|cava|sparkling wine|mo[eë]t)\b/,1),
    W('fortified-wine',/\b(ruby port|tawny port|port wine|sherry|vermouth|madeira|marsala)\b/,1),
    W('rose-wine',/(\bros[eé] wine\b|\bblush wine\b|\bzinfandel\b|\bros\u00e9(?![a-z]))/,1),
    W('white-wine',/\b(white wine|sauvignon|chardonnay|pinot grigio|riesling|chenin)\b/,1),
    W('red-wine',/\b(red wine|merlot|shiraz|malbec|cabernet|rioja|pinot noir|claret|tempranillo|wines?)\b/,1),
    W('gin',/\b(gin|gordon'?s|bombay sapphire|tanqueray|hendrick'?s)\b/,1),
    W('vodka',/\b(vodka|smirnoff|absolut|russian standard)\b/,1),
    W('whisky',/\b(whiske?y|bourbon|scotch|jack daniel'?s|jameson|famous grouse)\b/,1),
    W('rum',/\b(rum|bacardi|captain morgan|kraken)\b/,1),
    W('brandy-cognac',/\b(brandy|cognac|hennessy|courvoisier)\b/,1),
    W('tequila-other',/\b(tequila|mezcal|absinthe|sambuca|ouzo)\b/,1),
    W('liqueurs',/\b(liqueurs?|baileys|aperol|amaretto|kahlua|j[äa]germeister|cointreau|disaronno|pimm'?s)\b/,1),
    // Tobacco & vapes
    W('e-liquids',/\b(e-?liquids?|nic salts?|vape juice|shortfills?)\b/),
    W('vape-kits',/\b(vapes?|vaping|e-?cig(arette)?s?|vape pods?|pod kits?|elf ?bar|lost mary|ske crystal)\b/),
    W('nicotine-pouches',/\b(nicotine pouch(es)?|velo|zyn|snus)\b/),
    W('papers-filters',/\b(rizla|rolling papers?|filter tips?|roll(ing)? filters|smoking papers?|raw papers|grinders?)\b/),
    W('rolling-tobacco',/\b(rolling tobacco|hand rolling|amber leaf|golden virginia|pipe tobacco|tobacco)\b/),
    W('cigars',/\b(cigars?|cigarillos?|hamlet)\b/),
    W('cigarettes',/\b(cigarettes?|marlboro|benson|lambert|richmond|superkings|sterling)\b/),
    W('lighters-matches',/\b(lighters?|smokers?|smoking accessor(y|ies)|clipper|zippo|matches|butane|lighter gas)\b/),
    // Baby & pet
    W('nappies-wipes',/\b(napp(y|ies)|pampers|huggies|baby wipes|wet wipes|waterwipes)\b/),
    W('baby-food',/\b(baby (food|milk)|infant formula|formula milk|aptamil|cow (&|and) gate|ella'?s kitchen|follow-?on milk|hipp)\b/),
    W('baby-toiletries',/\b(baby (shampoo|bath|lotion|powder|oil|bottles?)|johnson'?s baby|dumm(y|ies)|teethers?)\b/),
    W('cat-litter',/\b(cat litter|litter tray)\b/),
    W('dog-food',/\b(dog food|dog treats?|pedigree|dog biscuits?|bonio|puppy food|for dogs)\b/),
    W('cat-food',/\b(cat food|cat treats?|whiskas|felix|sheba|go-?cat|dreamies|kitten food|for cats)\b/),
    W('other-pets',/\b(bird ?seed|fish food|hamster|rabbit food|guinea pig|small animal)\b/),
    W('pet-accessories',/\b(pets?|dog leads?|collars?|poo bags|dog toys?|cat toys?|flea)\b/),
    // Food words that clash with party or household words
    W('crackers',/\b(cream crackers?|cheese crackers?|ritz|jacob'?s|rice cakes?|crispbreads?|oatcakes?|breadsticks|mini cheddars|tuc)\b/),
    W('seasonal-confectionery',/\b(easter eggs?|advent calendars?|selection box(es)?|chocolate coins|christmas chocolates?)\b/),
    W('ice-cream',/\b(ice ?creams?|ice lolly|ice lollies|magnum|cornetto|ben (&|and) jerry'?s|haagen|sorbet|choc ices?)\b/),
    // Cards, gifts & party
    W('activity-books',/\b(activity books?|colou?ring books?|sticker books?|puzzle books?|wordsearch)\b/),
    W('gift-bags',/\b(gift bags?|bottle bags?)\b/),
    W('gift-wrap',/\b(gift ?wrap|wrapping paper|roll ?wrap|tissue paper|bows?|ribbons?|gift tags?)\b/),
    W('number-balloons',/\b(number balloons?|age balloons?|foil balloons?|number (&|and) age)\b/),
    W('balloon-accessories',/\b(balloon (pumps?|weights?|accessor(y|ies)|arch)|helium|pumps?)\b/),
    W('latex-balloons',/\bballoons?\b/),
    W('party-tableware',/\b(party (cups?|plates?|napkins?|tableware)|table ?covers?|table ?cloths?)\b/),
    W('greeting-cards',/\b(greeting cards?|birthday cards?|christmas cards?|anniversary cards?|sympathy cards?|wedding cards?|acetate cards?|cards?)\b/),
    W('party-poppers',/\b(party poppers?|poppers?|blowers?|crackers?)\b/),
    W('party-decorations',/\b(banners?|bunting|decorations?|garlands?|streamers?|party bags?|backdrops?|cake toppers?|road signs?)\b/),
    W('badges',/\b(badges?|rosettes?)\b/),
    W('candles',/\b(candles?|tea ?lights?|wax melts?)\b/),
    W('toys-games',/\b(toys?|games?|puzzles?|jigsaws?|dolls?|bubbles|water pistols?|kites?|playing cards|footballs?)\b/),
    W('seasonal',/\b(christmas|xmas|easter|halloween|valentine'?s?|mother'?s day|father'?s day|diwali|eid|advent)\b/),
    // Household
    W('washing-up',/\b(washing[- ]up|fairy liquid|dishwasher|dish soap|scourers?|rinse aid)\b/),
    W('laundry',/\b(laundry|washing (powder|liquid|capsules|pods)|detergent|fabric (softener|conditioner)|persil|ariel|lenor|stain remov(er|al)|pegs)\b/),
    W('toilet-kitchen-roll',/\b(toilet (rolls?|tissue|paper)|kitchen (rolls?|towels?)|tissues|andrex|plenty|regina|kleenex|paper towels?)\b/),
    W('cleaning-supplies',/\b(bleach|cleaners?|cleaning|disinfectant|antibacterial|surface spray|multi-?surface|toilet (duck|blocks?)|domestos|cif|mr muscle|furniture polish|shoe polish|pledge|mops?|buckets?|dusters?|cloths?|rubber gloves|limescale)\b/),
    W('bin-bags',/\b(bin bags?|bin liners?|refuse sacks?|rubble sacks?|sacks|carrier bags?|bags for life)\b/),
    W('foil-cling',/\b(foil rolls?|tin ?foil|kitchen foil|aluminium foil|cling ?film|baking paper|greaseproof|parchment|freezer bags?|sandwich bags?|food bags?)\b/),
    W('food-storage',/\b(foil (containers?|trays?)|food containers?|takeaway containers?|plastic containers?|lunch ?box(es)?|storage (box|boxes|jars?))\b/),
    W('disposables',/\b(disposables?|paper cups?|plastic cups?|cups|paper plates?|plates|bowls|cutlery|straws?|napkins?|serviettes?|cocktail sticks)\b/),
    W('air-fresheners',/\b(air fresh(e|ne)ners?|febreze|glade|air wick|plug-?ins?|reed diffusers?|room spray)\b/),
    W('kitchenware',/\b(kitchenware|utensils?|mugs?|tumblers?|baking trays?|can openers?|tea towels?)\b/),
    // Health & beauty
    W('medicines',/\b(paracetamol|ibuprofen|aspirin|nurofen|calpol|lemsip|cold (and|&) flu|cough|lozenges?|strepsils|antihistamines?|hay ?fever|gaviscon|rennie|indigestion|medicines?|caplets|pain relief|imodium)\b/),
    W('first-aid',/\b(plasters?|first aid|bandages?|antiseptic|savlon|sudocrem|germolene|thermometers?)\b/),
    W('vitamins',/\b(vitamins?|supplements?|multivitamins?|cod liver|omega)\b/),
    W('oral-care',/\b(toothpastes?|toothbrush(es)?|mouthwash|dental|floss|colgate|aquafresh|sensodyne|oral-?b|listerine)\b/),
    W('hair-care',/\b(shampoos?|conditioners?|hair ?(gel|spray|dye|colour|ties|bands|brush(es)?|clips?)|dry shampoo|combs?)\b/),
    W('deodorants',/\b(deodorants?|antiperspirants?|body sprays?|lynx|roll-?on)\b/),
    W('shaving',/\b(raz(or|ors)|shaving|shave|gillette|wilkinson|wax strips?|hair removal|veet)\b/),
    W('skincare',/\b(moisturi[sz](er|ers|ing)|body lotion|hand cream|face cream|sun ?cream|suncream|spf|after ?sun|lip balms?|vaseline|nivea|e45|face wash|cleanser|micellar)\b/),
    W('bath-shower',/\b(shower gel|body wash|bubble bath|bath (salts|bombs?)|soaps?|hand ?wash|carex|imperial leather|radox|sponges?|flannels?|toiletr(y|ies))\b/),
    W('feminine-care',/\b(sanitary|tampons?|panty ?liners?|tampax|bodyform|always (ultra|maxi|dailies)|maxi pads|feminine)\b/),
    W('sexual-health',/\b(condoms?|durex|lubricant|pregnancy tests?)\b/),
    W('makeup',/\b(make-?up|mascara|lipsticks?|eyeliner|nail (varnish|polish|files?)|false lashes|cotton (pads|buds|wool))\b/),
    // Hardware & electrical
    W('batteries',/\b(batter(y|ies)|duracell|energizer|aaa?|9v|button cells?|cr2032)\b/),
    W('light-bulbs',/\b(light ?bulbs?|bulbs?|torch(es)?|flashlights?|fairy lights?|night lights?)\b/),
    W('plugs-extensions',/\b(plugs?|extension (leads?|cables?|sockets?)|adaptors?|adapters?|fuses?)\b/),
    W('car-bike',/\b(car|cars|bike|bicycle|motor ?oil|screenwash|de-?icer|ice scraper|engine oil|tyres?|puncture repair)\b/),
    W('tools-fixings',/\b(tools?|screwdrivers?|hammers?|screws?|nails|bolts|hooks|duct tape|gaffer tape|insulating tape|electrical tape|cable ties|wd-?40|padlocks?|spirit level|tape measures?|glue gun|stanley knife)\b/),
    W('umbrellas-travel',/\b(umbrellas?|ponchos?|luggage|keyrings?|reading glasses|sunglasses)\b/),
    // Packaging & post
    W('padded-envelopes',/\b(padded|bubble envelopes?|jiffy)\b/),
    W('bubble-wrap',/\b(bubble wrap|void fill|packing peanuts|loose fill)\b/),
    W('postal-tubes',/\b(postal tubes?|poster tubes?|mailing tubes?)\b/),
    W('grip-seal',/\b(grip ?seal|zip ?lock|resealable bags?|mini grip)\b/),
    W('mailing-bags',/\b(mailing bags?|mailers?|courier bags?)\b/),
    W('parcel-tape',/\b(parcel tapes?|packing tapes?|packaging tapes?|tape guns?|tape dispensers?|fragile tape)\b/),
    W('boxes',/\b(cardboard box(es)?|shipping box(es)?|packing box(es)?|postal box(es)?|removal box(es)?|boxes)\b/),
    W('string-twine',/\b(string|twine|jute)\b/),
    // Stationery
    W('notepads',/\b(refill pads?|note ?pads?|writing pads?|jotters?|sticky notes|post-?it)\b/),
    W('ink-refills',/\b(inks?|toner|cartridges?|refills?)\b/),
    W('diaries-calendars',/\b(diar(y|ies)|calendars?|planners?|organisers?)\b/),
    W('maths-geometry',/\b(geometry|maths? sets?|protractors?|compass(es)?|rulers?|calculators?)\b/),
    W('pencil-cases',/\b(pencil cases?|pencil pots?|school bags?|backpacks?|lunch bags?)\b/),
    W('colouring',/\b(colou?ring pencils?|crayons?|felt tips?|fibre tips?|colou?ring pens)\b/),
    W('markers-highlighters',/\b(markers?|highlighters?|sharpies?|whiteboard pens?|permanent pens?)\b/),
    W('pencils',/\b(pencils?|sharpeners?|erasers?|rubbers?)\b/),
    W('pens',/\b(pens?|ballpoints?|biros?|rollerballs?|fineliners?)\b/),
    W('notebooks',/\b(notebooks?|exercise books?|journals?|memo books?)\b/),
    W('files-folders',/\b(files?|folders?|ring binders?|binders?|lever arch|dividers?|punched pockets?|display books?|document wallets?|clipboards?|sheet protectors?)\b/),
    W('envelopes',/\benvelopes?\b/),
    W('labels-tags',/\b(labels?|tags?)\b/),
    W('tapes-glue',/\b(glue|glue sticks?|pva|super ?glue|sticky tack|blu ?tack|double sided|sellotape|clear tape|masking tape|tapes?|adhesives?)\b/),
    W('desk-essentials',/\b(staplers?|staples|scissors|paper clips?|bulldog clips?|hole punch(es)?|desk tidy|drawing pins|push pins|elastic bands|rubber bands|stationery)\b/),
    W('paper-card',/\bpaper\b(?!\s*clips?)/),
    // Arts & crafts
    W('paint-brushes',/\b(paint ?brush(es)?|brushes)\b/),
    W('paints',/\b(paints?|acrylics?|watercolou?rs?|poster paint|face paint)\b/),
    W('sketch-pads',/\b(sketch ?(pads?|books?)|drawing pads?|art pads?|canvas(es)?)\b/),
    W('craft-essentials',/\b(crafts?|glitter|pom ?poms?|pipe cleaners?|googly eyes|lolly sticks|felt|modelling clay|play-?doh|beads)\b/),
    // Drinks
    W('energy-drinks',/\b(energy drinks?|red ?bull|monster (energy|ultra|mango|juice)|relentless|rockstar|prime energy|lucozade energy|carabao)\b/),
    W('sports-drinks',/\b(sports? drinks?|lucozade sport|powerade|gatorade|protein (shakes?|drinks?)|prime hydration)\b/),
    W('milk-drinks',/\b(milkshakes?|chocolate milk|flavou?red milk|iced coffee|frijj|yazoo|mars milk|cold coffee)\b/),
    W('squash',/\b(squash|cordials?|robinsons|ribena|belvoir)\b/),
    W('juices-smoothies',/\b(juices?|smoothies?|innocent|tropicana|oasis|j2o|capri-?sun|fruit shoot)\b/),
    W('water',/\b(water|evian|volvic|buxton|highland spring|smartwater)\b/),
    W('fizzy-drinks',/\b(cola|coca-?cola|coke|pepsi|fanta|sprite|7-?up|lemonade|irn[- ]bru|dr ?pepper|tango|vimto|soft drinks?|fizzy drinks?|san pellegrino)\b/),
    // Frozen, food to go, bakery
    W('ice',/\b(bag of ice|ice cubes?|party ice|ice bags?)\b/),
    W('frozen-meat-fish',/\b(fish fingers?|frozen (chicken|fish|prawns|burgers?|meat)|chicken nuggets?|kievs?)\b/),
    W('frozen-veg-chips',/\b(frozen (veg|vegetables|peas|sweetcorn)|oven chips|potato waffles|mccain|hash browns)\b/),
    W('frozen-desserts',/\b(frozen desserts?|cheesecake|viennetta|arctic roll|gateau)\b/),
    W('frozen-meals-pizza',/\b(frozen|pizzas?|chicago town|goodfella'?s)\b/),
    W('sandwiches-wraps',/\b(sandwich(es)?|meal deal|sub rolls?)\b/),
    W('pies-pastries',/\b(pies?|pasties|pasty|sausage rolls?|scotch eggs?|quiche)\b/),
    W('ready-meals',/\b(ready meals?|microwave meals?|lasagne|mac (and|&) cheese)\b/),
    W('salads-snack-pots',/\b(salad (pots?|bowls?)|pasta salad|coleslaw|houmous|hummus|dips?|fruit pots?)\b/),
    W('hot-food',/\b(hot food|hot dogs?|toastie|bacon roll)\b/),
    W('croissants-pastries',/\b(croissants?|pain au|danish|cinnamon swirls?|brioche|crumpets?|muffins?|scones?|pancakes?|hot cross buns?|teacakes?)\b/),
    W('rolls-wraps',/\b(rolls|baps|bagels?|tortilla wraps?|wraps|pittas?|naans?|baguettes?|burger buns?|buns)\b/),
    W('bread',/\b(bread|loaf|loaves|warburtons|hovis|kingsmill|sourdough|wholemeal|granary|soreen)\b/),
    // Snacks, biscuits, chocolate, sweets
    W('crisps',/\b(crisps?|walkers|pringles|doritos|kettle chips|tortilla chips|hula hoops|quavers|wotsits|monster munch|skips|frazzles|mccoy'?s|tyrrells|corn chips|snacks?)\b/),
    W('nuts-seeds',/\b(nuts?|peanuts|cashews?|almonds?|pistachios?|seeds|trail mix)\b/),
    W('popcorn-pretzels',/\b(popcorn|pretzels?|butterkist|propercorn)\b/),
    W('meat-snacks',/\b(jerky|biltong|pep+erami|meat snacks?)\b/),
    W('spreads',/\b(jam|marmalade|honey|peanut butter|nutella|marmite|chocolate spread|lemon curd)\b/),
    W('baking-ingredients',/\b(flour|caster sugar|granulated sugar|icing sugar|brown sugar|sugar cubes?|yeast|baking powder|bicarbonate|cocoa powder|cake mix|sprinkles|olive oil|vegetable oil|sunflower oil|rapeseed oil|cooking oil|vanilla extract)\b/),
    W('cereal-bars',/\b(cereal bars?|protein bars?|granola bars?|nakd|nature valley|nutri-?grain|flapjacks?|breakfast bars?)\b/),
    W('biscuits',/\b(biscuits?|cookies?|digestives?|hobnobs?|custard creams?|bourbons?|rich tea|shortbread|oreos?|jammie dodgers|ginger nuts|wafers?|mcvitie'?s)\b/),
    W('snack-cakes',/\b(cakes?|cupcakes?|brownies?|doughnuts?|donuts?|swiss rolls?|bakewell|mr kipling|jaffa cakes|mini rolls|tarts?|battenberg)\b/),
    W('boxed-chocolates',/\b(boxed chocolates?|celebrations|heroes|quality street|ferrero rocher|lindor|milk tray|thorntons|chocolate gifts?|truffles)\b/),
    W('sharing-chocolate',/\b(sharing (bags?|pouch(es)?|blocks?)|chocolate blocks?|maltesers|minstrels|revels|giant buttons|share bags?)\b/),
    W('chocolate-bars',/\b(chocolates?|choc|cadbury|dairy milk|mars|snickers|twix|kit ?kat|galaxy|bounty|crunchie|wispa|twirl|double decker|yorkie|aero|toblerone|milky way)\b/),
    W('mints-gum',/\b(mints?|chewing gum|gum|polo|trebor|smints|tic tac|airwaves|wrigley'?s|orbit)\b/),
    W('sweets',/\b(sweets?|haribo|candy|jelly|gummy|gummies|skittles|starburst|chewits|lollipops?|liquorice|pick (and|n|&) mix|marshmallows?|fudge|toffees?|bonbons|rowntree'?s)\b/),
    // Dairy
    W('plant-based-dairy',/\b(oat milk|almond milk|soya milk|soy milk|plant[- ]based (milk|drink)|alpro|oatly|dairy[- ]free)\b/),
    W('cheese',/\b(cheese|cheddar|mozzarella|brie|feta|halloumi|babybel|dairylea|philadelphia|parmesan)\b/),
    W('yoghurts-desserts',/\b(yog(h)?urts?|fromage frais|custard|rice pudding|trifle|mousse|muller|petits filous|activia)\b/),
    W('cream-butter',/\b(butter|spreads?|margarine|flora|lurpak|anchor|clover|double cream|single cream|sour cream|cr[eè]me fra[iî]che|cream)\b/),
    W('milk',/\b(milk|semi[- ]skimmed|skimmed|cravendale)\b/),
    W('eggs',/\b(eggs?|free range)\b/),
    // Food cupboard
    W('breakfast-cereals',/\b(cereals?|corn ?flakes|weetabix|porridge|oats|granola|muesli|rice krispies|coco pops|shreddies|cheerios|special k|crunchy nut)\b/),
    W('tea-coffee',/\b(tea ?bags?|teabags|tea|coffee|nescaf[eé]|kenco|pg tips|yorkshire tea|tetley|twinings|hot chocolate|horlicks|ovaltine)\b/),
    W('soups',/\b(soups?|cup-?a-?soup|broth)\b/),
    W('condiments',/\b(ketchup|mayo(nnaise)?|mustard|brown sauce|hp sauce|salad cream|vinegar|pickles?|chutney|relish|soy sauce|hot sauce|sriracha|bbq sauce|hellmann'?s)\b/),
    W('cooking-sauces',/\b(pasta sauces?|curry sauces?|cooking sauces?|dolmio|loyd grossman|patak'?s|curry paste|stir[- ]fry sauces?|gravy|oxo|stock cubes?|bisto)\b/),
    W('tinned-food',/\b(tins?|tinned|canned|baked beans|beans|chopped tomatoes|plum tomatoes|tuna|spaghetti hoops|corned beef|coconut milk|chickpeas|heinz)\b/),
    W('pasta-rice-noodles',/\b(pasta|spaghetti|penne|fusilli|macaroni|rice|basmati|noodles?|couscous|quinoa)\b/),
    W('herbs-spices',/\b(salt|pepper|spices?|seasoning|paprika|cumin|chilli powder|curry powder|garam masala|turmeric|oregano|mixed herbs|schwartz)\b/),
    W('world-foods',/\b(world foods?|indian|chinese|mexican|polish|caribbean|asian|halal|kosher|old el paso)\b/),
    W('free-from',/\b(gluten[- ]free|free[- ]from|lactose[- ]free)\b/),
    // Meat & fish
    W('meat-free',/\b(meat[- ]free|vegan|vegetarian|quorn|tofu|plant[- ]based)\b/),
    W('bacon-sausages',/\b(bacon|sausages?|gammon|chipolatas?|black pudding)\b/),
    W('cooked-meats',/\b(ham|salami|chorizo|pepperoni|cooked (chicken|meat|turkey)|pastrami|deli|p[aâ]t[eé])\b/),
    W('fish-seafood',/\b(fish|salmon|cod|haddock|prawns?|mackerel|seafood)\b/),
    W('fresh-meat-poultry',/\b(chicken|beef|pork|lamb|mince|steaks?|turkey|drumsticks|thighs)\b/),
    // Fruit & veg
    W('salad-herbs',/\b(lettuce|salad leaves|rocket|spinach|cucumbers?|tomato(es)?|spring onions?|herbs|basil|coriander|parsley|peppers)\b/),
    W('potatoes-onions',/\b(potato(es)?|onions?|garlic|shallots?)\b/),
    W('fresh-fruit',/\b(apples?|bananas?|oranges?|grapes|strawberr(y|ies)|blueberr(y|ies)|raspberr(y|ies)|pears?|lemons?|limes?|melons?|pineapples?|mango(e?s)?|kiwis?|satsumas?|clementines?|easy peelers|avocados?|fruit)\b/),
    W('fresh-veg',/\b(carrots?|broccoli|cauliflower|cabbage|leeks?|mushrooms?|courgettes?|sweetcorn|parsnips?|swede|green beans|vegetables?|veg)\b/),
    // Other, and catch-alls for vague shop labels
    W('news-magazines',/\b(newspapers?|magazines?|comics?|tv guide)\b/),
    W('party-decorations',/\bparty\b/),
    W('cleaning-supplies',/\bhousehold\b/),
    W('mailing-bags',/\b(packaging|mailing)\b/),
    W('tools-fixings',/\b(hardware|diy|electronics)\b/)
  ];

  function hay(p){
    return (' '+(p&&p.name||'')+' '+(p&&p.category||'')+' '+(p&&p.brand||'')+' ').toLowerCase();
  }
  function canonCat(slug){
    if(BY_SLUG[slug])return slug;
    const a=ALIASES[slug];
    if(a&&BY_SLUG[a])return a;
    if(a&&SUB_PARENT[a])return SUB_PARENT[a];
    return '';
  }
  function canonSub(slug){
    if(SUB_PARENT[slug])return slug;
    const a=ALIASES[slug];
    return a&&SUB_PARENT[a]?a:'';
  }
  function fallbackCat(){return BY_SLUG.other?'other':(TREE[0]&&TREE[0].slug)||'other'}
  function catBySlug(slug){return BY_SLUG[canonCat(slug)]||BY_SLUG[fallbackCat()]||{slug:'other',name:'Other',subs:[]}}
  function catName(slug){return catBySlug(slug).name}
  function subName(catSlug,subSlug){
    const c=catBySlug(catSlug),s=canonSub(subSlug)||subSlug;const hit=(c.subs||[]).find(x=>x[0]===s);return hit?hit[1]:'';
  }
  function slugFromName(name){return NAME_TO_SLUG[norm(name)]||''}
  function guessSubAny(text){
    const t=' '+String(text||'').toLowerCase()+' ',noAlc=NOT_ALC.test(t);
    for(const [slug,re,alc] of SUB_RULES){if(alc&&noAlc)continue;if(SUB_PARENT[slug]&&re.test(t))return slug}
    return '';
  }
  function guessCat(text){const s=guessSubAny(text);return s?SUB_PARENT[s]:fallbackCat()}
  function guessSub(catSlug,text){
    const cat=canonCat(catSlug)||fallbackCat(),t=' '+String(text||'').toLowerCase()+' ',noAlc=NOT_ALC.test(t);
    for(const [slug,re,alc] of SUB_RULES){if(alc&&noAlc)continue;if(SUB_PARENT[slug]===cat&&re.test(t))return slug}
    const c=BY_SLUG[cat],subs=(c&&c.subs)||[];
    const misc=subs.find(s=>/misc/.test(s[0]));
    return misc?misc[0]:(subs[0]?subs[0][0]:'miscellaneous');
  }
  function resolve(p){
    if(!p)return {cat:fallbackCat(),sub:'miscellaneous'};
    const storedSub=canonSub(p.subcategory_slug);
    if(storedSub)return {cat:SUB_PARENT[storedSub],sub:storedSub};
    let cat=canonCat(p.master_category_slug)||'';
    const named=SUB_BY_NAME[norm(p.category)];
    if(named&&(!cat||SUB_PARENT[named]===cat))return {cat:SUB_PARENT[named],sub:named};
    const h=hay(p);
    if(!cat)cat=canonCat(slugFromName(p.category));
    if(!cat||cat===fallbackCat()){const s=guessSubAny(' '+(p.name||'')+' '+(p.brand||'')+' ')||guessSubAny(h);if(s)return {cat:SUB_PARENT[s],sub:s};cat=fallbackCat()}
    return {cat,sub:guessSub(cat,h)};
  }
  function displayName(p){return catName(resolve(p).cat)}
  function isAgeRestrictedCat(slug){const c=BY_SLUG[canonCat(slug)];return !!(c&&c.age_restricted)}
  function kindOf(catSlug,subSlug){
    const cat=canonCat(catSlug),sub=canonSub(subSlug);
    if(sub&&KIND[sub])return KIND[sub];
    const c=BY_SLUG[cat];return c?(c.kind||(c.age_restricted?'other':null)):null;
  }
  function isAlcohol(slug){return kindOf(slug)==='alcohol'}
  function listingRestricted(p){
    if(!p)return false;
    if(p.age_restricted)return true;
    return isAgeRestrictedCat(resolve(p).cat);
  }
  const SHOP_TYPE_CATS={
    conv:['soft-drinks','crisps-snacks','chocolate-sweets','milk-dairy-eggs','bakery','food-cupboard','food-to-go','frozen','fruit-veg','biscuits-cakes','beer-cider','wine','spirits','tobacco-vapes','household-cleaning','health-beauty','baby-toddler','pet-supplies','hardware-diy','world-halal','other'],
    off:['beer-cider','wine','spirits','soft-drinks','tobacco-vapes','crisps-snacks','chocolate-sweets','frozen','food-cupboard','other'],
    groc:['fruit-veg','milk-dairy-eggs','meat-fish','bakery','food-cupboard','world-halal','frozen','soft-drinks','crisps-snacks','chocolate-sweets','biscuits-cakes','household-cleaning','health-beauty','baby-toddler','pet-supplies','other'],
    world:['world-halal','fruit-veg','meat-fish','food-cupboard','bakery','milk-dairy-eggs','frozen','soft-drinks','crisps-snacks','chocolate-sweets','household-cleaning','other'],
    rest:['takeaway-hot-food','soft-drinks','food-to-go','biscuits-cakes','beer-cider','wine','spirits','other'],
    take:['takeaway-hot-food','soft-drinks','food-to-go','biscuits-cakes','frozen','other'],
    cafe:['takeaway-hot-food','bakery','biscuits-cakes','food-to-go','soft-drinks','chocolate-sweets','other'],
    bake:['bakery','biscuits-cakes','food-to-go','takeaway-hot-food','chocolate-sweets','soft-drinks','milk-dairy-eggs','other'],
    butch:['meat-fish','world-halal','food-to-go','food-cupboard','frozen','other'],
    pharm:['health-beauty','baby-toddler','soft-drinks','household-cleaning','other'],
    flower:['flowers-plants','cards-gifts-party','chocolate-sweets','other'],
    stat:['stationery-office','packaging-post','arts-crafts','cards-gifts-party','household-cleaning','hardware-diy','other']
  };
  function shopTypeOf(shop){
    if(!shop)return 'conv';
    const explicit=(shop.delivery_options&&shop.delivery_options.shop_type)||shop.shop_type||'';
    if(explicit&&SHOP_TYPE_CATS[explicit])return explicit;
    const hay=[shop.name,shop.category,explicit].join(' ').toLowerCase();
    if(/suman|stationer|post office|packaging|office supply/.test(hay))return 'stat';
    if(/off.?licen|wine|bottle shop|liquor|booze/.test(hay))return 'off';
    if(/takeaway|kebab|pizza|chicken|fish.?bar|chippy|burger|curry|tandoori/.test(hay))return 'take';
    if(/restaurant|kitchen|grill|bistro|diner|sushi|tapas|noodle/.test(hay))return 'rest';
    if(/cafe|café|coffee|tea room|dessert|waffle|gelato/.test(hay))return 'cafe';
    if(/baker|patisserie|bread|cake/.test(hay))return 'bake';
    if(/butcher|halal meat|fishmonger/.test(hay))return 'butch';
    if(/pharmac|chemist/.test(hay))return 'pharm';
    if(/florist|flower/.test(hay))return 'flower';
    if(/world food|asian|polish|oriental|mediterranean|supermarket|grocer/.test(hay))return 'groc';
    return 'conv';
  }
  function catsForShop(shop){
    const slugs=SHOP_TYPE_CATS[shopTypeOf(shop)]||SHOP_TYPE_CATS.conv;
    const set=new Set(slugs);
    const primary=slugs.map(s=>BY_SLUG[s]).filter(Boolean);
    const rest=TREE.filter(c=>!set.has(c.slug));
    return {primary,rest,type:shopTypeOf(shop)};
  }
  function optionsHTML(selected,shop){
    const sel=canonCat(selected);
    const opt=c=>'<option value="'+c.slug+'"'+(c.slug===sel?' selected':'')+'>'+c.name+'</option>';
    if(!shop)return TREE.map(opt).join('');
    const {primary,rest}=catsForShop(shop);
    return '<optgroup label="For your shop">'+primary.map(opt).join('')+'</optgroup>'
      +(rest.length?'<optgroup label="Other categories">'+rest.map(opt).join('')+'</optgroup>':'');
  }
  function subOptionsHTML(catSlug,selected){
    const sel=canonSub(selected);
    return (catBySlug(catSlug).subs||[]).map(([slug,name])=>'<option value="'+slug+'"'+(slug===sel?' selected':'')+'>'+name+'</option>').join('');
  }
  /* One grouped <select>: value "cat/sub". */
  function pairOptionsHTML(cat,sub,shop){
    const r=canonCat(cat),s=canonSub(sub);
    const grp=c=>'<optgroup label="'+c.name.replace(/"/g,'&quot;')+'">'+(c.subs||[]).map(([k,n])=>
      '<option value="'+c.slug+'/'+k+'"'+(c.slug===r&&k===s?' selected':'')+'>'+n+'</option>').join('')+'</optgroup>';
    if(!shop)return TREE.map(grp).join('');
    const {primary,rest}=catsForShop(shop);
    return primary.concat(rest).map(grp).join('');
  }
  function applyToListing(l){
    if(!l)return l;
    if(l._mc===undefined){l._mc=l.master_category_slug||null;l._sc=l.subcategory_slug||null;l._rawCategory=l.category}
    const r=resolve({name:l.name,brand:l.brand,category:l._rawCategory,master_category_slug:l._mc,subcategory_slug:l._sc});
    l.master_category_slug=r.cat;
    l.subcategory_slug=r.sub;
    l.category=catName(r.cat);
    if(isAgeRestrictedCat(r.cat)){l.age_restricted=true;if(!l.age_kind)l.age_kind=kindOf(r.cat,r.sub)||'other'}
    return l;
  }
  function shopCanList(shop,catSlug){
    if(!isAgeRestrictedCat(catSlug))return {ok:true};
    if(!shop)return {ok:false,reason:'Shop not loaded'};
    const declared=!!(shop.licence_declaration_accepted||shop.licence_declaration_accepted_at||shop.alcohol_licence_confirmed_at);
    const kind=kindOf(catSlug);
    if(kind==='alcohol'){
      const on=shop.alcohol_enabled===true||!!shop.alcohol_licence_confirmed_at;
      if(!on||!declared)return {ok:false,reason:'Enable Alcohol in Settings and accept the licence declaration before listing alcohol.'};
    }
    if(canonCat(catSlug)==='tobacco-vapes'){
      const on=shop.tobacco_vapes_enabled===true;
      if(!on||!declared)return {ok:false,reason:'Enable Tobacco & Vapes in Settings and accept the licence declaration before listing these products.'};
    }
    return {ok:true};
  }
  /* rows from the `categories` table: {id,parent_id,slug,name,sort,active,age_restricted,image} */
  function setTree(rows){
    if(!Array.isArray(rows)||!rows.length)return false;
    const tops=rows.filter(r=>!r.parent_id&&r.active!==false).sort((a,b)=>(a.sort||0)-(b.sort||0)||String(a.name).localeCompare(b.name));
    if(!tops.length)return false;
    load(tops.map(t=>({slug:t.slug,name:t.name,age_restricted:t.age_restricted,
      subs:rows.filter(r=>r.parent_id===t.id&&r.active!==false).sort((a,b)=>(a.sort||0)-(b.sort||0)||String(a.name).localeCompare(b.name)).map(r=>[r.slug,r.name])})));
    return true;
  }
  const CK='nb_cats_v1';
  try{if(typeof localStorage!=='undefined'){const c=JSON.parse(localStorage.getItem(CK)||'null');if(c&&c.rows)setTree(c.rows)}}catch(_){}
  let loading=null;
  function loadFromDB(client){
    if(loading)return loading;
    if(!client||!client.from)return Promise.resolve(false);
    loading=client.from('categories').select('id,parent_id,slug,name,sort,active,age_restricted').eq('active',true).then(({data,error})=>{
      if(error||!data||!data.length)return false;
      const ok=setTree(data);
      if(ok){try{localStorage.setItem(CK,JSON.stringify({at:Date.now(),rows:data}))}catch(_){}
        try{dispatchEvent(new CustomEvent('mastercats'))}catch(_){}}
      return ok;
    }).catch(()=>false);
    return loading;
  }

  return {TREE,BASE,ALIASES,get BY_SLUG(){return BY_SLUG},catBySlug,catName,subName,slugFromName,guessCat,guessSub,guessSubAny,resolve,displayName,
    isAgeRestrictedCat,isAlcohol,kindOf,listingRestricted,optionsHTML,subOptionsHTML,pairOptionsHTML,applyToListing,shopCanList,shopTypeOf,catsForShop,SHOP_TYPE_CATS,
    canonCat,canonSub,setTree,loadFromDB,parentOf:s=>SUB_PARENT[canonSub(s)]||''};
});
/* v175: shared restaurant/takeaway check (same rule as food.js: MasterCats.shopTypeOf -> rest/take) */
function nbIsFoodShop(shop){if(!shop)return false;const M=window.MasterCats;let t='';try{t=M&&M.shopTypeOf?M.shopTypeOf(shop):''}catch(_){}if(t==='rest'||t==='take')return true;const raw=String((shop.delivery_options&&shop.delivery_options.shop_type)||shop.shop_type||'').toLowerCase();return ['rest','take','restaurant','takeaway'].includes(raw)}
function nbShopById(id){if(id==null)return null;const bags=[window.S&&S.shops,window.P2&&P2.M&&P2.M.shops];for(const b of bags){if(Array.isArray(b)){const s=b.find(x=>String(x.id)===String(id));if(s)return s}}return null}
function nbFoodShopId(id){return nbIsFoodShop(nbShopById(id))}
