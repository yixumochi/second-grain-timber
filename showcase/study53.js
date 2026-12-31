(() => {
  for(const set of document.querySelectorAll('.study53')){
    const buttons=[...set.querySelectorAll('button')],frames=[...set.querySelectorAll('figure')];
    buttons.forEach((button,j)=>button.onclick=()=>{
      frames.forEach((frame,k)=>{
        frame.hidden=k!==j;
        buttons[k].setAttribute('aria-pressed',String(k===j));
        const img=frame.querySelector('img');
        if(j===k&&!img.getAttribute('src'))img.src=img.dataset.mediaSrc;
      });
    });
  }
  for(const group of document.querySelectorAll('.formation53')){
    const buttons=group.querySelectorAll('[data-stage]');
    const switchStage=b=>{
      const el=group.querySelector('image');
      el.setAttribute('href',b.dataset.stage);
      group.querySelector('a').setAttribute('aria-label',b.dataset.name+' · inspect the final model');
      buttons.forEach(k=>{k.setAttribute('aria-pressed',String(k===b));});
    };
    for(const b of buttons){
      b.onclick=()=>switchStage(b);
      b.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();switchStage(b);}};
    }
  }
})();
