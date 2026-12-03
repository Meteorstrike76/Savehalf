import reference from '@/data/nutrition-reference.json';
import type {Recipe,FoodKind} from './meal/recipes';

export type NutritionFood={id:string;name:string;basis:string;kj:number|null;kcal:number|null;protein:number|null;fat:number|null;carbohydrate:number|null;fibre:number|null;sugars:number|null;sodium:number|null};
export const nutritionMeta=reference.meta;
export const referenceFoods: NutritionFood[]=reference.foods;
const byId=(id:string,basis='100g')=>referenceFoods.find(f=>f.id===id&&f.basis===basis);
const plain:Record<string,string>={
 'banana':'F000262','bananas':'F000262','cavendish bananas':'F000262',
 'broccoli':'F001905','strawberries':'F008952','tomatoes':'F009193',
 'oranges':'F006277','iceberg lettuce':'F005192','cucumber':'F003320',
 'hass avocado':'F000162','hass avocados':'F000162','baby spinach':'F008749',
 'brown onion':'F006225','brown onions':'F006225','carrot':'F002276','carrots':'F002276',
 'white potatoes':'F007325','white potato':'F007325',
 'white rice':'F007682','dry white rice':'F007682','dry pasta':'F006458',
};
export function genericFood(title:string):NutritionFood|undefined{
 // Whole-title allowlist: no fuzzy brand, flavour, prepared-food or pack matching.
 const name=title.toLowerCase().replace(/\b(?:\d+(?:\.\d+)?\s*(?:kg|g)|each|loose|fresh|organic)\b/g,' ').replace(/\s+/g,' ').trim();
 return plain[name]?byId(plain[name]):undefined;
}
export function isFoodItem(title:string,category?:string){
 if(category&&category!=='Groceries')return false;
 if(/\b(?:pet|dog|cat|shampoo|cleaner|detergent|lotion|mask|toy|candle|perfume|supplement|vitamin|protein powder|body wash|soap|dishwash|brush|litter|fertiliser|plant food|baby formula|scrub|facial|shower|laundry|dishwasher|food processor|food container|rice cooker|coffee machine|coffee maker|coffee grinder|milk frother|tea towels|oil burner|pasta maker)\b/i.test(title))return false;
 return /\b(?:apple|apples|banana|bananas|broccoli|strawberries|tomato|tomatoes|orange|oranges|lettuce|cucumber|avocado|avocados|spinach|onion|onions|carrot|carrots|potato|potatoes|rice|pasta|lentil|lentils|beans|eggs|peas|milk|yoghurt|yogurt|cheese|butter|bread|chicken|beef|pork|lamb|fish|salmon|tuna|oats|cereal|chocolate|biscuits|crackers|chips|juice|coffee|tea|sugar|flour|oil|soup|pizza|noodles|ice cream|snacks|honey|nuts)\b/i.test(title);
}
export function portionNutrition(food:NutritionFood,quantity:number){
 if(!Number.isFinite(quantity)||quantity<=0||quantity>10000)return null;
 const values:Record<string,number|null>={};
 for(const key of ['kj','kcal','protein','fat','carbohydrate','fibre','sugars','sodium'] as const){
  const n=food[key];values[key]=n===null||!Number.isFinite(n)||n<0?null:n*quantity/100;
 }
 return values;
}
const ingredients:Record<FoodKind,string>={pasta:'F006458',rice:'F007682',tomato:'F009222',lentils:'F005177',beans:'F000448',eggs:'F003729',peas:'F006538',onion:'F006225',carrot:'F002276',potato:'F007325',oil:'F006159',salt:'F007879'};
export function recipeNutrition(recipe:Recipe){
 if(!Number.isInteger(recipe.servings)||recipe.servings<1||recipe.servings>8)return null;
 const lines=recipe.ingredients.map(i=>{
  const food=byId(ingredients[i.kind],i.unit==='ml'?'100ml':'100g');
  const amount=i.unit==='each'?(i.kind==='eggs'?i.amount*50:NaN):i.amount;
  const values=food?portionNutrition(food,amount):null;
  return {kind:i.kind,food,amount,values};
 });
 const total=(key:string)=>lines.every(l=>l.values?.[key]!=null)?lines.reduce((n,l)=>n+l.values![key]!,0)/recipe.servings:null;
 return {kcal:total('kcal'),kj:total('kj'),protein:total('protein'),fat:total('fat'),carbohydrate:total('carbohydrate'),lines};
}
