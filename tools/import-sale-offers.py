"""Prepare a bounded, provenance-labelled batch from saved public sale pages.

Inputs are downloaded evidence files in the supplied directory; this script
never fetches pages, changes observation times or writes to the database.
"""
import collections
from datetime import datetime, timezone
import hashlib
import html
import json
from pathlib import Path
import re
import sys
import unicodedata
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent / 'catalogues'))
from offers import Tree


def title_key(title):
    return ' '.join(unicodedata.normalize('NFKC', title).casefold().split())


def identity(store, url, name):
    path = urlparse(url).path.rstrip('/')
    match = re.search(r'/productdetails/(\d+)(?:/|$)', path) if store == 'Woolworths' else re.search(r'/product/(?:.*-)?(\d+)$', path) if store == 'Coles' else None
    return store + '|' + ('sku:' + match[1] if match else 'url:' + path if path and path != '/' else 'title:' + title_key(name))


def compile_batch(directory, observed_at):
    directory = Path(directory)
    checked = datetime.fromisoformat(observed_at.replace('Z', '+00:00'))
    if checked.tzinfo is None:
        raise ValueError('Timezone required')
    existing = json.loads((directory / 'existing-provider.json').read_text())
    known_ids = {identity(s, u, n) for s, u, n in existing}
    known_titles = {(s, title_key(n)) for s, _, n in existing}
    root = Path(__file__).resolve().parents[1]
    archived = json.loads((root / 'src/data/uploadedCatalogueItems.json').read_text())['rows']
    active = [r for r in archived if r['validFrom'] <= checked.date().isoformat() and r.get('validTo') and checked.date().isoformat() <= r['validTo']]
    known_titles.update((r['store'], title_key(r['name'])) for r in active)
    active_ids = {r['id'] for r in active}
    for link in json.loads((root / 'src/data/verifiedProductLinks.json').read_text()):
        if link.get('catalogueId') in active_ids:
            known_ids.add(identity(link['store'], link['url'], link['title']))
    source_observed_at = observed_at
    candidates = []
    evidence = []

    def record(name, store, price, previous, source, source_name, item_url=None, image=None, start=None, end=None, reference_label=None, bucket='Everyday essentials'):
        if store == 'Aldi' or not isinstance(price, (int, float)) or not 0 < price <= 5000 or not 3 <= len(name) <= 200:
            return
        if previous is not None and (not isinstance(previous, (int, float)) or not price < previous <= 10000):
            return
        candidates.append(dict(id='sale-' + hashlib.sha256((store + '|' + (item_url or title_key(name))).encode()).hexdigest()[:20], store=store, name=name, price=price, referencePrice=previous, referenceLabel=reference_label, imageUrl=image, productUrl=item_url, evidence=source, sourceLabel=source_name, sourceKind='web', validFrom=start or checked.date().isoformat(), validTo=end, checkedAt=source_observed_at, region='Unverified', unit='advertised', bucket=bucket, notice='Source-reported sale price. Confirm exact pack, local stock, eligibility and checkout price with the retailer. ' + ('Reference price is as reported by the source; its historical basis is not independently verified.' if previous else 'No previous price is asserted.')))

    def read(name, url):
        nonlocal source_observed_at
        raw = (directory / name).read_bytes()
        source_observed_at = datetime.fromtimestamp((directory / name).stat().st_mtime, timezone.utc).isoformat()
        if datetime.fromisoformat(source_observed_at) > checked:
            raise ValueError('Evidence captured after review timestamp')
        evidence.append(dict(url=url, sha256=hashlib.sha256(raw).hexdigest(), bytes=len(raw), observedAt=source_observed_at))
        return raw.decode()

    source = 'https://www.promocodes.com.au/half-price-specials/'
    text = read('promo-all.html', source)
    assert '2 Dec - 8 Dec' in text and '2026' in text
    groups = json.loads(re.search(r'<script[^>]*id="hp-data-json"[^>]*>(.*?)</script>', text, re.S)[1])
    for group in groups:
        high, sub = group.get('high_level', ''), group.get('sub_group', '').lower()
        if high not in ['healthy_food', 'junk_food', 'household_essentials', 'baby_pet'] and not (high == 'beauty_personal_care' and re.search(r'hair|oral|tooth|deodor|body wash|soap|sanitary|feminine|sunscreen|hand wash|cotton', sub)):
            continue
        for item in group['products']:
            store = {'coles': 'Coles', 'woolworths': 'Woolworths'}.get(item.get('retailer'))
            if not store:
                continue
            name = html.unescape(item['name']).strip()
            brand = group.get('brand', '').strip()
            if brand and not name.lower().startswith(brand.lower()):
                name = brand + ' ' + name
            url = item.get('url', '')
            host = urlparse(url).hostname or ''
            if host not in ['www.coles.com.au', 'www.woolworths.com.au']:
                continue
            record(name, store, item['price'], item.get('wasPrice'), source, 'PromoCodes AU weekly specials', url, item.get('image'), '2026-12-02', '2026-12-08', 'Source reference', sub)

    source = 'https://www.priceline.com.au/12-days-of-christmas'
    root = Tree(read('priceline-sale.html', source)).root
    for card in [n for n in root.walk() if n.tag == 'api-product-list']:
        names = card.find_class('card-text')
        was, now = card.find_class('was-val'), card.find_class('now-val')
        if len(names) != 1 or len(was) != 1 or len(now) != 1:
            continue
        name = names[0].text()
        if not re.search(r'shampoo|conditioner|body wash|body lotion|toothpaste|hand wash|hair mask|hair food|growth mask|deodorant|razor|sunscreen', name, re.I):
            continue
        old, new = re.search(r'\$(\d+(?:\.\d{2})?)', was[0].text()), re.search(r'\$(\d+(?:\.\d{2})?)', now[0].text())
        images = [n.attrs['src'] for n in card.walk() if n.tag == 'img' and '300Wx300H' in n.attrs.get('src', '')]
        if old and new:
            record(name, 'Priceline', float(new[1]), float(old[1]), source, 'Priceline official sale page', image=images[0] if images else None, reference_label='Retailer WAS', bucket='hair & body care')

    source = 'https://au-catalogues.com/iga-specials'
    root = Tree(read('iga.html', source)).root
    for card in [n for n in root.walk() if n.has_class('product-card')]:
        text = card.text()
        match = re.fullmatch(r'IGA 2 Dec - 8 Dec 2026 \$(\d+(?:\.\d{2})?) (.+) View specials', text)
        if not match:
            continue
        images = [n.attrs['src'] for n in card.walk() if n.tag == 'img' and n.attrs.get('alt') == match[2]]
        record(match[2], 'IGA', float(match[1]), None, source, 'Au-catalogues IGA advertisement', image=images[0] if images else None, start='2026-12-02', end='2026-12-08', bucket='pantry & everyday groceries')

    # Prices observed in the separately opened public GroceryWise page. No
    # retailer SKU, image or end date is invented from the title.
    source_observed_at = observed_at
    for name in ['Hask Repair + Argan Oil Shampoo 473ml', 'Hask Smooth + Keratin & Jojoba Oil Shampoo 473ml', 'Hask Hydrate + Coconut Oil Shampoo 473ml', 'Hask Thicken + Biotin & Collagen Conditioner 473ml', 'Hask Curls + Argan Coconut & Vitamin E Oils Shampoo 473ml', 'Hask Soothe + Tea Tree Oil & Rosemary Scalp Care Shampoo 473ml', 'Hask Thicken + Biotin & Collagen Shampoo 473ml']:
        record(name, 'Chemist Warehouse', 11.49, 23, 'https://www.grocerywise.com.au/chemistwarehouse/specials/shampoo', 'GroceryWise reported price', reference_label='Source comparison (may be RRP)', bucket='hair & body care')

    rejected = collections.Counter()
    groups = collections.defaultdict(list)
    seen_ids, seen_titles = set(), set()
    for item in candidates:
        key = identity(item['store'], item['productUrl'] or '', item['name'])
        title = (item['store'], title_key(item['name']))
        if key in known_ids or title in known_titles:
            rejected['already_in_live_provider_feed'] += 1
            continue
        if key in seen_ids or title in seen_titles:
            rejected['duplicate_in_batch'] += 1
            continue
        seen_ids.add(key)
        seen_titles.add(title)
        groups[(item['store'], item['bucket'])].append(item)
    selected = []
    # Round robin prevents supplements, one supermarket or a single brand
    # from filling the batch before everyday categories receive coverage.
    while groups and len(selected) < 420:
        for key in sorted(list(groups)):
            selected.append(groups[key].pop(0))
            if not groups[key]:
                del groups[key]
            if len(selected) == 420:
                break
    return dict(schemaVersion=1, checkedAt=observed_at, coverage='Selected sale advertisements; partial retailer coverage. Secondary-source prices are not independent retailer verification.', evidence=evidence, rejected=dict(rejected), rows=selected)


if __name__ == '__main__':
    batch = compile_batch(sys.argv[1], sys.argv[2])
    output = Path(__file__).resolve().parents[1] / 'src/data/webSaleItems.json'
    output.write_text(json.dumps(batch, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n')
    print(json.dumps({'rows': len(batch['rows']), 'stores': dict(collections.Counter(r['store'] for r in batch['rows'])), 'categories': dict(collections.Counter(r['bucket'] for r in batch['rows'])), 'rejected': batch['rejected']}))
