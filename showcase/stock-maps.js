(() => {
  const dialog=document.getElementById('film-screen');
  const video=dialog.querySelector('video');
  const names=['','Timber Shelter','Contour Bench','Open Pavilion'];
  const labels={design:'Design',allocation:'Allocation',render:'Daylight study'};
  const loop=document.querySelector('#sg-loop');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function play(id,autoplay=true){
    const [i,kind]=id.split('-');
    const path=(kind==='render'?'assets/daylight/case':'assets/built/case')+i+'-'+kind;
    dialog.querySelector('header span').textContent=names[i]+' / '+labels[kind];
    dialog.querySelector('footer span').textContent=kind==='render'?'Photo-based wood grain · hidden faces estimated':kind==='design'?'Illustrated brief · stock fit':i==='1'?'243 whole segments · no recuts':'All assigned parts · dimensions in mm';
    const next=dialog.querySelector('.hr-next');
    next.hidden=kind!=='design';
    next.href='#hierarchy'+i;
    next.onclick=()=>dialog.close();
    dialog.querySelector('a[download]').href=video.src=path+'.mp4?v=56';
    video.poster=path+'.webp?v=56';
    if(!dialog.open)dialog.showModal();
    if(autoplay)video.play().catch(()=>{});
  }
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load()});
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
    if(!a||!a.closest('.mp,.fc-films'))return;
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
    if(document.body.dataset.activeChapter==='cover'&&!motion.matches&&!document.hidden){
      loop.muted=true;loop.play().catch(()=>{});
    }else loop.pause();
  }
  motion.addEventListener('change',activate);
  document.addEventListener('visibilitychange',()=>{if(!dialog.open&&document.body.dataset.activeChapter==='cover')activate()});
  window.addEventListener('research:chapter',activate);
})();
