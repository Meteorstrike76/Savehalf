import { Apple, Armchair, Beef, Car, Coffee, Cookie, CupSoda, Fish, Headphones, Laptop, Milk, Package, PawPrint, Pill, Sandwich, Shirt, Snowflake, Sparkles, SprayCan, TreePine, Wrench } from 'lucide-react';

const titleIcons = [
 [/\b(headphones?|earbuds?|headset)\b/i, 'Audio', Headphones],
 [/\b(television|tv|tablet|laptop|notebook|ipad|iphone|macbook|monitor|keyboard|mouse|computer|electronics|charger|bluetooth|speaker|camera)\b/i, 'Electronics', Laptop],
 [/\b(milk|yoghur?t|cream cheese|cheddar|butter|custard|mozzarella)\b/i, 'Dairy and chilled', Milk],
 [/\b(coffee|espresso|tea bags?|milo|cocoa)\b/i, 'Tea and coffee', Coffee],
 [/\b(soda|juice|drinks?|cola|water bottles?)\b/i, 'Drinks', CupSoda],
 [/\b(ice cream|frozen|ice blocks?)\b/i, 'Frozen food', Snowflake],
 [/\b(fish|salmon|prawns?|seafood|tuna|barramundi)\b/i, 'Seafood', Fish],
 [/\b(steak|beef|lamb|pork|chicken|sausages?|bacon)\b/i, 'Meat and poultry', Beef],
 [/\b(chocolate|crackers?|biscuits?|cookies?|chips|wafer|popcorn|cake|pavlova|lollies)\b/i, 'Snacks and sweets', Cookie],
 [/\b(dog|cat|pet)\b/i, 'Pet supplies', PawPrint],
 [/\b(apple|avocados?|bananas?|berries|fruit|vegetables?|tomatoes?|carrots?|cherries|mango|grapes|potatoes?)\b/i, 'Fruit and vegetables', Apple],
 [/\b(laundry|dishwash|detergent|cleaner|cleaning|toilet tissue|bleach)\b/i, 'Cleaning and household', SprayCan],
 [/\b(band-aid|vitamins?|sunscreen|tablets?|first aid)\b/i, 'Health and pharmacy', Pill],
 [/\b(shampoo|conditioner|skincare|lipstick|hair colour|makeup|serum|mascara|perfume)\b/i, 'Health and beauty', Sparkles],
 [/\b(christmas|bauble|tree topper|ornament)\b/i, 'Seasonal', TreePine],
 [/\b(tee|t-shirt|shirt|jeans|dress|socks?|clothing|shorts|hoodie|pyjamas|sneakers?)\b/i, 'Fashion', Shirt],
 [/\b(roof racks?|coolants?|automotive|motor oil|engine oil|wiper|tyre|car care)\b/i, 'Automotive', Car],
 [/\b(drill|sockets?|toolkit|tool kit|wrench|spanners?|screwdrivers?|tools)\b/i, 'Tools', Wrench],
 [/\b(chairs?|desk|sofa|storage|towels?|quilt|blanket|lamp|fryer|vacuum|pan|cookware|appliances?)\b/i, 'Home and living', Armchair],
 [/\b(bread|pasta|cereal|rice|sauce|flour|oats|crumpets|muffins|honey|jam|pastry)\b/i, 'Pantry and bakery', Sandwich],
] as const;

const categoryIcons = [
 [/electronic|tech/i, 'Electronics', Laptop],
 [/fashion|clothing/i, 'Fashion', Shirt],
 [/home|living|household/i, 'Home and living', Armchair],
 [/grocery|groceries|food|pantry/i, 'Groceries', Package],
 [/health|beauty|pharmacy/i, 'Health and beauty', Sparkles],
 [/auto/i, 'Automotive', Car],
] as const;

export default function ProductIllustration({title,category,store}:{title:string;category?:string;store?:string}) {
 const match=titleIcons.find(([pattern])=>pattern.test(title))??categoryIcons.find(([pattern])=>pattern.test(category??''));
 const retailerMatch=/^Supercheap Auto$/i.test(store??'')?['Automotive',Car] as const:
 /^(Priceline|Chemist Warehouse)$/i.test(store??'')?['Health and pharmacy',Pill] as const:
 /^(The Good Guys|JB Hi-Fi)$/i.test(store??'')?['Electronics',Laptop] as const:undefined;
 const [label,Icon]=match?[match[1],match[2]]:retailerMatch??['Product',Package] as const;
 return <Icon className="product-drawing" data-visual-label={label} strokeWidth={1.35} aria-hidden="true" focusable="false"/>;
}
