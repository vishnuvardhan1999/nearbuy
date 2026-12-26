/* food.js: /food Restaurants & takeaways. Swiggy/Zomato-style browse (cuisine rail, offers, filters), restaurant menu, reviews, cart and live order tracking.
   Real restaurants and takeaways use their real menu, ratings, basket and checkout. Demo restaurants and demo orders only exist on localhost. */
(()=>{
const DEMO=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'£'+(+n||0).toFixed(2);
const say=m=>{try{(window.P2&&P2.toast||window.toast||console.log)(m)}catch(_){}};
const ico=(d,w=22)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" style="width:${w}px;height:${w}px" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const STAR='<svg viewBox="0 0 24 24" width="12" height="12" style="width:12px;height:12px;stroke:none" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>';
const HEART='<svg viewBox="0 0 24 24" width="18" height="18" style="width:18px;height:18px" aria-hidden="true"><path d="M12 20.5s-7.5-4.4-9.3-9.2C1.4 7.8 3.6 4.5 7 4.5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.4 0 5.6 3.3 4.3 6.8-1.8 4.8-9.3 9.2-9.3 9.2z"/></svg>';
const IC={search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',pin:'M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',back:'M15 6l-6 6 6 6',
  clock:'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',bike:'M5.5 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18.5 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM5.5 17l4-7h5l4 7M9.5 10 8 6H6M14.5 10l1-3h2.5',
  bag:'M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0',x:'M6 6l12 12M18 6 6 18',menu:'M4 6h16M4 12h16M4 18h10',
  shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',phone:'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  check:'M5 12l5 5 9-10',tag:'M20 12 12 20l-9-9V3h8zM7.5 7.5h.01',home:'M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',store:'M3 9 5 4h14l2 5M4 9v11h16V9M3 9h18M9 20v-6h6v6',
  help:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01',sort:'M3 6h18M6 12h12M10 18h4',chev:'M9 6l6 6-6 6',grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  rest:'M7 2v9a2 2 0 0 0 4 0V2M9 11v11M17 2c-2 0-3 3-3 6s1 4 3 4v10',take:'M4 10h16l-1.5 10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2zM8 10V7a4 4 0 0 1 8 0v3',recent:'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',trend:'M3 17l6-6 4 4 8-8M15 7h6v6'};

/* ---------- cuisines ---------- */
const CU={
  pizza:['Pizza','M12 3 3 20h18zM7.5 11.5c3 .5 6 .5 9 0M10 15h.01M14 15.5h.01M12 12.5h.01',8],
  burger:['Burgers','M4 11a8 6 0 0 1 16 0zM3 14.5h18M5 18h14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z',28],
  curry:['Curry','M3 11h18a9 9 0 0 1-18 0zM9 7c0-1.5 1.5-1.5 1.5-3M14 7c0-1.5 1.5-1.5 1.5-3',22],
  biryani:['Biryani','M4 12h16l-1.5 7a2 2 0 0 1-2 1.5h-9a2 2 0 0 1-2-1.5zM6 12a6 4 0 0 1 12 0M3 12h18',38],
  southindian:['South Indian','M3 15c3-7 15-7 18 0zM3 15h18M8 18h8',40],
  chinese:['Chinese','M3 12h18a9 9 0 0 1-18 0zM8 12V5M12 12V4M15 12l5-8',0],
  sushi:['Sushi','M4 9a8 3.5 0 0 0 16 0 8 3.5 0 0 0-16 0v6a8 3.5 0 0 0 16 0V9M9 9a3 1.3 0 0 0 6 0 3 1.3 0 0 0-6 0',350],
  kebab:['Kebabs','M12 2v20M8 5h8v3.5H8zM7 10.5h10V14H7zM8 16h8v3H8z',16],
  chicken:['Chicken','M15.5 3a5.5 5.5 0 0 1 0 11l-4 4-1.5-1.5-3 3L5 17.5l3-3-1.5-1.5 4-4A5.5 5.5 0 0 1 15.5 3z',30],
  fish:['Fish & chips','M2 12c4-6 12-6 16 0-4 6-12 6-16 0zM18 12l4-4v8zM7 11h.01',200],
  dessert:['Desserts','M7 10a5 5 0 0 1 10 0zM7 10l5 12 5-12',330],
  healthy:['Healthy','M5 19C5 10 10 5 20 4c-1 10-6 15-15 15zM5 19l8-8',110],
  breakfast:['Breakfast','M12 3c4 0 7 6 7 11a7 7 0 0 1-14 0c0-5 3-11 7-11z',45],
  coffee:['Coffee','M17 8h1a4 4 0 0 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM7 2v3M11 2v3',25],
  wraps:['Wraps','M3 17a9 9 0 0 1 18 0zM7 13l2 2M12 11v3M16 13l-2 2',48]
};
const SYN={biriyani:'biryani',briyani:'biryani',biriani:'biryani',pizzas:'pizza',piza:'pizza',burgers:'burger',chips:'fries',kabab:'kebab',kebap:'kebab',doner:'kebab',noodle:'noodles',curries:'curry',desert:'dessert',deserts:'dessert',icecream:'ice cream',veggie:'veg',vegetarian:'veg',sushis:'sushi',wing:'wings',naan:'naan',nan:'naan',coffe:'coffee',cofee:'coffee'};
const ALN={celery:'Celery',gluten:'Gluten',crustaceans:'Crustaceans',eggs:'Eggs',fish:'Fish',lupin:'Lupin',milk:'Milk',molluscs:'Molluscs',mustard:'Mustard',nuts:'Tree nuts',peanuts:'Peanuts',sesame:'Sesame',soya:'Soya',sulphites:'Sulphites'};

/* ---------- demo menus: [category,[[name,price,veg,description,flags(b=bestseller s=spicy o=options),allergens]]] ---------- */
const M={
indian:[['Starters',[['Onion bhaji',4.5,1,'Crispy onion fritters with mint and tamarind chutney','','gluten'],['Chicken tikka',6.95,0,'Charcoal-grilled thigh in a yoghurt and Kashmiri chilli marinade','b','milk'],['Paneer tikka',6.5,1,'Cottage cheese, peppers and onion from the tandoor','','milk'],['Samosa chaat',5.5,1,'Crushed samosa, chickpeas, yoghurt and chutneys','','gluten,milk']]],
  ['Mains',[['Chicken tikka masala',10.95,0,'Creamy tomato and fenugreek sauce','bo','milk,nuts'],['Butter chicken',11.5,0,'Slow-cooked in butter, tomato and cream','bo','milk'],['Lamb rogan josh',12.5,0,'Kashmiri chillies, ginger and fennel','so',''],['Palak paneer',9.5,1,'Spinach and paneer with garlic and cumin','o','milk'],['Chana masala',8.5,1,'Chickpeas in a spiced onion and tomato gravy','s',''],['Dal makhani',8.95,1,'Black lentils simmered overnight with butter','','milk']]],
  ['Biryani',[['Chicken dum biryani',11.95,0,'Basmati, saffron and whole spices, served with raita','bso','milk'],['Lamb biryani',13.5,0,'Tender lamb layered with fragrant rice','o','milk'],['Vegetable biryani',9.95,1,'Seasonal vegetables and saffron rice with raita','o','milk']]],
  ['Breads & rice',[['Garlic naan',3.25,1,'Fresh from the tandoor','b','gluten,milk'],['Peshwari naan',3.75,1,'Coconut, almond and sultana','','gluten,milk,nuts'],['Pilau rice',3.5,1,'Basmati with cardamom and bay','','']]],
  ['Desserts',[['Gulab jamun',4.25,1,'Warm milk dumplings in rose syrup','','gluten,milk'],['Mango kulfi',4.5,1,'Traditional Indian ice cream','','milk,nuts']]]],
southindian:[['Dosas',[['Masala dosa',7.5,1,'Crisp rice crêpe, spiced potato, sambar and chutneys','b',''],['Ghee roast dosa',8.5,1,'Extra crisp, roasted in ghee','b','milk'],['Mysore masala dosa',8.25,1,'Red chilli chutney and potato masala','s','']]],
  ['Idli & vada',[['Idli sambar (3)',5.5,1,'Steamed rice cakes with sambar and coconut chutney','',''],['Medu vada (2)',5.25,1,'Crispy lentil doughnuts','b','']]],
  ['Rice & curries',[['Bisi bele bath',7.95,1,'Rice, lentils and vegetables','','nuts'],['Paneer butter masala',9.25,1,'Creamy tomato gravy','o','milk']]],
  ['Drinks & sweets',[['Filter coffee',2.75,1,'South Indian style, with milk','b','milk'],['Mango lassi',3.5,1,'Yoghurt and Alphonso mango','','milk'],['Payasam',4.25,1,'Vermicelli milk pudding','','milk,gluten,nuts']]]],
italian:[['Starters',[['Garlic bread',4.95,1,'Stone-baked with garlic butter and parsley','b','gluten,milk'],['Bruschetta',5.5,1,'Tomato, basil and olive oil on sourdough','','gluten'],['Fried calamari',7.5,0,'Lemon aioli','','molluscs,gluten,eggs']]],
  ['Pizza',[['Margherita',9.95,1,'San Marzano tomato, fior di latte, basil','bo','gluten,milk'],['Pepperoni',11.95,0,'Spicy pepperoni and mozzarella','bo','gluten,milk'],['Diavola',12.5,0,'Nduja, chilli and red onion','so','gluten,milk'],['Quattro formaggi',12.95,1,'Four cheeses, no tomato','o','gluten,milk'],['Veggie supreme',11.5,1,'Peppers, mushrooms, olives, red onion','o','gluten,milk']]],
  ['Pasta',[['Spaghetti carbonara',11.5,0,'Guanciale, egg yolk, pecorino','b','eggs,milk,gluten'],['Penne arrabbiata',9.95,1,'Tomato, garlic and chilli','s','gluten'],['Beef lasagne',12.5,0,'Slow-cooked ragù and béchamel','','gluten,milk,celery']]],
  ['Desserts',[['Tiramisu',5.95,1,'Mascarpone, espresso, cocoa','b','eggs,milk,gluten'],['Gelato (2 scoops)',4.5,1,'Vanilla, pistachio or chocolate','','milk,nuts']]]],
chinese:[['Starters',[['Vegetable spring rolls',4.95,1,'Crispy rolls with sweet chilli dip','','gluten,soya'],['Salt & pepper wings',6.95,0,'Wok-tossed with chilli and spring onion','bs','soya'],['Prawn crackers',2.95,0,'Light and crispy','','crustaceans']]],
  ['Mains',[['Sweet & sour chicken',9.5,0,'Battered chicken, peppers, pineapple','bo','gluten,eggs'],['Kung pao chicken',9.95,0,'Peanuts, dried chilli, Sichuan pepper','so','peanuts,soya'],['Beef in black bean',10.5,0,'Peppers and onions','o','soya'],['Mapo tofu',8.95,1,'Silken tofu in a chilli bean sauce','s','soya']]],
  ['Noodles & rice',[['Chicken chow mein',9.5,0,'Egg noodles, beansprouts, soy','b','gluten,soya,eggs'],['Egg fried rice',4.5,1,'Wok-fried with spring onion','','eggs'],['Singapore noodles',9.95,0,'Curried rice noodles with prawns and char siu','s','crustaceans']]]],
japanese:[['Sushi',[['Salmon nigiri (2)',4.5,0,'Scottish salmon on seasoned rice','b','fish'],['California roll (8)',6.95,0,'Crab, avocado, cucumber, sesame','','crustaceans,sesame'],['Avocado maki (6)',4.95,1,'Simple and fresh','','sesame']]],
  ['Hot dishes',[['Chicken katsu curry',11.5,0,'Panko chicken, Japanese curry, rice','b','gluten,eggs'],['Chicken ramen',11.95,0,'Rich broth, noodles, egg, spring onion','o','gluten,eggs,soya'],['Yasai gyoza (5)',5.5,1,'Pan-fried vegetable dumplings','','gluten,soya'],['Edamame',3.95,1,'Sea salt','','soya']]],
  ['Platters',[['Salmon lover box',15.95,0,'Nigiri, sashimi and maki','b','fish,sesame'],['Veggie sushi box',12.5,1,'Inari, avocado and cucumber maki','','sesame,soya']]]],
burger:[['Burgers',[['Classic smash burger',8.95,0,'Two smashed patties, cheese, pickles, house sauce','bo','gluten,milk,mustard,eggs'],['Double bacon',11.5,0,'Double beef, crispy bacon, cheese','o','gluten,milk,mustard'],['Crispy chicken burger',9.5,0,'Buttermilk chicken, slaw, hot honey','bo','gluten,milk,eggs'],['Halloumi burger',8.95,1,'Grilled halloumi, roasted pepper, rocket','o','gluten,milk'],['Plant smash',9.95,1,'Plant-based patty, vegan cheese','o','gluten,soya']]],
  ['Sides',[['Skin-on fries',3.25,1,'Sea salt','b',''],['Loaded fries',5.5,0,'Cheese sauce, bacon, jalapeños','','milk'],['Onion rings',3.75,1,'Beer-battered','','gluten']]],
  ['Shakes',[['Oreo shake',4.95,1,'Thick and creamy','b','milk,gluten,soya'],['Strawberry shake',4.5,1,'Real strawberries','','milk']]]],
chicken:[['Chicken',[['2 piece chicken & fries',6.49,0,'Southern-fried on the bone','bo','gluten'],['6 hot wings',5.99,0,'Tossed in our hot sauce','bso','gluten'],['Chicken strips (4)',5.49,0,'Crispy fillet strips','o','gluten,eggs'],['Zinger burger',5.99,0,'Spicy fillet, lettuce, mayo','s','gluten,eggs']]],
  ['Buckets & meals',[['Family bucket',19.99,0,'8 pieces, 4 fries, 2 large sides','b','gluten,eggs'],['Wrap meal',7.49,0,'Wrap, fries and a drink','o','gluten']]],
  ['Sides',[['Fries',2.49,1,'Regular portion','',''],['Coleslaw',1.99,1,'Creamy and fresh','','eggs'],['Corn on the cob',2.29,1,'Buttered','','milk']]]],
kebab:[['Kebabs',[['Chicken shish',9.5,0,'Marinated chicken on the grill, salad, rice or pitta','bo','gluten'],['Lamb doner',8.5,0,'Sliced doner with salad and sauce','bo','gluten,milk'],['Mixed grill',15.95,0,'Shish, kofte, wings and doner','b','gluten,milk'],['Falafel wrap',7.5,1,'Falafel, hummus, pickles','o','gluten,sesame']]],
  ['Sides',[['Chips',2.95,1,'Thick-cut','',''],['Hummus & pitta',4.5,1,'Tahini, olive oil, paprika','','sesame,gluten'],['Garlic mayo',.8,1,'House-made','','eggs']]],
  ['Drinks',[['Ayran',1.95,1,'Salted yoghurt drink','','milk'],['Soft drink can',1.5,1,'Coke, Diet Coke, Fanta or Sprite','','']]]],
fish:[['Fish',[['Cod & chips',9.95,0,'Line-caught cod in our crispy batter','bo','fish,gluten'],['Haddock & chips',10.5,0,'Smoky, flaky haddock','o','fish,gluten'],['Scampi & chips',8.95,0,'Whitby scampi','','crustaceans,gluten'],['Battered sausage & chips',6.5,0,'Classic chippy favourite','','gluten']]],
  ['Sides',[['Mushy peas',1.95,1,'Proper ones','b',''],['Curry sauce',1.5,1,'Chippy-style','','celery'],['Pickled onion',.8,1,'Crunchy','','sulphites']]],
  ['Kids',[['Kids cod bites & chips',5.5,0,'With a drink','','fish,gluten']]]],
healthy:[['Bowls',[['Chicken shawarma bowl',9.95,0,'Rice, slaw, pickles, garlic yoghurt','bo','milk'],['Falafel bowl',8.95,1,'Quinoa, hummus, tabbouleh','b','sesame,gluten'],['Salmon poke',11.5,0,'Sushi rice, edamame, mango, sesame','','fish,soya,sesame'],['Greek salad',7.5,1,'Feta, olives, cucumber, tomato','','milk']]],
  ['Wraps',[['Halloumi wrap',7.95,1,'Grilled halloumi, pepper, rocket','','gluten,milk'],['Chicken souvlaki wrap',8.5,0,'Tzatziki and chips inside','b','gluten,milk']]],
  ['Drinks',[['Green juice',4.25,1,'Kale, apple, cucumber, ginger','',''],['Mint lemonade',3.5,1,'Fresh and sparkling','','']]]],
tapas:[['Tapas',[['Patatas bravas',5.5,1,'Spiced tomato and aioli','b','eggs'],['Chorizo al vino',6.95,0,'Cooked in red wine','','sulphites'],['Gambas al ajillo',8.5,0,'Garlic and chilli prawns','s','crustaceans'],['Croquetas de jamón',6.5,0,'Serrano ham croquettes','b','gluten,milk,eggs']]],
  ['Paella',[['Seafood paella (for 2)',24,0,'Prawns, mussels, squid','o','crustaceans,molluscs'],['Vegetable paella (for 2)',19,1,'Saffron rice, seasonal veg','o','']]],
  ['Desserts',[['Churros',5.5,1,'With hot chocolate','b','gluten,milk,eggs']]]],
dessert:[['Waffles',[['Belgian waffle',6.5,1,'Fresh strawberries and cream','b','eggs,milk,gluten'],['Lotus Biscoff waffle',7.5,1,'Biscoff spread and crumb','','eggs,milk,gluten,soya']]],
  ['Cakes',[['Red velvet slice',4.95,1,'Cream cheese frosting','','eggs,milk,gluten'],['Baked cheesecake',5.5,1,'New York style','b','eggs,milk,gluten']]],
  ['Ice cream',[['3 scoops',5.25,1,'Pick your flavours','o','milk'],['Brownie sundae',6.95,1,'Warm brownie, vanilla, fudge','b','milk,eggs,gluten,nuts']]]],
breakfast:[['Breakfast',[['Full English',9.5,0,'Eggs, bacon, sausage, beans, toast','b','eggs,gluten'],['Avocado toast',7.95,1,'Sourdough, chilli, lime, poached egg','','gluten,eggs'],['Pancake stack',7.5,1,'Maple syrup and berries','b','eggs,milk,gluten']]],
  ['Coffee',[['Flat white',3.4,1,'Double ristretto','bo','milk'],['Latte',3.5,1,'Smooth and milky','o','milk'],['Iced latte',3.95,1,'Over ice','o','milk']]],
  ['Bakes',[['Butter croissant',2.75,1,'Baked every morning','','gluten,milk,eggs'],['Banana bread',3.25,1,'With walnuts','','gluten,eggs,nuts']]]]
};
const OPT={
  spice:[{name:'Spice level',min:1,max:1,choices:[{name:'Mild',price:0},{name:'Medium',price:0},{name:'Hot',price:0}]},{name:'Portion',min:1,max:1,choices:[{name:'Regular',price:0},{name:'Large',price:2.5}]}],
  portion:[{name:'Portion',min:1,max:1,choices:[{name:'Regular',price:0},{name:'Large',price:2.5}]}],
  pizza:[{name:'Size',min:1,max:1,choices:[{name:'Regular 10"',price:0},{name:'Large 12"',price:3}]},{name:'Extra toppings',min:0,max:3,choices:[{name:'Extra cheese',price:1.2},{name:'Jalapeños',price:.8},{name:'Chicken',price:2},{name:'Mushrooms',price:.8}]}],
  burger:[{name:'Make it a meal',min:0,max:1,choices:[{name:'Fries & drink',price:3.5}]},{name:'Extras',min:0,max:3,choices:[{name:'Cheese',price:.8},{name:'Bacon',price:1.5},{name:'Jalapeños',price:.6}]}],
  chicken:[{name:'Size',min:1,max:1,choices:[{name:'Regular',price:0},{name:'Large',price:1.5}]},{name:'Dips',min:0,max:2,choices:[{name:'Garlic mayo',price:.5},{name:'BBQ',price:.5},{name:'Hot sauce',price:.5}]}],
  kebab:[{name:'Served in',min:1,max:1,choices:[{name:'Pitta',price:0},{name:'Wrap',price:0},{name:'On rice',price:1}]},{name:'Sauces',min:0,max:2,choices:[{name:'Garlic',price:0},{name:'Chilli',price:0},{name:'Mint',price:0}]}],
  fish:[{name:'Size',min:1,max:1,choices:[{name:'Regular',price:0},{name:'Large',price:2.5}]}],
  coffee:[{name:'Size',min:1,max:1,choices:[{name:'Regular',price:0},{name:'Large',price:.6}]},{name:'Milk',min:1,max:1,choices:[{name:'Whole',price:0},{name:'Oat',price:.4},{name:'Soya',price:.4}]}]
};
const OPTK={indian:'spice',southindian:'portion',italian:'pizza',chinese:'portion',japanese:'portion',burger:'burger',chicken:'chicken',kebab:'kebab',fish:'fish',healthy:'portion',dessert:'portion',breakfast:'coffee',tapas:'portion'};

/* ---------- demo restaurants (localhost only) ---------- */
const RS=[
  ['Spice Garden','rest','indian',['curry','biryani'],'North Indian · Biryani · Curry',{halal:1}],
  ['Tandoori Nights','rest','indian',['curry','biryani'],'Indian · Tandoor · Grill',{halal:1}],
  ['Dosa Corner','rest','southindian',['southindian','curry'],'South Indian · Dosa · Pure veg',{veg:1}],
  ['Bella Napoli','rest','italian',['pizza'],'Italian · Pizza · Pasta',{}],
  ['Pizza Express Garston','take','italian',['pizza'],'Pizza · Garlic bread · Sides',{}],
  ['The Golden Wok','take','chinese',['chinese'],'Chinese · Noodles · Wok',{}],
  ['Noodle Box','take','chinese',['chinese'],'Pan-Asian · Noodles · Rice',{}],
  ['Sakura Sushi','rest','japanese',['sushi'],'Japanese · Sushi · Ramen',{}],
  ['The Burger Joint','rest','burger',['burger'],'Burgers · Shakes · American',{}],
  ['Chicken Shack','take','chicken',['chicken','burger'],'Fried chicken · Wings · Burgers',{halal:1}],
  ['Wing Stop Watford','take','chicken',['chicken'],'Wings · Fries · Shakes',{halal:1}],
  ['Kebab King','take','kebab',['kebab','wraps'],'Turkish · Kebabs · Grill',{halal:1}],
  ['Fish Bar 99','take','fish',['fish'],'Fish & chips · British',{}],
  ['Olive & Thyme','rest','healthy',['healthy','wraps'],'Mediterranean · Bowls · Healthy',{}],
  ['Casa Tapas','rest','tapas',['healthy'],'Spanish · Tapas · Paella',{}],
  ['Sweet Tooth','take','dessert',['dessert'],'Desserts · Waffles · Ice cream',{isNew:1}],
  ['Morning Glory Café','rest','breakfast',['breakfast','coffee'],'Breakfast · Brunch · Coffee',{isNew:1}]
];
const AREAS=['Garston','Leavesden','Abbots Langley','Bushey','Oxhey','Croxley Green','Kings Langley','North Watford','Cassiobury','Callowland','Watford Town'];
const HRS={breakfast:['07:00','15:00'],dessert:['12:00','23:30'],japanese:['12:00','22:00'],tapas:['17:00','23:00']};
const OFFERS=[{k:'pct',v:20,cap:5,code:'TASTY20',t:'20% OFF',s:'UP TO £5'},{k:'pct',v:30,cap:6,code:'FIRST30',t:'30% OFF',s:'UP TO £6'},{k:'flat',v:3,over:20,code:'SAVE3',t:'£3 OFF',s:'ABOVE £20'},{k:'free',over:15,code:'FREEDEL',t:'FREE DELIVERY',s:'ABOVE £15'}];
function rng(seed){let s=seed>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const NAMES=['Priya S.','Tom W.','Aisha K.','Jamie L.','Raj P.','Sophie M.','Daniel O.','Fatima H.','Chris B.','Megan T.','Arjun N.','Leah R.','Omar A.','Hannah C.'];
const RV_GOOD=['Food arrived hot and the rider was really polite.','Generous portions. Will definitely order again.','Exactly as described, and the allergen info was spot on.','Best {d} round here, hands down.','Packed well, nothing spilled. Great value for money.','Arrived a few minutes early and still piping hot.','The {d} was outstanding. Fresh and full of flavour.'];
const RV_MID=['{d} was tasty but it came a bit later than the estimate.','Good food, slightly too salty for me.','Decent, but the sides were a little soggy.'];
const RV_LOW=['Took longer than estimated and the {d} was lukewarm.'];
const RV_TAGS=['Tasty food','Good packaging','On time','Good portions','Value for money','Hot food'];

function menuOf(kind,veg,rid){
  const r=rng(rid.length*977+kind.length*131);
  return (M[kind]||[]).map(([cat,items],ci)=>[cat,items.filter(d=>!veg||d[2]).map((d,di)=>({id:rid+'-'+ci+'-'+di,name:d[0],price:d[1],veg:!!d[2],desc:d[3],best:d[4].includes('b'),spicy:d[4].includes('s'),
    options:d[4].includes('o')?OPT[OPTK[kind]]||null:null,alg:d[5]?d[5].split(','):[],cat,rating:Math.round((3.9+r()*0.95)*10)/10,votes:Math.round(12+r()*480)}))]).filter(c=>c[1].length);
}
function demoRests(){
  if(!DEMO)return [];
  return RS.map(([name,type,kind,cus,tags,x],i)=>{
    const r=rng(9000+i*37),id='fd'+(i+1),food=menuOf(kind,x.veg,id),all=food.flatMap(c=>c[1]);
    const avg=all.reduce((a,d)=>a+d.price,0)/Math.max(1,all.length);
    const dist=Math.round((0.3+r()*4.2)*10)/10,eta=Math.round(16+dist*4+r()*8);
    return {id,demo:true,name,type,kind,cus,tags,area:AREAS[Math.floor(r()*AREAS.length)],dist,
      rating:Math.round((3.8+r()*1.05)*10)/10,votes:Math.round(60+r()*2400),eta:[eta,eta+10],prep:Math.round(10+r()*12),
      fee:[0,0.99,1.49,1.99,2.49][Math.floor(r()*5)],min:[0,0,8,10,12][Math.floor(r()*5)],forTwo:Math.round(avg*2.4),
      offer:r()<0.62?OFFERS[Math.floor(r()*OFFERS.length)]:null,veg:!!x.veg,halal:!!x.halal,isNew:!!x.isNew,
      hrs:HRS[kind]||(type==='take'?['11:30','23:45']:['12:00','23:00']),hue:(CU[cus[0]]||[0,0,20])[2],menu:food};
  });
}
const DEMOS=demoRests();

/* ---------- London clock ---------- */
function nowMin(){try{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date());return (+p.find(x=>x.type==='hour').value%24)*60+ +p.find(x=>x.type==='minute').value}catch(_){const d=new Date();return d.getHours()*60+d.getMinutes()}}
const hm=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
const t12=m=>{m=((m%1440)+1440)%1440;const h=Math.floor(m/60),mm=m%60;return (h%12||12)+(mm?':'+String(mm).padStart(2,'0'):'')+(h>=12?'pm':'am')};
function openState(h){if(!h)return {open:true,label:''};const n=nowMin(),o=hm(h[0]),c=hm(h[1]),over=c<=o,inside=over?(n>=o||n<c):(n>=o&&n<c);
  if(inside){const left=((c-n)+1440)%1440;return {open:true,soon:left<=45,label:left<=45?'Closes in '+left+' min':'Open until '+t12(c)}}
  return {open:false,label:'Opens '+t12(o)}}

/* ---------- real restaurants and takeaways ---------- */
const typeOf=s=>window.MasterCats&&MasterCats.shopTypeOf?MasterCats.shopTypeOf(s):'';
const cuisineOf=txt=>{const t=String(txt||'').toLowerCase(),out=[];
  [['pizza',/pizz/],['burger',/burger/],['southindian',/dosa|idli|south indian|udupi/],['curry',/curry|tandoor|masala|indian|balti/],['biryani',/biryani/],['chinese',/chinese|wok|noodle|chow/],['sushi',/sushi|japan|ramen/],['kebab',/kebab|doner|shish|grill/],['chicken',/chicken|wing/],['fish',/fish|chip/],['dessert',/dessert|waffle|ice cream|cake/],['breakfast',/breakfast|brunch/],['coffee',/coffee|caf/],['wraps',/wrap/],['healthy',/salad|bowl|vegan|healthy/]].forEach(([k,re])=>{if(re.test(t))out.push(k)});
  return out};
function realRests(){
  return (S.shops||[]).filter(s=>!s.demo&&['rest','take'].includes(typeOf(s))).map(s=>{
    const d=s.delivery_options||{},st=window.shopStatus?shopStatus(s):{open:true,unknown:true};
    const dist=S.me&&s.lat!=null&&s.lng!=null&&typeof miles==='function'?Math.round(miles(S.me,s)*10)/10:null;
    const prep=+d.prep_minutes||15,fee=d.delivery_fee??d.fee??s.delivery_fee;
    const items=(S.L||[]).filter(x=>String(x.shop_id)===String(s.id)&&!x.cat_only&&+x.retail_price>0);
    const groups={};items.forEach(x=>{const c=(window.MasterCats&&MasterCats.subName&&x.subcategory_slug&&MasterCats.subName(x.subcategory_slug))||x.category||'Menu';(groups[c]=groups[c]||[]).push(x)});
    const menu=Object.entries(groups).map(([cat,L])=>[cat,L.map(x=>({id:String(x.id),name:x.name,price:+x.retail_price,veg:null,desc:'',best:false,spicy:false,options:null,alg:[],cat,img:x.image,stock:x.stock,real:x}))]);
    const avg=items.length?items.reduce((a,x)=>a+ +x.retail_price,0)/items.length:0,rv=window.Social&&Social.avg?Social.avg(s.id):{avg:null,n:0};
    const words=[s.name,s.category,menu.map(m=>m[0]).join(' '),items.slice(0,40).map(x=>x.name).join(' ')].join(' ');
    const cus=cuisineOf(words);
    return {id:String(s.id),real:true,shop:s,name:s.name,type:typeOf(s),kind:'',cus,tags:cus.length?cus.map(c=>CU[c][0]).join(' · '):(typeOf(s)==='take'?'Takeaway':'Restaurant'),
      area:(String(s.address||'').split(',').map(x=>x.trim()).filter(Boolean).slice(-2,-1)[0])||s.postcode||'Local',dist,delRad:+d.delivery_radius_miles||0,
      rating:rv.avg,votes:rv.n,eta:[prep+10,prep+25],prep,fee:fee!=null&&!isNaN(+fee)?+fee:null,min:+d.min_order||0,forTwo:avg?Math.round(avg*2.4):null,
      offer:d.free_delivery_over?{k:'free',over:+d.free_delivery_over,t:'FREE DELIVERY',s:'ABOVE £'+(+d.free_delivery_over).toFixed(0)}:null,
      st:{open:st.unknown||st.open,label:st.unknown?'':(st.open?(st.closesAt?'Open until '+st.closesAt:'Open now'):String(st.label||'Closed').replace(/^Opens at /i,'Opens '))},
      delivers:window.shopDelivers?shopDelivers(s):false,collects:window.shopCollects?shopCollects(s):true,veg:false,halal:/halal/i.test(words),
      logo:s.logo_url||'',cover:s.cover_url||'',hue:(CU[cus[0]]||[0,0,20])[2],menu};
  });
}
function rests(){
  return realRests().concat(DEMOS.map(r=>({...r,st:openState(r.hrs),delivers:true,collects:true})));
}
const byId=id=>rests().find(r=>String(r.id)===String(id));

/* ---------- state ---------- */
const F={mode:localStorage.nb_fd_mode||'delivery',type:'',cu:'',chips:new Set(),sort:'rel',q:'',qs:'',stab:'dish',menuQ:'',diet:'',rtab:'menu',rsort:'new',tip:0,instr:new Set(),note:''};
let FAV=new Set();try{FAV=new Set(JSON.parse(localStorage.nb_favs||'[]'))}catch(_){}
const jget=(k,d)=>{try{return JSON.parse(localStorage[k]||'null')??d}catch(_){return d}};
const jset=(k,v)=>{try{localStorage[k]=JSON.stringify(v)}catch(_){}};
let CART=jget('nb_fd_cart',{rid:null,lines:[]});
const saveCart=()=>jset('nb_fd_cart',CART);
const orders=()=>jget('nb_fd_orders',[]);
const myReviews=()=>jget('nb_fd_reviews',[]);
const nav=sub=>{if(typeof route==='function')sub?route('food',sub):route('food')};

/* ---------- search: synonyms + small typo tolerance (biriyani, piza, kebap...) ---------- */
function lev(a,b){if(Math.abs(a.length-b.length)>1)return 2;const m=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=m[0];m[0]=i;for(let j=1;j<=b.length;j++){const t=m[j];m[j]=Math.min(m[j]+1,m[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return m[b.length]}
const norm=q=>String(q||'').toLowerCase().replace(/[^a-z0-9& ]+/g,' ').split(/\s+/).filter(Boolean).map(w=>SYN[w]||w);
function hit(text,q){const T=String(text||'').toLowerCase(),W=T.split(/[^a-z0-9]+/).filter(Boolean),Q=norm(q);if(!Q.length)return true;
  return Q.every(w=>T.includes(w)||(w.length>=4&&W.some(x=>x.length>=4&&lev(w,x)<=1)))}
const rText=r=>[r.name,r.tags,r.area,r.cus.map(c=>CU[c]?CU[c][0]:c).join(' '),r.type==='take'?'takeaway':'restaurant',r.veg?'veg vegetarian':'',r.halal?'halal':''].join(' ');
const dText=d=>[d.name,d.desc,d.cat,d.veg?'veg':''].join(' ');

/* ---------- filtering ---------- */
const CHIPS=[['open','Open now'],['fast','Under 30 min'],['r4','Rating 4.0+'],['offer','Offers'],['veg','Pure veg'],['halal','Halal'],['free','Free delivery'],['nomin','No minimum'],['new','New']];
const SORTS=[['rel','Relevance'],['eta','Delivery time'],['rating','Rating'],['dist','Distance'],['low','Cost: low to high'],['high','Cost: high to low']];
const etaOf=r=>F.mode==='collect'?r.prep:r.eta[0];
function inArea(r){if(!S.me||r.demo)return true;if(r.dist==null)return false;if(r.dist>(+S.radius||5))return false;if(F.mode==='delivery'&&r.delRad>0&&r.dist>r.delRad)return false;return true}
function base(){return rests().filter(r=>F.mode==='collect'?r.collects:r.delivers).filter(inArea)}
function filtered(){const C=F.chips;
  let L=base().filter(r=>!F.type||r.type===F.type).filter(r=>!F.cu||r.cus.includes(F.cu))
    .filter(r=>!C.has('open')||r.st.open).filter(r=>!C.has('fast')||etaOf(r)<=30).filter(r=>!C.has('r4')||(r.rating||0)>=4)
    .filter(r=>!C.has('offer')||r.offer).filter(r=>!C.has('veg')||r.veg).filter(r=>!C.has('halal')||r.halal)
    .filter(r=>!C.has('free')||F.mode==='collect'||r.fee===0||(r.offer&&r.offer.k==='free')).filter(r=>!C.has('nomin')||!r.min).filter(r=>!C.has('new')||r.isNew);
  const rel=r=>(r.real?30:0)+(r.rating||4)*8-(r.dist??2)*2-etaOf(r)/10;
  const by={rel:(a,b)=>rel(b)-rel(a),eta:(a,b)=>etaOf(a)-etaOf(b),rating:(a,b)=>(b.rating||0)-(a.rating||0),dist:(a,b)=>(a.dist??99)-(b.dist??99),low:(a,b)=>(a.forTwo??99)-(b.forTwo??99),high:(a,b)=>(b.forTwo??0)-(a.forTwo??0)}[F.sort];
  L.sort(by);return L.filter(r=>r.st.open).concat(L.filter(r=>!r.st.open))}

/* ---------- pieces ---------- */
const photo=k=>'/img/food/'+(CU[k]?k:'curry')+'.jpg';
const PK=[['biryani',/biryani/],['pizza',/pizza|margherita|pepperoni|diavola|formaggi|veggie supreme/],['burger',/burger|smash/],['southindian',/dosa|idli|vada|sambar|bisi bele|payasam|filter coffee|lassi/],
  ['coffee',/latte|flat white|coffee/],['breakfast',/english|toast|pancake|croissant|banana bread/],['wraps',/wrap|souvlaki/],['chicken',/wing|zinger|bucket|strips|2 piece|fried chicken/],
  ['sushi',/sushi|nigiri|maki|california|katsu|ramen|gyoza|edamame|salmon/],['fish',/cod|haddock|scampi|fish|mushy|pickled onion|sausage/],['kebab',/kebab|shish|doner|grill|falafel|hummus|ayran|garlic mayo|chips/],
  ['dessert',/waffle|cake|ice cream|sundae|scoop|tiramisu|gelato|brownie|churros|shake|jamun|kulfi/],['chinese',/noodle|chow|wok|fried rice|kung pao|sweet & sour|black bean|tofu|spring roll|prawn cracker|salt & pepper/],
  ['healthy',/bowl|salad|poke|juice|lemonade|bravas|paella|chorizo|gambas|croquetas|bruschetta|calamari|garlic bread/],['curry',/naan|masala|paneer|dal|chana|rogan|tikka|bhaji|samosa|pilau|butter chicken/]];
const photoKey=(text,fb)=>{const t=String(text||'').toLowerCase();const m=PK.find(([,re])=>re.test(t));return m?m[0]:fb||'curry'};
const art=r=>r.cover?`<img src="${esc(r.cover)}" alt="" loading="lazy" decoding="async">`:`<span class="fd-photo"><img src="${photo(r.cus&&r.cus[0])}" alt="" loading="lazy" decoding="async"></span>`;
const dishArt=(d,r)=>d.img?`<img src="${esc(d.img)}" alt="" loading="lazy" decoding="async">`:`<span class="fd-photo"><img src="${photo(photoKey(d.name+' '+d.cat,r.cus&&r.cus[0]))}" alt="" loading="lazy" decoding="async"></span>`;
const rate=(v,n)=>v?`<span class="fd-rate${v<3.5?' is-lo':v<4?' is-mid':''}">${STAR}${(+v).toFixed(1)}</span>${n!=null?`<em class="fd-votes">(${n>999?(Math.floor(n/100)/10)+'K':n}${n>99?'+':''})</em>`:''}`:'<span class="fd-rate is-new">New</span>';
const feeTxt=r=>F.mode==='collect'?'No fees for collection':r.fee==null?'Delivery fee at checkout':r.fee===0?'Free delivery':money(r.fee)+' delivery';
const etaTxt=r=>F.mode==='collect'?`Ready in ${r.prep} min`:`${r.eta[0]}–${r.eta[1]} min`;
function card(r,rail){
  const closed=!r.st.open,href='/food/r/'+encodeURIComponent(r.id);
  return `<a class="fd-card${rail?' in-rail':''}${closed?' is-closed':''}" href="${href}" data-fd-go="r/${esc(r.id)}" aria-label="${esc(r.name)}">
    <div class="fd-img">${art(r)}
      ${r.offer?`<div class="fd-ofr"><b>${esc(r.offer.t)}</b> ${esc(r.offer.s)}</div>`:''}
      ${r.isNew?'<span class="fd-new">New</span>':''}${r.demo?'<span class="fd-demo">Demo</span>':''}
      <button type="button" class="fd-fav${FAV.has(String(r.id))?' on':''}" data-fd-fav="${esc(r.id)}" aria-label="Save ${esc(r.name)}" aria-pressed="${FAV.has(String(r.id))}">${HEART}</button>
      ${closed?`<span class="fd-shut"><b>Closed</b>${esc(r.st.label)}</span>`:''}
    </div>
    <div class="fd-info"><h3>${esc(r.name)}</h3>
      <div class="fd-row">${rate(r.rating)}<i class="fd-dot"></i><b>${esc(etaTxt(r))}</b></div>
      <p class="fd-cu">${r.veg?'<span class="fd-pv">Pure veg</span> ':''}${esc(r.tags)}</p>
      <p class="fd-ar">${esc(r.area)}${r.dist!=null?' · '+r.dist.toFixed(1)+' mi':''}</p>
      <p class="fd-fee">${esc(feeTxt(r))}${r.forTwo?' · '+money(r.forTwo).replace('.00','')+' for two':''}${F.mode!=='collect'&&r.min?' · Min £'+r.min:''}</p>
    </div></a>`}
const arrows=id=>`<div class="fd-arrows"><button type="button" data-fd-scroll="${id}" data-dir="-1" aria-label="Scroll left">${ico('M15 6l-6 6 6 6',18)}</button><button type="button" data-fd-scroll="${id}" data-dir="1" aria-label="Scroll right">${ico(IC.chev,18)}</button></div>`;
let railN=0;
function rail(title,sub,list){if(!list.length)return '';const id='fd-rail-'+(++railN);
  return `<section class="fd-sec"><div class="fd-sh"><div><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div>${arrows(id)}</div><div class="fd-rail" id="${id}">${list.map(r=>card(r,true)).join('')}</div></section>`}
function promise(){return `<div class="fd-promise" role="note">
  <span>${ico(IC.tag,18)}<b>Menu prices = shop prices</b></span><span>${ico(IC.shield,18)}<b>No platform, service or packaging fees</b></span>
  <span>${ico(IC.clock,18)}<b>Honest time ranges, not guesses</b></span><span>${ico(IC.check,18)}<b>Reviews from real orders only</b></span>
  <span>${ico(IC.sort,18)}<b>No paid ranking</b></span></div>`}
function activeBar(){const o=orders().find(o=>!stageOf(o).final);if(!o)return '';const st=stageOf(o),r=byId(o.rid);
  return `<a class="fd-actbar" href="/food/track/${esc(o.id)}" data-fd-go="track/${esc(o.id)}"><span class="fd-pulse"></span><span><b>${esc(st.title)}</b><small>${esc(r?r.name:o.rname)} · ${esc(etaLine(o,st))}</small></span><em>Track ${ico(IC.chev,16)}</em></a>`}
function topBar(){
  return `<div class="fd-top"><div class="fd-top-in">
    <button type="button" class="fd-loc" id="setpc2">${ico(IC.pin,20)}<span><b>${F.mode==='collect'?'Collect near':'Deliver to'}</b><small>${esc(S.pc||'Set your postcode')} ▾</small></span></button>
    <div class="fd-mode" role="tablist" aria-label="Order type">
      <button type="button" role="tab" data-fd-mode="delivery" aria-selected="${F.mode==='delivery'}" class="${F.mode==='delivery'?'on':''}">${ico(IC.bike,17)}Delivery</button>
      <button type="button" role="tab" data-fd-mode="collect" aria-selected="${F.mode==='collect'}" class="${F.mode==='collect'?'on':''}">${ico(IC.bag,17)}Collection</button>
    </div></div>
    <form class="fd-search" data-fd-search role="search"><span>${ico(IC.search,20)}</span><input id="fd-q" type="search" autocomplete="off" placeholder="Search restaurants, cuisines or dishes" value="${esc(F.q)}" aria-label="Search restaurants and dishes">${F.q?`<button type="button" class="fd-qx" data-fd-qx aria-label="Clear search">${ico(IC.x,18)}</button>`:''}
      <div class="fd-sug" id="fd-sug" role="listbox" hidden></div></form></div>`}

/* ---------- home ---------- */
function home(){railN=0;
  const all=base(),L=filtered(),explore=!F.type&&!F.cu&&!F.chips.size&&F.sort==='rel';
  const counts={rest:all.filter(r=>r.type==='rest').length,take:all.filter(r=>r.type==='take').length};
  const offers=all.filter(r=>r.st.open&&r.offer);
  let body='';
  if(explore){
    body+=`<div class="fd-banners">${[['Up to 30% off','On your first order from selected restaurants','#ff5a36','#ff9a3d','offer'],['Free delivery','From restaurants with a free-delivery deal','#0f766e','#22c55e','free'],['Collect, skip the fee','Order ahead and pick up hot. No fees at all','#4338ca','#7c3aed','collect']].map(([t,s,a,b,k])=>`<button type="button" class="fd-ban" data-fd-ban="${k}" style="--a:${a};--b:${b}"><b>${t}</b><span>${s}</span><em>Order now ${ico(IC.chev,14)}</em></button>`).join('')}</div>`;
  }
  const cus=Object.entries(CU).filter(([k])=>all.some(r=>r.cus.includes(k)));
  if(cus.length)body+=`<section class="fd-sec"><div class="fd-sh"><div><h2>${S.me?'What’s on your mind?':'What would you like to eat?'}</h2></div>${arrows('fd-cus')}</div>
    <div class="fd-cus" id="fd-cus">${cus.map(([k,[n,d,h]])=>`<button type="button" class="fd-cuo${F.cu===k?' on':''}" data-fd-cu="${k}" aria-pressed="${F.cu===k}"><span><img src="${photo(k)}" alt="" loading="lazy" decoding="async"></span><b>${esc(n)}</b></button>`).join('')}</div></section>`;
  body+=`<div class="fd-types" role="tablist" aria-label="Restaurants or takeaways">
    <button type="button" data-fd-type="" class="${!F.type?'on':''}">${ico(IC.grid,18)}All <em>${all.length}</em></button>
    <button type="button" data-fd-type="rest" class="${F.type==='rest'?'on':''}">${ico(IC.rest,18)}Restaurants <em>${counts.rest}</em></button>
    <button type="button" data-fd-type="take" class="${F.type==='take'?'on':''}">${ico(IC.take,18)}Takeaways <em>${counts.take}</em></button></div>`;
  if(explore){
    const favs=L.filter(r=>FAV.has(String(r.id)));
    body+=rail('Your favourites','',favs);
    body+=rail('Top rated near you','Rated 4.3 and above by people who ordered',L.filter(r=>r.st.open&&(r.rating||0)>=4.3).sort((a,b)=>b.rating-a.rating).slice(0,10));
    body+=rail(F.mode==='collect'?'Ready fastest':'Fastest delivery','',L.filter(r=>r.st.open).sort((a,b)=>etaOf(a)-etaOf(b)).slice(0,10));
    body+=rail('Offers for you','Deals applied automatically at checkout',offers.slice(0,10));
  }
  body+=`<div class="fd-filters">
    <label class="fd-sort">${ico(IC.sort,16)}<select id="fd-sort" aria-label="Sort restaurants">${SORTS.map(([k,l])=>`<option value="${k}"${F.sort===k?' selected':''}>${l}</option>`).join('')}</select></label>
    ${CHIPS.filter(c=>!(F.mode==='collect'&&c[0]==='free')).map(([k,l])=>`<button type="button" class="fd-chip${F.chips.has(k)?' on':''}" data-fd-chip="${k}" aria-pressed="${F.chips.has(k)}">${l}${F.chips.has(k)?' '+ico(IC.x,13):''}</button>`).join('')}
    ${F.cu?`<button type="button" class="fd-chip on" data-fd-cu="${F.cu}">${esc(CU[F.cu][0])} ${ico(IC.x,13)}</button>`:''}</div>`;
  const label=F.cu?CU[F.cu][0]:F.type==='rest'?'restaurants':F.type==='take'?'takeaways':'restaurants & takeaways';
  body+=`<section class="fd-sec"><div class="fd-sh"><div><h2>${L.length} ${esc(F.cu?label+' places':label)} ${F.mode==='collect'?'for collection':'delivering to you'}</h2></div>${explore?'':'<button type="button" class="fd-clear" data-fd-clear>Clear all</button>'}</div>
    ${L.length?`<div class="fd-grid">${L.map(r=>card(r,false)).join('')}</div>`:emptyState(all)}</section>`;
  return body}
function emptyState(all){
  if(!all.length)return `<div class="fd-empty">${ico(IC.rest,40)}<b>No restaurants or takeaways ${F.mode==='collect'?'for collection':'deliver'} ${S.pc?'near '+esc(S.pc):'here'} yet</b><p>We’re adding local kitchens. Try ${F.mode==='collect'?'delivery':'collection'} or another postcode.</p>
    <div class="fd-row c"><button type="button" class="fd-btn ghost" data-fd-mode="${F.mode==='collect'?'delivery':'collect'}">Try ${F.mode==='collect'?'delivery':'collection'}</button><button type="button" class="fd-btn ghost" id="setpc2">Change postcode</button></div>
    <p><a href="/seller" class="fd-link">Run a restaurant or takeaway? List it on ShopNip →</a></p></div>`;
  return `<div class="fd-empty">${ico(IC.search,40)}<b>No matches</b><p>Try removing a filter.</p><button type="button" class="fd-btn" data-fd-clear>Clear filters</button></div>`}

/* ---------- search results ---------- */
function dishHits(q){const out=[];base().forEach(r=>r.menu.forEach(([,items])=>items.forEach(d=>{if(hit(dText(d),q))out.push({d,r})})));
  return out.sort((a,b)=>(b.r.st.open-a.r.st.open)||((b.d.best?1:0)-(a.d.best?1:0))||(b.r.rating||0)-(a.r.rating||0))}
function searchView(){
  const q=F.qs,R=base().filter(r=>hit(rText(r),q)||r.menu.some(([,it])=>it.some(d=>hit(d.name,q)))),D=dishHits(q);
  const tab=F.stab==='rest'||!D.length?'rest':'dish';
  const tabs=`<div class="fd-stabs" role="tablist"><button type="button" role="tab" data-fd-stab="dish" class="${tab==='dish'?'on':''}" aria-selected="${tab==='dish'}">Dishes <em>${D.length}</em></button><button type="button" role="tab" data-fd-stab="rest" class="${tab==='rest'?'on':''}" aria-selected="${tab==='rest'}">Restaurants <em>${R.length}</em></button></div>`;
  let list='';
  if(tab==='dish')list=D.length?`<div class="fd-dgrid">${D.slice(0,40).map(({d,r})=>`<div class="fd-dcard"><a class="fd-dch" href="/food/r/${esc(r.id)}" data-fd-go="r/${esc(r.id)}"><b>${esc(r.name)}</b><span>${rate(r.rating)} · ${esc(etaTxt(r))}</span>${ico(IC.chev,16)}</a>${dishRow(d,r)}</div>`).join('')}</div>`:'';
  else list=R.length?`<div class="fd-grid">${R.map(r=>card(r,false)).join('')}</div>`:'';
  if(!R.length&&!D.length)list=`<div class="fd-empty">${ico(IC.search,40)}<b>Nothing found for “${esc(q)}”</b><p>Check the spelling or try a cuisine like pizza, curry or sushi.</p><div class="fd-row c">${['Pizza','Biryani','Burger','Sushi'].map(x=>`<button type="button" class="fd-chip" data-fd-try="${x}">${x}</button>`).join('')}</div></div>`;
  return `<div class="fd-sres"><h1>Results for “${esc(q)}”</h1>${R.length||D.length?tabs:''}${list}</div>`}
function sugHTML(){
  const q=F.q.trim();
  if(!q){const rec=jget('nb_fd_recent',[]);
    return (rec.length?`<div class="fd-sg-h">Recent searches <button type="button" data-fd-recx>Clear</button></div>${rec.map(x=>`<button type="button" class="fd-sg" data-fd-try="${esc(x)}">${ico(IC.recent,16)}<span>${esc(x)}</span></button>`).join('')}`:'')+
      `<div class="fd-sg-h">Popular cuisines</div><div class="fd-sg-chips">${Object.entries(CU).slice(0,10).map(([k,[n]])=>`<button type="button" class="fd-chip" data-fd-try="${esc(n)}">${esc(n)}</button>`).join('')}</div>`}
  const R=base().filter(r=>hit(rText(r),q)).slice(0,4),D=dishHits(q),seen=new Set(),dn=[];D.forEach(({d})=>{const k=d.name.toLowerCase();if(!seen.has(k)&&dn.length<5){seen.add(k);dn.push(d)}});
  const C=Object.entries(CU).filter(([,[n]])=>hit(n,q)).slice(0,3);
  if(!R.length&&!dn.length&&!C.length)return `<div class="fd-sg-none">No matches for “${esc(q)}”. Press Enter to search everything.</div>`;
  return C.map(([k,[n]])=>`<button type="button" class="fd-sg" data-fd-cu="${k}"><span class="fd-sgi img"><img src="${photo(k)}" alt=""></span><span>${esc(n)}<small>Cuisine</small></span></button>`).join('')+
    R.map(r=>`<button type="button" class="fd-sg" data-fd-go="r/${esc(r.id)}"><span class="fd-sgi img sq">${r.cover?`<img src="${esc(r.cover)}" alt="">`:`<img src="${photo(r.cus[0])}" alt="">`}</span><span>${esc(r.name)}<small>${r.type==='take'?'Takeaway':'Restaurant'} · ${esc(r.tags)}</small></span></button>`).join('')+
    dn.map(d=>`<button type="button" class="fd-sg" data-fd-try="${esc(d.name)}"><span class="fd-sgi">${ico(IC.search,16)}</span><span>${esc(d.name)}<small>Dish · ${D.filter(x=>x.d.name.toLowerCase()===d.name.toLowerCase()).length} places</small></span></button>`).join('')}
function runSearch(q){q=String(q||'').trim();F.q=q;F.qs=q;F.stab='dish';if(q){const rec=jget('nb_fd_recent',[]).filter(x=>x.toLowerCase()!==q.toLowerCase());rec.unshift(q);jset('nb_fd_recent',rec.slice(0,6))}
  if(cur[0]!=='food'||cur[1])nav();else repaint();scrollTo(0,0)}

/* ---------- restaurant page ---------- */
const qtyOf=(r,d)=>r.real?(S.basket||[]).filter(b=>String(b.listing_id)===String(d.id)).reduce((a,b)=>a+b.qty,0):(CART.rid===r.id?CART.lines.filter(l=>l.id===d.id).reduce((a,l)=>a+l.qty,0):0);
function dishRow(d,r){
  const q=qtyOf(r,d),closed=!r.st.open,out=!!(d.real&&d.real.active===false);
  const btn=closed||out?`<span class="fd-add off">${out?'Sold out':'Closed'}</span>`
    :q?`<span class="fd-step"><button type="button" data-fd-dec="${esc(d.id)}" data-rid="${esc(r.id)}" aria-label="Remove one ${esc(d.name)}">−</button><b>${q}</b><button type="button" data-fd-add="${esc(d.id)}" data-rid="${esc(r.id)}" aria-label="Add one ${esc(d.name)}">+</button></span>`
    :`<button type="button" class="fd-add" data-fd-add="${esc(d.id)}" data-rid="${esc(r.id)}" aria-label="Add ${esc(d.name)}">ADD<i>+</i></button>`;
  return `<div class="fd-dish" id="d-${esc(d.id)}"><div class="fd-dl">
      <div class="fd-dtags">${d.veg===true?'<span class="fd-vg v" title="Vegetarian" aria-label="Vegetarian"></span>':d.veg===false?'<span class="fd-vg n" title="Contains meat or fish" aria-label="Non-vegetarian"></span>':''}${d.best?`<span class="fd-best">${STAR} Bestseller</span>`:''}${d.spicy?'<span class="fd-spicy">Spicy</span>':''}</div>
      <h3>${esc(d.name)}</h3><b class="fd-pr">${money(d.price)}</b>
      ${d.rating&&r.demo?`<p class="fd-drate">${STAR} ${d.rating.toFixed(1)} <span>(${d.votes})</span></p>`:''}
      ${d.desc?`<p class="fd-dd">${esc(d.desc)}</p>`:''}
      ${d.alg&&d.alg.length?`<p class="fd-alg">Contains: ${d.alg.map(a=>esc(ALN[a]||a)).join(', ')}</p>`:''}
    </div><div class="fd-dr"><div class="fd-dimg">${dishArt(d,r)}</div>${btn}${d.options||(d.real&&window.NBMenu&&NBMenu.hasOpts&&NBMenu.hasOpts(d.id))?'<small>Customisable</small>':''}</div></div>`}
function reviewsOf(r){
  const mine=myReviews().filter(x=>x.rid===r.id).map(x=>({...x,me:true}));
  if(r.real){const st=window.Social&&Social.store;return mine.concat(((st&&st.reviews)||[]).filter(x=>String(x.shop_id)===r.id&&!x.hidden).map(x=>({who:x.author||'Customer',stars:x.rating,text:x.body,at:x.updated_at||x.created_at,tags:[]})))}
  const g=rng(r.id.length*313+r.name.length*71),dishes=r.menu.flatMap(c=>c[1]),out=[];
  for(let i=0;i<9;i++){const d=dishes[Math.floor(g()*dishes.length)],x=g(),stars=x<0.62?5:x<0.86?4:x<0.95?3:2,pool=stars>=4?RV_GOOD:stars===3?RV_MID:RV_LOW;
    out.push({who:NAMES[Math.floor(g()*NAMES.length)],stars,text:pool[Math.floor(g()*pool.length)].replace('{d}',d.name.toLowerCase()),dish:d.name,at:new Date(Date.now()-Math.round(1+g()*60)*864e5).toISOString(),tags:stars>=4?[RV_TAGS[Math.floor(g()*RV_TAGS.length)]]:[]})}
  return mine.concat(out)}
function histOf(r,list){
  if(r.demo){const v=r.rating,n=r.votes,p5=Math.max(.2,Math.min(.85,(v-3.4)/1.6)),p4=Math.min(.35,1-p5)*.75,p3=(1-p5-p4)*.55,p2=(1-p5-p4-p3)*.5;return [p5,p4,p3,p2,Math.max(0,1-p5-p4-p3-p2)].map(p=>Math.round(p*n))}
  const h=[0,0,0,0,0];list.forEach(x=>{if(x.stars>=1&&x.stars<=5)h[5-x.stars]++});return h}
function reviewsTab(r){
  let list=reviewsOf(r);const h=histOf(r,list),tot=h.reduce((a,b)=>a+b,0)||1,avg=r.rating||(list.length?list.reduce((a,x)=>a+x.stars,0)/list.length:0);
  const tagc={};list.forEach(x=>(x.tags||[]).forEach(t=>tagc[t]=(tagc[t]||0)+1));
  list=list.slice().sort(F.rsort==='high'?(a,b)=>b.stars-a.stars:F.rsort==='low'?(a,b)=>a.stars-b.stars:(a,b)=>(b.me?1:0)-(a.me?1:0)||String(b.at).localeCompare(String(a.at)));
  const when=t=>{const d=Math.round((Date.now()-Date.parse(t))/864e5);return d<1?'Today':d<2?'Yesterday':d<30?d+' days ago':new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})};
  return `<div class="fd-rvsum"><div class="fd-rvbig"><b>${avg?(+avg).toFixed(1):'–'}</b><span class="fd-stars">${'★'.repeat(Math.round(avg||0))}${'☆'.repeat(5-Math.round(avg||0))}</span><small>${(r.votes||list.length).toLocaleString('en-GB')} ratings</small></div>
    <div class="fd-hist">${h.map((n,i)=>`<div><span>${5-i}★</span><i><em style="width:${Math.round(n/tot*100)}%"></em></i><small>${n.toLocaleString('en-GB')}</small></div>`).join('')}</div></div>
    ${Object.keys(tagc).length?`<div class="fd-rvtags"><b>What people liked</b>${Object.entries(tagc).sort((a,b)=>b[1]-a[1]).map(([t,n])=>`<span>${esc(t)} <em>${n}</em></span>`).join('')}</div>`:''}
    <p class="fd-note">${ico(IC.shield,16)} Only customers who ordered from ${esc(r.name)} can rate it, so every review is from a real order.</p>
    <div class="fd-rvbar"><b>${list.length} review${list.length===1?'':'s'}</b><label class="fd-sort">${ico(IC.sort,16)}<select id="fd-rsort" aria-label="Sort reviews"><option value="new"${F.rsort==='new'?' selected':''}>Newest</option><option value="high"${F.rsort==='high'?' selected':''}>Highest rated</option><option value="low"${F.rsort==='low'?' selected':''}>Lowest rated</option></select></label></div>
    ${list.length?list.map(x=>`<article class="fd-rv"><header><span class="fd-av">${esc(String(x.who||'?').split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase())}</span><div><b>${esc(x.me?'You':x.who)}</b><small>${ico(IC.check,12)} Verified order · ${esc(when(x.at))}</small></div><span class="fd-rate${x.stars<3?' is-lo':x.stars<4?' is-mid':''}">${x.stars}${STAR}</span></header>
      ${x.text?`<p>${esc(x.text)}</p>`:''}${x.dish?`<small class="fd-rvd">Ordered: ${esc(x.dish)}</small>`:''}${(x.tags||[]).length?`<div class="fd-rvtl">${x.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:''}</article>`).join(''):'<div class="fd-empty sm"><b>No reviews yet</b><p>Be the first: order, then rate it when it arrives.</p></div>'}`}
function page(id){
  const r=byId(id);
  if(!r){if(!NB_BOOTED||!(S.shops||[]).length)return '<div class="fd-wrap"><div class="fd-empty">Loading…</div></div>';
    return `<div class="fd-wrap"><div class="fd-empty">${ico(IC.rest,40)}<b>We couldn’t find that restaurant</b><p>It may have closed or moved.</p><button type="button" class="fd-btn" data-fd-go="">See all restaurants</button></div></div>`}
  const q=F.menuQ.trim();
  let menu=r.menu.map(([c,items])=>[c,items.filter(d=>(!F.diet||(F.diet==='veg'?d.veg===true:F.diet==='nonveg'?d.veg===false:d.best))&&(!q||hit(dText(d),q)))]).filter(c=>c[1].length);
  const best=r.menu.flatMap(c=>c[1]).filter(d=>d.best&&(!F.diet||F.diet==='best'||(F.diet==='veg'?d.veg===true:d.veg===false))&&(!q||hit(dText(d),q)));
  if(best.length&&F.diet!=='best')menu=[['Recommended',best]].concat(menu);
  const hasVeg=r.menu.some(c=>c[1].some(d=>d.veg!=null));
  const offs=r.offer?[r.offer]:[];
  const rv=reviewsOf(r);
  const info=`<header class="fd-rh"><div class="fd-rhl"><span class="fd-rlogo">${r.logo?`<img src="${esc(r.logo)}" alt="">`:art(r,30)}</span><div><h1>${esc(r.name)}${r.demo?' <span class="fd-demo in">Demo</span>':''}</h1><p class="fd-cu">${r.veg?'<span class="fd-pv">Pure veg</span> ':''}${esc(r.tags)}</p><p class="fd-ar">${esc(r.area)}${r.dist!=null?' · '+r.dist.toFixed(1)+' mi':''} · <span class="${r.st.open?'fd-open':'fd-closed'}">${esc(r.st.open?(r.st.label||'Open now'):'Closed · '+r.st.label)}</span></p></div></div>
    <button type="button" class="fd-rbox" data-fd-rtab="reviews" aria-label="See reviews"><b>${r.rating?STAR+' '+r.rating.toFixed(1):'New'}</b><small>${r.votes?r.votes.toLocaleString('en-GB')+' ratings':'No ratings yet'}</small></button></header>
    <div class="fd-rcard"><div class="fd-rcrow">${ico(IC.clock,18)}<b>${esc(etaTxt(r))}</b>${r.forTwo?`<i class="fd-dot"></i><span>${money(r.forTwo).replace('.00','')} for two</span>`:''}${r.halal?'<i class="fd-dot"></i><span>Halal</span>':''}</div>
      <div class="fd-rcrow">${ico(F.mode==='collect'?IC.bag:IC.bike,18)}<span>${esc(feeTxt(r))}${F.mode!=='collect'&&r.min?' · Min order £'+r.min:''}</span></div>
      <div class="fd-rcrow ok">${ico(IC.shield,18)}<span>No service, platform or packaging fees. The price you see is the price you pay.</span></div>
      <div class="fd-mode sm" role="tablist" aria-label="Order type"><button type="button" data-fd-mode="delivery" class="${F.mode==='delivery'?'on':''}"${r.delivers?'':' disabled'}>Delivery</button><button type="button" data-fd-mode="collect" class="${F.mode==='collect'?'on':''}"${r.collects?'':' disabled'}>Collection</button></div></div>
    ${offs.length?`<div class="fd-deals">${offs.map(o=>`<div class="fd-deal">${ico(IC.tag,22)}<div><b>${esc(o.t)} ${esc(o.s)}</b><small>${o.code?'Applied automatically · code '+esc(o.code):'Applied automatically at checkout'}</small></div></div>`).join('')}<div class="fd-deal alt">${ico(IC.bag,22)}<div><b>Collection: zero fees</b><small>Order ahead and pick it up hot</small></div></div></div>`:''}`;
  const tabs=`<div class="fd-rtabs" role="tablist"><button type="button" role="tab" data-fd-rtab="menu" class="${F.rtab==='menu'?'on':''}" aria-selected="${F.rtab==='menu'}">Menu</button><button type="button" role="tab" data-fd-rtab="reviews" class="${F.rtab==='reviews'?'on':''}" aria-selected="${F.rtab==='reviews'}">Reviews <em>${r.votes||rv.length}</em></button></div>`;
  let main='';
  if(F.rtab==='reviews')main=reviewsTab(r);
  else{
    main=`<div class="fd-mtools"><label class="fd-msearch">${ico(IC.search,18)}<input id="fd-mq" type="search" placeholder="Search in ${esc(r.name)}" value="${esc(F.menuQ)}" autocomplete="off" aria-label="Search the menu"></label>
      <div class="fd-diet">${hasVeg?`<button type="button" class="fd-chip vg${F.diet==='veg'?' on':''}" data-fd-diet="veg"><span class="fd-vg v"></span>Veg</button>${r.veg?'':`<button type="button" class="fd-chip vg${F.diet==='nonveg'?' on':''}" data-fd-diet="nonveg"><span class="fd-vg n"></span>Non-veg</button>`}`:''}${r.menu.some(c=>c[1].some(d=>d.best))?`<button type="button" class="fd-chip${F.diet==='best'?' on':''}" data-fd-diet="best">Bestseller</button>`:''}</div></div>
      ${menu.length?menu.map(([c,items],i)=>`<details class="fd-mcat" id="mc-${i}" open><summary><h2>${esc(c)} <em>(${items.length})</em></h2>${ico('M6 9l6 6 6-6',20)}</summary>${items.map(d=>dishRow(d,r)).join('')}</details>`).join(''):`<div class="fd-empty sm"><b>${r.menu.length?'No dishes match':'Menu coming soon'}</b><p>${r.menu.length?'Try another word or remove the filter.':'This kitchen hasn’t added its menu yet.'}</p></div>`}
      ${r.real?`<p class="fd-note">${ico(IC.store,16)} <a class="fd-link" href="/shop/${esc(r.id)}" data-fd-shop="${esc(r.id)}">Open the full shop page</a> for opening hours, address and more.</p>`:''}
      <p class="fd-legal">Allergies or intolerances? Tell the restaurant in your order note before you order. Every dish lists the 14 major allergens it contains.</p>`}
  const cats=menu.map(([c,it],i)=>`<button type="button" data-fd-jump="mc-${i}"><span>${esc(c)}</span><em>${it.length}</em></button>`).join('');
  return `<div class="fd-wrap fd-rp"><nav class="fd-crumb"><a href="/food" data-fd-go="">${ico(IC.back,16)} Restaurants & takeaways</a></nav>${info}${tabs}<div class="fd-rmain">${main}</div></div>
    ${F.rtab==='menu'&&menu.length>1?`<button type="button" class="fd-fab" data-fd-fab aria-haspopup="true">${ico(IC.menu,18)}Menu</button><div class="fd-cats" id="fd-cats" hidden><div class="fd-cats-in">${cats}</div></div>`:''}
    ${cartBar(r)}`}

/* ---------- cart (demo restaurants) + real basket bar ---------- */
function cartBar(r){
  if(r&&r.real){const L=(S.basket||[]).filter(b=>String(b.shop_id)===r.id);if(!L.length)return '';const n=L.reduce((a,b)=>a+b.qty,0),t=L.reduce((a,b)=>a+b.qty*b.price,0);
    return `<div class="fd-cbar"><button type="button" data-fd-basket><span><b>${n} item${n>1?'s':''} | ${money(t)}</b><small>From ${esc(r.name)}</small></span><em>View basket ${ico(IC.bag,18)}</em></button></div>`}
  if(!CART.lines.length)return '';const cr=byId(CART.rid);if(!cr)return '';const n=CART.lines.reduce((a,l)=>a+l.qty,0),t=CART.lines.reduce((a,l)=>a+l.qty*l.price,0);
  return `<div class="fd-cbar"><button type="button" data-fd-go="cart"><span><b>${n} item${n>1?'s':''} added | ${money(t)}</b><small>From ${esc(cr.name)}</small></span><em>View cart ${ico(IC.bag,18)}</em></button></div>`}
function bill(r,lines,mode,tip){
  const items=lines.reduce((a,l)=>a+l.qty*l.price,0),o=r.offer;let fee=mode==='collect'?0:(r.fee||0),disc=0,why='';
  if(o&&o.k==='pct'){disc=Math.min(o.cap,items*o.v/100);why=o.code}
  else if(o&&o.k==='flat'&&items>=o.over){disc=o.v;why=o.code}
  else if(o&&o.k==='free'&&mode!=='collect'&&items>=o.over&&fee){disc=fee;why=o.code}
  disc=Math.round(disc*100)/100;const total=Math.max(0,items+fee-disc+(mode==='collect'?0:tip));
  return {items,fee,disc,why,tip:mode==='collect'?0:tip,total,short:r.min&&mode!=='collect'?Math.max(0,r.min-items):0,next:o&&o.k!=='pct'&&items<o.over?o.over-items:0}}
function cartView(){
  const r=byId(CART.rid);
  if(!CART.lines.length||!r)return `<div class="fd-wrap narrow"><nav class="fd-crumb"><a href="/food" data-fd-go="">${ico(IC.back,16)} Restaurants</a></nav><div class="fd-empty">${ico(IC.bag,40)}<b>Your cart is empty</b><p>Good food is always cooking. Find a restaurant near you.</p><button type="button" class="fd-btn" data-fd-go="">Browse restaurants</button></div></div>`;
  const mode=F.mode,b=bill(r,CART.lines,mode,F.tip),closed=!r.st.open;
  const INSTR=['Leave at the door','Avoid calling','Don’t ring the bell','Pet at home'];
  return `<div class="fd-wrap narrow fd-cart"><nav class="fd-crumb"><a href="/food/r/${esc(r.id)}" data-fd-go="r/${esc(r.id)}">${ico(IC.back,16)} ${esc(r.name)}</a></nav>
   <h1>Cart${r.demo?' <span class="fd-demo in">Demo</span>':''}</h1>
   <div class="fd-panel"><div class="fd-crest"><span class="fd-rlogo sm">${art(r,22)}</span><div><b>${esc(r.name)}</b><small>${esc(r.area)} · ${esc(etaTxt(r))}</small></div></div>
    ${CART.lines.map(l=>`<div class="fd-cl"><span class="fd-vg ${l.veg?'v':'n'}"></span><div><b>${esc(l.name)}</b>${l.label?`<small>${esc(l.label)}</small>`:''}</div><span class="fd-step sm"><button type="button" data-fd-cdec="${esc(l.key)}" aria-label="Remove one">−</button><b>${l.qty}</b><button type="button" data-fd-cinc="${esc(l.key)}" aria-label="Add one">+</button></span><b class="fd-camt">${money(l.qty*l.price)}</b></div>`).join('')}
    <a class="fd-link" href="/food/r/${esc(r.id)}" data-fd-go="r/${esc(r.id)}">+ Add more items</a>
    <label class="fd-cnote"><span>Note for the restaurant</span><textarea id="fd-note" maxlength="200" placeholder="Allergies, cooking requests, no onions…">${esc(F.note)}</textarea></label></div>
   <div class="fd-panel"><div class="fd-mode wide" role="tablist" aria-label="Order type"><button type="button" data-fd-mode="delivery" class="${mode==='delivery'?'on':''}">${ico(IC.bike,17)}Delivery · ${esc(r.eta[0]+'–'+r.eta[1])} min</button><button type="button" data-fd-mode="collect" class="${mode==='collect'?'on':''}">${ico(IC.bag,17)}Collection · ${r.prep} min</button></div>
    ${mode==='delivery'?`<label class="fd-fld"><span>Deliver to</span><input id="fd-addr" placeholder="House number and street" value="${esc(jget('nb_fd_addr',''))}" autocomplete="street-address"></label><p class="fd-hint">${ico(IC.pin,14)} ${esc(S.pc||'Set your postcode at the top of the page')}</p>
     <div class="fd-sub">Delivery instructions</div><div class="fd-instr">${INSTR.map(t=>`<button type="button" class="fd-chip${F.instr.has(t)?' on':''}" data-fd-instr="${esc(t)}">${esc(t)}</button>`).join('')}</div>
     <div class="fd-sub">Tip your rider <small>100% goes to the rider. Optional.</small></div><div class="fd-instr">${[0,1,2,3].map(v=>`<button type="button" class="fd-chip${F.tip===v?' on':''}" data-fd-tip="${v}">${v?'£'+v:'No tip'}</button>`).join('')}</div>`
    :`<p class="fd-hint">${ico(IC.store,14)} Collect from ${esc(r.name)}, ${esc(r.area)}. You’ll get a collection PIN when you order.</p>`}</div>
   <div class="fd-panel"><h2 class="fd-ph">Bill details</h2>
    <div class="fd-bl"><span>Item total</span><span>${money(b.items)}</span></div>
    ${mode==='delivery'?`<div class="fd-bl"><span>Delivery fee${r.dist?' · '+r.dist.toFixed(1)+' mi':''}</span><span>${b.fee?money(b.fee):'Free'}</span></div>`:'<div class="fd-bl"><span>Collection</span><span>Free</span></div>'}
    ${b.tip?`<div class="fd-bl"><span>Rider tip</span><span>${money(b.tip)}</span></div>`:''}
    ${b.disc?`<div class="fd-bl ok"><span>Offer ${esc(b.why)}</span><span>−${money(b.disc)}</span></div>`:''}
    <div class="fd-bl mut"><span>Platform fee</span><span>£0.00</span></div><div class="fd-bl mut"><span>Packaging / service charge</span><span>£0.00</span></div>
    <div class="fd-bl tot"><b>To pay</b><b>${money(b.total)}</b></div>
    ${b.disc?`<p class="fd-save">You save ${money(b.disc)} on this order</p>`:b.next?`<p class="fd-hint">Add ${money(b.next)} more to unlock ${esc(r.offer.t.toLowerCase())}</p>`:''}</div>
   <div class="fd-panel fd-policy"><b>Cancellation</b><p>You can cancel free until the restaurant accepts your order. After that, the kitchen has started cooking.</p></div>
   <div class="fd-cbar"><button type="button" data-fd-place ${closed||b.short?'disabled':''}><span><b>${money(b.total)}</b><small>${closed?'Restaurant is closed':b.short?'Add '+money(b.short)+' to reach the £'+r.min+' minimum':mode==='collect'?'Pay at collection':'Pay on delivery'}</small></span><em>${closed?'Closed':'Place order'} ${ico(IC.chev,18)}</em></button></div></div>`}

/* ---------- live tracking (demo orders run about 10x faster than real life) ---------- */
const STAGES={delivery:[['placed',0,'Order placed','Waiting for the restaurant to accept'],['accepted',12,'Order accepted','The kitchen has your order'],['preparing',25,'Preparing your food','Cooked fresh, made to order'],['picked',80,'Out for delivery','Your rider has picked up the order'],['arriving',150,'Arriving now','Your rider is around the corner'],['delivered',175,'Delivered','Enjoy your meal!']],
  collect:[['placed',0,'Order placed','Waiting for the restaurant to accept'],['accepted',12,'Order accepted','The kitchen has your order'],['preparing',25,'Preparing your food','Cooked fresh, made to order'],['ready',110,'Ready to collect','Show your PIN at the counter'],['collected',1e9,'Collected','Enjoy your meal!']]};
function stageOf(o){const S0=STAGES[o.mode]||STAGES.delivery,el=(Date.now()-o.at)/1000;let i=0;S0.forEach((s,k)=>{if(el>=s[1])i=k});if(o.done)i=S0.length-1;if(o.cancelled)return {key:'cancelled',title:'Order cancelled',sub:'You were not charged',i:-1,final:true,el,S0};
  const s=S0[i],end=S0[S0.length-1][1];return {key:s[0],title:s[2],sub:s[3],i,final:i===S0.length-1,el,S0,end,pct:o.mode==='collect'?Math.min(1,el/S0[3][1]):Math.max(0,Math.min(1,(el-80)/(175-80)))}}
function etaLine(o,st){if(st.final)return st.key==='cancelled'?'Cancelled':st.key==='collected'?'Collected':'Delivered';
  const total=o.mode==='collect'?o.prep:o.eta,span=o.mode==='collect'?STAGES.collect[3][1]:175,left=Math.max(1,Math.ceil((span-st.el)/span*total));
  return o.mode==='collect'?(st.key==='ready'?'Ready now':'Ready in '+left+' min'):'Arriving in '+left+' min'}
const ROUTE=[[60,210],[60,130],[230,130],[230,70],[420,70],[420,160],[560,160]];
function along(p){const seg=[];let tot=0;for(let i=1;i<ROUTE.length;i++){const d=Math.hypot(ROUTE[i][0]-ROUTE[i-1][0],ROUTE[i][1]-ROUTE[i-1][1]);seg.push(d);tot+=d}
  let t=p*tot;for(let i=0;i<seg.length;i++){if(t<=seg[i]){const f=seg[i]?t/seg[i]:0;return [ROUTE[i][0]+(ROUTE[i+1][0]-ROUTE[i][0])*f,ROUTE[i][1]+(ROUTE[i+1][1]-ROUTE[i][1])*f]}t-=seg[i]}return ROUTE[ROUTE.length-1]}
function mapSVG(o,st){const pts=ROUTE.map(p=>p.join(',')).join(' '),[x,y]=o.mode==='collect'?ROUTE[0]:along(st.pct),moving=o.mode!=='collect'&&['picked','arriving'].includes(st.key);
  return `<svg class="fd-map" viewBox="0 0 620 250" role="img" aria-label="Map showing your order's progress">
   <rect width="620" height="250" fill="#eef3ee"/>${[[20,20,150,80],[100,160,100,70],[270,20,120,30],[270,95,120,60],[460,20,140,110],[300,190,90,50],[460,190,140,50],[150,20,60,80]].map(([a,b,c,d])=>`<rect x="${a}" y="${b}" width="${c}" height="${d}" rx="10" fill="#dfe7df"/>`).join('')}
   <path d="M0 130H620M230 0V250M420 0V250M0 70H620M60 0V250M0 160H620" stroke="#fff" stroke-width="14" fill="none"/>
   <polyline points="${pts}" fill="none" stroke="#94a3b8" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round"/>
   ${o.mode==='collect'?'':`<polyline id="fd-trail" points="${pts}" fill="none" stroke="#0f766e" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100-st.pct*100).toFixed(1)}"/>`}
   <g transform="translate(60 210)"><circle r="17" fill="#fff" stroke="#ff5a36" stroke-width="3"/><path d="M-6-8v7a3 3 0 0 0 6 0v-7M-3-1v10M6-8c-2 0-3 3-3 5.5s1 3.5 3 3.5v8" stroke="#ff5a36" stroke-width="2" fill="none" stroke-linecap="round"/></g>
   ${o.mode==='collect'?`<g transform="translate(560 160)"><circle r="17" fill="#fff" stroke="#4338ca" stroke-width="3"/><circle r="5" fill="#4338ca"/></g>`:`<g transform="translate(560 160)"><circle r="17" fill="#fff" stroke="#0f172a" stroke-width="3"/><path d="M-8 1 0-7l8 8v7h-5v-5h-6v5h-5z" fill="#0f172a"/></g>`}
   ${o.mode==='collect'?'':`<g id="fd-rider" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="${moving?22:0}" fill="#0f766e" opacity=".18" class="fd-ping"/><circle r="14" fill="#0f766e"/><path d="M-6 3a2.5 2.5 0 1 0 0 .01M6 3a2.5 2.5 0 1 0 0 .01M-6 3l3-6h4l3 6M-2-3l-1-3h-2" stroke="#fff" stroke-width="1.7" fill="none" stroke-linecap="round"/></g>`}
  </svg>`}
function trackView(oid){
  const o=orders().find(x=>x.id===oid);
  if(!o)return `<div class="fd-wrap narrow"><div class="fd-empty">${ico(IC.bag,40)}<b>Order not found</b><button type="button" class="fd-btn" data-fd-go="">Back to restaurants</button></div></div>`;
  const st=stageOf(o),r=byId(o.rid),name=r?r.name:o.rname,done=st.final&&st.key!=='cancelled',rated=myReviews().some(x=>x.oid===o.id);
  const steps=st.S0.filter(s=>s[1]<1e8||o.mode==='collect');
  return `<div class="fd-wrap narrow fd-trk"><nav class="fd-crumb"><a href="/food" data-fd-go="">${ico(IC.back,16)} Restaurants</a></nav>
   <div class="fd-live" id="fd-live"><div class="fd-lh ${st.key}"><div><small>${esc(name)} · Order ${esc(o.num)}${r&&r.demo?' · Demo':''}</small><h1 id="fd-st">${esc(st.title)}</h1><p id="fd-sub">${esc(st.sub)}</p></div>
     <div class="fd-etab"><b id="fd-eta">${esc(etaLine(o,st))}</b>${st.final?'':'<small><span class="fd-pulse"></span>Live</small>'}</div></div>
    ${st.key==='cancelled'?'':mapSVG(o,st)}
    ${o.mode==='collect'&&!st.final?`<div class="fd-pin"><small>Show this at the counter</small><b>${esc(o.num)} · PIN ${esc(o.pin)}</b></div>`:''}
    ${o.mode!=='collect'&&['picked','arriving'].includes(st.key)?`<div class="fd-rider"><span class="fd-av">${esc(o.rider[0])}</span><div><b>${esc(o.rider)} is delivering your order</b><small>${ico(IC.shield,12)} Fully vaccinated · contactless delivery</small></div><button type="button" class="fd-btn ghost sm" data-fd-call>${ico(IC.phone,16)}Call</button></div>`:''}
    <ol class="fd-steps">${steps.map((s,k)=>`<li class="${k<st.i||st.final&&st.key!=='cancelled'?'d':k===st.i?'c':''}"><i></i><div><b>${esc(s[2])}</b>${k<=st.i&&s[1]<1e8?`<small>${new Date(o.at+s[1]*1000).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</small>`:''}</div></li>`).join('')}</ol>
    ${r&&r.demo&&!st.final?'<p class="fd-note">Demo order: time runs about 10× faster so you can watch every step.</p>':''}</div>
   ${o.mode==='collect'&&st.key==='ready'?'<button type="button" class="fd-btn full" data-fd-collected>I’ve collected my order</button>':''}
   ${st.key==='placed'?`<button type="button" class="fd-btn ghost full" data-fd-cancel="${esc(o.id)}">Cancel order (free until accepted)</button>`:''}
   ${done&&!rated?rateBox(o,name):done&&rated?'<div class="fd-panel fd-thanks">Thanks for your rating. It helps other customers choose.</div>':''}
   <div class="fd-panel"><h2 class="fd-ph">Order details</h2>${o.lines.map(l=>`<div class="fd-bl"><span><span class="fd-vg ${l.veg?'v':'n'}"></span> ${l.qty} × ${esc(l.name)}${l.label?` <small>(${esc(l.label)})</small>`:''}</span><span>${money(l.qty*l.price)}</span></div>`).join('')}
    <div class="fd-bl"><span>${o.mode==='collect'?'Collection':'Delivery fee'}</span><span>${o.bill.fee?money(o.bill.fee):'Free'}</span></div>${o.bill.tip?`<div class="fd-bl"><span>Rider tip</span><span>${money(o.bill.tip)}</span></div>`:''}${o.bill.disc?`<div class="fd-bl ok"><span>Offer ${esc(o.bill.why)}</span><span>−${money(o.bill.disc)}</span></div>`:''}
    <div class="fd-bl tot"><b>${o.mode==='collect'?'Pay at collection':'Pay on delivery'}</b><b>${money(o.bill.total)}</b></div>
    ${o.mode==='delivery'?`<p class="fd-hint">${ico(IC.home,14)} ${esc([o.addr,o.pc].filter(Boolean).join(', '))}${o.instr&&o.instr.length?' · '+esc(o.instr.join(', ')):''}</p>`:''}${o.note?`<p class="fd-hint">Note: ${esc(o.note)}</p>`:''}</div>
   <div class="fd-panel fd-help"><h2 class="fd-ph">${ico(IC.help,18)} Need help?</h2><button type="button" data-fd-help="late">My order is late</button><button type="button" data-fd-help="wrong">Something is missing or wrong</button><button type="button" data-fd-help="contact">Contact the restaurant</button></div></div>`}
function rateBox(o,name){return `<form class="fd-panel fd-ratebox" data-fd-rate="${esc(o.id)}"><h2 class="fd-ph">How was ${esc(name)}?</h2>
  <div class="fd-rstars" role="radiogroup" aria-label="Your rating">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="s" value="${n}"><span>★</span></label>`).join('')}</div>
  <div class="fd-instr">${RV_TAGS.map(t=>`<label class="fd-chip"><input type="checkbox" name="t" value="${esc(t)}">${esc(t)}</label>`).join('')}</div>
  <textarea name="b" maxlength="300" placeholder="Tell others about the food (optional)"></textarea><button class="fd-btn full" type="submit">Submit rating</button></form>`}
function placeDemo(){
  const r=byId(CART.rid);if(!r)return;const mode=F.mode,b=bill(r,CART.lines,mode,F.tip);
  if(!r.st.open)return say(r.name+' is closed right now');if(b.short)return say('Add '+money(b.short)+' more to reach the minimum order');
  const addr=(document.getElementById('fd-addr')||{}).value||'';if(mode==='delivery'&&!addr.trim()){say('Add your house number and street');document.getElementById('fd-addr')?.focus();return}
  if(mode==='delivery')jset('nb_fd_addr',addr.trim());
  const id='fo'+Date.now().toString(36),num='SN-'+String(Math.floor(1000+Math.random()*9000));
  const o={id,num,rid:r.id,rname:r.name,at:Date.now(),mode,lines:CART.lines.map(l=>({...l})),bill:b,addr:addr.trim(),pc:S.pc||'',instr:[...F.instr],note:F.note,pin:String(Math.floor(1000+Math.random()*9000)),
    rider:['Ali','Sam','Kasia','Dev','Marco'][Math.floor(Math.random()*5)],eta:r.eta[1],prep:r.prep};
  const L=orders();L.unshift(o);jset('nb_fd_orders',L.slice(0,20));CART={rid:null,lines:[]};saveCart();F.note='';F.tip=0;F.instr.clear();
  nav('track/'+id)}

/* ---------- demo options picker ---------- */
function pickOpts(d,r,el){
  close();const G=d.options;let q=1;const w=document.createElement('div');w.id='fd-opt';w.className='fd-opt';
  w.innerHTML=`<div class="fd-opt-bg" data-fd-ox></div><div class="fd-opt-card" role="dialog" aria-modal="true" aria-label="${esc(d.name)}"><div class="fd-opt-h"><span class="fd-vg ${d.veg?'v':'n'}"></span><div><b>${esc(d.name)}</b><small>${money(d.price)}</small></div><button type="button" data-fd-ox aria-label="Close">${ico(IC.x,18)}</button></div>
   <form class="fd-opt-b">${G.map((g,gi)=>`<fieldset data-g="${gi}"><legend>${esc(g.name)}<em class="${g.min?'req':''}">${g.min?'Required':g.max>1?'Up to '+g.max:'Optional'}</em></legend>${g.choices.map((c,ci)=>`<label><input type="${g.max===1?'radio':'checkbox'}" name="g${gi}" value="${ci}"${g.min&&ci===0?' checked':''}><span>${esc(c.name)}</span>${c.price?`<b>+${money(c.price)}</b>`:''}</label>`).join('')}</fieldset>`).join('')}
   ${d.alg.length?`<p class="fd-alg">Contains: ${d.alg.map(a=>esc(ALN[a]||a)).join(', ')}</p>`:''}</form>
   <div class="fd-opt-f"><span class="fd-step"><button type="button" data-fd-oq="-1" aria-label="Less">−</button><b id="fd-oqn">1</b><button type="button" data-fd-oq="1" aria-label="More">+</button></span><button type="button" class="fd-btn" data-fd-oadd>Add item · <span id="fd-ot"></span></button></div></div>`;
  document.body.appendChild(w);document.body.style.overflow='hidden';
  const picks=()=>G.map((g,gi)=>[...w.querySelectorAll(`[name="g${gi}"]:checked`)].map(i=>g.choices[+i.value]));
  const total=()=>{const extra=picks().flat().reduce((a,c)=>a+(+c.price||0),0);w.querySelector('#fd-ot').textContent=money((d.price+extra)*q);return extra};
  w.addEventListener('change',e=>{const fs=e.target.closest('fieldset');if(fs){const g=G[+fs.dataset.g];if(g.max>1&&fs.querySelectorAll('input:checked').length>g.max){e.target.checked=false;say('Choose up to '+g.max)}}total()});
  w.addEventListener('click',e=>{if(e.target.closest('[data-fd-ox]'))return close();const qb=e.target.closest('[data-fd-oq]');if(qb){q=Math.max(1,Math.min(20,q+ +qb.dataset.fdOq));w.querySelector('#fd-oqn').textContent=q;total();return}
    if(!e.target.closest('[data-fd-oadd]'))return;const P=picks(),miss=G.findIndex((g,i)=>P[i].length<(g.min||0));if(miss>-1)return say('Choose your '+G[miss].name.toLowerCase());
    const extra=total(),label=P.flat().map(c=>c.name).join(', ');addDemo(r,d,q,d.price+extra,label);close()});
  total();function close(){const m=document.getElementById('fd-opt');if(m)m.remove();document.body.style.overflow=''}}
function close(){const m=document.getElementById('fd-opt');if(m)m.remove();document.body.style.overflow=''}
function addDemo(r,d,q,price,label){
  if(CART.rid&&CART.rid!==r.id&&CART.lines.length){const cr=byId(CART.rid);if(!confirm(`Your cart has items from ${cr?cr.name:'another restaurant'}.\n\nStart a new cart with ${r.name}?`))return;CART={rid:null,lines:[]}}
  CART.rid=r.id;const key=d.id+'|'+(label||'');const l=CART.lines.find(x=>x.key===key);
  l?l.qty+=q:CART.lines.push({key,id:d.id,name:d.name,price:Math.round(price*100)/100,qty:q,veg:d.veg,label:label||''});saveCart();repaint()}
function addReal(r,d,el){
  const x=d.real,p={listing_id:x.id,sku:x.sku,name:x.name,images:[x.image].filter(Boolean),image:x.image,price:+x.retail_price,shop_id:x.shop_id,stock:null,category:x.category};
  if(window.NBMenu&&NBMenu.open&&NBMenu.hasOpts&&NBMenu.hasOpts(x.id)){NBMenu.open(p,el);return}
  if(window.P3&&P3.add(p,1,el))repaint()}
function decReal(d){const L=S.basket||[],i=L.map(b=>String(b.listing_id)).lastIndexOf(String(d.id));if(i<0)return;L[i].qty--;if(L[i].qty<=0)L.splice(i,1);if(typeof saveB==='function')saveB();repaint()}
function findDish(r,id){for(const [,it] of r.menu){const d=it.find(x=>String(x.id)===String(id));if(d)return d}return null}

/* ---------- view + events ---------- */
V.food=function(p){
  requestAnimationFrame(()=>{const h=document.querySelector('header.top'),fd=document.querySelector('.fd');if(h&&fd){const ps=getComputedStyle(h).position;fd.style.setProperty('--hh',(ps==='sticky'||ps==='fixed'?h.offsetHeight:0)+'px')}});
  const [a,b]=String(p||'').split('/');let inner;
  try{inner=a==='r'?page(decodeURIComponent(b||'')):a==='cart'?cartView():a==='track'?trackView(b):F.qs?searchView():home()}catch(e){console.error(e);inner='<div class="fd-empty">Something went wrong. Please refresh.</div>'}
  const top=!a||a==='search'?topBar():'';
  return `<div class="fd" data-fd-view="${esc(a||'home')}">${top}<div class="${a?'':'fd-wrap'}">${!a?activeBar()+promise():''}${inner}</div></div>`};
function repaint(){if(typeof cur==='undefined'||cur[0]!=='food')return;const y=scrollY,ae=document.activeElement,id=ae&&ae.id,pos=ae&&ae.selectionStart;render();scrollTo(0,y);
  if(id){const el=document.getElementById(id);if(el&&el.focus){el.focus();try{el.setSelectionRange(pos,pos)}catch(_){}}}}
function openSug(){const s=document.getElementById('fd-sug');if(!s)return;s.innerHTML=sugHTML();s.hidden=!s.innerHTML.trim()}
function closeSug(){const s=document.getElementById('fd-sug');if(s)s.hidden=true}

addEventListener('click',e=>{
  const t=e.target;
  /* entry points from the /shops page: Restaurants and Takeaway tabs, food shop cards and demo food cards */
  if(t.closest('.sb')){
    const ty=t.closest('[data-sb-type]');if(ty&&['rest','take'].includes(ty.dataset.sbType)){e.preventDefault();e.stopPropagation();F.type=ty.dataset.sbType;F.cu='';F.qs='';F.q='';nav();return}
    const sc=t.closest('.sb-card[data-shop]');if(sc&&!t.closest('[data-sb-fav]')){const s=(S.shops||[]).find(x=>String(x.id)===sc.dataset.shop);if(s&&['rest','take'].includes(typeOf(s))){e.preventDefault();e.stopPropagation();nav('r/'+s.id);return}}
    const dm=t.closest('[data-sb-demo]');if(dm&&!t.closest('[data-sb-fav]')){const r=DEMOS.find(x=>x.name===dm.dataset.sbDemo);if(r){e.preventDefault();e.stopPropagation();nav('r/'+r.id);return}}
    return}
  if(!t.closest('.fd,#fd-opt'))return;
  if(t.closest('#fd-opt'))return;
  if(DRAG.moved){e.preventDefault();e.stopPropagation();DRAG.moved=false;return}
  const sc=t.closest('[data-fd-scroll]');if(sc){e.preventDefault();const el=document.getElementById(sc.dataset.fdScroll);if(el)el.scrollBy({left:+sc.dataset.dir*Math.max(260,el.clientWidth*.8),behavior:'smooth'});return}
  const sug=t.closest('#fd-sug');
  const fav=t.closest('[data-fd-fav]');if(fav){e.preventDefault();e.stopPropagation();const id=String(fav.dataset.fdFav);FAV.has(id)?FAV.delete(id):FAV.add(id);jset('nb_favs',[...FAV]);say(FAV.has(id)?'Saved to favourites':'Removed from favourites');repaint();return}
  const add=t.closest('[data-fd-add]');if(add){e.preventDefault();e.stopPropagation();const r=byId(add.dataset.rid);const d=r&&findDish(r,add.dataset.fdAdd);if(!d)return;
    if(r.real)return addReal(r,d,add);if(d.options&&!qtyOf(r,d))return pickOpts(d,r,add);if(d.options){const l=CART.lines.filter(x=>x.id===d.id).pop();if(l){l.qty++;saveCart();repaint();return}return pickOpts(d,r,add)}return addDemo(r,d,1,d.price,'')}
  const dec=t.closest('[data-fd-dec]');if(dec){e.preventDefault();e.stopPropagation();const r=byId(dec.dataset.rid),d=r&&findDish(r,dec.dataset.fdDec);if(!d)return;if(r.real)return decReal(d);
    const i=CART.lines.map(l=>l.id).lastIndexOf(d.id);if(i>-1){CART.lines[i].qty--;if(CART.lines[i].qty<=0)CART.lines.splice(i,1);if(!CART.lines.length)CART.rid=null;saveCart();repaint()}return}
  const ci=t.closest('[data-fd-cinc],[data-fd-cdec]');if(ci){const k=ci.dataset.fdCinc||ci.dataset.fdCdec,l=CART.lines.find(x=>x.key===k);if(l){l.qty+=ci.dataset.fdCinc?1:-1;if(l.qty<=0)CART.lines=CART.lines.filter(x=>x!==l);if(!CART.lines.length)CART.rid=null;saveCart();repaint()}return}
  const g=t.closest('[data-fd-go]');if(g){e.preventDefault();e.stopPropagation();if(g.dataset.fdGo.startsWith('r/')){F.rtab='menu';F.menuQ='';F.diet=''}if(g.dataset.fdGo===''&&cur[1]==null){F.qs='';F.q='';}nav(g.dataset.fdGo);if(!sug)scrollTo(0,0);return}
  const tr=t.closest('[data-fd-try]');if(tr){e.preventDefault();runSearch(tr.dataset.fdTry);return}
  if(t.closest('[data-fd-recx]')){e.preventDefault();jset('nb_fd_recent',[]);openSug();return}
  const cu=t.closest('[data-fd-cu]');if(cu){const k=cu.dataset.fdCu;F.cu=F.cu===k?'':k;F.qs='';F.q='';if(cur[1])nav();else repaint();if(sug||F.cu)setTimeout(()=>{const g2=document.querySelector('.fd-filters');if(g2)g2.scrollIntoView({behavior:'smooth',block:'start'})},30);return}
  const m=t.closest('[data-fd-mode]');if(m&&!m.disabled){F.mode=m.dataset.fdMode;localStorage.nb_fd_mode=F.mode;repaint();return}
  const ty=t.closest('[data-fd-type]');if(ty){F.type=ty.dataset.fdType;repaint();return}
  const ch=t.closest('[data-fd-chip]');if(ch){const k=ch.dataset.fdChip;F.chips.has(k)?F.chips.delete(k):F.chips.add(k);repaint();return}
  const bn=t.closest('[data-fd-ban]');if(bn){const k=bn.dataset.fdBan;if(k==='collect'){F.mode='collect';localStorage.nb_fd_mode='collect'}else F.chips.add(k==='free'?'free':'offer');repaint();setTimeout(()=>document.querySelector('.fd-filters')?.scrollIntoView({behavior:'smooth',block:'start'}),30);return}
  if(t.closest('[data-fd-clear]')){F.type='';F.cu='';F.chips.clear();F.sort='rel';repaint();return}
  if(t.closest('[data-fd-qx]')){F.q='';F.qs='';repaint();document.getElementById('fd-q')?.focus();return}
  const st=t.closest('[data-fd-stab]');if(st){F.stab=st.dataset.fdStab;repaint();return}
  const rt=t.closest('[data-fd-rtab]');if(rt){F.rtab=rt.dataset.fdRtab;repaint();const tb=document.querySelector('.fd-rtabs');if(tb&&tb.getBoundingClientRect().top<0)tb.scrollIntoView({block:'start'});return}
  const dt=t.closest('[data-fd-diet]');if(dt){F.diet=F.diet===dt.dataset.fdDiet?'':dt.dataset.fdDiet;repaint();return}
  if(t.closest('[data-fd-fab]')){const c=document.getElementById('fd-cats');if(c)c.hidden=!c.hidden;return}
  const j=t.closest('[data-fd-jump]');if(j){const c=document.getElementById('fd-cats');if(c)c.hidden=true;const s=document.getElementById(j.dataset.fdJump);if(s){s.open=true;const y=s.getBoundingClientRect().top+scrollY-(parseInt(getComputedStyle(document.querySelector('.fd')).getPropertyValue('--hh'))||0)-10;scrollTo({top:y,behavior:'smooth'})}return}
  if(!t.closest('#fd-cats,[data-fd-fab]')){const c=document.getElementById('fd-cats');if(c&&!c.hidden)c.hidden=true}
  if(t.closest('[data-fd-basket]')){e.preventDefault();route('basket');return}
  const sh=t.closest('[data-fd-shop]');if(sh){e.preventDefault();e.stopPropagation();route('shop',sh.dataset.fdShop);return}
  const ins=t.closest('[data-fd-instr]');if(ins){const k=ins.dataset.fdInstr;F.instr.has(k)?F.instr.delete(k):F.instr.add(k);repaint();return}
  const tp=t.closest('[data-fd-tip]');if(tp){F.tip=+tp.dataset.fdTip;repaint();return}
  if(t.closest('[data-fd-place]')){const n=document.getElementById('fd-note');if(n)F.note=n.value;placeDemo();return}
  if(t.closest('[data-fd-collected]')){const L=orders(),o=L.find(x=>x.id===cur[1].split('/')[1]);if(o){o.done=true;jset('nb_fd_orders',L);repaint()}return}
  const cx=t.closest('[data-fd-cancel]');if(cx){const L=orders(),o=L.find(x=>x.id===cx.dataset.fdCancel);if(o&&stageOf(o).key==='placed'&&confirm('Cancel this order? You won’t be charged.')){o.cancelled=true;jset('nb_fd_orders',L);say('Order cancelled');repaint()}else if(o&&stageOf(o).key!=='placed')say('The restaurant has already accepted it');return}
  if(t.closest('[data-fd-call]')){say('Demo order: calling is turned off');return}
  const hp=t.closest('[data-fd-help]');if(hp){say({late:'Sorry about that. We’ve asked the restaurant for an update.',wrong:'Sorry. Tell us what’s missing and the restaurant will refund it.',contact:'The restaurant’s phone number is on its shop page.'}[hp.dataset.fdHelp]);return}
},true);
document.addEventListener('focusin',e=>{if(e.target.id==='fd-q')openSug()});
/* horizontal rails: mouse drag and mouse wheel (touch screens already swipe natively) */
const RAILS='.fd-cus,.fd-rail,.fd-banners,.fd-deals,.fd-promise';
const DRAG={el:null,x:0,left:0,moved:false};
document.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button)return;const el=e.target.closest(RAILS);if(!el||el.scrollWidth<=el.clientWidth)return;DRAG.el=el;DRAG.x=e.clientX;DRAG.left=el.scrollLeft;DRAG.moved=false});
document.addEventListener('pointermove',e=>{const el=DRAG.el;if(!el)return;const dx=e.clientX-DRAG.x;if(Math.abs(dx)>6){DRAG.moved=true;el.classList.add('fd-dragging')}if(DRAG.moved)el.scrollLeft=DRAG.left-dx});
addEventListener('pointerup',()=>{if(DRAG.el)DRAG.el.classList.remove('fd-dragging');DRAG.el=null;setTimeout(()=>{DRAG.moved=false},0)});
document.addEventListener('wheel',e=>{const el=e.target.closest&&e.target.closest(RAILS);if(!el||el.scrollWidth<=el.clientWidth||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  const max=el.scrollWidth-el.clientWidth;if((e.deltaY<0&&el.scrollLeft<=0)||(e.deltaY>0&&el.scrollLeft>=max-1))return;e.preventDefault();el.scrollLeft+=e.deltaY},{passive:false});
document.addEventListener('mousedown',e=>{if(!e.target.closest('.fd-search'))closeSug()});
document.addEventListener('input',e=>{
  if(e.target.id==='fd-q'){F.q=e.target.value;clearTimeout(F._t);F._t=setTimeout(openSug,120);const x=document.querySelector('.fd-qx');if(!F.q&&F.qs){F.qs='';repaint()}else if(F.q&&!x)e.target.insertAdjacentHTML('afterend',`<button type="button" class="fd-qx" data-fd-qx aria-label="Clear search">${ico(IC.x,18)}</button>`);return}
  if(e.target.id==='fd-mq'){F.menuQ=e.target.value;clearTimeout(F._m);F._m=setTimeout(repaint,200);return}
  if(e.target.id==='fd-note')F.note=e.target.value;
});
document.addEventListener('keydown',e=>{if(e.target.id==='fd-q'&&e.key==='Escape'){closeSug();e.target.blur()}});
document.addEventListener('submit',e=>{
  if(e.target.matches('[data-fd-search]')){e.preventDefault();closeSug();runSearch(document.getElementById('fd-q').value);return}
  const f=e.target.closest('[data-fd-rate]');if(!f)return;e.preventDefault();const s=+(f.querySelector('[name=s]:checked')||{}).value;if(!s)return say('Tap a star to rate');
  const o=orders().find(x=>x.id===f.dataset.fdRate);const L=myReviews();L.unshift({oid:o.id,rid:o.rid,who:'You',stars:s,text:f.querySelector('[name=b]').value.trim(),tags:[...f.querySelectorAll('[name=t]:checked')].map(i=>i.value),at:new Date().toISOString(),dish:o.lines[0]&&o.lines[0].name});
  jset('nb_fd_reviews',L.slice(0,50));say('Thanks for rating!');repaint()},true);
document.addEventListener('change',e=>{if(e.target.id==='fd-sort'){F.sort=e.target.value;repaint()}if(e.target.id==='fd-rsort'){F.rsort=e.target.value;repaint()}});
/* basket changes elsewhere (options picker, basket page) keep the restaurant page in step */
addEventListener('storage',e=>{if(e.key==='nb_basket'||e.key==='nb_fd_cart'){CART=jget('nb_fd_cart',{rid:null,lines:[]});repaint()}});
document.addEventListener('click',()=>{if(typeof cur!=='undefined'&&cur[0]==='food'&&String(cur[1]||'').startsWith('r/')&&!document.getElementById('nbm'))setTimeout(()=>{const n=(S.basket||[]).reduce((a,b)=>a+b.qty,0);if(n!==F._bn){F._bn=n;repaint()}},0)});

/* live tick: demo tracking + active order bar */
let lastKey='';
setInterval(()=>{if(typeof cur==='undefined'||cur[0]!=='food')return;const p=String(cur[1]||'');
  if(p.startsWith('track/')){const o=orders().find(x=>x.id===p.slice(6));if(!o)return;const st=stageOf(o),k=o.id+st.key;
    if(k!==lastKey){const first=!lastKey||!lastKey.startsWith(o.id);lastKey=k;if(!first){repaint();if(!st.final||st.key!=='cancelled')say(st.title)}return}
    const eta=document.getElementById('fd-eta');if(eta)eta.textContent=etaLine(o,st);
    if(o.mode!=='collect'){const [x,y]=along(st.pct),rd=document.getElementById('fd-rider'),tl=document.getElementById('fd-trail');if(rd)rd.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)})`);if(tl)tl.setAttribute('stroke-dashoffset',(100-st.pct*100).toFixed(1))}
    return}
  if(!p){const a=document.querySelector('.fd-actbar');const o=orders().find(o=>!stageOf(o).final);if(a&&o){const st=stageOf(o),sm=a.querySelector('small'),bb=a.querySelector('b');if(bb)bb.textContent=st.title;if(sm)sm.textContent=(o.rname)+' · '+etaLine(o,st)}else if(a&&!o)repaint()}
},1000);

/* ---------- real orders: live status hero + auto-refresh on the order page ---------- */
const RL={placed:['Waiting for the restaurant to accept','You can cancel free until it’s accepted'],accepted:['Order accepted','The shop is getting it ready'],picking:['Being prepared','Fresh, made to order'],ready:['Ready to collect','Show your PIN at the counter'],out_for_delivery:['On the way','Your order is out for delivery']};
function liveHero(o){if(!o||!RL[o.status])return '';const [t,s]=RL[o.status],prom=o.promised_at?Date.parse(o.promised_at):null,left=prom?Math.ceil((prom-Date.now())/60000):null;
  const eta=left==null?'':left>0?(o.fulfilment==='delivery'?'Arriving in ':'Ready in ')+left+' min':'Due now';
  return `<div class="fd fd-embed"><div class="fd-live"><div class="fd-lh ${o.status}"><div><small>Live order status</small><h1>${esc(t)}</h1><p>${esc(s)}</p></div><div class="fd-etab">${eta?`<b>${esc(eta)}</b>`:''}<small><span class="fd-pulse"></span>Updates automatically</small></div></div>
    ${o.status==='out_for_delivery'?`<div class="fd-onway"><span class="fd-road"><i>${ico(IC.bike,20)}</i></span><small>The driver’s live location isn’t shared, so we show progress by status and the promised time.</small></div>`:''}</div></div>`}
const _ord=V.order;
if(_ord)V.order=function(id){const h=_ord.apply(this,arguments);const o=window.P3&&P3.cur&&P3.cur();if(!o||o.id!==id)return h;const hero=liveHero(o);return hero?h.replace(/(<div class="oc-m"[^>]*>[\s\S]*?<\/div>)/,'$1'+hero):h};
setInterval(async()=>{if(typeof cur==='undefined'||cur[0]!=='order'||document.hidden||typeof sb==='undefined'||!sb)return;const o=window.P3&&P3.cur&&P3.cur();if(!o||o.id!==cur[1]||!RL[o.status])return;
  try{const {data,error}=await sb.from('orders').select('status,promised_at,order_events(status,note,at)').eq('id',o.id).single();if(error||!data)return;
    if(data.status!==o.status){data.order_events?.sort((a,b)=>a.at<b.at?-1:1);Object.assign(o,data);render();say('Order update: '+((RL[data.status]||[data.status])[0]))}}catch(_){}},20000);

if(typeof cur!=='undefined'&&cur[0]==='food')render();
})();
