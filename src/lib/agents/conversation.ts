import {routeQuestion} from './v2';
import {blockedRequest,type Evidence} from './core';
import {SAVINGS,SAVINGS_CHECKED} from '../everydaySavings';
import {FOOD_GUIDE,FOOD_GUIDE_CHECKED,guidePriceCurrent} from '../fastFoodGuide';
export type GuideLink={title:string;text:string;url:string;terms?:string};
export type ChatReply={message:string;links?:GuideLink[]};
export function conversationalReply(raw:string,now=Date.now()):ChatReply|null{
 const text=raw.trim();if(blockedRequest(text))return null;
 if(/^(hi|hello|hey|namaste|how are you)[!.?\s]*$/i.test(text))return {message:'Hi! Tell me what you want to save on. I can look for groceries, compare matched prices, explain birthday rewards or help you find student discounts. What are you shopping for?'};
 if(/^(thanks|thank you|cheers|great|ok|okay)[!.?\s]*$/i.test(text))return {message:'You’re welcome! Ask another question, or refine your last product search with “under $5”, “only Coles” or “half price”.'};
 if(/^(help|what can you do|can you help(?: me)?)[?.!\s]*$/i.test(text))return {message:'I can search current product listings, compare prices, and follow a product search with a budget or retailer change. I can also explain our sourced food, birthday, student and transport guides. Try “coffee under $10”, then “only Coles”. Prices still need checking at the retailer.'};
 let group:string|undefined;if(/birthday/i.test(text)&&! /\b(cakes?|candles?|icing|balloons?|decorations?)\b/i.test(text))group='Birthdays';else if(/unidays|student beans|student discounts?|developer pack/i.test(text))group='Students';else if(/\bopal\b|contactless|transport|credit cards?|card (?:points|rewards)/i.test(text))group='Transport';else if(/fuelcheck|officeworks.*(?:beat|match)|library membership/i.test(text))group='Everyday';
 if(group){let rows=SAVINGS.filter(p=>p.group===group);const name=/unidays/i.test(text)?'unidays':/student beans/i.test(text)?'studentbeans':/developer pack/i.test(text)?'github-pack':null;if(name)rows=rows.filter(p=>p.id===name);return {message:`Here are our researched ${group.toLowerCase()} guides, checked ${new Date(SAVINGS_CHECKED).toLocaleDateString('en-AU',{timeZone:'Australia/Sydney'})}. Eligibility and terms can change; confirm with the official source.`,links:rows.map(p=>({title:p.title,text:[p.benefit,p.steps,p.conditions].join(' '),url:p.url,terms:p.terms}))};}
 const brands:[RegExp,string][]=[[/mcdonald|maccas?|mcsmart/i,'McDonald’s'],[/hungry jack/i,'Hungry Jack’s'],[/\bkfc\b/i,'KFC'],[/domino/i,'Domino’s'],[/pizza hut/i,'Pizza Hut'],[/red rooster/i,'Red Rooster'],[/7.eleven/i,'7-Eleven']];const brand=brands.find(([pattern])=>pattern.test(text))?.[1];
 if(brand||/cheap fast food|food rescue|surprise bags?/i.test(text)){const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);const rows=FOOD_GUIDE.filter(p=>(brand?p.brand===brand:/food rescue|surprise bags?/i.test(text)?p.brand==='Too Good To Go':true)&&(!p.endsOn||p.endsOn>=today)).slice(0,6);return {message:`Here’s our ${brand||'cheap-food'} research, checked ${new Date(FOOD_GUIDE_CHECKED).toLocaleDateString('en-AU',{timeZone:'Australia/Sydney'})}. These are menu guides, not live local quotes. Choose your store and confirm the final price. More guides are in Sydney eats.`,links:rows.map(p=>({title:p.title,text:`${guidePriceCurrent(p,now)?p.price:'Recheck current price'}. ${p.summary} ${p.conditions}`,url:p.url}))};}
 return null;
}
export function resolveFollowUp(raw:string,previous:string,chosen:string[],sources:Evidence[]=[]):{prompt:string;clarification?:string}{
 const text=raw.trim();if(blockedRequest(text))return {prompt:text};
 const natural=text.replace(/^(?:(?:hi|hey|hello)[,!.]?\s+)?(?:i(?:’m|'m| am) looking for|i(?:’d|'d| would) like(?: to buy)?|can you (?:please )?(?:find|show)(?: me)?|could you (?:please )?(?:find|show)(?: me)?|i need(?: to buy)?)\s+/i,'').replace(/\s+(?:please|thanks)[.!?]*$/i,'').trim();
 if(natural!==text&&natural.length>0)return resolveFollowUp(natural,previous,chosen,sources);
 if(/^(?:anything |any |something )?cheaper[?.!]*$/i.test(text))return {prompt:text,clarification:'What maximum price would you like? Say “under $5” to refine your last product search.'};
 const ordinal=text.match(/^(?:show |what about |price )?(?:the )?(first|second|third|1st|2nd|3rd)(?: one| item)?(?:’s|'s)?(?: price)? history[?.!]*$/i);
 if(ordinal){const index=/first|1st/.test(ordinal[1])?0:/second|2nd/.test(ordinal[1])?1:2;const row=sources[index];return row&&/^[0-9a-f-]{36}$/i.test(row.id)&&chosen.includes(row.store)?{prompt:`history ${row.id}`}:{prompt:text,clarification:'Choose a product from the current results and use its Price history button.'};}
 const budget=text.match(/^(?:(?:same|those|that|it|anything|show me|can you (?:find|show me)(?: something)?|make it|what about|and)\s+)*(?:but\s+)?(?:under|below|up to)\s*\$?\s*(\d+(?:\.\d{1,2})?)[?.!]*$/i);
 const retailer=text.match(/^(?:(?:same|those|that|it|but|and|what about|only|just|at|from|show me)\s+)*(coles|woolworths|woolies|aldi|big w|kmart|target|best & less)(?: only)?[?.!]*$/i);
 const half=/^(?:(?:same|those|that|it|but|and|only|just|show me)\s+)*(?:half[ -]?price|50% off)[?.!]*$/i.test(text);
 if(!budget&&!retailer&&!half)return {prompt:text};
 const route=routeQuestion(previous,chosen);if(route.kind!=='tool'||!['search_deals','compare_prices'].includes(route.plan.tool)||!route.plan.query)return {prompt:text,clarification:'Which product should I look for? Try “coffee under $10”, then refine the price or retailer.'};
 const plan={...route.plan};if(budget){const max=Number(budget[1]);if(max>5000)return {prompt:text,clarification:'Please choose a price limit between $0 and $5,000.'};plan.maxPrice=max;}
 if(retailer){const target=retailer[1].toLowerCase()==='woolies'?'Woolworths':chosen.find(s=>s.toLowerCase()===retailer[1].toLowerCase());if(!target||!chosen.includes(target))return {prompt:text,clarification:'That retailer is outside your selected stores. Change your store selection first.'};plan.stores=[target];}
 if(half)plan.minDiscount=50;
 const resolved=`${plan.tool==='compare_prices'?'compare ':''}${plan.query}${plan.stores.length===chosen.length?'':` at ${plan.stores.join(' ')}`}${plan.maxPrice<5000?` under $${plan.maxPrice}`:''}${plan.minDiscount>=50?' half price':''}`;
 return resolved.length<=240?{prompt:resolved}:{prompt:text,clarification:'Please restate the product, retailer and price limit in one short question.'};
}
