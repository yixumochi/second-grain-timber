(() => {
  const dialog=document.getElementById('film-screen');
  const video=dialog.querySelector('video');
  const names=['','Timber Shelter','Contour Bench','Open Pavilion'];
  const labels={design:'Design',allocation:'Allocation',render:'Daylight study'};
  const loop=document.querySelector('#sg-loop');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const portrait=matchMedia('(max-width:650px) and (orientation:portrait)');
  const cues=[...document.querySelectorAll('.opening-track [data-cue]')];
  const toggle=document.getElementById('opening-play');
  const steps=document.querySelector('.study-frames');
  const question=document.getElementById('opening-question');
  const stills=[...steps.querySelectorAll('[data-still]')];
  let wantsPlay=!motion.matches && !navigator.connection?.saveData;
  let progressFrame;
  function syncOpening(){
    cancelAnimationFrame(progressFrame);
    const t=loop.currentTime;
    cues.forEach((button,i)=>{
      const start=Number(button.dataset.cue);
      const end=Number(cues[i+1]?.dataset.cue || loop.duration || 30);
      const fill=Math.max(0,Math.min(1,(t-start)/(end-start)));
      button.style.setProperty('--fill',fill);
      if(t>=start && t<end){
        if(!button.hasAttribute('aria-current'))button.setAttribute('aria-current','step');
      }else button.removeAttribute('aria-current');
    });
    if(!loop.paused)progressFrame=requestAnimationFrame(syncOpening);
  }
  function openingButton(){
    const label=loop.paused?'Play':'Pause';
    toggle.textContent=label;
    toggle.setAttribute('aria-label',label+' opening film');
    toggle.classList.toggle('playing',!loop.paused);
    toggle.title=loop.paused?'Resume film':'Pause to inspect the six reconstruction steps';
    steps.hidden=!loop.paused;
    question.hidden=loop.paused;
    if(!loop.paused)stills.forEach(b=>b.removeAttribute('aria-pressed'));
    syncOpening();
  }
  function playOpening(){
    if(!wantsPlay || document.hidden || dialog.open || document.body.dataset.activeChapter!=='cover'){
      loop.pause();return;
    }
    loop.muted=true;
    loop.play().catch(openingButton);
  }
  function frameOpening(){
    const path='assets/daylight/fir-space'+(portrait.matches?'-portrait':'');
    if(loop.hasAttribute('data-media-src')){
      loop.dataset.mediaPoster=path+'.webp';
      loop.dataset.mediaSrc=path+'.mp4';
    }else if(loop.getAttribute('src')!==path+'.mp4'){
      const previous=loop.currentTime;
      loop.poster=path+'.webp';
      loop.src=path+'.mp4';
      if(previous>0){loop.preload='auto';loop.currentTime=previous}
      playOpening();
    }
  }
  cues.forEach(btn=>btn.onclick=()=>{
    loop.currentTime=Number(btn.dataset.cue);
    wantsPlay=true;
    playOpening();
  });
  // Inspect a settled frame without replaying the animation, including on reduced motion.
  stills.forEach(btn=>btn.onclick=()=>{
    wantsPlay=false;
    loop.pause();
    if(!loop.readyState)loop.preload='auto';
    loop.currentTime=Number(btn.dataset.still);
    stills.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  });
  toggle.onclick=()=>{wantsPlay=loop.paused;playOpening()};
  loop.addEventListener('play',openingButton);
  loop.addEventListener('pause',openingButton);
  loop.addEventListener('seeked',syncOpening);
  portrait.addEventListener('change',frameOpening);
  frameOpening();
  openingButton();
  function play(id,autoplay=true){
    const title=dialog.querySelector('header span');
    const note=dialog.querySelector('footer span');
    const next=dialog.querySelector('.hr-next');
    if(id==='fir-fusion'){
      // The gallery source may still be lazy when opening directly from the cover.
      const film=document.getElementById('fir-fusion-film');
      loop.pause();
      title.textContent='Fir 120452 / VGGT reconstruction';
      note.textContent='Three-view aspect ratio error 33.99% · Cuts use view 03 (grade B)';
      next.hidden=true;
      video.poster=film.dataset.mediaPoster||film.poster;
      video.src=film.dataset.mediaSrc||film.src;
    }else{
      const [i,kind]=id.split('-');
      const path=(kind==='render'?'assets/daylight/case':'assets/built/case')+i+'-'+kind;
      title.textContent=names[i]+' / '+labels[kind];
      note.textContent=kind==='render'?'Photo-based wood grain · hidden faces estimated':kind==='design'?'Illustrated brief · stock fit':i==='1'?'243 whole segments · no recuts':'All assigned parts · dimensions in mm';
      next.hidden=kind!=='design';
      next.href='#hierarchy'+i;
      video.poster=path+'.webp?v=56';
      video.src=path+'.mp4?v=56';
    }
    dialog.querySelector('a[download]').href=video.src;
    if(!dialog.open)dialog.showModal();
    if(autoplay)video.play().catch(()=>{});
  }
  dialog.querySelector('.hr-next').onclick=()=>dialog.close();
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    video.pause();video.removeAttribute('src');video.load();
    if(document.body.dataset.activeChapter==='cover')playOpening();
  });
  document.addEventListener('play',e=>{
    if(e.target.tagName!=='VIDEO')return;
    // The three comparison players form one playback group.
    const group=e.target.closest('[data-video-group]');
    document.querySelectorAll('video').forEach(el=>{
      if(el!==e.target && !group?.contains(el))el.pause();
    });
  },true);
  document.addEventListener('click',e=>{
    const a=e.target.closest('[data-watch],[data-member],[data-segment],[data-fit]');
    if(!a||a.dataset.watch!=='fir-fusion'&&!a.closest('.mp,.fc-films'))return;
    if(a.dataset.watch){e.preventDefault();play(a.dataset.watch);return;}
    if(a.dataset.segment)document.getElementById('available-stock').dataset.segment=a.dataset.segment;
    if(a.dataset.member)document.querySelector(a.getAttribute('href')).dataset.member=a.dataset.member;
    if(a.hasAttribute('data-fit')){
      const page=a.closest('.mp-page'),on=page.classList.toggle('zoomed');
      a.setAttribute('aria-pressed',String(on));a.textContent=on?'Fit map':'Zoom +';
      const area=page.querySelector('.mp-scroll');area.scrollTop=area.scrollLeft=0;
    }
  });
  function activate(){
    if(dialog.open)dialog.close();
    const old={'#film-design-agent':'1-design','#film-stock-allocation':'1-allocation'}[location.hash];
    if(old)play(old,false);
    playOpening();
  }
  motion.addEventListener('change',()=>{wantsPlay=!motion.matches;playOpening()});
  document.addEventListener('visibilitychange',()=>{if(!dialog.open&&document.body.dataset.activeChapter==='cover')activate()});
  window.addEventListener('research:chapter',activate);
  if(document.body.dataset.activeChapter==='cover')playOpening();
})();
