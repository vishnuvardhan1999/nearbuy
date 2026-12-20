const assert=require('assert');
const M=require('./master-cats.js');

assert.strictEqual(M.TREE.length,11);
assert.deepStrictEqual(M.TREE.map(c=>c.slug),[
  'groceries-snacks','drinks-chilled','alcohol','tobacco-vapes','stationery-office',
  'cards-gifts-party','household-cleaning','health-beauty','hardware-diy','pet-baby','other'
]);
assert.strictEqual(M.TREE.find(c=>c.slug==='alcohol').age_restricted,true);
assert.strictEqual(M.TREE.find(c=>c.slug==='tobacco-vapes').age_restricted,true);
assert.strictEqual(M.guessCat('Coca-Cola Original 500ml Soft drinks'),'drinks-chilled');
assert.strictEqual(M.guessCat('Stella Artois lager 4 pack'),'alcohol');
assert.strictEqual(M.guessCat('Elf Bar disposable vape'),'tobacco-vapes');
assert.strictEqual(M.guessCat('Tiger A4 refill pad Stationery'),'stationery-office');
assert.strictEqual(M.resolve({category:'Packaging & Mailing',name:'Bubble wrap'}).cat,'stationery-office');
assert.strictEqual(M.listingRestricted({master_category_slug:'alcohol',name:'Wine'}),true);
assert.strictEqual(M.shopCanList({alcohol_enabled:false},'alcohol').ok,false);
assert.strictEqual(M.shopCanList({alcohol_enabled:true,licence_declaration_accepted:true},'alcohol').ok,true);
assert.strictEqual(M.shopCanList({},'stationery-office').ok,true);
console.log('master-cats.test.js ok');
