// Display archived decisions only. A thickness guide never edits a cut.
window.stockGuide=(()=>{
  const records=window.stockCallouts;
  const mm=n=>Number(n).toFixed(1);
  const colors={edge:'#001eff',crack:'#bd281d',manual:'#85319d',guard:'#994d05',flag:'#9e341e',thin:'#994d05',keep:'#006655'};
  let serial=0;
  const rect=(a,b,c,d)=>`M${a} ${c}H${b}V${d}H${a}Z`;
  function endDetail(info){
    // Expand the first 120 mm lengthwise. The rows show the longitudinal
    // projections of two groups of points, not the physical crack widths.
    const stop=info.boxes[0][0]*2174.875/1152;
    return `<div class="ms-end-zoom"><div><h3>First 120 mm &nbsp; / &nbsp; Cut 1</h3>
      <p>C07 extends ${mm(Math.max(...info.end.C07.map(p=>p[0]))-stop)} mm past the trim line. Depth unknown.</p></div>
      <div class="ms-end-ruler"><div class="ms-scale"><span>0</span><b style="left:${stop/1.2}%">${mm(stop)} mm</b><span>120</span></div>
      ${['C08','C07'].map(key=>{
        const points=info.end[key].map(p=>p[0]),a=Math.min(...points),b=Math.max(...points);
        return `<div class="ms-range" style="--stop:${stop/1.2}%"><i style="left:${a/1.2}%;width:${(b-a)/1.2}%"></i>${points.map(x=>`<em style="left:${x/1.2}%"></em>`).join('')}</div>
        <span>${key} · ${mm(a)}–${mm(b)} mm · ${b>stop?'Crosses trim line':'Inside trim'}</span>`;
      }).join('')}</div></div>`;
  }
  function mount(host,r,layer,example=false){
    const info=records[r.id],boxes=info.boxes,side=r.grade!=='C',H=side?373:r.special?384:242;
    const uid='ms-hatch-'+(++serial);
    const near=Math.min(...boxes.map(p=>p[0])),far=Math.max(...boxes.map(p=>p[1]));
    const topHeight=side?242:H;
    const mask=rect(0,1152,0,topHeight)+boxes.map(p=>rect(...p)).join('')+
      (side?rect(0,1152,249,H)+boxes.map(([a,b,,,e,f])=>rect(a,b,e,f)).join(''):'');
    const ts=r.cuts.map(c=>c[3]),t=Math.min(...ts),i=ts.indexOf(t);
    const [a,b,c,d,e,f]=boxes[i];
    const first={kind:'edge',at:[near/2,topHeight*.36],title:r.id==='120237'?'Far end':info.index!=null?'Near end':'Left end',sub:mm(near*r.dims[0]/1152)+' mm outside'};
    const last={kind:'edge',at:[(far+1152)/2,topHeight*.65],title:r.id==='120237'?'Near end':info.index!=null?'Far end':'Right end',sub:mm((1152-far)*r.dims[0]/1152)+' mm outside'};
    const kind=['crack','flag','guard'].find(k=>info[k]);
    const titles={crack:'Suspected crack',flag:'Flagged point',guard:'Protected mark'};
    const marker=kind&&{kind,at:info[kind],title:titles[kind],sub:(info.name?info.name+' · ':'')+
      (r.id==='120237'?'Inside trim':r.id==='111530'?'Above cut 2':kind==='guard'?'Check texture':kind==='flag'?'Type uncertain':'Depth unknown')};
    const note={
      '111530':'C02 sits 7.8 mm above cut 2. Crack depth unknown.',
      '111269':'An unflagged low point limits cut 2 to 8.3 mm.',
      '120237':'C01 costs no extra length.',
      '114899':'The suspected split runs between cuts 2 and 3.'
    };
    host.innerHTML=`<div class="ms-guide-tools">
      <h3>${example?'04 &nbsp; / &nbsp; ':''}${side?'Plan &amp; side view':'Cut plan'}</h3>
      <div><label>Thickness guide <select aria-label="Thickness guide in millimetres">${[10,15,20,25,40].map(n=>`<option value="${n}" ${n===15?'selected':''}>${n} mm</option>`).join('')}</select></label>
      <button type="button" aria-pressed="true">Hide labels</button></div></div>
      <div class="ms-guide-plot"><div class="ms-rail"></div><div class="ms-guide-art">
        <img width="1152" height="${H}" alt="${r.id} · numbered cut plan${side?' from above and from the side':''}" src="assets/material-stock/${r.id}-cut.jpg">${layer}
        <svg class="ms-areas" viewBox="0 0 1152 ${H}" aria-hidden="true">
          <defs><pattern id="${uid}" patternUnits="userSpaceOnUse" width="13" height="13"><path d="M0 13L13 0" stroke="#001eff" stroke-width="1.4" opacity=".45"/></pattern></defs>
          <path d="${mask}" fill="url(#${uid})" fill-rule="evenodd"/>
          <g class="ms-thin-boxes"></g>
        </svg><svg class="ms-wires" aria-hidden="true"></svg>
      </div><div class="ms-rail"></div></div>
      <div class="ms-guide-key"><span>Outside cuts</span><span>Retained</span><span aria-live="polite"></span></div>
      ${note[r.id]?`<p>${note[r.id]}</p>`:''}
      ${side?'':'<p class="ms-caption">Assumed thickness · 88% of listed</p>'}
      ${example&&info.end?endDetail(info):''}`;
    const select=host.querySelector('select'),button=host.querySelector('button'),rails=host.querySelectorAll('.ms-rail');
    button.onclick=()=>{
      const off=host.classList.toggle('ms-no-labels');
      button.textContent=off?'Show labels':'Hide labels';
      button.setAttribute('aria-pressed',String(!off));
    };
    function update(){
      const limit=Number(select.value),thin=ts.map((v,j)=>v<limit?j:-1).filter(j=>j>=0);
      const pieces=ts.every(v=>v===t)&&ts.length>1?'All cuts':'Cut '+(i+1);
      const thickness={kind:t<limit?'thin':'keep',at:[(a+b)/2,side?(e+f)/2:c+(d-c)*.78],
        title:pieces+' · '+mm(t)+' mm',sub:t<limit?mm(limit-t)+' mm too thin':side?'Meets guide':'Assumed thickness'};
      const manual=info.manual&&{kind:'manual',at:info.manual,title:'Manual extension',sub:'Check split length'};
      const groups=[[first,marker||last],[manual||thickness,marker&&last].filter(Boolean)];
      if(manual&&t<limit)groups[1]=[manual,thickness];
      if(r.id==='120237'){
        last.at[1]=topHeight*.28;
        groups[0]=[first,last];
        groups[1]=[thickness,marker];
      }
      if(info.limit){
        // The deepest unflagged point plus the recorded 1% face allowance
        // sets the front of cut 2. Keep the two other leaders clear of it.
        groups[0]=[first,marker,last];
        const p=boxes[0],thinFirst=ts[0]<limit;
        groups[1]=[{kind:thinFirst?'thin':'keep',at:[(p[0]+p[1])/2,(p[4]+p[5])/2],
          title:'Cut 1 · '+mm(ts[0])+' mm',sub:thinFirst?mm(limit-ts[0])+' mm too thin':'Meets guide'},
          {...thickness,at:info.limit}];
      }
      const lines=[];
      groups.forEach((row,n)=>{
        row.sort((u,v)=>u.at[0]-v.at[0]);
        rails[n].innerHTML=row.map(({at:[x,y],kind,title,sub},j)=>{
          const X=x/1152*100+'%',Y=y/H*100+'%',start=(j+.5)/row.length*100+'%',end=n?'100%':'0%';
          const line=`<line x1="${start}" y1="${end}" x2="${X}" y2="${Y}"/>`;
          lines.push(`<g color="${colors[kind]}"><g stroke="white" stroke-width="3.6">${line}</g><g stroke="currentColor" stroke-width="1.6">${line}</g>
            <circle cx="${X}" cy="${Y}" r="4.5" stroke="white" stroke-width="1.75" fill="currentColor"/></g>`);
          return `<div style="color:${colors[kind]}"><strong>${title}</strong><span>${sub}</span></div>`;
        }).join('');
      });
      host.querySelector('.ms-wires').innerHTML=lines.join('');
      host.querySelector('.ms-thin-boxes').innerHTML=thin.map(j=>{
        const [x,u,y,v,q,s]=boxes[j];
        return `<path d="${side?rect(x,u,q,s):rect(x,u,y,v)}" fill="#f29b24" fill-opacity=".32" stroke="#994d05" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
      }).join('');
      host.querySelector('.ms-guide-key span:last-child').textContent=thin.length?
        'Below '+limit+' mm · '+thin.map(j=>'Cut '+(j+1)+' ('+mm(ts[j])+' mm)').join(', '):'All cuts ≥ '+limit+' mm';
    }
    select.onchange=update;
    update();
  }
  function point(ctx,points,r,co,si,scale){
    const info=records[r.id];
    if(info.index==null)return;
    const [l,x,y]=points[info.index];
    const pos=ctx.getTransform().transformPoint({x:l*scale,y:-(x*co+y*si)*scale});
    ctx.save();ctx.resetTransform();
    ctx.beginPath();ctx.moveTo(314,93);ctx.lineTo(pos.x,pos.y);
    ctx.strokeStyle='#fff';ctx.lineWidth=10;ctx.stroke();
    ctx.strokeStyle=colors.crack;ctx.lineWidth=4;ctx.stroke();
    ctx.beginPath();ctx.arc(pos.x,pos.y,12,0,2*Math.PI);
    ctx.fillStyle=colors.crack;ctx.fill();ctx.strokeStyle='#fff';ctx.stroke();
    ctx.font='bold 38px Arial';ctx.fillText(info.name+' · Suspected crack',48,76);
    ctx.restore();
  }
  return {mount,point};
})();
