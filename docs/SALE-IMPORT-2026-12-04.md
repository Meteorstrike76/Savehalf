# Everyday sale listings · 4 December 2026

This batch adds 420 source-labelled sale advertisements to the existing catalogue browser. Coverage is partial across five retailers; it is not every retailer or a complete live shop inventory.

| Retailer | Added listings |
| --- | ---: |
| Woolworths | 356 |
| Coles | 40 |
| IGA | 9 |
| Priceline | 8 |
| Chemist Warehouse | 7 |
| Total | 420 |

Categories include ice cream/ice treats, frozen meals, toothpaste/oral care, shampoo/conditioner, deodorant/body wash, laundry/dishwashing, pantry items, drinks, chocolate and snacks. Retailer/category round-robin selection prevents one product family from filling the initial import. ALDI is excluded.

## Sources and publication basis

- PromoCodes AU public half-price listing: https://www.promocodes.com.au/half-price-specials/ . Its embedded named product records provide current price, source comparison price, exact retailer SKU, retailer URL and image. The page states 2–8 December 2026. These are reported weekly specials, with a source reference price rather than an independently verified retailer previous price.
- Priceline official sale page: https://www.priceline.com.au/12-days-of-christmas . Only named everyday hair/body-care cards with explicit WAS and NOW amounts were accepted. No product URL or individual promotion end date was invented. The page's campaign-wide date was not applied to every product. Unknown-end observations expire 24 hours after capture. Pulse Rewards points banners do not establish that the price itself is member-only; the old PDF-specific Sister Club label is not applied to these web offers.
- IGA public advertisement cards: https://au-catalogues.com/iga-specials . Each accepted card states the exact product, price and 2–8 December window. No previous price is asserted. Region is unverified.
- Chemist Warehouse reported Hask offers: https://www.grocerywise.com.au/chemistwarehouse/specials/shampoo . Seven named 473mL variants were reviewed from public web results at $11.49 with a $23 source comparison. These are secondary-source reports, not a fresh official retailer fetch. No retailer SKU, exact product URL, image or end date was inferred. They expire after 24 hours, with a comparison label that acknowledges possible RRP.

The downloaded-page evidence metadata contains SHA-256, byte count and original capture timestamps for the PromoCodes, Priceline and IGA pages. Chemist Warehouse observations were reviewed through public web results and do not claim a retained original-page hash. A GroceryWise direct fetch returned 429 and was not repeatedly retried. WhichGrocer reported 0 remaining credits; no credit-consuming request, upgrade or billing activation was made.

## Identity, dates and display

The import checked 3,915 currently eligible cached provider products, active catalogue rows and known exact retailer product mappings. It excluded 100 existing provider identities and two within-batch duplicates. Identity checks use exact same-retailer SKU/URL and exact normalized full titles; they do not collapse unknown variants using fuzzy similarity or merge offers across retailers.

`tools/import-sale-offers.py` prepares a bounded batch from already captured evidence, without network calls or database writes. It requires an explicit review timestamp and preserves downloaded files' capture times. Re-running it is not evidence of refreshed prices; new captures/review are required for a genuine refresh. Raw downloaded pages and provider export are temporary inputs and are not committed.

`src/data/webSaleItems.json` joins the existing catalogue rows through an explicit web-source type. It does not invent PDF page numbers or crop coordinates. Existing PDF visualisation is preserved; web rows use source product images with honest failure fallbacks. Cards show REPORTED SALE, source comparisons and offer conditions, exact retailer links where supplied, source links, watches and observed-price chart access. Unknown links remain explicit retailer searches. Secondary comparisons are not turned into verified savings percentages or passed off as retailer history.

The new rows participate in the existing retailer filters, category counts and catalogue pagination. Search/type filtering includes source category text so ice creams named only by brand/flavour can be discovered. Dates use the existing edition/Sydney rules, future observations stay hidden, and unknown-end prices hide after 24 hours. Web prices retain an advertised basis; a missing unit basis is not converted into a per-item or per-kilogram claim. No existing expiry rule, RLS policy, collector schedule or database schema changed.

Validation covers batch size, unique IDs, retailer/category diversity, source/retailer URL checks, positive sale/reference prices, start/end boundaries, unknown-end TTL and rejection of fabricated PDF evidence. Unit, production-bundle UI and responsive Chromium checks cover the integration. Three existing UI harnesses were corrected to await asynchronous panels and scope directory assertions to the directory dialog; visible background listings must not invalidate directory permission checks.
