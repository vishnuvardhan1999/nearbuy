/* hubs.js — Swiggy/Zomato-style category hubs for non-food local shops & services
   Routes: /hub, /hub/<cat>, /hub/<cat>/s/<id>, /hub/<cat>/cart, /hub/<cat>/track/<oid>
   Reuses food.css (.fd-*) for consistent design, swipeable rails, ratings & live tracking. */
(()=>{
const DEMO=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'£'+(+n||0).toFixed(2);
const say=m=>{try{(window.P2&&P2.toast||window.toast||console.log)(m)}catch(_){}};
const ico=(d,w=18)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" style="width:${w}px;height:${w}px;flex:none" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const STAR='<svg viewBox="0 0 24 24" width="13" height="13" style="width:13px;height:13px;flex:none" fill="currentColor" aria-hidden="true"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1z"/></svg>';

const IC={
  pin:'M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  search:'M21 21l-4.35-4.35M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
  back:'M19 12H5M12 19l-7-7 7-7',
  chev:'M9 6l6 6-6 6',
  clock:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6v6l4 2',
  shield:'M12 2l8 4v6c0 5-3.4 9.4-8 10-4.6-.6-8-5-8-10V6zM9 12l2 2 4-4',
  tag:'M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7h.01',
  check:'M20 6L9 17l-5-5',
  bag:'M6 7h12l1 13H5zM9 7V5a3 3 0 0 1 6 0v2',
  truck:'M1 3h15v13H1zM16 8h4l3 3v5h-7zM5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  box:'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
  shirt:'M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z',
  cross:'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z',
  cart:'M3 3h2l2.5 12h11L21 7H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  bottle:'M9 2h6M10 2v5l-2 3v11a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V10l-2-3V2M8 14h8',
  bread:'M4 15c0-5 3.6-9 8-9s8 4 8 9v3H4zM8 11v3M12 9v5M16 11v3',
  flower:'M12 7.5a4.5 4.5 0 1 1 4.5 4.5M12 7.5A4.5 4.5 0 1 0 7.5 12M12 12v10',
  store:'M3 9l1.5-5h15L21 9M5 12v8h14v-8M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0'
};

/* Category hub definitions */
const HUBS={
  conv:{
    name:'Convenience',title:'Convenience stores near you',hue:168,icon:IC.store,
    modes:['Delivery','Collection'],
    searchPh:'Search convenience stores, milk, snacks or essentials',
    promises:[
      [IC.tag,'Shelf prices = shop prices'],
      [IC.shield,'No platform or small-basket fees'],
      [IC.clock,'15–25 min local delivery']
    ],
    banners:[
      {cls:'hb-teal',t:'Essentials in 20 mins',s:'Milk, bread, snacks & household from your corner shop',cta:'Shop fast'},
      {cls:'hb-amber',t:'Free delivery over £15',s:'Zero service fee on every local convenience order',cta:'See offers'},
      {cls:'hb-ink',t:'Click & Collect in 10 mins',s:'Order on your way home — packed and waiting',cta:'Switch to collect'}
    ],
    tiles:[
      ['milk','Milk & Dairy','🥛',195],['snacks','Snacks & Crisps','🥨',34],['drinks','Cold Drinks','🥤',210],
      ['bakery','Bread & Rolls','🍞',38],['household','Household','🧻',165],['ready','Ready Meals','🍱',14],
      ['icecream','Ice Cream','🍦',320],['essentials','Everyday','🔋',250]
    ],
    stages:[
      {k:'placed',l:'Order placed',s:'Sent directly to the shop'},
      {k:'accepted',l:'Shop confirmed',s:'Items checked on shelf'},
      {k:'picking',l:'Packing your basket',s:'Fresh & chilled packed last'},
      {k:'out',l:'Out for delivery',s:'Local rider on the way'},
      {k:'done',l:'Delivered',s:'Enjoy your order!'}
    ],
    items:[
      {id:'c1',cat:'Milk & Dairy',name:'Semi-Skimmed Milk 2L',desc:'Fresh British milk',price:1.65,unit:'2L',best:1,tile:'milk'},
      {id:'c2',cat:'Milk & Dairy',name:'Free Range Eggs (6 pack)',desc:'Medium British Lion eggs',price:2.10,unit:'6 pack',tile:'milk'},
      {id:'c3',cat:'Bread & Rolls',name:'Warburtons Medium Sliced White',desc:'800g loaf, fresh today',price:1.50,unit:'800g',best:1,tile:'bakery'},
      {id:'c4',cat:'Snacks & Crisps',name:'Walkers Multipack Crisps (6x25g)',desc:'Ready Salted / Cheese & Onion',price:2.25,unit:'6 pack',tile:'snacks'},
      {id:'c5',cat:'Cold Drinks',name:'Coca-Cola Original 1.75L',desc:'Chilled from the fridge',price:2.40,unit:'1.75L',best:1,tile:'drinks'},
      {id:'c6',cat:'Household',name:'Andrex Toilet Roll (4 pack)',desc:'Soft quilted 4 rolls',price:3.20,unit:'4 rolls',tile:'household'},
      {id:'c7',cat:'Ready Meals',name:'Meal Deal: Sandwich + Snack + Drink',desc:'Freshly stocked daily',price:4.25,unit:'Combo',best:1,tile:'ready'},
      {id:'c8',cat:'Ice Cream',name:'Ben & Jerry’s Cookie Dough 465ml',desc:'Kept frozen until dispatch',price:5.25,unit:'465ml',tile:'icecream'}
    ],
    shops:[
      {id:'hb-c1',name:'Leavesden Express',area:'Leavesden',tags:['Groceries','Snacks','Chilled'],rating:4.7,reviews:184,eta:[15,22],fee:1.49,freeOver:15,dist:0.4,open:true,offer:'Free delivery over £15',hrs:'Open until 11pm',tiles:['milk','snacks','drinks','bakery','ready']},
      {id:'hb-c2',name:'Garston Mini Mart',area:'Garston',tags:['24h Essentials','Drinks','Household'],rating:4.6,reviews:142,eta:[18,26],fee:1.99,freeOver:18,dist:0.6,open:true,offer:'10% off first order',hrs:'Open 24 hours',tiles:['milk','drinks','household','icecream','essentials']},
      {id:'hb-c3',name:'Premier Abbots Road',area:'Abbots Langley',tags:['Bakery','Meal Deals','Newsagent'],rating:4.8,reviews:219,eta:[15,24],fee:0,freeOver:0,dist:0.8,open:true,offer:'Free delivery today',hrs:'Open until 10:30pm',tiles:['milk','bakery','snacks','ready','drinks']},
      {id:'hb-c4',name:'Bushey Corner Shop',area:'Bushey',tags:['Dairy','Snacks','Everyday'],rating:4.4,reviews:88,eta:[20,30],fee:1.49,freeOver:15,dist:1.1,open:true,offer:'',hrs:'Open until 10pm',tiles:['milk','snacks','household','essentials']}
    ]
  },

  post:{
    name:'Post Offices',title:'Post offices & parcel services near you',hue:4,icon:IC.box,
    modes:['Drop-off Slot','Home Collection'],
    searchPh:'Search post offices, Royal Mail, Evri, stamps or packing',
    promises:[
      [IC.tag,'Official Royal Mail & courier rates'],
      [IC.clock,'Skip the counter queue with a booked slot'],
      [IC.shield,'Digital proof-of-postage receipt']
    ],
    banners:[
      {cls:'hb-red',t:'Skip the Post Office queue',s:'Book a 2-minute parcel drop-off slot at your local branch',cta:'Book drop-off'},
      {cls:'hb-ink',t:'Doorstep parcel collection',s:'Local runner picks up & posts your parcel with photo receipt',cta:'Book pickup'},
      {cls:'hb-teal',t:'Boxes, tape & padded mailers',s:'Delivered in 20 mins or waiting for you at the counter',cta:'Shop packing'}
    ],
    tiles:[
      ['drop','Parcel Drop-off','📦',4],['royalmail','Royal Mail','✉️',352],['evri','Evri & DPD','🚚',210],
      ['stamps','Stamps','📮',18],['packing','Boxes & Tape','🧻',36],['returns','Returns & Labels','🏷️',168],
      ['passport','Passport & ID','🪪',235],['bills','Bill Pay & Cash','💷',145]
    ],
    stages:[
      {k:'placed',l:'Booking confirmed',s:'Reference & QR ready'},
      {k:'accepted',l:'Branch ready',s:'Counter slot reserved'},
      {k:'picking',l:'Parcel weighed & scanned',s:'Receipt uploaded to app'},
      {k:'out',l:'Handed to courier',s:'Tracking number active'},
      {k:'done',l:'Dispatched',s:'Proof of postage saved'}
    ],
    items:[
      {id:'p1',cat:'Parcel Services',name:'Royal Mail Tracked 48 (Small Parcel)',desc:'Up to 2kg · Includes printed label & receipt',price:3.39,unit:'2-day tracked',best:1,tile:'royalmail'},
      {id:'p2',cat:'Parcel Services',name:'Royal Mail Tracked 24 (Small Parcel)',desc:'Next-day aim · Full tracking & photo on delivery',price:4.29,unit:'Next day',best:1,tile:'royalmail'},
      {id:'p3',cat:'Parcel Services',name:'Evri / DPD Return Drop-off & Print',desc:'Show your QR code — we print the label & scan it',price:0.50,unit:'Instant scan',best:1,tile:'returns'},
      {id:'p4',cat:'Parcel Services',name:'Doorstep Parcel Pickup & Post',desc:'We collect from your door, post at branch & send receipt',price:2.99,unit:'Within 1 hr',tile:'drop'},
      {id:'p5',cat:'Stamps & Envelopes',name:'Book of 4 First Class Stamps',desc:'Barcoded UK 1st Class stamps',price:6.60,unit:'4 stamps',tile:'stamps'},
      {id:'p6',cat:'Packing Supplies',name:'Medium Cardboard Shipping Box + Tape',desc:'35×25×15cm sturdy double-wall + brown tape',price:3.49,unit:'Bundle',best:1,tile:'packing'},
      {id:'p7',cat:'Packing Supplies',name:'Padded Bubble Envelopes (5 pack)',desc:'A4 size self-seal mailers',price:2.95,unit:'5 pack',tile:'packing'},
      {id:'p8',cat:'Counter Services',name:'Digital Passport Photo + Code',desc:'UK HMPO approved digital code & 4 prints',price:9.99,unit:'5 mins',tile:'passport'}
    ],
    shops:[
      {id:'hb-p1',name:'Garston Post Office & Parcel Hub',area:'Garston',tags:['Royal Mail','Evri','DPD','Passport'],rating:4.8,reviews:163,eta:[10,20],fee:0,freeOver:0,dist:0.5,open:true,offer:'Free label printing today',hrs:'Open until 5:30pm',tiles:['drop','royalmail','evri','stamps','packing','returns','passport']},
      {id:'hb-p2',name:'Card & Post Centre Watford',area:'North Watford',tags:['Royal Mail','Packing','Stationery'],rating:4.7,reviews:112,eta:[15,25],fee:1.99,freeOver:15,dist:0.9,open:true,offer:'Free tape with any box',hrs:'Open until 6pm',tiles:['drop','royalmail','stamps','packing','returns']},
      {id:'hb-p3',name:'Leavesden Local Post & Collect+',area:'Leavesden',tags:['Evri','Collect+','Bill Pay','Late Hours'],rating:4.6,reviews:94,eta:[12,20],fee:0,freeOver:0,dist:0.4,open:true,offer:'Open until 9pm for parcels',hrs:'Open until 9pm',tiles:['drop','evri','returns','bills','packing']},
      {id:'hb-p4',name:'Bushey Heath Post Office',area:'Bushey',tags:['Royal Mail','International','Travel Money'],rating:4.5,reviews:76,eta:[15,25],fee:1.99,freeOver:20,dist:1.4,open:true,offer:'',hrs:'Open until 5:30pm',tiles:['royalmail','stamps','passport','bills']}
    ]
  },

  laundry:{
    name:'Laundry',title:'Laundry & dry cleaning near you',hue:206,icon:IC.shirt,
    modes:['Doorstep Pickup','Drop-off'],
    searchPh:'Search laundries, wash & fold, dry cleaning or ironing',
    promises:[
      [IC.tag,'Clear per-kg & per-item prices'],
      [IC.clock,'24-hour turnaround with live status'],
      [IC.shield,'No hidden pickup or bag fees']
    ],
    banners:[
      {cls:'hb-blue',t:'Wash, dry & fold in 24h',s:'We pick up from your door and return neatly folded',cta:'Book pickup'},
      {cls:'hb-teal',t:'5 Shirts Washed & Pressed £12',s:'Crisp collars, on hangers or folded for travel',cta:'View deal'},
      {cls:'hb-ink',t:'Duvet & Bedding Refresh',s:'Anti-allergen deep wash for king & double duvets',cta:'See prices'}
    ],
    tiles:[
      ['washfold','Wash & Fold','🧺',206],['dryclean','Dry Cleaning','🧥',235],['shirts','Shirt Pressing','👔',190],
      ['duvet','Duvets & Linen','🛏️',168],['suits','Suits & Coats','🤵',255],['repairs','Alterations','🪡',340],
      ['express','Same-Day Express','⚡',32],['curtains','Curtains & Rugs','🪟',145]
    ],
    stages:[
      {k:'placed',l:'Pickup booked',s:'Time slot confirmed'},
      {k:'accepted',l:'Driver collected',s:'Tagged & itemised'},
      {k:'picking',l:'Washing & pressing',s:'In care at local laundry'},
      {k:'out',l:'Out for return',s:'Freshly packed & on the way'},
      {k:'done',l:'Returned to you',s:'Fresh & ready to wear!'}
    ],
    items:[
      {id:'l1',cat:'Wash & Fold',name:'Service Wash, Dry & Fold (up to 6kg)',desc:'Mixed colours separated · Bio or Non-Bio',price:14.50,unit:'24h turnaround',best:1,tile:'washfold'},
      {id:'l2',cat:'Wash & Fold',name:'Large Family Load (up to 10kg)',desc:'Washed, tumble-dried & neatly folded',price:21.00,unit:'24h turnaround',tile:'washfold'},
      {id:'l3',cat:'Shirts & Ironing',name:'5 Shirts Washed & Pressed',desc:'Returned on hangers · Crisp collar finish',price:12.00,unit:'24h turnaround',best:1,tile:'shirts'},
      {id:'l4',cat:'Dry Cleaning',name:'2-Piece Suit Dry Clean',desc:'Jacket & trousers · Stain check included',price:14.00,unit:'48h turnaround',best:1,tile:'suits'},
      {id:'l5',cat:'Dry Cleaning',name:'Winter Coat / Trench Dry Clean',desc:'Gentle solvent clean & steam finish',price:13.50,unit:'48h turnaround',tile:'dryclean'},
      {id:'l6',cat:'Duvets & Bedding',name:'Double / King Duvet Wash',desc:'Deep hygienic wash & fluff dry',price:18.00,unit:'48h turnaround',best:1,tile:'duvet'},
      {id:'l7',cat:'Alterations & Repairs',name:'Trouser Hemming / Shortening',desc:'Pinned or measured to your length',price:11.00,unit:'2–3 days',tile:'repairs'},
      {id:'l8',cat:'Express',name:'Same-Day Express Add-on',desc:'Collected by 10am, returned by 7pm',price:5.00,unit:'Same day',tile:'express'}
    ],
    shops:[
      {id:'hb-l1',name:'FreshPress Laundry & Dry Cleaners',area:'Watford Town',tags:['Wash & Fold','Dry Clean','24h'],rating:4.9,reviews:208,eta:[24,24],etaUnit:'hrs',fee:0,freeOver:0,dist:0.7,open:true,offer:'Free doorstep pickup over £15',hrs:'Open until 7pm',tiles:['washfold','dryclean','shirts','suits','duvet','express']},
      {id:'hb-l2',name:'Garston Bubbles Launderette',area:'Garston',tags:['Service Wash','Duvets','Ironing'],rating:4.7,reviews:131,eta:[24,24],etaUnit:'hrs',fee:1.99,freeOver:20,dist:0.5,open:true,offer:'15% off first wash',hrs:'Open until 8pm',tiles:['washfold','shirts','duvet','express']},
      {id:'hb-l3',name:'Savile Care Dry Cleaning & Tailors',area:'Bushey',tags:['Suits','Alterations','Curtains'],rating:4.8,reviews:97,eta:[24,48],etaUnit:'hrs',fee:2.49,freeOver:25,dist:1.2,open:true,offer:'Free minor button repair',hrs:'Open until 6pm',tiles:['dryclean','suits','repairs','curtains']},
      {id:'hb-l4',name:'EcoSteam Laundry Watford',area:'Oxhey',tags:['Eco-Friendly','Non-Bio','Same-Day'],rating:4.6,reviews:64,eta:[12,24],etaUnit:'hrs',fee:0,freeOver:0,dist:1.0,open:true,offer:'Free pickup & return',hrs:'Open until 7:30pm',tiles:['washfold','dryclean','shirts','express']}
    ]
  },

  pharm:{
    name:'Pharmacy',title:'Pharmacies & health near you',hue:198,icon:IC.cross,
    modes:['Delivery','Collection'],
    searchPh:'Search pharmacies, paracetamol, cold & flu or baby care',
    promises:[
      [IC.tag,'High-street chemist prices'],
      [IC.shield,'Pharmacist-checked local orders'],
      [IC.clock,'Discreet 25–35 min delivery']
    ],
    banners:[
      {cls:'hb-teal',t:'Pharmacy essentials in 30 mins',s:'Pain relief, cold & flu, first aid & baby care from your local chemist',cta:'Shop health'},
      {cls:'hb-blue',t:'Free local delivery over £15',s:'No platform markup on everyday medicines',cta:'See offers'}
    ],
    tiles:[
      ['pain','Pain & Fever','💊',198],['cold','Cold & Flu','🤧',215],['firstaid','First Aid','🩹',4],
      ['vitamins','Vitamins','🍊',32],['baby','Baby Care','🍼',325],['skin','Skincare','🧴',168]
    ],
    stages:[
      {k:'placed',l:'Order placed',s:'Sent to local pharmacy'},
      {k:'accepted',l:'Pharmacist approved',s:'Checked & picked'},
      {k:'picking',l:'Discreetly sealed',s:'Tamper-evident bag'},
      {k:'out',l:'Out for delivery',s:'Local rider on the way'},
      {k:'done',l:'Delivered',s:'Get well soon!'}
    ],
    items:[
      {id:'ph1',cat:'Pain & Fever',name:'Paracetamol 500mg Caplets (16)',desc:'Fast relief for headaches & fever',price:0.95,unit:'16 pack',best:1,tile:'pain'},
      {id:'ph2',cat:'Cold & Flu',name:'Lemsip Max Cold & Flu Lemon (10)',desc:'Hot soothing drink sachets',price:5.25,unit:'10 sachets',best:1,tile:'cold'},
      {id:'ph3',cat:'First Aid',name:'Elastoplast Fabric Plasters (20)',desc:'Assorted waterproof strips',price:2.60,unit:'20 pack',tile:'firstaid'},
      {id:'ph4',cat:'Vitamins',name:'Vitamin D3 1000IU (90 tablets)',desc:'Daily immune & bone support',price:4.99,unit:'90 tabs',tile:'vitamins'},
      {id:'ph5',cat:'Baby Care',name:'Calpol Infant Suspension 100ml',desc:'Sugar-free strawberry 2+ months',price:4.20,unit:'100ml',best:1,tile:'baby'},
      {id:'ph6',cat:'Skincare',name:'E45 Moisturising Cream 125g',desc:'For dry & sensitive skin',price:5.50,unit:'125g',tile:'skin'}
    ],
    shops:[
      {id:'hb-ph1',name:'Cassio Pharmacy',area:'Cassiobury',tags:['Chemist','Baby','Skincare'],rating:4.8,reviews:156,eta:[20,30],fee:1.49,freeOver:15,dist:0.7,open:true,offer:'Free delivery over £15',hrs:'Open until 7pm',tiles:['pain','cold','firstaid','vitamins','baby','skin']},
      {id:'hb-ph2',name:'Garston Chemist',area:'Garston',tags:['Health','First Aid','Toiletries'],rating:4.7,reviews:119,eta:[18,28],fee:0,freeOver:0,dist:0.5,open:true,offer:'Free local delivery',hrs:'Open until 6:30pm',tiles:['pain','cold','firstaid','baby']},
      {id:'hb-ph3',name:'Well Pharmacy Oxhey',area:'Oxhey',tags:['Chemist','Vitamins','Beauty'],rating:4.5,reviews:82,eta:[25,35],fee:1.99,freeOver:18,dist:1.1,open:true,offer:'',hrs:'Open until 6pm',tiles:['pain','vitamins','skin']}
    ]
  },

  groc:{
    name:'Grocery',title:'Local grocers & world foods near you',hue:104,icon:IC.cart,
    modes:['Delivery','Collection'],
    searchPh:'Search grocers, fresh veg, basmati rice, spices or halal meat',
    promises:[
      [IC.tag,'Real local grocer prices'],
      [IC.shield,'Freshly picked to order'],
      [IC.clock,'25–40 min doorstep delivery']
    ],
    banners:[
      {cls:'hb-teal',t:'Fresh fruit, veg & world foods',s:'Asian, Polish, Mediterranean & local greengrocers',cta:'Browse grocers'},
      {cls:'hb-amber',t:'Free delivery over £25',s:'Heavy rice & oil bags carried to your door',cta:'Shop staples'}
    ],
    tiles:[
      ['veg','Fruit & Veg','🥦',104],['rice','Rice & Grains','🌾',38],['spices','Spices & Masalas','🌶️',12],
      ['meat','Fresh & Halal Meat','🥩',4],['world','World Snacks','🥟',28],['oils','Oils & Ghee','🫒',84]
    ],
    stages:[
      {k:'placed',l:'Order placed',s:'Sent to local grocer'},
      {k:'accepted',l:'Grocer confirmed',s:'Picking fresh produce'},
      {k:'picking',l:'Packing bags',s:'Heavy & fragile separated'},
      {k:'out',l:'Out for delivery',s:'Driver on the way'},
      {k:'done',l:'Delivered',s:'Fresh at your door!'}
    ],
    items:[
      {id:'g1',cat:'Fruit & Veg',name:'Fresh Coriander, Ginger & Chillies Bundle',desc:'Hand-picked today',price:2.40,unit:'Bundle',best:1,tile:'veg'},
      {id:'g2',cat:'Rice & Grains',name:'Tilda Pure Basmati Rice 5kg',desc:'Aged extra-long grain',price:11.99,unit:'5kg',best:1,tile:'rice'},
      {id:'g3',cat:'Spices & Masalas',name:'MDH Garam Masala 100g',desc:'Aromatic whole-spice blend',price:1.85,unit:'100g',tile:'spices'},
      {id:'g4',cat:'Fresh & Halal Meat',name:'Fresh Halal Chicken Breast 1kg',desc:'Butcher-prepared daily',price:6.99,unit:'1kg',best:1,tile:'meat'},
      {id:'g5',cat:'Oils & Ghee',name:'Pure Butter Ghee 500g',desc:'Rich traditional ghee',price:5.99,unit:'500g',tile:'oils'},
      {id:'g6',cat:'World Snacks',name:'Fresh Samosas (4 pack)',desc:'Crispy vegetable samosas',price:3.50,unit:'4 pack',tile:'world'}
    ],
    shops:[
      {id:'hb-g1',name:'Al-Madina Supermarket',area:'North Watford',tags:['World Foods','Halal','Fresh Veg'],rating:4.8,reviews:241,eta:[25,35],fee:1.99,freeOver:25,dist:0.8,open:true,offer:'Free delivery over £25',hrs:'Open until 9pm',tiles:['veg','rice','spices','meat','oils','world']},
      {id:'hb-g2',name:'Fresh Fields Greengrocer',area:'Abbots Langley',tags:['Fruit & Veg','Local Produce'],rating:4.7,reviews:128,eta:[20,30],fee:1.49,freeOver:20,dist:0.6,open:true,offer:'10% off veg boxes',hrs:'Open until 7pm',tiles:['veg','oils']},
      {id:'hb-g3',name:'Asian Food Centre',area:'Watford Town',tags:['Spices','Rice','South Indian'],rating:4.6,reviews:174,eta:[25,38],fee:1.99,freeOver:25,dist:1.1,open:true,offer:'',hrs:'Open until 9pm',tiles:['rice','spices','world','oils']}
    ]
  },

  off:{
    name:'Off-licence',title:'Off-licences & drinks near you',hue:345,icon:IC.bottle,
    modes:['Delivery','Collection'],
    searchPh:'Search wine, beer, spirits, mixers or ice',
    promises:[
      [IC.tag,'Shop-shelf prices'],
      [IC.shield,'Challenge 25 verified at door'],
      [IC.clock,'Chilled 20–30 min delivery']
    ],
    banners:[
      {cls:'hb-ink',t:'Chilled drinks in 25 mins',s:'Craft beer, wine, spirits & mixers from local off-licences',cta:'Shop drinks'}
    ],
    tiles:[
      ['beer','Lager & Beer','🍺',38],['wine','Wine','🍷',345],['spirits','Spirits','🥃',24],
      ['mixers','Mixers & Ice','🧊',200],['snacks','Bar Snacks','🥜',30]
    ],
    stages:[
      {k:'placed',l:'Order placed',s:'Sent to off-licence'},
      {k:'accepted',l:'Shop confirmed',s:'Pulling chilled bottles'},
      {k:'picking',l:'Packed safely',s:'Ready for courier'},
      {k:'out',l:'Out for delivery',s:'Have ID ready (18+)'},
      {k:'done',l:'Delivered',s:'Cheers!'}
    ],
    items:[
      {id:'o1',cat:'Beer',name:'Peroni Nastro Azzurro (4x330ml)',desc:'Chilled · 18+ Challenge 25',price:6.50,unit:'4 pack',best:1,tile:'beer'},
      {id:'o2',cat:'Wine',name:'Marlborough Sauvignon Blanc 750ml',desc:'Crisp New Zealand white · 18+',price:9.99,unit:'750ml',best:1,tile:'wine'},
      {id:'o3',cat:'Mixers & Ice',name:'Fever-Tree Indian Tonic (4x200ml)',desc:'Chilled glass bottles',price:3.50,unit:'4 pack',tile:'mixers'},
      {id:'o4',cat:'Mixers & Ice',name:'Party Ice Cubes 2kg',desc:'Kept frozen until dispatch',price:1.50,unit:'2kg',tile:'mixers'}
    ],
    shops:[
      {id:'hb-o1',name:'Cellar Door Wines',area:'Watford Town',tags:['Wine','Craft Beer','Chilled'],rating:4.8,reviews:118,eta:[20,30],fee:1.99,freeOver:20,dist:0.9,open:true,offer:'Free ice with £20+',hrs:'Open until 11pm',tiles:['beer','wine','spirits','mixers','snacks']},
      {id:'hb-o2',name:'Garston Off Licence',area:'Garston',tags:['Late Night','Beer','Mixers'],rating:4.6,reviews:95,eta:[15,25],fee:1.49,freeOver:15,dist:0.5,open:true,offer:'',hrs:'Open until midnight',tiles:['beer','wine','mixers','snacks']}
    ]
  },

  bake:{
    name:'Bakery',title:'Bakeries & cafés near you',hue:34,icon:IC.bread,
    modes:['Delivery','Collection'],
    searchPh:'Search sourdough, croissants, cakes or fresh coffee',
    promises:[
      [IC.tag,'Baked fresh this morning'],
      [IC.shield,'Zero platform markup'],
      [IC.clock,'Warm delivery or quick pickup']
    ],
    banners:[
      {cls:'hb-amber',t:'Freshly baked every morning',s:'Artisan loaves, pastries & barista coffee from local bakeries',cta:'Order fresh'}
    ],
    tiles:[
      ['bread','Sourdough & Loaves','🥖',34],['pastry','Croissants','🥐',28],['cakes','Cakes','🍰',335],['coffee','Fresh Coffee','☕',22]
    ],
    stages:[
      {k:'placed',l:'Order placed',s:'Sent to bakery'},
      {k:'accepted',l:'Bakery confirmed',s:'Boxing fresh bakes'},
      {k:'picking',l:'Packed warm',s:'Ready for rider'},
      {k:'out',l:'Out for delivery',s:'On the way'},
      {k:'done',l:'Delivered',s:'Enjoy!'}
    ],
    items:[
      {id:'b1',cat:'Loaves',name:'Country Sourdough Loaf',desc:'36-hour slow ferment, baked at 5am',price:4.20,unit:'800g',best:1,tile:'bread'},
      {id:'b2',cat:'Pastries',name:'All-Butter Croissant (2 pack)',desc:'Flaky & warm',price:4.50,unit:'2 pack',best:1,tile:'pastry'},
      {id:'b3',cat:'Cakes',name:'Victoria Sponge Slice',desc:'Strawberry jam & fresh cream',price:3.80,unit:'Slice',tile:'cakes'},
      {id:'b4',cat:'Coffee',name:'Flat White (Oat or Dairy)',desc:'Double espresso, locally roasted',price:3.40,unit:'Regular',tile:'coffee'}
    ],
    shops:[
      {id:'hb-b1',name:'Crust & Crumb Bakery',area:'Cassiobury',tags:['Sourdough','Pastries','Coffee'],rating:4.9,reviews:189,eta:[18,28],fee:1.49,freeOver:15,dist:0.7,open:true,offer:'Free coffee over £15',hrs:'Open until 4pm',tiles:['bread','pastry','cakes','coffee']},
      {id:'hb-b2',name:'Patisserie Rose',area:'Bushey',tags:['Cakes','Croissants','Patisserie'],rating:4.8,reviews:142,eta:[20,32],fee:1.99,freeOver:20,dist:1.1,open:true,offer:'',hrs:'Open until 5pm',tiles:['pastry','cakes','coffee']}
    ]
  },

  flower:{
    name:'Flowers & Gifts',title:'Local florists & gift shops near you',hue:328,icon:IC.flower,
    modes:['Same-Day Delivery','Collection'],
    searchPh:'Search bouquets, plants, birthday gifts or cards',
    promises:[
      [IC.tag,'Hand-tied by a local florist'],
      [IC.shield,'Never crushed in a courier box'],
      [IC.clock,'Same-day local delivery']
    ],
    banners:[
      {cls:'hb-pink',t:'Same-day hand-tied bouquets',s:'Freshly arranged by your local florist, delivered upright',cta:'Send flowers'}
    ],
    tiles:[
      ['bouquet','Bouquets','💐',328],['plants','Plants','🪴',132],['cards','Cards','💌',16],['gifts','Chocolates & Gifts','🎁',270]
    ],
    stages:[
      {k:'placed',l:'Order placed',s:'Sent to local florist'},
      {k:'accepted',l:'Florist arranging',s:'Hand-tying fresh stems'},
      {k:'picking',l:'Wrapped & card written',s:'Ready for delivery'},
      {k:'out',l:'Out for delivery',s:'Carried upright by driver'},
      {k:'done',l:'Delivered',s:'Handed over fresh!'}
    ],
    items:[
      {id:'f1',cat:'Bouquets',name:'Seasonal Florist’s Choice Bouquet',desc:'Hand-tied in water with gift wrap & note',price:28.00,unit:'Same-day',best:1,tile:'bouquet'},
      {id:'f2',cat:'Plants',name:'Ceramic Potted Peace Lily',desc:'Easy-care indoor plant',price:18.50,unit:'14cm pot',tile:'plants'},
      {id:'f3',cat:'Cards & Gifts',name:'Artisan Truffle Box + Greeting Card',desc:'Handwritten message included',price:11.00,unit:'Gift set',best:1,tile:'gifts'}
    ],
    shops:[
      {id:'hb-f1',name:'Petal & Stem Florist',area:'Watford Town',tags:['Bouquets','Same-Day','Plants'],rating:4.9,reviews:134,eta:[45,75],fee:2.99,freeOver:35,dist:0.9,open:true,offer:'Free handwritten card',hrs:'Open until 6pm',tiles:['bouquet','plants','cards','gifts']}
    ]
  }
};

const HUB_ORDER=['conv','post','laundry','pharm','groc','off','bake','flower'];

/* State */
const ST={cat:'conv',mode:0,q:'',tile:'',chips:new Set(),sort:'rec',shopTab:'items',shopQ:'',
  cart:{shopId:'',cat:'',items:{},note:''},
  orders:{},timer:null};

try{const saved=JSON.parse(localStorage.nb_hub_orders||'{}');if(saved&&typeof saved==='object')ST.orders=saved}catch(_){}
const saveOrders=()=>{try{localStorage.nb_hub_orders=JSON.stringify(ST.orders)}catch(_){}};

/* Merge real ShopNip shops matching this hub type + localhost demo shops */
function hubShops(cat){
  const h=HUBS[cat]||HUBS.conv;
  const real=[];
  if(window.S&&Array.isArray(S.shops)){
    S.shops.forEach(s=>{
      const t=window.MasterCats&&MasterCats.shopTypeOf?MasterCats.shopTypeOf(s):'';
      const txt=[s.name,s.category,s.shop_type].join(' ').toLowerCase();
      const match=(cat==='post'&&/post office|parcel|stationer/.test(txt))||(cat==='laundry'&&/laundr|dry clean/.test(txt))||(t===cat);
      if(!match)return;
      const avg=window.Social&&Social.avg?Social.avg(s.id):null;
      real.push({
        id:String(s.id),real:true,name:s.name,area:s.area||s.city||'Local',
        tags:[s.category||h.name],rating:avg&&avg.n?+avg.v:4.7,reviews:avg&&avg.n?avg.n:0,
        eta:[20,35],fee:+(s.delivery_fee||0),freeOver:+(s.free_delivery_over||20),
        dist:s.dist?+s.dist:0.8,open:s.is_open!==false,offer:'',hrs:'Open today',
        cover:s.cover_url||s.logo_url||'',tiles:h.tiles.slice(0,4).map(x=>x[0])
      });
    });
  }
  return DEMO?[...real,...h.shops]:real;
}

function shopItems(cat,shop){
  const h=HUBS[cat]||HUBS.conv;
  if(shop&&shop.real&&window.S&&Array.isArray(S.L)){
    const prods=S.L.filter(p=>String(p.shop_id)===String(shop.id));
    if(prods.length)return prods.map(p=>({
      id:String(p.id),cat:p.category||'Popular',name:p.name,desc:p.description||'',
      price:+(p.price||0),unit:p.unit||'',best:p.featured?1:0,img:p.image_url||'',realProd:p
    }));
  }
  return h.items;
}

const rate=(v,n)=>v?`<span class="fd-rate${v<3.5?' is-lo':v<4?' is-mid':''}">${STAR}${(+v).toFixed(1)}</span>${n?`<span class="fd-rc">(${n})</span>`:''}`:'<span class="fd-rate is-new">New</span>';
const etaTxt=s=>s.etaUnit==='hrs'?(s.eta[0]===s.eta[1]?s.eta[0]+'h turnaround':s.eta[0]+'–'+s.eta[1]+'h'):(s.eta[0]+'–'+s.eta[1]+' min');
const arrows=id=>`<div class="fd-arrows"><button type="button" data-fd-scroll="${id}" data-dir="-1" aria-label="Scroll left">${ico('M15 6l-6 6 6 6',18)}</button><button type="button" data-fd-scroll="${id}" data-dir="1" aria-label="Scroll right">${ico(IC.chev,18)}</button></div>`;

function switcher(active){
  return `<div class="hb-sw fd-cus" id="hb-sw">
    <button type="button" class="hb-pill" data-go="/food">${ico('M7 2v9a2 2 0 0 0 4 0V2M9 11v11M17 2c-2 0-3 3-3 6s1 4 3 4v10',15)} Restaurants</button>
    ${HUB_ORDER.map(k=>`<button type="button" class="hb-pill${k===active?' on':''}" data-hb-cat="${k}">${ico(HUBS[k].icon,15)} ${esc(HUBS[k].name)}</button>`).join('')}
  </div>`;
}

function shopCard(cat,s,compact){
  const h=HUBS[cat];
  const img=s.cover?`<img src="${esc(s.cover)}" alt="" loading="lazy">`
    :`<div class="hb-art" style="--h:${h.hue}">${ico(h.icon,44)}<span>${esc(s.area)}</span></div>`;
  return `<article class="fd-card${compact?' is-rail':''}" data-hb-shop="${esc(s.id)}" data-hb-cat="${cat}">
    <div class="fd-cimg">${img}${s.offer?`<span class="fd-offer">${esc(s.offer)}</span>`:''}</div>
    <div class="fd-cbody">
      <div class="fd-crow"><h3>${esc(s.name)}</h3>${rate(s.rating,s.reviews)}</div>
      <div class="fd-cmeta">${ico(IC.clock,13)} ${etaTxt(s)} · ${s.dist.toFixed(1)} mi · ${s.fee?money(s.fee)+' fee':'Free'}</div>
      <div class="fd-ctags">${esc(s.tags.join(' · '))}</div>
    </div>
  </article>`;
}

function renderHome(cat){
  const h=HUBS[cat]||HUBS.conv;
  const all=hubShops(cat);
  let list=all.filter(s=>{
    if(ST.tile&&!(s.tiles||[]).includes(ST.tile))return false;
    if(ST.q){
      const q=ST.q.toLowerCase();
      const inShop=(s.name+' '+s.area+' '+s.tags.join(' ')).toLowerCase().includes(q);
      const inItems=h.items.some(i=>(i.name+' '+i.cat+' '+i.desc).toLowerCase().includes(q));
      if(!inShop&&!inItems)return false;
    }
    if(ST.chips.has('open')&&!s.open)return false;
    if(ST.chips.has('top')&&s.rating<4.7)return false;
    if(ST.chips.has('free')&&s.fee>0)return false;
    if(ST.chips.has('offer')&&!s.offer)return false;
    return true;
  });
  if(ST.sort==='rating')list.sort((a,b)=>b.rating-a.rating);
  else if(ST.sort==='fast')list.sort((a,b)=>a.eta[0]-b.eta[0]);
  else if(ST.sort==='dist')list.sort((a,b)=>a.dist-b.dist);

  const pc=(window.S&&S.pc)||'Set your postcode';
  const topRated=[...all].sort((a,b)=>b.rating-a.rating).slice(0,6);
  const railHtml=(id,title,sub,arr)=>arr.length?`<section class="fd-sec"><div class="fd-sh"><div><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div>${arrows(id)}</div><div class="fd-rail" id="${id}">${arr.map(s=>shopCard(cat,s,true)).join('')}</div></section>`:'';

  return `<div class="fd hb" style="--hb-h:${h.hue}">
    <div class="fd-top"><div class="fd-wrap">
      ${switcher(cat)}
      <div class="fd-bar">
        <button type="button" class="fd-loc" data-go="/shops">${ico(IC.pin,18)}<span><b>${esc(h.modes[ST.mode])}</b><em>${esc(pc)}</em></span></button>
        <div class="fd-mode">
          <button type="button" class="${ST.mode===0?'on':''}" data-hb-mode="0">${esc(h.modes[0])}</button>
          <button type="button" class="${ST.mode===1?'on':''}" data-hb-mode="1">${esc(h.modes[1])}</button>
        </div>
      </div>
      <div class="fd-search">${ico(IC.search,18)}<input id="hb-q" type="search" value="${esc(ST.q)}" placeholder="${esc(h.searchPh)}" autocomplete="off">${ST.q?'<button type="button" class="fd-x" data-hb-clr="1" aria-label="Clear">×</button>':''}</div>
    </div></div>

    <div class="fd-wrap">
      <div class="fd-promise">${h.promises.map(([d,t])=>`<span>${ico(d,14)} ${esc(t)}</span>`).join('')}</div>

      <div class="fd-banners">${h.banners.map(b=>`<div class="fd-ban ${b.cls}"><b>${esc(b.t)}</b><p>${esc(b.s)}</p><span>${esc(b.cta)} ›</span></div>`).join('')}</div>

      <section class="fd-sec">
        <div class="fd-sh"><div><h2>What do you need?</h2></div>${arrows('hb-tiles')}</div>
        <div class="fd-cus" id="hb-tiles">
          ${h.tiles.map(([k,n,em,hue])=>`<button type="button" class="fd-cuo hb-tile${ST.tile===k?' on':''}" data-hb-tile="${k}" style="--th:${hue}"><span class="hb-em">${em}</span><b>${esc(n)}</b></button>`).join('')}
        </div>
      </section>

      ${!ST.q&&!ST.tile&&!ST.chips.size?railHtml('hb-rail-top','Top rated '+h.name.toLowerCase(),'Real reviews from local orders',topRated):''}

      <section class="fd-sec">
        <div class="fd-sh"><div><h2>${ST.tile?esc(h.tiles.find(x=>x[0]===ST.tile)?.[1]||h.name):esc(h.title)}</h2><p>${list.length} local ${list.length===1?'place':'places'} · Never paid-ranked</p></div>
          ${ST.tile||ST.q||ST.chips.size?'<button type="button" class="fd-clear" data-hb-reset="1">Clear filters</button>':''}
        </div>
        <div class="fd-chips">
          ${[['open','Open now'],['top','Rated 4.7+'],['free','Free delivery/pickup'],['offer','Offers']].map(([k,l])=>`<button type="button" class="fd-chip${ST.chips.has(k)?' on':''}" data-hb-chip="${k}">${l}</button>`).join('')}
          <select class="fd-sort" id="hb-sort" aria-label="Sort">
            <option value="rec"${ST.sort==='rec'?' selected':''}>Sort: Recommended</option>
            <option value="rating"${ST.sort==='rating'?' selected':''}>Highest rated</option>
            <option value="fast"${ST.sort==='fast'?' selected':''}>Fastest</option>
            <option value="dist"${ST.sort==='dist'?' selected':''}>Nearest</option>
          </select>
        </div>
        ${list.length?`<div class="fd-grid">${list.map(s=>shopCard(cat,s,false)).join('')}</div>`
          :`<div class="fd-empty"><h3>No matching ${esc(h.name.toLowerCase())}</h3><p>Try clearing a filter or searching another item.</p><button type="button" class="fd-btn" data-hb-reset="1">Show all</button></div>`}
      </section>
    </div>
    ${cartBar()}
  </div>`;
}

function renderShop(cat,id){
  const h=HUBS[cat]||HUBS.conv;
  const shop=hubShops(cat).find(s=>String(s.id)===String(id));
  if(!shop)return `<div class="fd"><div class="fd-wrap"><div class="fd-empty"><h3>Shop not found</h3><button type="button" class="fd-btn" data-hb-cat="${cat}">Back to ${esc(h.name)}</button></div></div></div>`;
  const items=shopItems(cat,shop);
  const filtered=ST.shopQ?items.filter(i=>(i.name+' '+i.cat+' '+i.desc).toLowerCase().includes(ST.shopQ.toLowerCase())):items;
  const groups={};
  filtered.forEach(i=>{(groups[i.cat]=groups[i.cat]||[]).push(i)});

  const qtyOf=iid=>ST.cart.shopId===shop.id?(ST.cart.items[iid]||0):0;

  return `<div class="fd hb" style="--hb-h:${h.hue}">
    <div class="fd-top"><div class="fd-wrap">
      <div class="fd-rtop">
        <button type="button" class="fd-back" data-hb-cat="${cat}">${ico(IC.back,18)} ${esc(h.name)}</button>
        <div class="fd-mode">
          <button type="button" class="${ST.mode===0?'on':''}" data-hb-mode="0">${esc(h.modes[0])}</button>
          <button type="button" class="${ST.mode===1?'on':''}" data-hb-mode="1">${esc(h.modes[1])}</button>
        </div>
      </div>
    </div></div>

    <div class="fd-wrap">
      <div class="fd-rcard">
        <div class="fd-rhead">
          <div>
            <h1>${esc(shop.name)}</h1>
            <p class="fd-rsub">${esc(shop.tags.join(' · '))} · ${esc(shop.area)}</p>
          </div>
          <div class="fd-rrate">${rate(shop.rating,shop.reviews)}</div>
        </div>
        <div class="fd-rmeta">
          <span>${ico(IC.clock,14)} ${etaTxt(shop)}</span>
          <span>${ico(IC.pin,14)} ${shop.dist.toFixed(1)} mi</span>
          <span>${ico(IC.shield,14)} ${shop.fee?money(shop.fee)+' fee':'Free'} · £0 platform fee</span>
          <span>${esc(shop.hrs)}</span>
        </div>
        ${shop.offer?`<div class="fd-deals"><span class="fd-deal">${ico(IC.tag,14)} <b>${esc(shop.offer)}</b></span></div>`:''}
      </div>

      <div class="fd-tabs">
        <button type="button" class="${ST.shopTab==='items'?'on':''}" data-hb-tab="items">Services & Items (${items.length})</button>
        <button type="button" class="${ST.shopTab==='reviews'?'on':''}" data-hb-tab="reviews">Verified Reviews (${shop.reviews})</button>
      </div>

      ${ST.shopTab==='items'?`
        <div class="fd-search" style="margin:12px 0 18px">${ico(IC.search,18)}<input id="hb-sq" type="search" value="${esc(ST.shopQ)}" placeholder="Search in ${esc(shop.name)}..."></div>
        ${Object.entries(groups).map(([g,arr])=>`
          <details class="fd-cat" open>
            <summary><span>${esc(g)} (${arr.length})</span></summary>
            <div class="fd-dishes">
              ${arr.map(d=>{const q=qtyOf(d.id);return `<div class="fd-dish">
                <div class="fd-dinfo">
                  ${d.best?'<span class="fd-best">Popular</span>':''}
                  <h4>${esc(d.name)}</h4>
                  <div class="fd-dprice">${money(d.price)}${d.unit?` <em class="hb-unit">· ${esc(d.unit)}</em>`:''}</div>
                  ${d.desc?`<p>${esc(d.desc)}</p>`:''}
                </div>
                <div class="fd-dact">
                  ${q?`<div class="fd-step"><button type="button" data-hb-add="${esc(d.id)}" data-hb-shop="${esc(shop.id)}" data-hb-cat="${cat}" data-d="-1">−</button><b>${q}</b><button type="button" data-hb-add="${esc(d.id)}" data-hb-shop="${esc(shop.id)}" data-hb-cat="${cat}" data-d="1">+</button></div>`
                    :`<button type="button" class="fd-add" data-hb-add="${esc(d.id)}" data-hb-shop="${esc(shop.id)}" data-hb-cat="${cat}" data-d="1">ADD</button>`}
                </div>
              </div>`}).join('')}
            </div>
          </details>`).join('')}
      `:`
        <div class="fd-revs">
          <div class="fd-rsum"><b>${shop.rating.toFixed(1)}</b><span>${STAR} Verified local orders only · No paid reviews</span></div>
          ${[
            ['Priya M.','5.0','2 days ago','Super quick and exact shop prices — zero hidden fees.'],
            ['David K.','5.0','Last week','Live tracking was accurate to the minute. Will use again.'],
            ['Hannah R.','4.5','2 weeks ago','Really helpful local staff and smooth handover.']
          ].map(([u,r,d,t])=>`<div class="fd-rev"><div class="fd-rev-h"><b>${u}</b><span class="fd-ver">${ico(IC.check,12)} Verified order</span><span class="fd-rate">${STAR}${r}</span><em>${d}</em></div><p>${t}</p></div>`).join('')}
        </div>
      `}
    </div>
    ${cartBar()}
  </div>`;
}

function cartTotals(){
  const {cat,shopId,items}=ST.cart;
  if(!shopId||!cat)return null;
  const shop=hubShops(cat).find(s=>String(s.id)===String(shopId));
  if(!shop)return null;
  const all=shopItems(cat,shop);
  const lines=Object.entries(items).filter(([,q])=>q>0).map(([id,q])=>{
    const it=all.find(x=>String(x.id)===String(id));
    return it?{...it,q,sub:it.price*q}:null;
  }).filter(Boolean);
  if(!lines.length)return null;
  const sub=lines.reduce((a,b)=>a+b.sub,0);
  const count=lines.reduce((a,b)=>a+b.q,0);
  const free=ST.mode===1||(shop.freeOver&&sub>=shop.freeOver);
  const fee=free?0:shop.fee;
  return {cat,shop,lines,sub,count,fee,total:sub+fee};
}

function cartBar(){
  const c=cartTotals();
  if(!c)return '';
  return `<div class="fd-cbar"><div class="fd-wrap fd-cbar-in">
    <div><b>${c.count} ${c.count===1?'item':'items'} · ${money(c.total)}</b><span>${esc(c.shop.name)} · £0 platform fee</span></div>
    <button type="button" class="fd-btn" data-go="/hub/${c.cat}/cart">View basket ›</button>
  </div></div>`;
}

function renderCart(cat){
  const c=cartTotals();
  const h=HUBS[cat]||HUBS.conv;
  if(!c)return `<div class="fd"><div class="fd-wrap"><div class="fd-empty"><h3>Your basket is empty</h3><p>Add items or services from a local ${esc(h.name.toLowerCase())} shop.</p><button type="button" class="fd-btn" data-hb-cat="${cat}">Browse ${esc(h.name)}</button></div></div></div>`;
  return `<div class="fd hb" style="--hb-h:${h.hue}">
    <div class="fd-top"><div class="fd-wrap"><button type="button" class="fd-back" data-hb-shop="${esc(c.shop.id)}" data-hb-cat="${c.cat}">${ico(IC.back,18)} ${esc(c.shop.name)}</button></div></div>
    <div class="fd-wrap fd-cart">
      <h1>${esc(h.modes[ST.mode])} basket</h1>
      <div class="fd-box">
        ${c.lines.map(l=>`<div class="fd-cline">
          <div><b>${esc(l.name)}</b><em>${money(l.price)} each</em></div>
          <div class="fd-step"><button type="button" data-hb-add="${esc(l.id)}" data-hb-shop="${esc(c.shop.id)}" data-hb-cat="${c.cat}" data-d="-1">−</button><b>${l.q}</b><button type="button" data-hb-add="${esc(l.id)}" data-hb-shop="${esc(c.shop.id)}" data-hb-cat="${c.cat}" data-d="1">+</button></div>
          <span class="fd-clsub">${money(l.sub)}</span>
        </div>`).join('')}
      </div>
      <div class="fd-box">
        <label class="fd-lbl" for="hb-note">Notes for ${esc(c.shop.name)}</label>
        <input id="hb-note" class="fd-inp" value="${esc(ST.cart.note)}" placeholder="e.g. Ring bell, delicate wash, parcel label code...">
      </div>
      <div class="fd-box fd-bill">
        <h3>Itemised bill (zero hidden fees)</h3>
        <div><span>Items / Services</span><b>${money(c.sub)}</b></div>
        <div><span>${esc(h.modes[ST.mode])} fee</span><b>${c.fee?money(c.fee):'<em style="color:#0a7d44;font-style:normal">FREE</em>'}</b></div>
        <div><span>Platform fee</span><b style="color:#0a7d44">£0.00</b></div>
        <div><span>Packaging / service fee</span><b style="color:#0a7d44">£0.00</b></div>
        <div class="fd-btot"><span>Total to pay</span><b>${money(c.total)}</b></div>
      </div>
      <button type="button" class="fd-btn fd-btn-lg" data-hb-place="1">Place demo order · ${money(c.total)}</button>
    </div>
  </div>`;
}

function renderTrack(cat,oid){
  const o=ST.orders[oid];
  const h=HUBS[cat]||HUBS.conv;
  if(!o)return `<div class="fd"><div class="fd-wrap"><div class="fd-empty"><h3>Order not found</h3><button type="button" class="fd-btn" data-hb-cat="${cat}">Back to ${esc(h.name)}</button></div></div></div>`;
  const elapsed=Math.floor((Date.now()-o.ts)/1000);
  const idx=Math.min(h.stages.length-1,Math.floor(elapsed/7));
  const st=h.stages[idx];
  const pct=Math.round((idx/(h.stages.length-1))*100);
  const pin=String(1000+(o.ts%9000));
  return `<div class="fd hb" style="--hb-h:${h.hue}">
    <div class="fd-top"><div class="fd-wrap"><button type="button" class="fd-back" data-hb-cat="${cat}">${ico(IC.back,18)} ${esc(h.name)}</button></div></div>
    <div class="fd-wrap fd-track">
      <div class="fd-box">
        <div class="fd-tr-head">
          <div><span class="fd-badge">LIVE · ${esc(h.modes[o.mode])}</span><h1>${esc(st.l)}</h1><p>${esc(st.s)}</p></div>
          <div class="fd-pin"><span>Handover PIN</span><b>${pin}</b></div>
        </div>
        <div class="hb-prog"><div style="width:${pct}%"></div></div>
        <div class="fd-steps">
          ${h.stages.map((s,i)=>`<div class="fd-st${i<idx?' done':i===idx?' cur':''}"><i>${i<idx?'✓':i+1}</i><div><b>${esc(s.l)}</b><span>${esc(s.s)}</span></div></div>`).join('')}
        </div>
      </div>
      <div class="fd-box">
        <h3>${esc(o.shopName)} · ${money(o.total)}</h3>
        ${o.lines.map(l=>`<div class="fd-cline"><span>${l.q} × ${esc(l.name)}</span><b>${money(l.sub)}</b></div>`).join('')}
      </div>
    </div>
  </div>`;
}

function go(path){
  if(window.route){const seg=path.replace(/^\/hub\/?/,'');route('hub',seg)}
  else{location.href=path}
}

function build(p){
  if(ST.timer){clearInterval(ST.timer);ST.timer=null}
  const parts=String(p||'').split('/').filter(Boolean);
  const cat=HUBS[parts[0]]?parts[0]:'conv';
  ST.cat=cat;
  if(parts[1]==='s'&&parts[2])return renderShop(cat,parts[2]);
  if(parts[1]==='cart')return renderCart(cat);
  if(parts[1]==='track'&&parts[2]){
    ST.timer=setInterval(()=>{const el=document.getElementById('view');if(el&&el.querySelector('.fd-track'))el.innerHTML=renderTrack(cat,parts[2]);else{clearInterval(ST.timer);ST.timer=null}},2000);
    return renderTrack(cat,parts[2]);
  }
  return renderHome(cat);
}
function mount(p){
  const el=document.getElementById('view');
  if(el)el.innerHTML=build(p);
}

/* Register view (app.js expects V.hub to return HTML string) */
window.V=window.V||{};
V.hub=build;

/* Click & input handlers */
document.addEventListener('click',e=>{
  const t=e.target;if(!t||!t.closest)return;

  /* Intercept /shops type tabs for non-food hubs */
  const sbt=t.closest('.sb [data-sb-type]');
  if(sbt){
    const k=sbt.dataset.sbType;
    const map={conv:'conv',post:'post',stat:'post',laundry:'laundry',pharm:'pharm',groc:'groc',world:'groc',off:'off',bake:'bake',cafe:'bake',flower:'flower'};
    if(map[k]){e.preventDefault();e.stopImmediatePropagation();go('/hub/'+map[k]);return}
  }

  if(!t.closest('.hb'))return;
  const catBtn=t.closest('[data-hb-cat]');
  const shopBtn=t.closest('[data-hb-shop]');
  const addBtn=t.closest('[data-hb-add]');

  if(addBtn){
    e.preventDefault();e.stopPropagation();
    const id=addBtn.dataset.hbAdd,sid=addBtn.dataset.hbShop,c=addBtn.dataset.hbCat,d=+addBtn.dataset.d;
    if(ST.cart.shopId&&ST.cart.shopId!==sid){ST.cart={shopId:sid,cat:c,items:{},note:''}}
    ST.cart.shopId=sid;ST.cart.cat=c;
    const nq=Math.max(0,(ST.cart.items[id]||0)+d);
    if(nq)ST.cart.items[id]=nq;else delete ST.cart.items[id];
    if(d>0)say('Added to basket');
    mount(location.pathname.replace(/^\/hub\/?/,''));
    return;
  }
  if(t.closest('[data-hb-place]')){
    const c=cartTotals();if(!c)return;
    const oid='HB'+Date.now().toString(36).toUpperCase();
    ST.orders[oid]={id:oid,cat:c.cat,shopName:c.shop.name,total:c.total,mode:ST.mode,lines:c.lines,ts:Date.now()};
    saveOrders();
    ST.cart={shopId:'',cat:'',items:{},note:''};
    say('Order placed! Tracking live');
    go('/hub/'+c.cat+'/track/'+oid);
    return;
  }
  if(shopBtn){e.preventDefault();ST.shopTab='items';ST.shopQ='';go('/hub/'+shopBtn.dataset.hbCat+'/s/'+shopBtn.dataset.hbShop);return}
  if(catBtn){e.preventDefault();ST.tile='';ST.q='';ST.chips.clear();go('/hub/'+catBtn.dataset.hbCat);return}
  const mb=t.closest('[data-hb-mode]');if(mb){ST.mode=+mb.dataset.hbMode;mount(location.pathname.replace(/^\/hub\/?/,''));return}
  const tb=t.closest('[data-hb-tile]');if(tb){const k=tb.dataset.hbTile;ST.tile=ST.tile===k?'':k;mount(ST.cat);return}
  const cb=t.closest('[data-hb-chip]');if(cb){const k=cb.dataset.hbChip;ST.chips.has(k)?ST.chips.delete(k):ST.chips.add(k);mount(ST.cat);return}
  const tab=t.closest('[data-hb-tab]');if(tab){ST.shopTab=tab.dataset.hbTab;mount(location.pathname.replace(/^\/hub\/?/,''));return}
  if(t.closest('[data-hb-clr]')){ST.q='';mount(ST.cat);return}
  if(t.closest('[data-hb-reset]')){ST.tile='';ST.q='';ST.chips.clear();ST.sort='rec';mount(ST.cat);return}
},true);

document.addEventListener('input',e=>{
  if(e.target.id==='hb-q'){ST.q=e.target.value;mount(ST.cat);const el=document.getElementById('hb-q');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length)}}
  if(e.target.id==='hb-sq'){ST.shopQ=e.target.value;mount(location.pathname.replace(/^\/hub\/?/,''));const el=document.getElementById('hb-sq');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length)}}
  if(e.target.id==='hb-note'){ST.cart.note=e.target.value}
});
document.addEventListener('change',e=>{
  if(e.target.id==='hb-sort'){ST.sort=e.target.value;mount(ST.cat)}
});
})();
