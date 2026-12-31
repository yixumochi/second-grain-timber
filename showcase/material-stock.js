(() => {
  'use strict';
  const root = document.querySelector('#material-stock');
  const gallery = root.querySelector('#ms-gallery');
  const dialog = root.querySelector('dialog');
  const path = 'assets/material-stock/';
  const routes = { A: 'Multi-view 3D', B: 'Single-view 3D', C: '2D outline' };
  const descriptions = {
    A: '22 sections from the calibrated main view. Back depth inferred.',
    B: 'One view, 22 sections. Verify the inferred thickness.',
    C: '88% of listed thickness. Crack depth unknown.'
  };
  const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const mm = n => n.toLocaleString('en-US',{useGrouping:false,maximumFractionDigits:1});
  const dims = a => a.map(mm).join(' × ');
  const pct = n => n.toFixed(1)+'%';
  const plural = n => n === 1 ? '1 segment' : n+' segments';
  const net = r => r.cuts.reduce((v,[,l,w,t])=>v+l*w*t,0);
  // The evidence and inventory chapters read the same archived cuts.
  let stock;
  window.loadTimberStock=()=>stock??=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=path+'stock.js';
    script.onload=()=>resolve(window.secondGrainStock);
    script.onerror=reject;
    document.head.append(script);
  });
  let started=false;
  function activate(){
    if (document.body.dataset.activeChapter!=='material-stock') {
      if(dialog.open) dialog.close();
      return;
    }
    if (started) return;
    started=true;
    window.loadTimberStock().then(rows=>{
      catalogue(rows);
      const examples=document.createElement('script');
      examples.src=path+'process.js';
      examples.onload=()=>workedExamples(rows,window.stockExamples);
      examples.onerror=()=>{root.querySelector('#ms-example-body').textContent='Example data unavailable. The full catalogue is below.';};
      document.head.append(examples);
    },()=>{gallery.textContent='Stock data unavailable. Reload this page to retry.';});
  }
  // The two clouds contain every corrected point used for the corresponding cut search.
  function pointView(container,encoded,r){
    const canvas=container.querySelector('canvas');
    const ctx=canvas.getContext('2d'), slider=container.querySelector('[type=range]');
    const bytes=Uint8Array.from(atob(encoded),s=>s.charCodeAt(0));
    const view=new DataView(bytes.buffer);
    const pts=[];
    for(let j=0;j<bytes.length;j+=16){
      const x=view.getInt32(j,true)/100, y=view.getInt32(j+4,true)/100, z=view.getInt32(j+8,true)/100;
      const mark=bytes[j+15]>0;
      pts.push([z-r.dims[0]/2,x,y-r.dims[2]/2,mark?'#db3018':`rgb(${bytes[j+12]},${bytes[j+13]},${bytes[j+14]})`,mark]);
    }
    const scale=canvas.width*.88/r.dims[0], size=canvas.width/275;
    let pending=false;
    function render(){
      pending=false;
      const angle=Number(slider.value)*Math.PI/180, co=Math.cos(angle), si=Math.sin(angle);
      container.querySelector('output').textContent=slider.value+'°';
      ctx.resetTransform();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.translate(canvas.width/2,canvas.height/2);
      ctx.rotate(-.22);
      // Orthographic projection at equal scale on all axes. Draw flagged points last.
      for(const flagged of [false,true]){
        for(const [l,x,y,color,mark] of pts){
          if(mark!==flagged)continue;
          ctx.fillStyle=color;
          ctx.fillRect(l*scale,-(x*co+y*si)*scale,size,size);
        }
      }
      window.stockGuide.point(ctx,pts,r,co,si,scale);
    }
    slider.oninput=()=>{if(!pending){pending=true;requestAnimationFrame(render);}};
    canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
    canvas.onpointermove=e=>{
      if(!canvas.hasPointerCapture(e.pointerId))return;
      slider.value=String(Number(slider.value)+e.movementX);
      slider.oninput();
    };
    render();
  }
  // Historical single-piece review reasons from V26 / V27. Keep all current flags.
  const historical=new Map();
  const flagGroups=[
    ['Single-piece yields differed by over 15 percentage points across methods.',["111541","111546","111556","111557","111560","111561","111563","111697","118187","119909","119928","120001","120462","120494"]],
    ['Avoiding suspected cracks changed the single-piece yield by over 25 percentage points. The texture recheck retained this flag.',["111538","111545","111689","111695","111699","111700","111701","111982","112007","112009","112011","112313","115625","117094","117715","117776","117777","118131","118338","118483","119968","120063","120441","120443","120453","120680","120688","120690"]],
    ['Crack avoidance changed the single-piece yield by over 25 percentage points. The later texture check cleared that trigger.',["114201","117097","118127"]],
    ['Method estimates were close to the 15 percentage point review limit.',["111565"]],
    ['The first cut contained flagged points. The revised cut cleared those points. Internal depth remains unknown.',["120463","120464","120473","120476"]]
  ];
  for(const [label,ids] of flagGroups)for(const id of ids)historical.set(id,label);
  function reviewText(r){
    if(historical.has(r.id))return 'Earlier single-piece check. '+historical.get(r.id)+' Verify the final layout separately.';
    return r.notes.join(' ').replace('Outline variations cross the 90% coverage threshold.',r.id==='115601'?
      '3D main-face coverage passed at 100%. A separate outline check ranged from 89.64% to 93.97% across the 90% threshold.':
      'The 2D outline check crossed the 90% coverage threshold as boundaries varied.');
  }
  function breakdown(rows){
    return `<div class="ms-breakdown">${Object.entries(routes).map(([grade,title])=>{
      const subset=rows.filter(r=>r.grade===grade);
      const volume=subset.reduce((sum,r)=>sum+net(r),0);
      const share=volume/rows.reduce((sum,r)=>sum+net(r),0);
      return `<article><h3>${grade} &nbsp; / &nbsp; ${title}</h3><div class="ms-share"><i style="width:${share*100}%"></i></div>
      <p>${subset.length} timbers · ${subset.reduce((n,r)=>n+r.cuts.length,0)} segments<br>${(volume/1e9).toFixed(3)} m³ · ${pct(100*share)} of total volume</p></article>`;
    }).join('')}</div>`;
  }
  // Distances in mm from the reference plane to the archived V37 front limits.
  const fronts={'111530':[9.361446,1.168107,5.276491],'111269':[2.782246,10.756447]};
  function thickness(r){
    const t=r.dims[2], flat=r.grade==='C';
    const explanation={
      '111530':'The three cuts span different surface heights. Each green bar shows the thickness that fits between the estimated limits.',
      '111269':'Cut 2 starts 10.76 mm below the reference plane. Its deepest limiting point has no defect flag. Bow and depth error can both affect this estimate.',
      '120237':'The visible face gives length and width only. A 12% thickness allowance leaves 41.91 mm from the listed 47.625 mm.',
      '114899':'Each piece assumes 88% of 76.2 mm. Taper on the hidden side could reduce usable thickness. The seller may have listed only the usable portion.'
    };
    return `<div class="ms-depth ms-pair"><article>
      <h3>Estimated thickness &nbsp; / &nbsp; ${mm(t)} mm listed</h3>
      ${r.cuts.map((c,i)=>{
        const offset=flat ? .06:fronts[r.id][i]/t;
        return `<div class="ms-depth-row"><span>Cut ${i+1}</span><span class="ms-track"><i style="left:${offset*100}%;width:${c[3]/t*100}%"></i></span><b>${mm(c[3])} mm</b></div>`;
      }).join('')}
      <div class="ms-depth-key">Green · retained thickness &nbsp; / &nbsp; Grey · allowance or surface loss</div>
    </article><article><h3>${flat?'Assumed thickness':'Visible surface, inferred back'}</h3>
      <p>${explanation[r.id]}</p>
      <details><summary>Thickness calculation</summary>
      <p>${flat?'The model sets aside 6% on each face. No depth was measured.':'Reserve 1/24 of the length at each end and check 22 sections. Set the front limit from the 90th percentile of surface depth plus 1% of listed thickness, with an extra 4% in marked sections. Clear the deepest visible point in the cut by at least 1%.'}</p>
      ${flat?'':'<p>For the back, add 95% of listed thickness to each section’s median depth and cap the back at the listed thickness below the reference plane. The tightest limits across the cut set its usable thickness. The reverse face remains unverified.</p>'}
      <p>No universal minimum thickness was imposed. 53 of the 749 segments are under 15 mm, including 13 under 10 mm. Check the intended use.</p>
      </details></article></div>`;
  }
  const manualTrace=new Set(['111479','111493','114899']);
  const checks={
    '99397':'View 01 shows a slab against boards. In the earlier single-piece test, the outline alone yielded 72.47%, falling to 13.45% with crack candidates. Check dense texture guards and the wall boundary. Background leakage is unconfirmed.',
    '118402':'The outline alone limited the earlier single-piece estimate to 20.79%. With crack candidates it fell to 16.47%. Inspect long lines along the glued strips and gaps in the edge mask.',
    '118407':'The earlier single-piece estimate stayed at 20.83% with or without crack candidates. Check the panel edge and glue lines before treating red marks as cracks.',
    '112414':'The 88.9 mm board was photographed diagonally on supports. Gaps in the outline limit continuous lengths. The earlier single-piece estimate fell from 15.15% to 13.54% with crack candidates. Low yield alone did not trigger a review flag.',
    '116009':'View 03 shows the full top board with other boards beside and beneath it. Check separation at the edges. The photo includes more than one board.'
  };
  function legend(r,cut){
    const item=(key,text)=>`<span class="ms-chip ms-${key}">${text}</span>`;
    return `<span class="ms-key">${item('red','Suspected crack')}${item('orange','Other protected area')}${manualTrace.has(r.id)?item('violet','Manual extension'):''}${cut?item('green','Retained piece'):''}</span>`;
  }
  // The legacy V37 render used purple for automatic guards. Render the archived
  // class grid at its original display aspect. V36 live-edge views keep their manual traces.
  function mapLayer(r){
    if(r.grade!=='C'||r.special)return '';
    return `<svg class="ms-layer" aria-hidden="true" viewBox="0 0 1152 242"><image href="${path}labels/${r.id}.png" width="1152" height="242" preserveAspectRatio="none"/></svg>`;
  }
  // Archived V39 scenario. A size match is independent of the display guide.
  function designFit(r,compact=false){
    const archive=window.stockDesignFit;
    if(!archive)return '';
    const selected=r.cuts.map(([id])=>archive.matches[id]);
    const n=selected.filter(Boolean).length;
    const result=`Design fit · ${n}/${selected.length}`;
    if(compact)return `<a class="ms-match" href="#ms-fit">${result} ↓</a>`;
    return `<details class="ms-match-list"><summary>${result}</summary>
      <p>Part sizes in mm · 3 mm allowance per dimension</p>
      <ul>${r.cuts.map(([,l,w,t],i)=>{
        const entry=selected[i];
        const reason=[l<303?'length':'',w<43?'width':'',t<15?'thickness':''].filter(Boolean).join(' and ');
        if(!entry)return `<li>Cut ${i+1} · No match · Insufficient ${reason} for the smallest strip</li>`;
        const [code,count]=entry;
        return `<li>Cut ${i+1} · ${count} ${count===1?'part':'parts'} at ${dims(archive.sizes[code])} · ${code}</li>`;
      }).join('')}</ul></details>`;
  }
  function workedExamples(rows,examples){
    const section=root.querySelector('#ms-examples'), host=section.querySelector('#ms-example-body');
    const reasons={
      '111530':['Maple','All three photos inform this local cloud. Main-face coverage reached 100%. The initial yield spread was 15.8 pp (limit 25 pp).','Two crosscuts separate three lengths with different usable thicknesses.'],
      '111269':['Spalted maple','A exceeded the 25 pp spread limit at 25.29 pp. B passed at 13.54 pp using one photo at 518, 644 and 784 px plus mirror views.','A third piece adds 1.45 percentage points, below the 2-point minimum. Keep two.'],
      '120237':['Yellow cedar','A failed the view agreement check. B missed the listed length by more than 5%. The rectified outline covers 99.5%, with a 90 px far end.','C01 falls inside the usual end trim. One piece gives the highest yield.'],
      '114899':['Live-edge elm','This slab missed the standard 90% coverage check. The live-edge study used the overlap of five outlines, expanded the protected areas and inset the edge by 3 mm.','Crosscut beside piece 1. Rip the remaining section along the grain so pieces 2 and 3 clear the suspected split. Verify crack depth and the manually traced extension.']
    };
    const reading={
      '111530':['3 views · 6 input orders','Two crosscuts'],
      '111269':['One full-length view','8.3 mm left in cut 2'],
      '120237':['Depth unverified','C01 falls within the end trim'],
      '114899':['Overlap of 5 outlines','Rip cuts skirt the split']
    };
    const fusion=root.querySelector('#ms-fusion'), trim=root.querySelector('#ms-trim');
    function display(id){
      fusion.hidden=id!=='111530';
      trim.hidden=id!=='120237';
      const r=rows.find(v=>v.id===id), sample=examples[id], slab=id==='114899';
      const [name,reason,decision]=reasons[id];
      const [evidence,cut]=reading[id];
      section.querySelectorAll('[data-sample]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sample===id)));
      const photo=(which,alt)=>{
        const height=['cut','raw'].includes(which)?(slab?384:id==='120237'?242:373):864;
        const img=`<img width="1152" height="${height}" src="${path}${id}-${which}.jpg" alt="${alt}">`;
        return img+(['raw','cut'].includes(which)?mapLayer(r):'');
      };
      const cloud=sample.data?`<canvas width="1080" height="450" aria-label="Rotatable ${name} point cloud. Flagged observations appear in red."></canvas>
        <label class="ms-angle">Rotate <input aria-label="Rotate point cloud" type="range" min="-180" max="180" step="1" value="30"><output>30°</output></label>`:photo('raw',name+' rectified mask and protected areas');
      host.innerHTML=`<div class="ms-trace">
        <article><h3>01 &nbsp; / &nbsp; ${name}</h3><div class="ms-frame">${photo(slab?'face':'photo',name+' photograph')}</div>
          <p>${r.shape} · ${id}<br>Listed · ${dims(r.dims)} mm</p>
          ${slab?'<p>Verify the listed dimensions.</p>':''}</article>
        <article><h3>02 &nbsp; / &nbsp; ${r.grade} · ${routes[r.grade]}</h3><div class="ms-frame">${cloud}</div>
          <p>${evidence}</p>
          ${id==='111530'?'<a class="ms-jump-link" href="#ms-fusion">VGGT replay ↓</a>':''}
          ${sample.data?'<p class="sg-small">Red includes uncertain marks.</p>':legend(r,false)}</article>
        <article><h3>03 &nbsp; / &nbsp; ${plural(r.cuts.length)} · ${r.rate.toFixed(1)}% yield</h3><div class="ms-frame">${photo('cut',name+' numbered cut plan')}</div>
          <p>${cut}</p>
          ${id==='120237'?'<a class="ms-jump-link" href="#ms-trim">C01 detail ↓</a>':''}
          <div class="ms-cut-links"><button class="ms-more">Dimensions ↗</button>${designFit(r,true)}</div>
        </article></div>
        <div class="ms-guide"></div>
        <details class="ms-calculation"><summary>Grade ${r.grade} · Yield &amp; thickness</summary>
          <div class="ms-pair"><article><h3>Evidence check</h3><p>${reason}</p>
          ${sample.data?`<p>${(sample.data.replace(/=+$/,'').length*3/4/16|0).toLocaleString('en-US')} points on the cutting surface.</p>`:''}</article>
          <article><h3>Yield by number of pieces</h3><p>${decision}</p>
          <div class="ms-scores">${sample.scores.map((score,i)=>`<span class="${r.cuts.length===i+1?'chosen':''}">${i+1} pc &nbsp; ${score.toFixed(2)}%</span>`).join('')}</div>
          </article></div>
          ${thickness(r)}
        </details>
        ${slab?`<details><summary>Cuts on the original photo</summary>${photo('layout','Three segments reprojected onto the elm photo')}</details>`:''}`;
      window.stockGuide.mount(host.querySelector(".ms-guide"),r,mapLayer(r),true);
      if(sample.data)pointView(host,sample.data,r);
      host.querySelector('.ms-more').onclick=()=>inspect(r);
    }
    fusion.querySelector('[data-c02]').onclick=()=>{
      const guide=host.querySelector('.ms-guide');
      if(guide.classList.contains('ms-no-labels'))guide.querySelector('button').click();
      guide.scrollIntoView({block:'center',behavior:'instant'});
      guide.querySelector('select').focus({preventScroll:true});
    };
    function select(id){
      display(id);
      if(['#ms-fusion','#ms-trim'].includes(location.hash))history.replaceState(null,'','#ms-examples');
    }
    section.querySelectorAll('[data-sample]').forEach(b=>b.onclick=()=>select(b.dataset.sample));
    root.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{
      select(b.dataset.route);
      section.scrollIntoView({block:'start',behavior:'instant'});
      section.querySelector('[aria-pressed=true][data-sample]').focus({preventScroll:true});
    });
    root.querySelectorAll('[data-inspect]').forEach(b=>b.onclick=()=>inspect(rows.find(r=>r.id===b.dataset.inspect)));
    const jump=()=>{
      if(root.hidden)return;
      const target={'#ms-fusion':fusion,'#ms-trim':trim}[location.hash];
      if(!target){
        if(['#ms-fit','#ms-gallery','#ms-examples'].includes(location.hash)){
          const sectionTarget=root.querySelector(location.hash);
          requestAnimationFrame(()=>sectionTarget.scrollIntoView({block:'start',behavior:'instant'}));
        }
        return;
      }
      if(target.hidden)display(target===trim?'120237':'111530');
      target.open=true;
      requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
    };
    display(location.hash==='#ms-trim'?'120237':'111530');
    addEventListener('hashchange',jump);
    // A reload can restore the old scroll offset after the example changes
    // height (e.g. from an expanded end-trim study back to maple).
    const initialHash=location.hash;
    if(initialHash.startsWith('#ms-')&&document.readyState!=='complete'){
      addEventListener('pageshow',()=>requestAnimationFrame(()=>{
        if(location.hash===initialHash)jump();
      }),{once:true});
    }
    for(const study of [fusion,trim]){
      study.ontoggle=()=>{
        if(!study.open&&location.hash==='#'+study.id)history.replaceState(null,'','#ms-examples');
      };
    }
    jump();
  }
  function catalogue(rows){
    gallery.innerHTML=`
      <div class="ms-bar"><h2>Stock index</h2><span>3.154 m³ estimated</span></div>
      <details class="ms-stock-volume"><summary>Volume by grade</summary>${breakdown(rows)}</details>
      <p class="ms-caption">Seller thumbnails may differ from analysis views. Review flags include earlier checks.</p>
      <div class="ms-controls">
        <div role="group" aria-label="Section shape" data-filter="shape"></div>
        <div role="group" aria-label="Evidence grade" data-filter="grade"></div>
        <label><input type="search" placeholder="ID or species" aria-label="Search ID or species"></label>
        <select aria-label="Sort timbers"><option value="">Featured first</option><option value="high">Yield ↓</option><option value="low">Yield ↑</option><option value="long">Length ↓</option><option value="id">ID ↑</option></select>
        <label><input type="checkbox"> Review only</label>
      </div>
      <div class="ms-totals"><span aria-live="polite"></span><button data-reset>Reset filters</button></div>
      <div class="ms-grid"></div>
      <div class="ms-pages"></div>`;
    const q=s=>gallery.querySelector(s);
    const search=q('[type=search]'), review=q('[type=checkbox]'), sort=q('select');
    const state={shape:'',grade:''};
    let page=0;
    const count=12;
    const by={high:(a,b)=>b.rate-a.rate,low:(a,b)=>a.rate-b.rate,long:(a,b)=>b.dims[0]-a.dims[0],id:(a,b)=>a.id-b.id};
    for(const [key,values] of Object.entries({shape:['','Regular','Irregular'],grade:['','A','B','C']})){
      q('[data-filter="'+key+'"]').innerHTML=values.map(v=>`<button data-value="${v}" title="${routes[v]||v||'All'}">${v||(key==='shape'?'All shapes':'All grades')} <small></small></button>`).join('');
    }
    function draw(){
      const term=search.value.trim().toLowerCase().replace(/^#/,'');
      const base=rows.filter(r=>(!review.checked||r.notes.length)&& (r.id+' '+r.title).toLowerCase().includes(term));
      const match=(r,key)=>!state[key]||state[key]===r[key];
      for(const btn of gallery.querySelectorAll('[data-value]')){
        const key=btn.parentElement.dataset.filter, value=btn.dataset.value;
        const n=base.filter(r=>match(r,key==='grade'?'shape':'grade')&&(!value||r[key]===value)).length;
        btn.setAttribute('aria-pressed',String(state[key]===value));
        btn.querySelector('small').textContent=value?n:'';
      }
      const list=base.filter(r=>match(r,'shape')&&match(r,'grade'));
      if(sort.value)list.sort(by[sort.value]);
      const seg=list.reduce((n,r)=>n+r.cuts.length,0);
      const vol=list.reduce((n,r)=>n+net(r),0)/1e9;
      const flagged=list.filter(r=>r.notes.length).length;
      q('.ms-totals span').textContent= list.length ? `${list.length} ${list.length===1?'timber':'timbers'}  /  ${plural(seg)}  /  ${vol.toFixed(3)} m³ estimated  /  ${flagged} flagged for review` : 'No matching timbers. Try another shape or grade.';
      q('.ms-grid').innerHTML=list.slice(page*count,(page+1)*count).map(r=>`
        <button class="ms-item" data-id="${r.id}" aria-haspopup="dialog">
          <img src="${path}${r.id}-photo.jpg" alt="" loading="lazy">
          <span class="ms-id">${r.id} ↗ <b>${r.grade} · ${pct(r.rate)}</b></span>
          <span>${dims(r.dims)} mm</span>
          <span>${r.shape} · ${plural(r.cuts.length)}${r.notes.length?' · Review':''}</span>
        </button>`).join('');
      const pages=Math.ceil(list.length/count);
      q('.ms-pages').innerHTML=pages>1?`<button data-turn="-1" ${page?'':'disabled'}>← Previous</button><span>${page+1} / ${pages}</span><button data-turn="1" ${page+1<pages?'':'disabled'}>Next →</button>`:'';
    }
    function refresh(){page=0;draw();}
    gallery.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-id'))return inspect(rows.find(r=>r.id===b.dataset.id));
      if(b.hasAttribute('data-turn')){
        page+=Number(b.dataset.turn);draw();
        gallery.scrollIntoView({block:'start'});
        q('.ms-item')?.focus({preventScroll:true});return;
      }
      if(b.hasAttribute('data-reset')){
        state.grade=state.shape=search.value=sort.value='';review.checked=false;
      }else if(b.hasAttribute('data-value'))state[b.parentElement.dataset.filter]=b.dataset.value;
      refresh();
    });
    search.addEventListener('input',refresh);
    review.addEventListener('change',refresh);
    sort.addEventListener('change',refresh);
    draw();
  }
  function inspect(r){
    const is2D=r.grade==='C';
    const views={photo:'Listing photo',...(checks[r.id]?{analysis:'Analysis view'}:{}),raw:is2D?'Outline':'Point cloud',cut:'Cut plan'};
    const captions={photo:'Seller photo · Analysis view may differ.',
      analysis:'Full-length analysis photo · View '+(r.id==='99397'?'01':'03'),
      raw:is2D?'Rectified face · Depth unknown.':'Top and side views · Protected points in red.',
      cut:'Cut numbers match the table.'};
    dialog.innerHTML=`
      <div class="ms-modalbar"><h2 id="ms-detail-title">${r.id} &nbsp; / &nbsp; ${r.shape}</h2><button data-close autofocus>Close ×</button></div>
      <p>${escape(r.title)}</p>
      <div class="ms-switch">${Object.entries(views).map(([k,v])=>`<button data-view="${k}">${v}</button>`).join('')}</div>
      <figure><div class="ms-map"><img alt="">${mapLayer(r)}</div><div class="ms-guide"></div><figcaption aria-live="polite"></figcaption></figure>
      ${designFit(r)}
      <div class="ms-detail">
        <article><h3>${r.grade} &nbsp; / &nbsp; ${routes[r.grade]}</h3>
          <p>${descriptions[r.grade]} ${r.special?'Five outlines, 3 mm inset.':r.shape==='Irregular'?'Listed size may be an outer limit.':''}</p>
          ${r.notes.length?`<p><strong>Review</strong> &nbsp; ${escape(reviewText(r))}</p>`:''}
          ${checks[r.id]?`<p><strong>View check</strong> &nbsp; ${checks[r.id]}</p>`:''}
          <a href="${escape(r.url)}" target="_blank" rel="noopener noreferrer">Seller listing ↗</a>
        </article>
        <article><h3>${pct(r.rate)} yield &nbsp; / &nbsp; ${(net(r)/1e9).toFixed(5)} m³</h3>
        <table><thead><tr><th>mm</th><th>Length</th><th>Width</th><th>Thickness</th></tr></thead>
        <tbody><tr><th>Listed</th>${r.dims.map(n=>`<td>${mm(n)}</td>`).join('')}</tr>
        ${r.cuts.map(([id,...a],i)=>`<tr><th title="${id}">Cut ${i+1}</th>${a.map(n=>`<td>${mm(n)}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="ms-caption">Estimates · No thickness minimum.${r.cuts.some(c=>c[3]<15)?" Includes pieces under 15 mm.":""}</p></article>
      </div>`;
    const guide=dialog.querySelector('.ms-guide'),map=dialog.querySelector('.ms-map');
    window.stockGuide.mount(guide,r,mapLayer(r));
    const show=key=>{
      guide.hidden=key!=='cut';
      map.hidden=key==='cut';
      const img=map.querySelector('img');
      const drawing=key==='cut'||key==='raw';
      dialog.querySelector('.ms-map').classList.toggle('is-drawing',drawing);
      img.src=key==='analysis'?path+'labels/'+r.id+'-view.jpg':path+r.id+'-'+key+'.jpg';
      img.alt=r.id+' · '+views[key];
      dialog.querySelector('figcaption').innerHTML=(drawing&&is2D?legend(r,key==='cut'):'')+'<span>'+captions[key]+'</span>';
      dialog.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===key)));
    };
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>show(b.dataset.view));
    show('cut');dialog.showModal();dialog.scrollTop=0;
  }
  addEventListener('research:chapter',activate);
  activate();
})();
