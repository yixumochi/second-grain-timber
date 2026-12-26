const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../showcase/navigation.js'),'utf8');
function setup(initial=''){
  const listeners={},events=[],scrolls=[],focus=[];
  const html=fs.readFileSync(path.join(__dirname,'../showcase/index.html'),'utf8');
  assert.match(html,/data-index-link/);
  const chapters=Array.from(html.matchAll(/data-chapter="([^"]+)"/g),([_,id])=>({
    id,dataset:{chapter:id},hidden:id!=='cover',views:{},
    querySelector(s){return this.views[s]||null},
    querySelectorAll(s){return s==='h1,h2'?[{closest(){return null},focus(){focus.push(id)}}]:[]},
    closest(s){return s==='[data-chapter]'?this:null}
  }));
  const ids=Object.fromEntries(chapters.map(c=>[c.id,c]));
  const indexLink={setAttribute(k,v){this[k]=v}};
  ids.main={focus(){focus.push('main')},matches(){return false},closest(){return null}};
  for(const [id,route] of [['materials','material-workflow'],['algorithm','design-workflow']]){
    const panel=ids[id];
    for(const key of ['diagram','evidence','object']){
      const view={hidden:false,contains(t){return t===this||t?.view===this},
        matches(s){return s==='[data-diagram-view]'&&key==='diagram'},
        closest(s){return s==='[data-chapter]'?panel:null}};
      panel.views[':scope > [data-'+key+'-view]']=view;
      if(key==='diagram')ids[route]=view;
      if(id==='materials'&&key==='evidence')ids['material-inspection']={
        view, matches(){return false},focus(){focus.push('inspection')},
        closest(s){return s==='[hidden]'&&view.hidden?view:view.closest(s)},
        scrollIntoView(){scrolls.push('inspection')}
      };
    }
  }
  const links=['overview','material-workflow','design','cases','allocation','feedback'].map(id=>({hash:'#'+id,attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}}));
  const document={readyState:'complete',title:'',body:{dataset:{}},getElementById(id){return ids[id]||null},querySelectorAll(s){return s==='[data-chapter]'?chapters:s==='.chapter-nav a'?links:[]},querySelector(s){return s==='[data-index-link]'?indexLink:chapters.find(c=>s.includes('"'+c.id+'"'))}};
  const location={hash:initial,replace(url){this.replaced=url}};
  const window={scrollTo(){scrolls.push('top')},dispatchEvent(e){events.push(e)}};
  vm.runInNewContext(source,{requestAnimationFrame(fn){fn()},document,location,window,addEventListener(name,fn){listeners[name]=fn},CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail}},Set,Object});
  return {document,location,chapters,links,focus,scrolls,events,go(hash){location.hash=hash;listeners.hashchange()}};
}
test('clean URL opens the cover, with one active chapter',()=>{
  const s=setup();assert.deepEqual(s.chapters.filter(c=>!c.hidden).map(c=>c.id),['cover']);assert.equal(s.document.body.dataset.activeChapter,'cover');
});
test('case deep link opens that case and highlights the case index',()=>{
  const s=setup('#case2');assert.equal(s.document.body.dataset.activeChapter,'case2');assert.equal(s.links[3].attrs['aria-current'],'page');assert.match(s.document.title,/Contour Bench/);
});
test('skip to main keeps the current method chapter',()=>{
  const s=setup('#algorithm');s.go('#main');assert.equal(s.document.body.dataset.activeChapter,'algorithm');assert.equal(s.focus.at(-1),'main');
});
test('chapter transitions focus their new heading, and back restores case index',()=>{
  const s=setup('#cases');s.go('#case3');assert.equal(s.focus.at(-1),'case3');s.go('#cases');assert.equal(s.focus.at(-1),'cases');assert.equal(s.chapters.filter(c=>!c.hidden).length,1);
});
test('a material figure deep link selects materials and scrolls to the figure',()=>{
  const s=setup('#case1');s.go('#material-inspection');assert.equal(s.document.body.dataset.activeChapter,'materials');assert.equal(s.scrolls.at(-1),'inspection');
});
test('historical chapter aliases and archived links remain usable',()=>{
  const s=setup('#comparison');assert.equal(s.document.body.dataset.activeChapter,'cases');s.go('#evidence');assert.equal(s.document.body.dataset.activeChapter,'materials');s.go('#nodes');assert.equal(s.location.replaced,'technical.html#nodes');
});
test('malformed and unknown fragments do not crash navigation',()=>{
  const s=setup('#%E0%A4%A');assert.equal(s.document.body.dataset.activeChapter,'cover');s.go('#overview');s.go('#unknown');assert.equal(s.document.body.dataset.activeChapter,'overview');
});

test('workflow and evidence links switch views within their own chapters',()=>{
  const s=setup('#material-workflow');
  assert.equal(s.document.body.dataset.chapterView,'diagram');
  assert.equal(s.links[1].attrs['aria-current'],'page');
  s.go('#material-inspection');
  assert.equal(s.document.body.dataset.chapterView,'evidence');
  s.go('#design-workflow');
  assert.equal(s.document.body.dataset.activeChapter,'algorithm');
  assert.equal(s.document.body.dataset.chapterView,'diagram');
  assert.equal(s.links[2].attrs['aria-current'],'page');
});

test('research chapters select one panel and highlight their own route',()=>{
  const s=setup('#overview');
  for(const id of ['design','allocation','feedback','cases','overview']){
    s.go('#'+id);
    assert.deepEqual(s.chapters.filter(c=>!c.hidden).map(c=>c.id),[id]);
    assert.deepEqual(s.links.filter(a=>a.attrs['aria-current']).map(a=>a.hash),['#'+id]);
  }
});
test('both films retain their fragments inside the relevant chapter',()=>{
  const html=fs.readFileSync(path.join(__dirname,'../showcase/index.html'),'utf8');
  for(const [chapter,id] of [['design','film-design-agent'],['allocation','film-stock-allocation']]){
    const block=html.split('data-chapter="'+chapter+'"')[1].split('data-chapter=')[0];
    assert.ok(block.includes('<section id="'+id+'"'));
    assert.match(block,/<source data-media-src="[^"]+\.mp4"/);
  }
});
