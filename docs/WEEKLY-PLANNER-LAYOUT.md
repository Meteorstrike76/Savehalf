# Weekly planner layout and illustrations

The assistant keeps its compact chat layout for conversation and expands into a centred 1,120px surface for weekly planning. Below 761px it uses the full viewport. The direct “Plan my week” dialog uses the same desktop width. Planner columns collapse based on available content width; dinner cards use two columns on desktop and one on smaller screens. The assistant close control remains visible while scrolling, and switching into weekly mode moves keyboard focus out of the hidden conversation.

Seven locally served illustrations map to exact authored recipe titles. Unknown recipes and failed images fall back to text. Each picture is labelled “AI-generated serving suggestion”; no runtime image service, paid API, catalogue photo substitution or price inference was introduced. Images have dimensions, lazy loading and asynchronous decoding. The seven 480px WebP assets total 132,928 bytes.

## Generation record

Generated with the built-in image generator, then resized and encoded for web delivery. Assets: `public/recipe-illustrations/{pasta,rice,beans,omelette,mash,egg-pasta,bean-pasta}-v1.webp`.

Shared prompt: “One square editorial food illustration [of the dish below], warm cream background, simple ceramic bowl or plate, softly textured hand painted gouache, appetising modest home cooked meal, overhead three-quarter view, entire dish visible with generous margins. No text, logos, garnish, extra ingredients or hands. Serving suggestion illustration.”

| Asset | Dish prompt |
| --- | --- |
| pasta | Tomato and lentil penne pasta, only penne, red tomato sauce and brown lentils |
| rice | Egg and pea fried rice, only white rice, scrambled egg and green peas |
| beans | Bean and tomato rice bowl, only white rice topped with kidney beans in red tomato sauce |
| omelette | Potato and onion omelette, golden thick omelette with sliced potatoes and onion |
| mash | Potato, carrot and pea mash, only roughly mashed yellow potatoes, orange carrot and green peas |
| egg-pasta | Tomato and egg penne pasta, only penne in red tomato sauce with small fully cooked scrambled egg pieces |
| bean-pasta | Bean and pea tomato penne pasta, only penne, kidney beans, green peas and red tomato sauce |

## Verification

- Typecheck, lint and production build passed.
- 277 unit tests passed.
- Planner regressions cover direct entry, assistant natural-language budget routing, pantry, equipment exclusions, download, incomplete-price disclosures and no inference calls. Added assertions cover the expanded assistant surface and seven labelled image cards.
- Chromium checked both entry points at 320, 390, 768 and 1280px, seven dinner results, decoded images, Escape dismissal and no horizontal overflow. Desktop planner measured 1,120px including its scrollbar.
