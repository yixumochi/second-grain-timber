(() => {
  const root=document.querySelector('#material-stock');
  const path='assets/material-stock/';
  const replay=root.querySelector('#ms-fusion'), trim=root.querySelector('#ms-trim');
  const canvas=replay.querySelector('canvas'), ctx=canvas.getContext('2d');
  const play=replay.querySelector('#ms-play'), seek=replay.querySelector('#ms-timeline');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const captions=[
    'Blue · The end view sets the first points in 3D.',
    'Orange · The second close-up leaves a gap.',
    'Teal · The full-length view bridges the gap. Order 123.',
    'Each colour marks an order aligned to 123. Dots track C02. Every sixth background point is shown.',
  ];
  const sheets=[];
  const outputs=[...replay.querySelectorAll('.ms-branches canvas')].map(c=>c.getContext('2d'));
  // Both cameras follow the same View 03 pixel in the archived sprite frames.
  const tracks=window.stockCallouts['111530'].tracks;
  const pointers=outputs.map(({canvas},i)=>{
    const holder=document.createElement('div');
    holder.className='ms-pixel-track';
    canvas.before(holder);
    holder.insertAdjacentHTML('beforebegin',`<div class="ms-pixel-track-label">${i?'C02 · Above cut 2':'C02 · View 03'}</div>`);
    holder.append(canvas);
    holder.insertAdjacentHTML('beforeend',`<svg aria-hidden="true" viewBox="0 0 900 220" color="${i?'#bd281d':'#001eff'}">
      <path stroke="white" stroke-width="7" fill="none"/><path stroke="currentColor" stroke-width="3" fill="none"/>
      <circle r="10" fill="currentColor" stroke="white" stroke-width="3"/></svg>`);
    return holder.querySelector('svg');
  });
  let playing=!reduce.matches, inView=false, frame=0, timer=0, initialized=false;
  const active=()=>inView&&!replay.hidden&&!root.hidden&&!document.hidden&&!root.querySelector('dialog[open]');
  function sheet(i){
    if(!sheets[i]){
      const image=new Image();
      image.onload=()=>{if(i>=4)drawOutputs();else if(Math.floor(frame/18)===i)render();};
      image.onerror=()=>{playing=false;clearTimeout(timer);replay.querySelector('.ms-explain').textContent='Replay unavailable. Open the GIF above.';};
      image.src=path+'111530-frames-'+i+'.webp';
      sheets[i]=image;
    }
    return sheets[i];
  }
  // Both branches come from the same multi-view run. Show them together.
  function drawOutputs(){
    outputs.forEach((context,index)=>{
      const sprite=sheet(4+index);
      if(!sprite.complete||!sprite.naturalWidth)return;
      context.drawImage(sprite,0,(frame%18)*342+66,900,220,0,0,900,220);
      const [x,y]=tracks[index][frame%18],svg=pointers[index];
      svg.querySelectorAll('path').forEach(p=>p.setAttribute('d',`M450 0V32L${x} ${y}`));
      svg.querySelector('circle').setAttribute('transform',`translate(${x} ${y})`);
    });
  }
  function traceInputs(stage,j){
    const tracks=window.stockCallouts['111530'].stages[stage];
    const count=Math.min(tracks.length,1+Math.floor(j/2));
    const dots=tracks.slice(0,count).map(track=>track[j]);
    const labels=['View 01 · End detail','View 02 · Face detail','View 03 · C02','C02 · '+count+' / 6 orders'];
    const tx=[250,645,188,188][stage],ty=102;
    const color=['#001eff','#a8420c','#006b60','#b42a1c'][stage];
    ctx.save();
    ctx.font='bold 24px Arial';ctx.textAlign='center';
    ctx.lineJoin='round';ctx.strokeStyle='#fff';ctx.lineWidth=7;
    ctx.strokeText(labels[stage],tx,ty);
    ctx.fillStyle=color;ctx.fillText(labels[stage],tx,ty);
    ctx.beginPath();ctx.moveTo(tx,ty+8);ctx.lineTo(tx,ty+22);
    ctx.lineTo(dots[0][0],dots[0][1]+66);
    ctx.strokeStyle='#fff';ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.stroke();
    dots.forEach(([x,y],i)=>{
      ctx.beginPath();ctx.arc(x,y+66,stage===3?5:7,0,Math.PI*2);
      ctx.fillStyle=stage===3?['#174ced','#d7611e','#008577','#753da6','#226cb5','#a64f71'][i]:color;
      ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke();
    });
    ctx.restore();
  }
  function render(){
    clearTimeout(timer);
    const i=Math.floor(frame/18);
    const image=sheet(i);
    play.textContent=playing?'Pause':'Play';
    if(!image.complete||!image.naturalWidth)return;
    drawOutputs();
    // The archived sprite's bottom progress line counts the two outputs as steps.
    ctx.clearRect(0,0,900,342);
    ctx.drawImage(image,0,(frame%18)*342,900,328,0,0,900,328);
    traceInputs(i,frame%18);
    seek.value=frame;
    if(replay.dataset.step!==String(i)){
      replay.dataset.step=i;
      replay.querySelector('output').textContent='0'+(i+1)+' / 04';
      replay.querySelector('.ms-explain').textContent=captions[i];
      replay.querySelectorAll('[data-phase]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.phase)===i)));
    }
    if(playing&&active()){
      sheet((i+1)%4);
      timer=setTimeout(()=>{frame=(frame+1)%72;render();},120);
    }
  }
  function stopAt(index){
    playing=false;frame=index;render();
  }
  replay.querySelectorAll('[data-phase]').forEach(b=>b.onclick=()=>stopAt(Number(b.dataset.phase)*18+14));
  seek.oninput=()=>stopAt(Number(seek.value));
  play.onclick=()=>{playing=!playing;render();};
  reduce.addEventListener('change',()=>{if(reduce.matches)stopAt(50);});
  new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;
    if(inView)render();else clearTimeout(timer);
  }).observe(replay.querySelector('.ms-replay'));
  document.addEventListener('visibilitychange',()=>{if(initialized)render();});
  const shape=(list,cl)=>`<polygon points="${list.map(p=>p.join(',')).join(' ')}" class="${cl}"/>`;
  function drawTrim(){
    const t=window.stockTrim;
    const overlay=shape(t.far,'ms-waste')+shape(t.near,'ms-waste')+shape(t.keep,'ms-keep')
      +t.mark.map(m=>shape(m,'ms-crack')).join('');
    const labels=`<g class="ms-cutlabels">
      <path d="M457 162H969 M457 961.5H1107" stroke="white" stroke-width="5"/>
      <text x="84" y="178">Far trim</text><text x="84" y="978">Near trim</text>
      <path d="M1013 526H1141" stroke="white" stroke-width="5"/><text x="1168" y="543">Retain</text>
    </g><g class="ms-pointer"><circle cx="981" cy="1041" r="35"/><path d="M1016 1041H1178"/><text x="1206" y="1060">C01</text></g>`;
    const close=`<g class="ms-pointer"><circle cx="981" cy="1041" r="25"/><path d="M1006 1041h31"/><text x="1044" y="1047">C01</text></g>
      <g class="ms-cutlabels"><path d="M814 961.5H1048" stroke="white" stroke-width="2"/><text x="829" y="950">Cut line</text></g>`;
    const view=(box,description,marks)=>`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${description}" viewBox="${box}">
      <image width="1800" height="1350" href="${path}120237-source.jpg" />${overlay}${marks}</svg>`;
    trim.querySelector('#ms-whole').innerHTML=view('0 0 1800 1350','120237, listed length and proposed trims on the seller photograph',labels);
    trim.querySelector('#ms-zoom').innerHTML=view('801 879 308 231','Near-end detail with the C01 candidate below the cut line',close);
    const buttons=trim.querySelectorAll('[data-layer]');
    function setLayer(value){
      trim.dataset.overlay=value;
      const captions={
        photo:['Original full-length photo.','Near end at higher magnification.'],
        mark:['Red locates the candidate dark line.','C01 · The image cannot establish crack depth.'],
        cuts:['Grey ends are reserved. Green shows the proposed rectangle.','C01 lies 11.7–36.4 mm from the near end, inside the trim.']
      };
      trim.querySelectorAll('.ms-photos figcaption').forEach((el,i)=>el.textContent='0'+(i+1)+' / '+captions[value][i]);
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(value===b.dataset.layer)));
    }
    buttons.forEach(b=>b.onclick=()=>setLayer(b.dataset.layer));
    setLayer('cuts');
  }
  function activate(){
    if(root.hidden){clearTimeout(timer);return;}
    if(!initialized){
      initialized=true;
      if(reduce.matches)frame=50;
      drawTrim();
    }
    render();
  }
  root.querySelector('dialog').addEventListener('close',()=>{if(!root.hidden)render();});
  addEventListener('research:chapter',activate);activate();
})();
