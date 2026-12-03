"""Bounded CC0 archive import. pip install zstandard; python tools/import-open-price-history.py.
Downloads only the first 512 KiB per archive, never a complete 250 MB file.
Keeps exact Woolworths SKU and archive store 1002; no cross-store mixing or gap filling.
"""
import hashlib
import io
import json
from pathlib import Path
import urllib.request
import zstandard

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://pub.libre.net.au/datasets/woolworths-raw-prices/'
IDS = ['249085', '253784', '253791', '253798', '284967', '918070', '918681', '919545']
DATES = ['2024-03-09', '2024-03-16', '2024-03-23', '2024-04-06', '2024-11-18', '2024-11-23']

def main():
    output = {'source': BASE, 'license': BASE + 'LICENSE', 'licenseId': 'CC0-1.0',
              'store': 'Woolworths', 'archiveStore': '1002', 'currency': 'AUD',
              'identityNote': 'Archive identifies retailer SKU only; historical pack size and product name are not provided. Current names are discovery labels, not proof of an unchanged variant.',
              'archives': [], 'products': {sku: [] for sku in IDS}}
    for day in DATES:
        url = BASE + day + '.jsonl.zst'
        request = urllib.request.Request(url, headers={'Range': 'bytes=0-524287'})
        with urllib.request.urlopen(request, timeout=45) as response:
            if response.status != 206:
                raise RuntimeError('Server must support bounded range requests')
            compressed = response.read(524288)
        output['archives'].append({'url': url, 'bytes': len(compressed), 'sha256': hashlib.sha256(compressed).hexdigest()})
        stream = io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(io.BytesIO(compressed)))
        # Bound decoded input too. Ignore the final incomplete JSON line in a range prefix.
        decoded = 0
        for line in stream:
            decoded += len(line)
            if decoded > 40_000_000:
                break
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                break
            sku = str(row.get('productId', ''))
            if sku not in IDS or str(row.get('store')) != '1002':
                continue
            price, timestamp = row.get('price'), row.get('timestamp')
            if not isinstance(price, (int, float)) or not 0 < price <= 500000 or not isinstance(timestamp, (int, float)):
                continue
            point = {'at': timestamp * 1000, 'price': price / 100, 'archive': day}
            if point not in output['products'][sku]:
                output['products'][sku].append(point)
        print(day, sum(len(p) for p in output['products'].values()), 'observations', flush=True)
    if not any(len(points) >= 2 for points in output['products'].values()):
        raise RuntimeError('No usable historical series; refusing to write')
    target = ROOT / 'src/data/openPriceHistory.json'
    target.write_text(json.dumps(output, indent=2) + '\n')
    license_text = urllib.request.urlopen(BASE + 'LICENSE', timeout=30).read(20000)
    (ROOT / 'docs/OPEN-PRICE-DATA-LICENSE.txt').write_bytes(license_text)

if __name__ == '__main__':
    main()
