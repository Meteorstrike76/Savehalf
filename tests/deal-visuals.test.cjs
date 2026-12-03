const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {JSDOM}=require('jsdom'),React=require('react'),{createRoot}=require('react-dom/client');
const code=require('esbuild').buildSync({entryPoints:['src/components/CatalogueProductCard.tsx','src/components/ProductImage.tsx'],outdir:'out',tsconfig:'tsconfig.app.json',bundle:true,write:false,platform:'node',format:'cjs',external:['react','react/*']}).outputFiles;
const batch=require('../src/data/uploadedCatalogueItems.json').rows;
function exported(name){
 const m={exports:{}};
 vm.runInThisContext('(function(module,exports,require){'+code.find(f=>f.path.endsWith('/'+name+'.js')).text+'\n})')(m,m.exports,require);
 return m.exports.default;
}

test('card visuals distinguish real photos, catalogue crops and category illustrations',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'https://savehalf.test',pretendToBeVisual:true});
 const saved={window:global.window,document:global.document,IS_REACT_ACT_ENVIRONMENT:global.IS_REACT_ACT_ENVIRONMENT};
 global.window=dom.window;global.document=dom.window.document;global.IS_REACT_ACT_ENVIRONMENT=true;
 const root=createRoot(document.getElementById('root'));
 const Card=exported('CatalogueProductCard'),Image=exported('ProductImage');
 const crop=batch.find(p=>p.id.startsWith('pdf-20261202-')&&p.box.join(',')!=='0,0,1,1');
 const illustrative={...batch.find(p=>p.name==='Coles Pavlova 1pk'),box:[0,0,1,1]};
 const find=q=>document.querySelector(q);
 const render=async(type,props)=>React.act(()=>root.render(React.createElement(type,props)));
 const emit=async(el,type)=>React.act(()=>el.dispatchEvent(new dom.window.Event(type)));
 try{
  await render(Card,{item:illustrative});
  assert.equal(find('.product-photo-label').textContent,'Product illustration');
  assert.equal(find('[data-visual-label]').getAttribute('data-visual-label'),'Snacks and sweets');
  assert.equal(find('.catalogue-media').getAttribute('href'),illustrative.evidence);
  await render(Card,{item:crop});
  assert.equal(find('svg image').getAttribute('href'),crop.evidence);
  await emit(find('svg image'),'error');
  assert.equal(find('svg image'),null);
  assert.equal(find('.product-photo-label').textContent,'Catalogue image unavailable');
  assert(find('.product-drawing'));
  assert.equal(find('.catalogue-media').getAttribute('href'),crop.evidence);
  await render(Image,{title:'Product fixture',category:'Electronics',imageUrl:'https://example.test/photo.jpg'});
  await emit(find('img'),'load');
  assert.equal(find('.product-photo-fallback'),null);
  await emit(find('img'),'error');
  assert.equal(find('img'),null);
  assert.equal(find('[data-visual-label]').getAttribute('data-visual-label'),'Electronics');
  await render(Image,{title:'Product fixture',store:'Supercheap Auto',imageUrl:crop.evidence});
  assert.equal(find('img'),null,'must not use an unmatched whole catalogue page as a product image');
  assert.equal(find('[data-visual-label]').getAttribute('data-visual-label'),'Automotive');
 }finally{
  await React.act(()=>root.unmount());dom.window.close();Object.assign(global,saved);
 }
});
