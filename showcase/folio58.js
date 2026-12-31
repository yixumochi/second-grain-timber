/* One row per decision. Each column uses an independent V56 allocation. */
(() => {
  const plate=document.getElementById('parallel58');
  const folder='assets/research57/';
  const names=['Timber Shelter','Contour Bench','Open Pavilion'];
  const projectLinks=['patchwork','bench-spacing','pavilion-evidence'];
  const blue='#002bea', grey='#9da3b7';
  const arrow='<path d="M144 34h31m-6 -5 6 5-6 5" stroke="#002bea" fill="none" stroke-width="1.4"/>';
  const diagram=(label,body)=>`<svg viewBox="0 0 320 68" role="img" aria-label="${label}">${body}</svg>`;
  function deck(plans){
    return diagram('Deck at 2,440 mm. Eight rows change to seven.',plans.map((rows,i)=>{
      let y=2;
      const scale=64/rows.reduce((a,[w])=>a+w,0);
      return rows.map(([width,boards])=>{
        const h=width*scale;
        const row=boards.map(([l,r])=>`<rect x="${i*183+l*.056}" y="${y}" width="${(r-l)*.056}" height="${h}" fill="${i?blue:grey}" stroke="#f6f1e8" stroke-width="1"/>`).join('');
        y+=h;
        return row;
      }).join('');
    }).join('')+arrow);
  }
  function ribs(points){
    return diagram('Plan of the same 80 profiles at 76.2 and 64 mm pitch',[38.1,32].map((t,i)=>{
      const lines=points.map(([u,v],j)=>{
        const x=(j*2+.5)*t*.052;
        return `<path d="M${x} ${u*.043+2}V${v*.043+2}"/>`;
      }).join('');
      const crest=points.map(([,,v],j)=>[(j*2+.5)*t*.052,v*.043+2].join(',')).join(' ');
      return `<g stroke="${i?blue:grey}" fill="none">${lines}<polyline stroke-width="1.9" points="${crest}"/></g>`;
    }).join(''));
  }
  function pavilion(){
    return diagram('Two equal bays change from 1,500 to 1,443 mm',[1500,1443].map((bay,i)=>{
      const w=bay*.041, ink=i?blue:grey, x=6+i*184,y=65-w;
      return `<g stroke="${ink}" stroke-width="1.45" fill="none"><rect x="${x}" y="${y}" width="${w*2}" height="${w}"/><path d="M${x+w} ${y}V65"/>`+
        [0,1,2].map(j=>[y,65].map(v=>`<circle cx="${x+j*w}" cy="${v}" r="1.9" fill="${ink}"/>`).join('')).join('')+
        `</g><text font-size="12" x="${x+w/2}" y="39" text-anchor="middle" fill="${i?blue:'#515573'}">${i?'1,443':'1,500'}</text>`;
    }).join('')+arrow);
  }
  const member=(i,id)=>`href="#stock-case${i+1}" data-rx-member="${id}"`;
  function cuts(i,rows,[l,w,t]){
    let volume=0;
    const plan=rows.map(({id,cut:[a,b,p,q,h]},j)=>{
      volume+=(b-a)*(q-p)*h;
      const label=i===0?'Sill 01':i===1?Number(id.split('_')[1].slice(1)):j?'Beam':'Belt';
      return `<a ${member(i,id)} title="Inspect ${id}" aria-label="Inspect ${id} in 3D" style="left:${a/l*100}%;top:${p/w*100}%;width:${(b-a)/l*100}%;height:${(q-p)/w*100}%">${label}</a>`;
    }).join('');
    const cross=rows.filter(({cut},j,arr)=>arr.findIndex(r=>r.cut[2]===cut[2])===j).map(({cut:[,,p,q,h]})=>
      `<i style="left:${100*p/w}%;width:${100*(q-p)/w}%;height:${100*h/t}%"></i>`).join('');
    const pct=(100*volume/(l*w*t)).toFixed(i?2:0);
    return `<div class="fc-shape"><div class="fc-bar">${plan}</div><span class="fc-end" aria-label="Blank section">${cross}</span></div>
       <div class="fc-cutline"><b>${['1 sill','12 pieces','1 belt + 1 beam'][i]}</b><span>${rows[0].cut[4].toLocaleString('en',{maximumFractionDigits:1})} mm</span><strong>${pct}%</strong></div>`;
  }
  function draw({trace,stock,ribs:profiles},decks){
    const row=(name,heading,cells)=>`<div class="fc-row fc-${name}"><div class="fc-axis">${heading}</div>${cells.map((html,i)=>`<div data-col="${i}">${html}</div>`).join('')}</div>`;
    const title=names.map((name,i)=>`<a href="#case${i+1}"><em>0${i+1}</em> ${name} ↗</a>`);
    const shape=[deck(decks),ribs(profiles),pavilion()].map((svg,i)=>
      `<a href="#${projectLinks[i]}">${svg}<b>${['8 → 7 deck rows','6,058 → 5,088 mm','1,500 → 1,443 mm'][i]}</b><span>${['2,440 mm floor','Pitch 76.2 → 64 mm','Grid area −7.46%'][i]}</span></a>`);
    const plans=trace.map((parts,i)=>cuts(i,parts,stock));
    const models=trace.map((parts,i)=>`<a ${member(i,parts[0].id)}><img src="${folder}trace${i+1}.svg" width="600" height="320" alt="S01 highlighted in orange in the ${names[i]}"><span>Inspect in 3D ↗</span></a>`);
    const totals=names.map((_,i)=>`<a href="#allocation${i+1}">${['243 segments → 243 parts','94 segments → 716 parts','63 segments → 126 parts'][i]} ↗</a>`);
    const modes={allocation:'Allocation',design:'Form',render:'Daylight'};
    const tabs=Object.entries(modes).map(([k,label])=>
      `<button type="button" data-mode="${k}" aria-pressed="${k==='allocation'}">${label}</button>`).join('');
    const controls=`<div role="group" aria-label="Film series">${tabs}</div><button type="button" class="fc-play">Play all</button>`;
    plate.innerHTML=
      row('titles','Case',title)+
      row('films',controls,names.map(()=>''))+
      row('d','Designer',['Keep a 900 mm entry and clear floor.','Keep the curve and all 80 profiles.','Open ends. Eaves at 2,300 mm.'])+
      row('conflict','Shortfall',['Two deck boards held for review.','13 pieces missing at 38.1 mm.','17 of 19 strips fit at 1,500 mm.'].map((s,i)=>`<a href="#${projectLinks[i]}">${s} ↗</a>`))+
      row('a','Agent',['Could the deck joints move?','Could the strips be thinner?','Split posts and shorten bays?'].map((s,i)=>`<a href="#brief${i+1}">${s} ↗</a>`))+
      row('choice','Decision',['Stagger joints. Keep every length.','32 mm strips at 64 mm pitch.','Two tiers. Keep seven trusses.'])+
      row('form','Form<span>Grey · initial</span><span>Blue · revised</span>',shape)+
      row('cuts','Cut S01<span>Plan + section</span><span>Blank volume</span>',plans)+
      row('models','<b>Allocation</b><span class="fc-highlight">Orange · S01</span>',models)+
      row('totals','Whole case',totals)+
      '<p class="fc-note">Decision summaries · The designer approves each change. Percentages measure S01 alone.</p>';
    const stage=plate.querySelector('.fc-films');
    stage.dataset.videoGroup='comparison';
    const play=stage.querySelector('.fc-play');
    const screen=document.getElementById('film-screen');
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let enabled=!motion.matches && !navigator.connection?.saveData;
    let visible=false;
    const videos=()=>[...stage.querySelectorAll('video')];
    const playing=()=>videos().some(v=>!v.paused);
    const focus=document.querySelector('.focus64');
    const narrow=matchMedia('(max-width: 900px)');
    function setColumn(col){
      plate.dataset.focus=col;
      for(const b of focus.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.focus===col));
      update();
    }
    focus.onclick=e=>{const b=e.target.closest('button');if(b)setColumn(b.dataset.focus)};
    narrow.addEventListener('change',()=>setColumn(''));
    function sync(){
      play.textContent=(playing()?'Pause':'Play')+(plate.dataset.focus?'':' all');
    }
    function update(){
      const run=enabled && visible && !document.hidden && !screen.open &&
        document.body.dataset.activeChapter==='comparison';
      for(const v of videos()){
        const show=run && (!plate.dataset.focus||v.closest('[data-col]').dataset.col===plate.dataset.focus);
        if(show && v.paused)v.play().catch(sync);
        else if(!show)v.pause();
      }
      sync();
    }
    function select(mode){
      for(const btn of stage.querySelectorAll('[data-mode]')){
        btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode));
      }
      stage.querySelectorAll('[data-col]').forEach((cell,i)=>{
        const key=(i+1)+'-'+mode, path=(mode==='render'?'assets/daylight/case':'assets/built/case')+key;
        const old=cell.querySelector('video');
        if(old){old.pause();old.removeAttribute('src');old.load();}
        cell.innerHTML=`<button type="button" data-watch="${key}" aria-label="Enlarge ${names[i]} ${modes[mode]} film">
          <video muted playsinline loop preload="none" src="${path}.mp4?v=56" poster="${path}.webp?v=56"></video>
          <span aria-hidden="true">↗</span></button>`;
        const video=cell.querySelector('video');
        video.muted=true;
        for(const type of ['play','pause','error'])video.addEventListener(type,sync);
      });
      update();
    }
    play.onclick=()=>{enabled=!playing();update()};
    for(const btn of stage.querySelectorAll('[data-mode]')){
      btn.onclick=()=>{if(btn.getAttribute('aria-pressed')!=='true')select(btn.dataset.mode)};
    }
    select('allocation');
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      update();
    },{rootMargin:'-55px 0px 0px'}).observe(stage);
    screen.addEventListener('close',update);
    addEventListener('research:chapter',update);
    document.addEventListener('visibilitychange',update);
    motion.addEventListener('change',()=>{enabled=!motion.matches;update()});
  }
  function load(){
    if(document.body.dataset.activeChapter!=='comparison'||plate.dataset.loaded)return;
    plate.dataset.loaded='true';
    Promise.all([folder+'records.json','assets/plates/decks.json'].map(async url=>{
      const r=await fetch(url);
      if(!r.ok)throw Error(url);return r.json();
    })).then(([source,decks])=>{
      draw(source,decks);
      if(location.hash==='#fir-trace')document.getElementById('fir-trace').scrollIntoView({block:'start'});
    }).catch(error=>{
      console.error(error);
      plate.innerHTML='<p>Allocation data unavailable. <button type="button">Retry</button></p>';
      plate.querySelector('button').onclick=()=>{delete plate.dataset.loaded;load()};
    });
  }
  addEventListener('research:chapter',load);
  load();
})();
