const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),esbuild=require('esbuild');
const m={exports:{}};vm.runInNewContext(esbuild.buildSync({entryPoints:['src/lib/nutrition.ts'],tsconfig:'tsconfig.app.json',bundle:true,write:false,platform:'node',format:'cjs'}).outputFiles[0].text,{module:m,exports:m.exports,require,console});
const {genericFood,isFoodItem,portionNutrition,recipeNutrition,referenceFoods}=m.exports;
const data=JSON.parse(fs.readFileSync('public/nutrition/afcd-release-3.json','utf8'));
test('import retains all 1588 foods, distinct measurement bases, nulls and provenance',()=>{
 assert.equal(data.foods.filter(f=>f.basis==='100g').length,1588);
 assert.equal(data.foods.filter(f=>f.basis==='100ml').length,213);
 assert.equal(new Set(data.foods.map(f=>f.id+'|'+f.basis)).size,1801);
 assert.match(data.meta.sha256,/^[a-f0-9]{64}$/);assert.match(data.meta.licence,/foodstandards.gov.au/);
 assert(data.meta.limitation.includes('vary substantially'));assert(data.meta.countryNotice.includes('Australian'));
 for(const f of data.foods){for(const key of ['kj','kcal','protein','fat','carbohydrate','fibre','sugars','sodium'])assert(f[key]===null||typeof f[key]==='number'&&Number.isFinite(f[key])&&f[key]>=0);if(f.kj!==null)assert(Math.abs(f.kcal-f.kj/4.184)<0.051);}
 for(const f of referenceFoods)assert.deepEqual(JSON.parse(JSON.stringify(f)),data.foods.find(d=>d.id===f.id&&d.basis===f.basis));
});
test('plain food matching refuses brands, flavours, preparation ambiguity and nonfood',()=>{
 assert.equal(genericFood('Fresh Carrots 1kg').id,'F002276');
 assert.equal(genericFood('White Rice 500g').id,'F007682');
 for(const title of ['Coles Carrots 1kg','White Rice cooked 500g','Banana flavoured milk','Potato chips','Dry pasta sauce','Protein powder','Eggs 12 pack'])assert.equal(genericFood(title),undefined,title);
 assert(isFoodItem('Tim Tam Chocolate Biscuits'));assert(!isFoodItem('Banana dog treats'));assert(!isFoodItem('Rice protein powder'));assert(!isFoodItem('Rice body wash'));assert(!isFoodItem('Breville coffee machine'));assert(!isFoodItem('Rice cooker'));assert(!isFoodItem('Banana face scrub'));assert(!isFoodItem('White Rice','Home & Living'));
});
test('portion conversions preserve units, unknown values and real zeros',()=>{
 const oil=referenceFoods.find(f=>f.id==='F006159'&&f.basis==='100ml');
 const values=portionNutrition(oil,15);assert(Math.abs(values.kj-510.6)<0.001);assert(Math.abs(values.fat-13.8)<0.001);
 const rice=genericFood('White Rice');assert.equal(portionNutrition(rice,50).kj,711);
 assert.equal(portionNutrition({...rice,protein:null,kj:0,kcal:0},50).protein,null);assert.equal(portionNutrition({...rice,kj:0,kcal:0},50).kcal,0);
 for(const q of [0,-1,NaN,Infinity,10001])assert.equal(portionNutrition(rice,q),null);
});
test('recipe estimates scale per serving and use oil mL and edible egg weight',()=>{
 const recipe={servings:2,ingredients:[{kind:'rice',amount:150,unit:'g'},{kind:'oil',amount:10,unit:'ml'},{kind:'eggs',amount:2,unit:'each'}]};
 const result=recipeNutrition(recipe);assert.equal(result.lines[1].food.basis,'100ml');assert.equal(result.lines[2].amount,100);
 const expected=(1422*1.5+3404*0.1+533)/2;assert(Math.abs(result.kj-expected)<0.001);
 assert.equal(recipeNutrition({...recipe,servings:4}).kj,result.kj/2);
 assert.equal(recipeNutrition({...recipe,ingredients:[{kind:'rice',amount:1,unit:'each'}]}).kcal,null,'unconvertible counts are unknown, not zero');
 assert.equal(recipeNutrition({...recipe,servings:0}),null);
});
