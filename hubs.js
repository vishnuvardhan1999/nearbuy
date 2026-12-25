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
const BAN_COL={'hb-teal':['#0f766e','#22c55e'],'hb-amber':['#ea580c','#f59e0b'],'hb-red':['#b91c1c','#f97316'],'hb-blue':['#1d4ed8','#38bdf8'],'hb-pink':['#be185d','#f472b6'],'hb-ink':['#1e293b','#475569']};

/* State */
const ST={cat:'conv',mode:0,q:'',tile:'',chips:new Set(),sort:'rec',tab:'items',sq:'',
  cart:{shopId:'',cat:'',items:{},note:''},orders:{},timer:null};
try{const o=JSON.parse(localStorage.nb_hub_orders||'{}');if(o&&typeof o==='object')ST.orders=o}catch(_){}
const saveOrders=()=>{try{localStorage.nb_hub_orders=JSON.stringify(ST.orders)}catch(_){}};

/* Real shops of this type, plus demo shops on localhost */
function hubShops(cat){
  const h=HUBS[cat]||HUBS.conv,real=[];
  if(window.S&&Array.isArray(S.shops))S.shops.forEach(s=>{
    const t=window.MasterCats&&MasterCats.shopTypeOf?MasterCats.shopTypeOf(s):'';
    const txt=[s.name,s.category,s.shop_type].join(' ').toLowerCase();
    const ok=cat==='post'?/post office|parcel/.test(txt):cat==='laundry'?/laundr|dry clean/.test(txt):t===cat;
    if(!ok)return;
    const avg=window.Social&&Social.avg?Social.avg(s.id):null;
    real.push({id:String(s.id),real:true,name:s.name,area:s.area||s.city||'Local',tags:[s.category||h.name],
      rating:avg&&avg.n?+avg.v:0,reviews:avg&&avg.n?avg.n:0,eta:[20,35],fee:+(s.delivery_fee||0),freeOver:+(s.free_delivery_over||0),
      dist:s.dist!=null?+s.dist:null,open:s.is_open!==false,offer:'',hrs:'',cover:s.cover_url||s.logo_url||'',tiles:h.tiles.map(x=>x[0])});
  });
  return DEMO?real.concat(h.shops.map(s=>({...s,demo:true}))):real;
}
function shopItems(cat,shop){
  if(shop&&shop.real&&window.S&&Array.isArray(S.L)){
    const p=S.L.filter(x=>String(x.shop_id)===String(shop.id));
    if(p.length)return p.map(x=>({id:String(x.id),cat:x.category||'Popular',name:x.name,desc:x.description||'',price:+(x.price||0),unit:x.unit||'',img:x.image_url||''}));
  }
  return (HUBS[cat]||HUBS.conv).items;
}
const findShop=(cat,id)=>hubShops(cat).find(s=>String(s.id)===String(id));
const tileOf=(h,k)=>h.tiles.find(t=>t[0]===k);

/* Same building blocks and class names as the restaurants page (food.js) */
const rate=v=>v?`<span class="fd-rate${v<3.5?' is-lo':v<4?' is-mid':''}">${STAR}${(+v).toFixed(1)}</span>`:'<span class="fd-rate is-new">New</span>';
const etaTxt=s=>s.etaUnit==='hrs'?(s.eta[0]===s.eta[1]?s.eta[0]+'h turnaround':s.eta[0]+'–'+s.eta[1]+'h turnaround'):s.eta[0]+'–'+s.eta[1]+' min';
const feeTxt=(h,s)=>ST.mode===1?'No fees for '+h.modes[1].toLowerCase():s.fee?money(s.fee)+' '+h.modes[0].toLowerCase()+(s.freeOver?' · free over £'+s.freeOver:''):'Free '+h.modes[0].toLowerCase();
const arrows=id=>`<div class="fd-arrows"><button type="button" data-fd-scroll="${id}" data-dir="-1" aria-label="Scroll left">${ico('M15 6l-6 6 6 6',18)}</button><button type="button" data-fd-scroll="${id}" data-dir="1" aria-label="Scroll right">${ico(IC.chev,18)}</button></div>`;
const crumb=(href,label)=>`<nav class="fd-crumb"><a href="${href}" data-hb-go="${href}">${ico(IC.back,16)} ${esc(label)}</a></nav>`;
const art=(h,s)=>s.cover?`<img src="${esc(s.cover)}" alt="" loading="lazy" decoding="async">`:`<span class="hb-art" style="--h:${h.hue}">${ico(h.icon,40)}</span>`;

function card(cat,s,inRail){
  const h=HUBS[cat],href=`/hub/${cat}/s/${encodeURIComponent(s.id)}`;
  return `<a class="fd-card${inRail?' in-rail':''}${s.open?'':' is-closed'}" href="${href}" data-hb-go="${href}" aria-label="${esc(s.name)}">
    <div class="fd-img">${art(h,s)}${s.offer?`<div class="fd-ofr"><b>${esc(s.offer)}</b></div>`:''}${s.demo?'<span class="fd-demo">Demo</span>':''}</div>
    <div class="fd-info"><h3>${esc(s.name)}</h3>
      <div class="fd-row">${rate(s.rating)}<i class="fd-dot"></i><b>${esc(etaTxt(s))}</b></div>
      <p class="fd-cu">${esc(s.tags.join(', '))}</p>
      <p class="fd-ar">${esc(s.area)}${s.dist!=null?' · '+s.dist.toFixed(1)+' mi':''}</p>
      <p class="fd-fee">${esc(feeTxt(h,s))}</p>
    </div></a>`;
}

function topBar(h){
  return `<div class="fd-top"><div class="fd-top-in">
    <button type="button" class="fd-loc" id="setpc2">${ico(IC.pin,20)}<span><b>${esc(h.modes[ST.mode])}</b><small>${esc((window.S&&S.pc)||'Set your postcode')} ▾</small></span></button>
    <div class="fd-mode" role="tablist" aria-label="Order type">${h.modes.map((m,i)=>`<button type="button" role="tab" data-hb-mode="${i}" aria-selected="${ST.mode===i}" class="${ST.mode===i?'on':''}">${esc(m)}</button>`).join('')}</div></div>
    <form class="fd-search" data-hb-search role="search"><span>${ico(IC.search,20)}</span><input id="hb-q" type="search" autocomplete="off" placeholder="${esc(h.searchPh)}" value="${esc(ST.q)}" aria-label="Search">${ST.q?`<button type="button" class="fd-qx" data-hb-qx aria-label="Clear search">${ico('M18 6L6 18M6 6l12 12',18)}</button>`:''}</form></div>`;
}

function home(cat){
  const h=HUBS[cat],all=hubShops(cat),q=ST.q.trim().toLowerCase();
  const explore=!q&&!ST.tile&&!ST.chips.size&&ST.sort==='rec';
  let L=all.filter(s=>{
    if(ST.tile&&!(s.tiles||[]).includes(ST.tile))return false;
    if(q&&!(s.name+' '+s.area+' '+s.tags.join(' ')).toLowerCase().includes(q)&&!h.items.some(i=>(i.name+' '+i.cat).toLowerCase().includes(q)))return false;
    if(ST.chips.has('open')&&!s.open)return false;
    if(ST.chips.has('top')&&(s.rating||0)<4.5)return false;
    if(ST.chips.has('free')&&s.fee)return false;
    if(ST.chips.has('offer')&&!s.offer)return false;
    return true;
  });
  if(ST.sort==='rating')L.sort((a,b)=>(b.rating||0)-(a.rating||0));
  else if(ST.sort==='fast')L.sort((a,b)=>a.eta[0]-b.eta[0]);
  else if(ST.sort==='dist')L.sort((a,b)=>(a.dist??99)-(b.dist??99));
  let body='';
  if(explore)body+=`<div class="fd-banners">${h.banners.slice(0,3).map(b=>{const [a,c]=BAN_COL[b.cls]||BAN_COL['hb-teal'];return `<button type="button" class="fd-ban" style="--a:${a};--b:${c}"><b>${esc(b.t)}</b><span>${esc(b.s)}</span><em>${esc(b.cta)} ${ico(IC.chev,14)}</em></button>`}).join('')}</div>`;
  body+=`<section class="fd-sec"><div class="fd-sh"><div><h2>What do you need?</h2></div>${arrows('hb-tiles')}</div>
    <div class="fd-cus" id="hb-tiles">${h.tiles.map(([k,n,em,hue])=>`<button type="button" class="fd-cuo hb-tile${ST.tile===k?' on':''}" data-hb-tile="${k}" aria-pressed="${ST.tile===k}" style="--th:${hue}"><span class="hb-em">${em}</span><b>${esc(n)}</b></button>`).join('')}</div></section>`;
  if(explore){
    const top=all.filter(s=>s.open&&(s.rating||0)>=4.5).sort((a,b)=>b.rating-a.rating).slice(0,10);
    if(all.length>=8&&top.length>2)body+=`<section class="fd-sec"><div class="fd-sh"><div><h2>Top rated near you</h2><p>Rated by people who ordered</p></div>${arrows('hb-top')}</div><div class="fd-rail" id="hb-top">${top.map(s=>card(cat,s,true)).join('')}</div></section>`;
  }
  body+=`<div class="fd-filters">
    <label class="fd-sort">${ico('M3 6h18M7 12h10M10 18h4',16)}<select id="hb-sort" aria-label="Sort">${[['rec','Relevance'],['rating','Rating'],['fast','Fastest'],['dist','Distance']].map(([k,l])=>`<option value="${k}"${ST.sort===k?' selected':''}>${l}</option>`).join('')}</select></label>
    ${[['open','Open now'],['top','Rated 4.5+'],['free','Free '+h.modes[0].toLowerCase()],['offer','Offers']].map(([k,l])=>`<button type="button" class="fd-chip${ST.chips.has(k)?' on':''}" data-hb-chip="${k}" aria-pressed="${ST.chips.has(k)}">${esc(l)}</button>`).join('')}
    ${ST.tile?`<button type="button" class="fd-chip on" data-hb-tile="${ST.tile}">${esc(tileOf(h,ST.tile)[1])} ${ico('M18 6L6 18M6 6l12 12',13)}</button>`:''}</div>`;
  body+=`<section class="fd-sec"><div class="fd-sh"><div><h2>${L.length} ${esc(h.name.toLowerCase())} near you</h2></div>${explore?'':'<button type="button" class="fd-clear" data-hb-reset>Clear all</button>'}</div>
    ${L.length?`<div class="fd-grid">${L.map(s=>card(cat,s,false)).join('')}</div>`
      :all.length?`<div class="fd-empty">${ico(IC.search,40)}<b>No matches</b><p>Try removing a filter.</p><button type="button" class="fd-btn" data-hb-reset>Clear filters</button></div>`
      :`<div class="fd-empty">${ico(h.icon,40)}<b>No ${esc(h.name.toLowerCase())} on ShopNip ${(window.S&&S.pc)?'near '+esc(S.pc):'here'} yet</b><p>We’re adding local shops every week.</p><p><a href="/seller" class="fd-link">Run one? List it on ShopNip →</a></p></div>`}</section>`;
  return body;
}

function itemRow(cat,shop,d){
  const h=HUBS[cat],q=ST.cart.shopId===shop.id?(ST.cart.items[d.id]||0):0,t=tileOf(h,d.tile);
  const a=`data-hb-add="${esc(d.id)}" data-hb-shop="${esc(shop.id)}" data-hb-cat="${cat}"`;
  const btn=!shop.open?'<span class="fd-add off">Closed</span>'
    :q?`<span class="fd-step"><button type="button" ${a} data-d="-1" aria-label="Remove one">−</button><b>${q}</b><button type="button" ${a} data-d="1" aria-label="Add one">+</button></span>`
    :`<button type="button" class="fd-add" ${a} data-d="1" aria-label="Add ${esc(d.name)}">ADD<i>+</i></button>`;
  return `<div class="fd-dish"><div class="fd-dl">
      ${d.best?`<div class="fd-dtags"><span class="fd-best">${STAR} Popular</span></div>`:''}
      <h3>${esc(d.name)}</h3><b class="fd-pr">${money(d.price)}</b>
      ${d.desc||d.unit?`<p class="fd-dd">${esc([d.desc,d.unit].filter(Boolean).join(' · '))}</p>`:''}
    </div><div class="fd-dr"><div class="fd-dimg">${d.img?`<img src="${esc(d.img)}" alt="" loading="lazy">`:`<span class="hb-dimg" style="--th:${t?t[3]:h.hue}">${t?t[2]:''}</span>`}</div>${btn}</div></div>`;
}

function shopPage(cat,id){
  const h=HUBS[cat],s=findShop(cat,id);
  if(!s)return `<div class="fd-wrap">${crumb('/hub/'+cat,h.name)}<div class="fd-empty">${ico(h.icon,40)}<b>We couldn’t find that shop</b><button type="button" class="fd-btn" data-hb-go="/hub/${cat}">See all ${esc(h.name.toLowerCase())}</button></div></div>`;
  const items=shopItems(cat,s),q=ST.sq.trim().toLowerCase();
  const groups=[];
  const pick=items.filter(d=>!q||(d.name+' '+d.cat+' '+d.desc).toLowerCase().includes(q));
  const best=pick.filter(d=>d.best);if(best.length&&!q)groups.push(['Popular',best]);
  pick.forEach(d=>{let g=groups.find(x=>x[0]===d.cat);if(!g)groups.push(g=[d.cat,[]]);g[1].push(d)});
  const info=`<header class="fd-rh"><div class="fd-rhl"><span class="fd-rlogo">${art(h,s)}</span><div><h1>${esc(s.name)}${s.demo?' <span class="fd-demo in">Demo</span>':''}</h1><p class="fd-cu">${esc(s.tags.join(', '))}</p><p class="fd-ar">${esc(s.area)}${s.dist!=null?' · '+s.dist.toFixed(1)+' mi':''}${s.hrs?` · <span class="fd-open">${esc(s.hrs)}</span>`:''}</p></div></div>
    <button type="button" class="fd-rbox" data-hb-tab="reviews"><b>${s.rating?STAR+' '+s.rating.toFixed(1):'New'}</b><small>${s.reviews?s.reviews+' ratings':'No ratings yet'}</small></button></header>
    <div class="fd-rcard"><div class="fd-rcrow">${ico(IC.clock,18)}<b>${esc(etaTxt(s))}</b></div>
      <div class="fd-rcrow">${ico(IC.truck,18)}<span>${esc(feeTxt(h,s))}</span></div>
      <div class="fd-rcrow ok">${ico(IC.shield,18)}<span>No service, platform or packaging fees. The price you see is the price you pay.</span></div>
      <div class="fd-mode sm" role="tablist">${h.modes.map((m,i)=>`<button type="button" data-hb-mode="${i}" class="${ST.mode===i?'on':''}">${esc(m)}</button>`).join('')}</div></div>
    ${s.offer?`<div class="fd-deals"><div class="fd-deal">${ico(IC.tag,22)}<div><b>${esc(s.offer)}</b><small>Applied automatically at checkout</small></div></div></div>`:''}`;
  const tabs=`<div class="fd-rtabs" role="tablist"><button type="button" role="tab" data-hb-tab="items" class="${ST.tab==='items'?'on':''}">${cat==='post'||cat==='laundry'?'Services':'Items'}</button><button type="button" role="tab" data-hb-tab="reviews" class="${ST.tab==='reviews'?'on':''}">Reviews <em>${s.reviews||0}</em></button></div>`;
  const catIco=g=>{const d=items.find(x=>x.cat===g&&x.tile),t=d&&tileOf(h,d.tile);return t?t[2]:''};
  const catHue=g=>{const d=items.find(x=>x.cat===g&&x.tile),t=d&&tileOf(h,d.tile);return t?t[3]:h.hue};
  const realCats=groups.filter(([g])=>g!=='Popular');
  const catRail=ST.tab==='items'&&!q&&realCats.length>1?`<div class="fd-cus hb-mrail" id="hb-mrail">${realCats.map(([g,arr])=>{const i=groups.findIndex(x=>x[0]===g);return `<button type="button" class="fd-cuo hb-tile" data-hb-jump="hb-mc-${i}" style="--th:${catHue(g)}"><span class="hb-em">${catIco(g)||ico(h.icon,34)}</span><b>${esc(g)}</b><small>${arr.length}</small></button>`}).join('')}</div>`:'';
  const main=ST.tab==='reviews'?reviews(s)
    :`<div class="fd-mtools"><label class="fd-msearch">${ico(IC.search,18)}<input id="hb-sq" type="search" placeholder="Search in ${esc(s.name)}" value="${esc(ST.sq)}" autocomplete="off"></label></div>
      ${catRail}
      ${groups.length?groups.map(([g,arr],i)=>`<details class="fd-mcat" id="hb-mc-${i}" open><summary><h2>${esc(g)} <em>(${arr.length})</em></h2>${ico('M6 9l6 6 6-6',20)}</summary>${arr.map(d=>itemRow(cat,s,d)).join('')}</details>`).join('')
        :'<div class="fd-empty sm"><b>Nothing matches</b><p>Try another word.</p></div>'}`;
  const menuBtn=ST.tab==='items'&&groups.length>1?`<button type="button" class="fd-fab" data-hb-fab aria-haspopup="true">${ico('M4 7h16M4 12h16M4 17h16',18)}Menu</button><div class="fd-cats" id="hb-cats" hidden><div class="fd-cats-in">${groups.map(([g,arr],i)=>`<button type="button" data-hb-jump="hb-mc-${i}"><span>${esc(g)}</span><em>${arr.length}</em></button>`).join('')}</div></div>`:'';
  return `<div class="fd-wrap fd-rp">${crumb('/hub/'+cat,h.name)}${info}${tabs}<div class="fd-rmain">${main}</div></div>${menuBtn}${cartBar()}`;
}

function reviews(s){
  const R=s.demo?[['Priya M.',5,'2 days ago','Quick, friendly and exactly the shelf price. No surprise fees.'],['David K.',5,'Last week','The time estimate was spot on. Will use again.'],['Hannah R.',4,'2 weeks ago','Helpful staff and an easy handover.']]:[];
  return `<p class="fd-note">${ico(IC.shield,16)} Only customers who ordered from ${esc(s.name)} can rate it, so every review is from a real order.</p>
    ${R.length?R.map(([w,st,d,t])=>`<article class="fd-rv"><header><span class="fd-av">${esc(w.split(' ').map(x=>x[0]).join(''))}</span><div><b>${esc(w)}</b><small>${ico(IC.check,12)} Verified order · ${d}</small></div><span class="fd-rate${st<4?' is-mid':''}">${st}${STAR}</span></header><p>${esc(t)}</p></article>`).join('')
      :'<div class="fd-empty sm"><b>No reviews yet</b><p>Be the first: order, then rate it afterwards.</p></div>'}`;
}

function totals(){
  const {cat,shopId,items}=ST.cart;if(!shopId||!HUBS[cat])return null;
  const s=findShop(cat,shopId);if(!s)return null;
  const all=shopItems(cat,s);
  const lines=Object.entries(items).map(([id,q])=>{const d=all.find(x=>String(x.id)===id);return d&&q>0?{...d,q}:null}).filter(Boolean);
  if(!lines.length)return null;
  const sub=lines.reduce((a,l)=>a+l.price*l.q,0),n=lines.reduce((a,l)=>a+l.q,0);
  const fee=ST.mode===1||!s.fee||(s.freeOver&&sub>=s.freeOver)?0:s.fee;
  return {cat,s,lines,sub,n,fee,total:sub+fee};
}
function cartBar(){
  const c=totals();if(!c)return '';
  return `<div class="fd-cbar"><button type="button" data-hb-go="/hub/${c.cat}/cart"><span><b>${c.n} item${c.n>1?'s':''} added | ${money(c.sub)}</b><small>From ${esc(c.s.name)}</small></span><em>View basket ${ico(IC.bag,18)}</em></button></div>`;
}

function cartView(cat){
  const h=HUBS[cat],c=totals();
  if(!c)return `<div class="fd-wrap narrow">${crumb('/hub/'+cat,h.name)}<div class="fd-empty">${ico(IC.bag,40)}<b>Your basket is empty</b><button type="button" class="fd-btn" data-hb-go="/hub/${cat}">Browse ${esc(h.name.toLowerCase())}</button></div></div>`;
  const ch=HUBS[c.cat];
  return `<div class="fd-wrap narrow fd-cart">${crumb(`/hub/${c.cat}/s/${encodeURIComponent(c.s.id)}`,c.s.name)}
   <h1>Basket${c.s.demo?' <span class="fd-demo in">Demo</span>':''}</h1>
   <div class="fd-panel"><div class="fd-crest"><span class="fd-rlogo sm">${art(ch,c.s)}</span><div><b>${esc(c.s.name)}</b><small>${esc(c.s.area)} · ${esc(etaTxt(c.s))}</small></div></div>
    ${c.lines.map(l=>{const a=`data-hb-add="${esc(l.id)}" data-hb-shop="${esc(c.s.id)}" data-hb-cat="${c.cat}"`;return `<div class="fd-cl"><span></span><div><b>${esc(l.name)}</b>${l.unit?`<small>${esc(l.unit)}</small>`:''}</div><span class="fd-step sm"><button type="button" ${a} data-d="-1" aria-label="Remove one">−</button><b>${l.q}</b><button type="button" ${a} data-d="1" aria-label="Add one">+</button></span><b class="fd-camt">${money(l.price*l.q)}</b></div>`}).join('')}
    <label class="fd-cnote"><span>Note for the shop</span><textarea id="hb-note" maxlength="200" placeholder="Anything the shop should know">${esc(ST.cart.note)}</textarea></label></div>
   <div class="fd-panel"><div class="fd-mode wide" role="tablist">${ch.modes.map((m,i)=>`<button type="button" data-hb-mode="${i}" class="${ST.mode===i?'on':''}">${esc(m)}</button>`).join('')}</div></div>
   <div class="fd-panel"><h2 class="fd-ph">Bill details</h2>
    <div class="fd-bl"><span>Item total</span><span>${money(c.sub)}</span></div>
    <div class="fd-bl"><span>${esc(ch.modes[ST.mode])}</span><span>${c.fee?money(c.fee):'Free'}</span></div>
    <div class="fd-bl mut"><span>Platform fee</span><span>£0.00</span></div><div class="fd-bl mut"><span>Service charge</span><span>£0.00</span></div>
    <div class="fd-bl tot"><b>To pay</b><b>${money(c.total)}</b></div></div>
   <div class="fd-cbar"><button type="button" data-hb-place><span><b>${money(c.total)}</b><small>Pay at the shop or on handover</small></span><em>Place order ${ico(IC.chev,18)}</em></button></div></div>`;
}

function trackView(cat,oid){
  const h=HUBS[cat],o=ST.orders[oid];
  if(!o)return `<div class="fd-wrap narrow">${crumb('/hub/'+cat,h.name)}<div class="fd-empty">${ico(IC.bag,40)}<b>Order not found</b></div></div>`;
  const i=Math.min(h.stages.length-1,Math.floor((Date.now()-o.ts)/8000)),st=h.stages[i],done=i===h.stages.length-1;
  return `<div class="fd-wrap narrow fd-trk">${crumb('/hub/'+cat,h.name)}
   <div class="fd-live"><div class="fd-lh ${done?'delivered':'accepted'}"><div><small>${esc(o.shopName)} · Order ${esc(o.id)}</small><h1>${esc(st.l)}</h1><p>${esc(st.s)}</p></div>
     <div class="fd-etab">${done?'':'<small><span class="fd-pulse"></span>Live</small>'}</div></div>
    ${done?'':`<div class="fd-pin"><small>Show this at handover</small><b>PIN ${String(1000+o.ts%9000)}</b></div>`}
    <ol class="fd-steps">${h.stages.map((x,k)=>`<li class="${k<i||done?'d':k===i?'c':''}"><i></i><div><b>${esc(x.l)}</b></div></li>`).join('')}</ol>
    ${done?'':'<p class="fd-note">Demo order: steps move every few seconds so you can see the flow.</p>'}</div>
   <div class="fd-panel"><h2 class="fd-ph">Order details</h2>${o.lines.map(l=>`<div class="fd-bl"><span>${l.q} × ${esc(l.name)}</span><span>${money(l.price*l.q)}</span></div>`).join('')}
    <div class="fd-bl tot"><b>Total</b><b>${money(o.total)}</b></div></div></div>`;
}

function build(p){
  if(ST.timer){clearInterval(ST.timer);ST.timer=null}
  const parts=String(p||'').split('/').filter(Boolean),cat=HUBS[parts[0]]?parts[0]:'conv',h=HUBS[cat];
  if(ST.cat!==cat){ST.cat=cat;ST.q='';ST.tile='';ST.chips.clear();ST.sort='rec'}
  let inner,top='';
  if(parts[1]==='s'&&parts[2])inner=shopPage(cat,decodeURIComponent(parts[2]));
  else if(parts[1]==='cart')inner=cartView(cat);
  else if(parts[1]==='track'&&parts[2]){
    inner=trackView(cat,parts[2]);
    ST.timer=setInterval(()=>{const v=document.querySelector('.fd.hb .fd-trk');if(!v){clearInterval(ST.timer);ST.timer=null;return}v.outerHTML=trackView(cat,parts[2])},2000);
  }else{top=topBar(h);inner=`<div class="fd-wrap">${home(cat)}</div>`}
  return `<div class="fd hb" data-hb-view="${esc(parts[1]||'home')}">${top}${inner}</div>`;
}
const here=()=>location.pathname.replace(/^\/hub\/?/,'');
function repaint(){const v=document.getElementById('view');if(v)v.innerHTML=build(here())}
function go(path){if(typeof route==='function')route('hub',path.replace(/^\/hub\/?/,''));else location.href=path}

window.V=window.V||{};
V.hub=build;
window.NBHubs={count:k=>HUBS[k]?hubShops(k).length:0,has:k=>!!HUBS[k]};

/* /shops category bar opens the matching hub (Restaurants/Takeaway are handled by food.js) */
const SB_MAP={conv:'conv',post:'post',laundry:'laundry',pharm:'pharm',groc:'groc',world:'groc',off:'off',bake:'bake',cafe:'bake',flower:'flower'};
addEventListener('click',e=>{
  const ty=e.target.closest&&e.target.closest('[data-sb-type]');
  if(ty&&SB_MAP[ty.dataset.sbType]){e.preventDefault();e.stopImmediatePropagation();ST.cat='';go('/hub/'+SB_MAP[ty.dataset.sbType])}
},true);

document.addEventListener('click',e=>{
  const t=e.target;if(!t.closest||!t.closest('.fd.hb'))return;
  const add=t.closest('[data-hb-add]');
  if(add){
    e.preventDefault();e.stopPropagation();
    const id=add.dataset.hbAdd,sid=add.dataset.hbShop,c=add.dataset.hbCat,d=+add.dataset.d;
    if(ST.cart.shopId!==sid)ST.cart={shopId:sid,cat:c,items:{},note:''};
    const n=Math.max(0,(ST.cart.items[id]||0)+d);if(n)ST.cart.items[id]=n;else delete ST.cart.items[id];
    repaint();return;
  }
  if(t.closest('[data-hb-place]')){
    const c=totals();if(!c)return;
    const oid='HB'+Date.now().toString(36).toUpperCase().slice(-6);
    ST.orders[oid]={id:oid,shopName:c.s.name,total:c.total,lines:c.lines.map(l=>({name:l.name,price:l.price,q:l.q})),ts:Date.now()};
    saveOrders();ST.cart={shopId:'',cat:'',items:{},note:''};say('Order placed');go(`/hub/${c.cat}/track/${oid}`);return;
  }
  const g=t.closest('[data-hb-go]');if(g){e.preventDefault();ST.tab='items';ST.sq='';go(g.dataset.hbGo);return}
  const m=t.closest('[data-hb-mode]');if(m){ST.mode=+m.dataset.hbMode;repaint();return}
  const tl=t.closest('[data-hb-tile]');if(tl){const k=tl.dataset.hbTile;ST.tile=ST.tile===k?'':k;repaint();return}
  const ch=t.closest('[data-hb-chip]');if(ch){const k=ch.dataset.hbChip;ST.chips.has(k)?ST.chips.delete(k):ST.chips.add(k);repaint();return}
  const tb=t.closest('[data-hb-tab]');if(tb){ST.tab=tb.dataset.hbTab;repaint();return}
  if(t.closest('[data-hb-qx]')){ST.q='';repaint();return}
  if(t.closest('[data-hb-reset]')){ST.q='';ST.tile='';ST.chips.clear();ST.sort='rec';repaint();return}
  if(t.closest('[data-hb-fab]')){const c=document.getElementById('hb-cats');if(c)c.hidden=!c.hidden;return}
  const j=t.closest('[data-hb-jump]');if(j){const c=document.getElementById('hb-cats');if(c)c.hidden=true;const el=document.getElementById(j.dataset.hbJump);if(el){el.open=true;scrollTo({top:el.getBoundingClientRect().top+scrollY-((document.querySelector('header')||{}).offsetHeight||0)-12,behavior:'smooth'})}return}
  const cs=document.getElementById('hb-cats');if(cs&&!cs.hidden)cs.hidden=true;
});

let qT;
const refocus=id=>{const el=document.getElementById(id);if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length)}};
document.addEventListener('input',e=>{
  const id=e.target.id;
  if(id==='hb-q'){ST.q=e.target.value;clearTimeout(qT);qT=setTimeout(()=>{repaint();refocus('hb-q')},180)}
  else if(id==='hb-sq'){ST.sq=e.target.value;clearTimeout(qT);qT=setTimeout(()=>{repaint();refocus('hb-sq')},180)}
  else if(id==='hb-note')ST.cart.note=e.target.value;
});
document.addEventListener('submit',e=>{if(e.target.matches&&e.target.matches('[data-hb-search]'))e.preventDefault()});
document.addEventListener('change',e=>{if(e.target.id==='hb-sort'){ST.sort=e.target.value;repaint()}});
})();

