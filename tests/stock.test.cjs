const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../showcase');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const data=file=>JSON.parse(read('assets/'+file+'.json'));
const assets=file=>JSON.parse(read('assets/material-stock/'+file+'.js').split(/=(.*)/s)[1].trim().replace(/;$/,''));
const records=data('research57/records'),extra=data('research57/comparison60');
const stock=assets('stock'),audit=assets('roles');
const cases=[1,2,3].map(i=>data('built/case'+i));
const median=a=>{a.sort((x,y)=>x-y);return (a[26]+a[27])/2};
test('54 paired errors against listed dimensions, with single and fused depth',()=>{
  const pairs=records.pairs;
  assert.equal(new Set(pairs.map(r=>r.id)).size,54);
  assert.equal(pairs.filter(r=>r.grade==='A').length,48);
  assert.equal(pairs.filter(r=>r.grade==='B').length,6);
  for(const [d,k,target,n] of [['L',1,[7.44,5.53,3.34],42],['L',3,[3.42,3.81,3.56],24],
    ['T',1,[7.17,12.88,13.21]],['T',3,[6.53,14.85,14.01]]]){
    const err=pairs.map(r=>[r[d][k],extra.single[r.id][d][(k-1)/2],r[d][k+1]].map(x=>100*Math.abs(x/r[d][0]-1)));
    assert.deepEqual([0,1,2].map(i=>+median(err.map(v=>v[i])).toFixed(2)),target);
    if(n)assert.equal(err.filter(a=>a[2]<a[0]).length,n);
  }
});
test('source credits cover all boards, grades and unique segments',()=>{
  const sources=read('../sources.csv').trim().split(/\r?\n/).slice(1);
  assert.equal(stock.length,269);assert.equal(sources.length,269);
  for(const b of stock){
    assert.ok(sources.includes([b.id,'Earthwise Salvage',b.url].join(',')));
    assert.ok(fs.existsSync(path.join(root,'assets/material-stock/'+b.id+'-photo.jpg')));
  }
  assert.deepEqual(['A','B','C'].map(g=>stock.filter(b=>b.grade===g).length),[85,15,169]);
  const ids=stock.flatMap(b=>b.cuts.map(c=>c[0]));
  assert.equal(ids.length,749);assert.equal(new Set(ids).size,749);
  assert.deepEqual(new Set(ids),new Set(Object.keys(audit.segments)));
});
test('role unions match the system map and omit held products',()=>{
  const window={stockRoleAudit:audit};vm.runInNewContext(read('stock-roles.js'),{window});
  const roles=Object.keys(audit.segments).map(id=>window.stockRoles.expand({id}));
  assert.equal(roles.filter(r=>r.product).length,35);
  const nums=k=>['Primary','Secondary','Post','Rafter','Brace'].map(n=>roles.filter(r=>r[k].includes(n)).length);
  assert.deepEqual(nums('whole'),[229,229,43,0,440]);
  assert.deepEqual(nums('combined'),[232,256,45,25,456]);
  for(const r of roles)assert.deepEqual([...r.combined].sort(),[...new Set([...r.whole,...r.blank])].sort());
});
test('independent case ledgers, assignment and shared inventory',()=>{
  const sets=cases.map((c,i)=>{
    assert.equal(c.assigned,c.total);assert.equal(c.members.length,[243,716,126][i]);
    const ids=new Set(c.members.flatMap(m=>m.cuts.map(r=>r.id)));
    assert.equal(ids.size,[243,94,63][i]);
    for(const id of ids)assert.ok(!audit.segments[id].product);
    const traced=c.members.filter(m=>m.cuts.some(r=>r.id==='120452-V37-S01'));
    assert.deepEqual(new Set(traced.map(m=>m.id)),new Set(records.trace[i].map(r=>r.id)));
    return ids;
  });
  const [a,b,c]=sets;
  const common=(x,...rest)=>[...x].filter(id=>rest.every(s=>s.has(id))).length;
  assert.deepEqual([common(a,b),common(a,c),common(b,c),common(a,b,c)],[47,34,49,31]);
  assert.equal(new Set(sets.flatMap(s=>[...s])).size,301);
});
test('pavilion search stops at the first fit and leaves three combinations untested',()=>{
  const scan=extra.scan;
  assert.equal(scan.length,33);
  for(const [i,[bay,lo,belt,hi,fit]] of scan.entries()){
    assert.equal(bay,1467-3*Math.floor(i/4));assert.equal(lo+belt+hi,2300);
    assert.equal(fit,i===32);
  }
  assert.deepEqual(scan.at(-1),[1443,1040,85,1175,true]);
  assert.equal(records.primary.filter(r=>r.grade==='C').length,13);
});
test('published media, downloads and scripts resolve with exact case',()=>{
  for(const [,uri] of read('index.html').matchAll(/(?:src|href|poster)="([^"#?]+)(?:[?#][^"]*)?"/g)){
    if(/^(?:https?:|mailto:|\/)/.test(uri))continue;
    let dir=root;
    for(const piece of decodeURIComponent(uri).split('/')){
      if(piece!=='..'&&piece!=='.')assert.ok(fs.readdirSync(dir).includes(piece),uri);
      dir=path.join(dir,piece);
    }
  }
});
