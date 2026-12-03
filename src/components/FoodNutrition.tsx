import {lazy,Suspense,useState} from 'react';
import {genericFood,isFoodItem} from '@/lib/nutrition';
import Modal from './Modal';
import './nutrition.css';
const NutritionExplorer=lazy(()=>import('./NutritionExplorer'));
export default function FoodNutrition({title,category,browse=false}:{title:string;category?:string;browse?:boolean}){
 const [opened,setOpened]=useState(false);
 if(!browse&&!isFoodItem(title,category))return null;
 const food=genericFood(title);
 return <div className="food-nutrition"><button className="nutrition-trigger" aria-haspopup="dialog" onClick={()=>setOpened(true)}>{food?.kcal!=null?`≈ ${Math.round(food.kcal)} kcal / 100 g · food reference`:browse?'Browse food calories':'Calories & nutrition'}</button><Modal open={opened} onClose={()=>setOpened(false)} title="Food calorie reference" wide>{opened&&<Suspense fallback={<p role="status">Opening nutrition reference…</p>}><NutritionExplorer title={title} initial={food}/></Suspense>}</Modal></div>;
}
