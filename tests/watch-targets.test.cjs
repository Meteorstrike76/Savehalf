const test=require('node:test'),assert=require('node:assert/strict'),esbuild=require('esbuild');
const code=esbuild.buildSync({entryPoints:['src/lib/watchlist.ts'],bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text,moduleValue={exports:{}};new Function('module','exports','require',code)(moduleValue,moduleValue.exports,require);const {watchTargetError,targetMet}=moduleValue.exports;
test('watch targets reject impossible values and sub-cent precision without rejecting ordinary cents',()=>{
 for(const value of ['-1','0','5000.01','nope','Infinity','1.001'])assert(watchTargetError(value),value);
 for(const value of ['','0.01','2.99','19.99','5000'])assert.equal(watchTargetError(value),'',value);
});
test('out-of-range targets never produce a met-target badge',()=>{
 const watch={deal:{id:'rice',title:'Rice',store:'Kmart',source:'scraper',isActive:true,lastSeenAt:new Date().toISOString(),discountPrice:2.99},status:'fresh',target:'5001'};
 assert.equal(targetMet(watch),false);assert.equal(targetMet({...watch,target:'2.999'}),false);assert.equal(targetMet({...watch,target:'2.99'}),true);
});
