import {useState} from 'react';
const images:Record<string,string>={
 'Tomato & lentil pasta':'pasta',
 'Egg & pea fried rice':'rice',
 'Bean & tomato rice bowls':'beans',
 'Potato & onion omelette':'omelette',
 'Potato, carrot & pea mash':'mash',
 'Tomato & egg pasta':'egg-pasta',
 'Bean & pea tomato pasta':'bean-pasta'
};
export default function RecipeIllustration({title}:{title:string}){
 const [failed,setFailed]=useState(false);
 const image=images[title];
 if(!image||failed)return null;
 return <span className="recipe-illustration"><img src={'/recipe-illustrations/'+image+'-v1.webp'} alt="" width="480" height="480" loading="lazy" decoding="async" onError={()=>setFailed(true)}/><span>AI-generated serving suggestion</span></span>;
}
