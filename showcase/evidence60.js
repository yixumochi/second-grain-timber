/* Inspect the recorded search. The initial strip count is a separate feasibility check. */
(() => {
  for(const panel of document.querySelectorAll('.space60')){
    const buttons=[...panel.querySelectorAll('button')], figures=[...panel.querySelectorAll('figure')];
    const film=panel.querySelector('video');
    buttons.forEach((btn,index)=>btn.onclick=()=>{
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
      figures.forEach((f,j)=>f.hidden=index!==j);
      if(index!==2)film.pause();
      if(index===1){
        const img=figures[1].querySelector('img');
        if(!img.hasAttribute('src'))img.src=img.dataset.inside;
      }
      if(index===2){
        if(!film.hasAttribute('src')){
          film.poster=film.dataset.mediaPoster;
          film.src=film.dataset.mediaSrc;
        }
        film.play().catch(()=>{});
      }
    });
  }

  window.mountBaySearch=(root,scan)=>{
    const bays=[...new Set(scan.map(r=>r[0]))];
    const stacks=[...new Set(scan.map(r=>r.slice(1,4).join(' + ')))];
    const num=n=>n.toLocaleString('en-US');
    const cells=stacks.map((s,i)=>{
      const row=bays.map(b=>{
        const k=scan.findIndex(r=>r[0]===b && r.slice(1,4).join(' + ')===s);
        if(k===-1)return '<td aria-label="Untested">–</td>';
        const fit=scan[k][4];
        return `<td><button type="button" data-step="${k}" class="${fit?'fit':''}" aria-label="Trial ${k+1}, bay ${b}, posts and belt ${s}, ${fit?'fit':'failed'}">${fit?'Fit':'×'}</button></td>`;
      }).join('');
      return `<tr><th scope="row">${s}</th>${row}</tr>`;
    }).join('');
    root.innerHTML=`
      <div class="search-copy">
        <small>Recorded allocations &nbsp; / &nbsp; 714 candidates</small>
        <h3>Keep both ends open. Change the grid.</h3>
        <p>The longest eligible post is 162 mm short of the eaves. The designer accepts two tiers. I test four post and belt combinations at each bay, stopping at the first fit.</p>
        <div class="trial-grid">
          <table><thead><tr><th scope="col">Post + belt + post</th>${bays.map(b=>'<th scope="col">'+num(b)+'</th>').join('')}</tr></thead>
          <tbody>${cells}</tbody></table>
        </div>
        <div class="trial-key"><span>× Failed &nbsp; / &nbsp; – Untested</span><span>Bay in mm · 3 mm steps</span></div>
        <div class="scrub60"><button type="button" class="replay60">Replay</button><input type="range" min="0" max="${scan.length-1}" step="1" aria-label="Allocation trial"><output></output></div>
      </div>
      <div class="trial-drawing">
        <div class="trial-status"></div>
        <svg viewBox="0 0 430 208" role="img" aria-label="Two equal bays compared with the original 1,500 mm grid and a split post at fixed eave height"></svg>
        <div class="trial-key"><span>Grey · 1,500 mm grid</span><span>Blue · trial geometry</span></div>
        <p>At 1,500 mm the stock lacks two strips. The recorded trials start at 1,467 mm. Each bay divides into three equal truss spacings.</p>
      </div>`;
    const svg=root.querySelector('svg'),range=root.querySelector('input'),play=root.querySelector('.replay60');
    const steps=[...root.querySelectorAll('[data-step]')];
    const reduce=matchMedia('(prefers-reduced-motion:reduce)');
    let current=scan.length-1,timer,started=false;
    function draw(k){
      current=k;
      const [bay,lower,belt,upper,fit]=scan[k];
      const w=bay*.085,x=22,y=32,h=2300*.066,split=24+upper*.066;
      range.value=k;
      range.setAttribute('aria-valuetext',`Trial ${k+1}, ${bay} mm, ${fit?'fit':'failed'}`);
      root.querySelector('output').textContent=(k+1)+' / '+scan.length;
      for(const btn of steps){
        btn.setAttribute('aria-pressed',String(+btn.dataset.step===k));
        btn.classList.toggle('upcoming60',+btn.dataset.step>k);
      }
      const viewport=root.querySelector('.trial-grid');
      if(viewport.scrollWidth>viewport.clientWidth){
        const box=viewport.getBoundingClientRect(),cell=root.querySelector('[data-step="'+k+'"]').getBoundingClientRect();
        const start=box.left+viewport.querySelector('th').offsetWidth;
        if(cell.right>box.right)viewport.scrollLeft+=Math.ceil(cell.right-box.right)+2;
        else if(cell.left<start)viewport.scrollLeft-=Math.ceil(start-cell.left)+2;
      }
      root.querySelector('.trial-status').innerHTML=`<b>${num(bay)} mm</b> <span>${fit?'First fit · 126 / 126 parts':'Allocation failed'} &nbsp; / &nbsp; −${((1-(bay/1500)**2)*100).toFixed(2)}% area</span>`;
      svg.innerHTML=`
        <g fill="none" stroke="#969eb7" stroke-dasharray="4 3" stroke-width="1.6">
        <rect x="${x}" y="${y}" width="255" height="127.5"/><path d="M149.5 32v127.5"/></g>
        <g stroke="#002bea" fill="none" stroke-width="1.65">
        <rect x="${x}" y="${y}" width="${2*w}" height="${w}"/>
        ${[1,2,3,4,5].map(j=>`<path opacity="${j===3?1:.25}" d="M${x+w*j/3} 32v${w}"/>`).join('')}
        ${[0,1,2].map(j=>[y,y+w].map(v=>`<circle cx="${x+j*w}" cy="${v}" r="3.8" fill="#002bea"/>`).join('')).join('')}
        <path d="M22 177v8m0-4h${2*w}m0-4v8"/>
        <rect x="321" y="24" width="10" height="${h}" fill="#002bea"/>
        <rect x="315" y="${split}" width="22" height="${belt*.066}" fill="#ff922b" stroke="none"/>
        </g>
        <g font-size="12" font-family="Arial,sans-serif" fill="#002bea">
        <text x="22" y="16">Two bays / plan</text><text x="302" y="16">2,300 mm eaves</text>
        <text x="145" text-anchor="middle" y="200">${num(2*bay)} × ${num(bay)} mm</text>
        <text x="346" y="${split-23}">${num(upper)}</text><text x="346" y="${split+7}">${belt} belt</text>
        <text x="346" y="${split+39}">${num(lower)}</text></g>`;
    }
    function stop(){
      clearInterval(timer);timer=null;
      play.textContent=current===scan.length-1?'Replay':'Play';
    }
    function start(){
      started=true;
      if(current===scan.length-1)draw(0);
      play.textContent='Pause';
      timer=setInterval(()=>{
        draw(current+1);
        if(current===scan.length-1)stop();
      },reduce.matches?650:290);
    }
    function seek(k){started=true;draw(k);stop()}
    play.onclick=()=>timer?stop():start();
    range.oninput=()=>seek(+range.value);
    for(const btn of steps)btn.onclick=()=>seek(+btn.dataset.step);
    draw(current);
    new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting){stop();return}
      if(!started && !document.hidden && !reduce.matches)start();
    },{threshold:0.3}).observe(root);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
    reduce.addEventListener('change',()=>seek(scan.length-1));
  };
})();

// Keep the entire drawing visible until the viewer starts the film.
for(const video of document.querySelectorAll('.media61 video,.stock61 video,.film-pair video')){
  const frame=document.createElement('div');
  frame.className='player61';
  const play=document.createElement('button');
  play.type='button';
  play.setAttribute('aria-label','Play '+video.getAttribute('aria-label'));
  play.innerHTML='<span aria-hidden="true">▶</span>';
  video.before(frame);
  frame.append(video,play);
  video.controls=false;
  function activate(){play.hidden=true;video.controls=true}
  video.addEventListener('play',activate);
  video.addEventListener('ended',()=>{play.hidden=false;video.controls=false});
  play.onclick=()=>{
    activate();
    video.play().catch(()=>{video.controls=true});
    video.focus({preventScroll:true});
  };
}
