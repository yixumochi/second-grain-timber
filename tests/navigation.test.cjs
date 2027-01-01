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
  const picker={options:[],add(option){this.options.push(option.value)}};
  const groups={
    '.brief-panel':[1,2,3].map(i=>ids['brief'+i]),
    '.mp-page':[1,2,3].flatMap(i=>[ids['design'+i],ids['allocation'+i]]),
    '[data-hierarchy]':[1,2,3].map(i=>Object.assign(ids['hierarchy'+i],{dataset:{hierarchy:String(i)}}))
  };
  for(const selector of ['.brief-panel','.mp-page']){
    for(const item of groups[selector])item.matches=s=>s.split(/,\s*/).includes(selector);
  }
  const document={readyState:'complete',title:'',body:{dataset:{},classList:{toggle(){}}},
    getElementById:id=>ids[id]||null,
    querySelectorAll:s=>s==='[data-chapter]'?chapters:s==='.chapter-nav a'?links:groups[s]||[],
    querySelector:s=>s==='.mobile64 select'?picker:s==='[data-index-link]'?links.find(a=>a.hash==='#overview'):chapters.find(c=>s.includes('"'+c.id+'"'))};
  const location={hash:initial},window={scrollTo(){scrolls.push('top')},dispatchEvent(){}};
  vm.runInNewContext(source,{requestAnimationFrame:fn=>fn(),document,location,window,addEventListener(name,fn){listeners[name]=fn},CustomEvent:class{},Option:class{constructor(_,value){this.value=value}}});
  return {document,links,focus,scrolls,picker,go(hash){location.hash=hash;listeners.hashchange()},
    check(chapter,link=chapter){
      assert.equal(document.body.dataset.activeChapter,chapter);
      assert.deepEqual(chapters.filter(c=>!c.hidden).map(c=>c.id),[chapter]);
      assert.deepEqual(links.filter(a=>a.attrs['aria-current']==='page').map(a=>a.hash),link?['#'+link]:[]);
      if(link)assert.equal(picker.value,'#'+link);
    }};
}
test('clean URL opens just the cover',()=>setup().check('cover',null));
test('the opening leads into comparison and its cues fit both edits',()=>{
  const cover=html.split('id="cover"')[1].split('data-chapter="overview"')[0];
  assert.match(cover,/class="project-cover-entry" href="#comparison"/);
  const times=[...cover.matchAll(/data-cue="([\d.]+)"/g)].map(x=>Number(x[1]));
  assert.deepEqual(times,[0,14.5,21,24]);
  const stills=[...cover.matchAll(/data-still="([\d.]+)"/g)].map(x=>Number(x[1]));
  assert.deepEqual(stills,[0.46,3,6.98,9,12,14.33]);
  assert.ok(stills.every((v,i)=>v>(stills[i-1]||0)&&v<times[1]));
  for(const suffix of ['', '-portrait']){
    const file='assets/daylight/fir-space'+suffix;
    for(const type of ['webp','mp4'])assert.ok(fs.statSync(path.join(__dirname,'..','showcase',file+'.'+type)).size);
  }
  assert.equal(html.split('data-media-src="assets/daylight/fir-space.mp4"').length-1,2);
  assert.match(read('stock-maps.js'),/assets\/daylight\/fir-space/);
});
test('the VGGT film opens from the cover and input-order study and has a gallery player',()=>{
  const cover=html.split('id="cover"')[1].split('data-chapter="overview"')[0];
  const study=read('research57.js');
  for(const page of [cover,study]){
    assert.match(page,/data-watch="fir-fusion" aria-haspopup="dialog" aria-controls="film-screen"/);
  }
  assert.match(study,/href="#ms-fusion"/);
  const films=html.split('id="films"')[1].split('data-chapter="case1"')[0];
  assert.match(films,/id="fir-fusion-film"[^>]*data-media-src="assets\/daylight\/fir-fusion\.mp4"/);
  assert.match(films,/VGGT reconstruction<\/strong><span>0:18/);
  for(const type of ['webp','mp4']){
    const file='assets/daylight/fir-fusion.'+type;
    assert.ok(fs.statSync(path.join(__dirname,'..','showcase',file)).size);
  }
});
test('each case film strip opens with allocation',()=>{
  for(const i of [1,2,3]){
    const strip=html.split('id="films'+i+'"')[1].split('</section>')[0];
    const series=[...strip.matchAll(/data-media-src="assets\/\w+\/case\d-(\w+)\.mp4/g)].map(x=>x[1]);
    assert.deepEqual(series,['allocation','design','render']);
  }
});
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
test('desktop and mobile follow the same story from comparison to Daylight',()=>{
  const s=setup();
  const order=['#comparison','#overview','#material-stock','#depth-study','#available-stock','#briefs','#design','#allocation','#feedback','#cases','#films'];
  assert.deepEqual(s.links.map(a=>a.hash),order);
  assert.deepEqual(s.picker.options,order);
  for(const a of s.links){const k=a.hash.slice(1);s.go(a.hash);s.check(({films:'cases','depth-study':'material-stock'})[k]||k,k)}
});
test('agent, form and allocation keep the chosen case and respect explicit switches',()=>{
  const s=setup('#brief3');
  s.check('briefs');
  const visible=selector=>s.document.querySelectorAll(selector).filter(el=>!el.hidden).map(el=>el.id);
  assert.deepEqual(visible('.brief-panel'),['brief3']);
  s.go('#design');s.check('design');
  assert.deepEqual(visible('[data-hierarchy]'),['hierarchy3']);
  s.go('#allocation');s.check('allocation');
  assert.deepEqual(visible('.mp-page'),['design3','allocation3']);
  s.go('#hierarchy2');s.check('design');
  s.go('#ai-agent-briefs');s.check('briefs');
  assert.deepEqual(visible('.brief-panel'),['brief2']);
});
test('film deep links preserve the player chapter and inline gallery',()=>{
  for(const [key,ch] of [['film-design-agent','design'],['film-stock-allocation','allocation']])setup('#'+key).check(ch);
  setup('#daylight').check('cases');
  const gallery=html.split('id="films"')[1].split('data-chapter="case1"')[0];
  const headings=[...gallery.matchAll(/<h3><span>(\d+)<\/span> (.*?)<\/h3>/g)].map(x=>x[1]+' '+x[2]);
  assert.deepEqual(headings.slice(0,3),['01 Material allocation','02 Form generation','03 Daylight studies']);
  assert.equal(new Set([...gallery.matchAll(/data-media-src="([^"]+\.mp4[^"]*)"/g)].map(x=>x[1])).size,12);
  assert.match(html,/All 12 films/);
});
