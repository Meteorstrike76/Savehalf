import copy,json,sys,tempfile,unittest
from datetime import datetime,timezone
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parents[1]))
from reviewed_products import prepare,sql

class ReviewedProductsTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);p=self.root/'public/catalogue-evidence/2026-11-27/page-1.jpg';p.parent.mkdir(parents=True);p.write_bytes(b'fixture')
  self.row=dict(id='pdf-fixture',store='Coles',region='TAS',name='Coffee 250g',price=4.50,page=1,validFrom='2026-11-25',validTo='2026-12-01',checkedAt='2026-11-27T20:47:26+00:00',evidence='/catalogue-evidence/2026-11-27/page-1.jpg',notice='Catalogue price')
  self.now=datetime(2026,11,30,tzinfo=timezone.utc)
 def tearDown(self):self.tmp.cleanup()
 def test_dates_are_exclusive_at_local_midnight_and_review_is_not_renewed(self):
  result=prepare({'rows':[self.row]},self.root,self.now)[0]
  self.assertEqual(result['promotion_ends_at'],'2026-12-01T13:00:00+00:00');self.assertEqual(result['last_seen_at'],self.row['checkedAt']);self.assertIsNone(result['original_price'])
  nt=copy.deepcopy(self.row);nt['region']='NT';nt['endDateBasis']='weekly-cycle'
  result=prepare({'rows':[nt]},self.root,self.now)[0];self.assertEqual(result['promotion_ends_at'],'2026-12-01T14:30:00+00:00');self.assertIn('not printed',result['offer_conditions'])
 def test_expired_unknown_end_aldi_and_future_check_are_excluded(self):
  for updates in [{'validTo':'2026-11-29'},{'validTo':None},{'store':'Aldi'},{'checkedAt':'2026-12-01T00:00:00Z'}]:
   row={**self.row,**updates};self.assertEqual(prepare({'rows':[row]},self.root,self.now),[])
 def test_future_catalogue_is_imported_with_its_future_start(self):
  row={**self.row,'validFrom':'2026-12-02','validTo':'2026-12-08'}
  result=prepare({'rows':[row]},self.root,self.now)[0];self.assertGreater(datetime.fromisoformat(result['published_at']),self.now)
 def test_missing_evidence_and_duplicate_ids_fail_closed(self):
  with self.assertRaises(ValueError):prepare({'rows':[self.row,self.row]},self.root,self.now)
  with self.assertRaises(ValueError):prepare({'rows':[{**self.row,'evidence':'/missing.jpg'}]},self.root,self.now)
 def test_sql_escapes_apostrophes_without_claiming_savings(self):
  row={**self.row,'name':"Shopper's coffee"};out=sql(prepare({'rows':[row]},self.root,self.now));self.assertIn("Shopper''s",out);self.assertIn('on conflict(store_category,external_id)',out)

 def test_weighted_prices_keep_the_per_kg_basis(self):
  row={**self.row,'name':'Whole chicken','unit':'kg','price':4.5};result=prepare({'rows':[row]},self.root,self.now)[0]
  self.assertEqual(result['title'],'Whole chicken (per kg)');self.assertNotIn('unit_basis',result);self.assertNotIn('unit_price',result);self.assertNotIn('unit_basis',sql([result]))
