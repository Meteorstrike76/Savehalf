"""Import the pinned AFCD Release 3 workbook using only Python's standard library.

Usage: python tools/import-afcd.py [downloaded-workbook.xlsx]
The generated reference data is licensed separately from application code.
"""
import datetime
import hashlib
import io
import json
import math
from pathlib import Path
import sys
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

URL = 'https://www.foodstandards.gov.au/sites/default/files/2025-12/AFCD%20Release%203%20-%20Nutrient%20profiles.xlsx'
SOURCE = 'https://www.foodstandards.gov.au/science-data/food-nutrient-databases/afcd/data-files'
LICENCE = 'https://www.foodstandards.gov.au/science-data/monitoringnutrients/afcd/datauserlicenceagreement'
LIMITATION = ('There are limitations associated with food composition databases. Food composition data used in the database or databases may represent an average of the nutrient content of a particular sample of foods and ingredients, determined at a particular time. The nutrient composition of foods and ingredients can vary substantially between batches and brands because of a number of factors, including changes in season, processing practices and ingredient source, and methods of calculation.')
ROOT = Path(__file__).resolve().parents[1]
N = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}


def rows(archive, sheet):
    shared = ET.fromstring(archive.read('xl/sharedStrings.xml'))
    strings = [''.join(e.itertext()) for e in shared.findall('s:si', N)]
    tree = ET.fromstring(archive.read('xl/worksheets/sheet' + str(sheet) + '.xml'))
    for row in tree.findall('s:sheetData/s:row', N):
        cells = {}
        for cell in row.findall('s:c', N):
            column = ''.join(c for c in cell.attrib['r'] if c.isalpha())
            value = cell.find('s:v', N)
            if value is None:
                continue
            text = value.text
            cells[column] = strings[int(text)] if cell.attrib.get('t') == 's' else text
        yield int(row.attrib['r']), cells


def number(value):
    try:
        result = float(value)
        return result if math.isfinite(result) and result >= 0 else None
    except (ValueError, TypeError):
        return None


def main():
    if len(sys.argv) > 1:
        raw = Path(sys.argv[1]).read_bytes()
    else:
        request = urllib.request.Request(URL, headers={'User-Agent': 'SaveHalf/3.0 (+https://savehalf.vercel.app/)'})
        with urllib.request.urlopen(request, timeout=40) as response:
            raw = response.read(5_000_001)
        if len(raw) > 5_000_000:
            raise ValueError('Workbook exceeds import limit')
    foods = []
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        for sheet, basis in [(2, '100g'), (3, '100ml')]:
            entries = list(rows(archive, sheet))
            header = dict(entries)[3]
            assert header['A'] == 'Public Food Key' and 'Energy with dietary fibre' in header['E']
            assert 'Protein' in header['H'] and 'Sodium' in header['BU']
            for row_number, row in entries:
                if row_number < 4 or not row.get('A', '').startswith('F'):
                    continue
                nutrients = {key: number(row.get(column)) for key, column in {
                    'kj': 'E', 'protein': 'H', 'fat': 'J', 'fibre': 'L',
                    'sugars': 'T', 'carbohydrate': 'AM', 'sodium': 'BU',
                }.items()}
                nutrients['kcal'] = round(nutrients['kj'] / 4.184, 1) if nutrients['kj'] is not None else None
                foods.append({'id': row['A'], 'name': row['D'], 'basis': basis, **nutrients})
    assert sum(f['basis'] == '100g' for f in foods) == 1588
    assert len({(f['id'], f['basis']) for f in foods}) == len(foods)
    meta = {
        'schemaVersion': 1, 'title': 'Australian Food Composition Database, Release 3 (December 2025)',
        'copyright': '© Food Standards Australia New Zealand', 'source': SOURCE, 'download': URL,
        'licence': LICENCE, 'limitation': LIMITATION,
        'countryNotice': 'Based on Australian data. Australian data may not be appropriate for use in other countries.',
        'changes': 'Selected energy, protein, fat, available carbohydrate, fibre, sugars and sodium; retained per-100g and published per-100mL bases. Calories calculated as kJ / 4.184. Missing or qualified values remain null. Converted to JSON.',
        'sha256': hashlib.sha256(raw).hexdigest(),
        'importedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
    target = ROOT / 'public/nutrition/afcd-release-3.json'
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps({'meta': meta, 'foods': foods}, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n')
    ids = {'F007682', 'F006458', 'F009222', 'F005177', 'F000448', 'F003729', 'F006538', 'F006225', 'F002276', 'F007325', 'F006159', 'F007879', 'F000262', 'F001905', 'F008952', 'F009193', 'F006277', 'F005192', 'F003320', 'F000162', 'F008749'}
    subset = ROOT / 'src/data/nutrition-reference.json'
    subset.write_text(json.dumps({'meta': meta, 'foods': [f for f in foods if f['id'] in ids]}, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n')
    print(f'Imported {len(foods)} profiles for 1,588 foods; {target.stat().st_size:,} bytes')


if __name__ == '__main__':
    main()
