(() => {
  const modal=document.getElementById('stock-film');
  const film=modal.querySelector('video');
  const watch=document.getElementById('stock-watch');
  // The local static preview does not support HTTP byte ranges.
  // Load this small film on demand so the timeline is seekable there too.
  const source=film.getAttribute('src');
  let ready,request=0;
  function loadFilm(){
    return ready??=fetch(source).then(response=>{
      if(!response.ok)throw Error(response.status);
      return response.blob();
    }).then(blob=>new Promise((resolve,reject)=>{
      film.onloadedmetadata=resolve;
      film.onerror=reject;
      film.src=URL.createObjectURL(blob);
      film.load();
    })).catch(()=>{film.src=source;});
  }
  async function play(at){
    const id=++request;
    await loadFilm();
    if(!modal.open||request!==id)return;
    if(at!==undefined)film.currentTime=at;
    await film.play().catch(()=>{ /* Native controls stay available. */ });
  }
  watch.onclick=()=>{
    modal.showModal();
    play(film.ended?0:undefined);
  };
  modal.querySelector('[data-close-film]').onclick=()=>modal.close();
  for (const cue of modal.querySelectorAll('[data-start]')) {
    cue.onclick=()=>play(Number(cue.dataset.start));
  }
  modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});
  modal.addEventListener('close',()=>{film.pause();});
  window.addEventListener('research:chapter',()=>{if(modal.open)modal.close();});
})();
