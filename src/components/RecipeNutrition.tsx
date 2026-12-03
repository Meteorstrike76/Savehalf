import type {Recipe} from '@/lib/meal/recipes';
import {recipeNutrition} from '@/lib/nutrition';
import NutritionCredits from './NutritionCredits';
import './nutrition.css';
export default function RecipeNutrition({recipe}:{recipe:Recipe}){
 const result=recipeNutrition(recipe);
 if(!result)return null;
 return <div className="recipe-nutrition"><p>{result.kcal===null?'Calorie estimate incomplete':`≈ ${Math.round(result.kcal)} kcal (${Math.round(result.kj!)} kJ) per serving`}{result.protein!==null&&` · ${Math.round(result.protein)} g protein`}</p><details><summary>How recipe calories are estimated</summary><p>Generic ingredient estimate divided by {recipe.servings} servings. Assumes dry white pasta/rice; cooked, drained lentils and canned kidney beans; undrained tinned tomatoes; cooked frozen peas; peeled vegetables; canola oil; and 50 g edible portion per egg. Actual brands, drained weights, cooking losses and portions change the result. This does not assess whether a meal meets your nutritional needs.</p><ul>{result.lines.map((l,i)=><li key={i}>{l.food?`${l.food.name} (${l.food.id}): ${l.amount} ${l.food.basis==='100ml'?'mL':'g'} for the full recipe`:`${l.kind}: nutrition unavailable`}</li>)}</ul><NutritionCredits/></details></div>;
}
