"""Publish already-reviewed, dated PDF rows without renewing their observation times."""
import argparse
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from decimal import Decimal
from feed import window, ZONES

STORES={'Coles','Woolworths','Big W','Kmart','Target','Best & Less'}
HOST='https://savehalf.vercel.app'

def department(name):
    # Same broad supermarket departments as the browser; never a dietary claim.
    if re.search(r'dishwash|laundry|detergent|toilet|fabric conditioner|disinfectant|cleaner|sanitiser|\bbref\b|\bomo\b|razor|cleansing|cleanser|moisturiser|body (?:milk|lotion)|pimple|wax strips|revitalift|gentle wash|voltaren|metamucil|shampoo|toothpaste|makeup|suncare',name,re.I):return 'Home & Living'
    if re.search(r'printer|monitor|laptop|notebook|tablet|smartphone|galaxy|television|\btv\b|headphones|speaker',name,re.I) and not re.search(r'tv unit|tv cabinet|tv stand',name,re.I):return 'Electronics'
    if re.search(r'cabinet|bookcase|curtain|shelving|trolley|sofa|chair|table|stool|bed frame|frying pan|buffet|tv unit|tv cabinet|tv stand',name,re.I):return 'Home & Living'
    return 'Groceries'

def prepare(batch,root,now=None):
    now=now or datetime.now(timezone.utc)
    rows=[];seen=set()
    for p in batch['rows']:
        if p['store'] not in STORES or not p.get('validTo'):continue
        start,end=window({'valid_from_date':p['validFrom'],'valid_through_date':p['validTo']},p.get('region'))
        checked=datetime.fromisoformat(p['checkedAt'].replace('Z','+00:00'))
        if checked>now or datetime.fromisoformat(end)<=now:continue
        evidence=p.get('evidence','')
        if not re.fullmatch(r'/catalogue-evidence/\d{4}-\d{2}-\d{2}/page-\d+\.jpg',evidence) or not (root/'public'/evidence.lstrip('/')).is_file():raise ValueError('Evidence image missing')
        if p.get('region') not in ZONES:raise ValueError('Verified edition required for product-feed import')
        if not 3<=len(p['name'])<=200 or not 0<float(p['price'])<=5000:raise ValueError('Invalid reviewed price/title')
        if p['id'] in seen:raise ValueError('Duplicate reviewed identity')
        seen.add(p['id'])
        notice=p['notice']+' PDF page '+str(p['page'])+'. '+('Expected end from weekly cycle; not printed on this page. ' if p.get('endDateBasis')=='weekly-cycle' else 'Printed catalogue end date. ')
        rows.append(dict(title=p['name']+(' (per kg)' if p.get('unit')=='kg' else ''),unit_basis='100g' if p.get('unit')=='kg' else None,unit_price=float(Decimal(str(p['price']))/10) if p.get('unit')=='kg' else None,store_category=p['store'],category=department(p['name']),discount_price=p['price'],original_price=None,source_feed='catalogue',external_id='reviewed-catalogue:'+p['id'],published_at=start,promotion_ends_at=end,last_seen_at=p['checkedAt'],observed_region=p['region'],source_url=HOST+evidence,deal_url=HOST+evidence,image_url=HOST+evidence,offer_conditions=notice,is_active=True))
    return rows

def sql(rows):
    encoded=json.dumps(rows,ensure_ascii=False).replace("'","''")
    columns='title,store_category,category,discount_price,original_price,source_feed,external_id,published_at,promotion_ends_at,last_seen_at,observed_region,source_url,deal_url,image_url,offer_conditions,is_active,unit_basis,unit_price'
    types='title text,store_category text,category text,discount_price numeric,original_price numeric,source_feed text,external_id text,published_at timestamptz,promotion_ends_at timestamptz,last_seen_at timestamptz,observed_region text,source_url text,deal_url text,image_url text,offer_conditions text,is_active boolean,unit_basis text,unit_price numeric'
    updates=','.join(k+'=excluded.'+k for k in columns.split(',') if k not in ['store_category','external_id'])
    return "insert into public.deals ("+columns+") select "+columns+" from jsonb_to_recordset('"+encoded+"'::jsonb) as r("+types+") on conflict(store_category,external_id) do update set "+updates+";\n"

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--sql');parser.add_argument('--publish',action='store_true');args=parser.parse_args()
    root=Path(__file__).resolve().parents[2];rows=prepare(json.loads((root/'src/data/uploadedCatalogueItems.json').read_text()),root)
    if args.sql:Path(args.sql).write_text(sql(rows))
    if args.publish:
        import os,urllib.request
        url=os.environ['SUPABASE_URL'].rstrip('/')+'/rest/v1/deals?on_conflict=store_category,external_id'
        key=os.environ['SUPABASE_SERVICE_ROLE_KEY']
        request=urllib.request.Request(url,data=json.dumps(rows).encode(),headers={'apikey':key,'Authorization':'Bearer '+key,'Content-Type':'application/json','Prefer':'resolution=merge-duplicates,return=minimal'},method='POST')
        with urllib.request.urlopen(request,timeout=20) as response:assert response.status in (200,201,204)
    print(json.dumps({'prepared':len(rows),'stores':{s:sum(r['store_category']==s for r in rows) for s in sorted(STORES)}}))
