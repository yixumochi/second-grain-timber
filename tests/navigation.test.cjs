const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..','showcase',file),'utf8');
const source=read('navigation.js'),html=read('index.html');

// Keep the actual chapter, anchor and navigation names from the published document.
function setup(initial=''){
  const ids={},chapters=[],listeners={},scrolls=[],focus=[];
  const parts=html.split(/<div data-chapter="([^"]+)"/);
  for(let i=1;i<parts.length;i+=2){
    const id=parts[i],body=parts[i+1];
    const panel={id,dataset:{chapter:id},views:{},matches(){return false},
      querySelector(s){return this.views[s]||null},
      querySelectorAll(s){return s==='h1,h2'?[{closest(){return null},focus(){focus.push(id)}}]:[]},
      closest(s){return s==='[data-chapter]'?this:null}};
    chapters.push(panel);
    for(const [,name] of body.matchAll(/\bid="([^"]+)"/g)){
      ids[name]={id:name,matches(){return false},closest(s){return s==='[data-chapter]'?panel:null},
        focus(){focus.push(name)},scrollIntoView(){scrolls.push(name)}};
    }
    ids[id]=panel;
    for(const key of ['diagram','evidence','object']){
      const sel='data-'+key+'-view';
      if(!body.includes(sel))continue;
      const view={contains:t=>t===view||t?.view===view};
      panel.views[':scope > ['+sel+']']=view;
      if(key==='diagram')ids['material-workflow'].view=view;
      if(key==='evidence')ids['material-inspection'].view=view;
    }
  }
  ids.main={matches(){return false},closest(){return null},focus(){focus.push('main')}};
  const links=[...html.split('<nav class="chapter-nav"')[1].split('</nav>')[0].matchAll(/href="(#[^"]+)"/g)]
    .map(([,hash])=>({hash,attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}}));
  const document={readyState:'complete',title:'',body:{dataset:{},classList:{toggle(){}}},
    getElementById:id=>ids[id]||null,
    querySelectorAll:s=>s==='[data-chapter]'?chapters:s==='.chapter-nav a'?links:[],
    querySelector:s=>s==='[data-index-link]'?links.find(a=>a.hash==='#overview'):chapters.find(c=>s.includes('"'+c.id+'"'))};
  const location={hash:initial},window={scrollTo(){scrolls.push('top')},dispatchEvent(){}};
  vm.runInNewContext(source,{requestAnimationFrame:fn=>fn(),document,location,window,addEventListener(name,fn){listeners[name]=fn},CustomEvent:class{}});
  return {document,links,focus,scrolls,go(hash){location.hash=hash;listeners.hashchange()},
    check(chapter,link=chapter){
      assert.equal(document.body.dataset.activeChapter,chapter);
      assert.deepEqual(chapters.filter(c=>!c.hidden).map(c=>c.id),[chapter]);
      assert.deepEqual(links.filter(a=>a.attrs['aria-current']==='page').map(a=>a.hash),link?['#'+link]:[]);
    }};
}
test('clean URL opens just the cover',()=>setup().check('cover',null));
test('cases highlight applications and expose the case title',()=>{
  const s=setup('#case2');s.check('case2','cases');assert.match(s.document.title,/Contour Bench/);
});
test('skip to main keeps the current chapter',()=>{
  const s=setup('#algorithm');s.go('#main');s.check('design');assert.equal(s.focus.at(-1),'main');
});
test('chapter focus and return to the case index',()=>{
  const s=setup('#cases');s.go('#case3');assert.equal(s.focus.at(-1),'case3');s.go('#cases');s.check('cases');
});
test('a material figure deep link selects evidence and scrolls to the figure',()=>{
  const s=setup('#case1');s.go('#material-inspection');s.check('materials','material-stock');
  assert.equal(s.document.body.dataset.chapterView,'evidence');assert.equal(s.scrolls.at(-1),'material-inspection');
});
test('comparison, historical aliases and archive entry points',()=>{
  const s=setup('#comparison');s.check('comparison');s.go('#evidence');s.check('materials','material-stock');
  s.go('#nodes');s.check('feedback');s.go('#design-workflow');s.check('design');
});
test('malformed and unknown fragments keep a valid chapter',()=>{
  const s=setup('#missing');s.check('overview');s.go('#case2');s.go('#unknown');s.check('case2','cases');
  s.go('#%xy');s.check('cover',null);
});
test('material diagram and evidence switch in the same chapter',()=>{
  const s=setup('#material-workflow');assert.equal(s.document.body.dataset.chapterView,'diagram');
  s.go('#material-inspection');assert.equal(s.document.body.dataset.chapterView,'evidence');
});
test('every visible chapter link resolves to its actual panel',()=>{
  const s=setup();assert.equal(s.links.length,10);
  for(const a of s.links){const k=a.hash.slice(1);s.go(a.hash);s.check(({films:'cases','depth-study':'material-stock'})[k]||k,k)}
});
test('film deep links preserve the player chapter and inline gallery',()=>{
  for(const [key,ch] of [['film-design-agent','design'],['film-stock-allocation','allocation']])setup('#'+key).check(ch);
  setup('#daylight').check('cases','films');
  const gallery=html.split('id="films"')[1].split('data-chapter="case1"')[0];
  assert.equal(new Set([...gallery.matchAll(/data-media-src="([^"]+\.mp4[^"]*)"/g)].map(x=>x[1])).size,11);
});
