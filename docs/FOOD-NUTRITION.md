# Calorie reference import and display

SaveHalf imports the official FSANZ Australian Food Composition Database, Release 3. The local dataset contains 1,588 foods with per-100g profiles, plus 213 published per-100mL profiles: 1,801 distinct food/basis records. It is a reference dataset, not exact retailer product nutrition.

## Display

- Supported plain-food titles show approximate kcal per 100g. Matching uses a conservative whole-title allowlist after removing pack weight and limited fresh/organic/loose qualifiers. Brand, flavour and preparation differences are not inferred.
- Other recognised food listings open a readable nutrition dialog, explicitly state that exact-product calories are unavailable, and allow reference searching and g/mL portion comparison. Selecting a reference does not assign it to the retailer listing.
- Nonfood products, pet food, supplements and appliances are excluded by category/title guards. No package-size-to-serving assumption is made.
- Direct cards, product details, provider listings, reviewed imports and catalogue advertisements share the same component. The full reference browser is also available under About & data sources.
- Built-in single-meal and seven-dinner plans show approximate calories, kJ and protein per serving. Details list every ingredient profile and quantity. Assumptions: dry white pasta/rice; cooked drained lentils; drained canned kidney beans; undrained canned tomatoes; cooked frozen peas; peeled vegetables; canola oil; and 50g edible portion per egg. These references are not a nutritional adequacy assessment. Brands, drained weights, preparation and cooking losses can change estimates.

Oil uses the dataset's published per-100mL profile. No assumption that 1mL equals 1g is made. Unknown nutrients remain unknown, including in scaled portions and recipe totals. A real source zero remains zero. Calories use source energy with dietary fibre divided by 4.184; they are not recalculated from rounded macro values.

## Refresh

Run `python tools/import-afcd.py` to download the pinned official workbook, or `python tools/import-afcd.py /path/to/workbook.xlsx` to process a saved copy. The importer uses Python's standard library, validates headers, record counts, uniqueness and numeric values, then writes the full public dataset and small automatic-reference subset. Review the generated metadata and differences before publishing; moving to a new release requires updating the pinned source and validation.

The 338,535-byte full JSON dataset loads only when a visitor opens a nutrition reference dialog. Successful loads are shared in memory, failed loads can be retried, and a 12-second timeout/1MB response bound applies. A small subset powers closed-card summaries and recipe calculations. There is no paid API, new runtime service, database migration, external nutrition request per product, or background refresh job.

## Attribution and verification

The data and its subset retain source, original IDs, edition, import timestamp, original workbook SHA-256, transformation notes, licence URL, Australian-data notice and the required limitation statement. The adapted data remains under the FSANZ Data User Licence Agreement, separately from application code; see `public/nutrition/README.md`. Source/limitations/licence/download links appear in nutrition panels.

Validation covers 1,801 distinct profiles, kcal conversion, null/zero handling, gram and millilitre scaling, strict matching/rejections, edible egg weight, per-serving scaling and unconvertible quantities. Production-bundle UI checks cover branded unknowns, search, preparation, retry/cache behaviour, source credits and portion validation. Responsive Chromium checks exercise a food card, reference scaling, and seven recipe estimates on mobile and desktop. REST fixtures are used to make this deterministic without changing production products.
