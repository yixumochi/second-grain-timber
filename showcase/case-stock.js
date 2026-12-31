(() => {
  'use strict';
  const names=['','Shelter','Bench','Pavilion'];
  const path=i=>'assets/built/case'+i, cache=new Map(), views=new Map();
  function data(i){
    if(!cache.has(i))cache.set(i,fetch(path(i)+'.json?v=56').then(r=>{
      if(!r.ok)throw Error('Missing case ledger');
      return r.json();
    }).catch(e=>{cache.delete(i);throw e;}));
    return cache.get(i);
  }
  const mm=x=>Number(x.toFixed(3)), dims=d=>d.map(mm).join(' × ');
  window.showStockUses=async(id,root)=>{
    try {
      const cases=await Promise.all([1,2,3].map(data));
      root.textContent='Case allocations';
      for(const d of cases){
        const used=d.members.filter(m=>m.cuts.some(c=>c.id===id));
        if(!used.length)continue;
        const link=document.createElement('a');
        link.href='#stock-case'+d.case;
        link.textContent=names[d.case]+' · '+used.length+' ↗';
        link.onclick=()=>{document.getElementById('stock-case'+d.case).dataset.find=id;};
        root.append(link);
      }
      if(!root.querySelector('a'))root.textContent='Unused in all three case runs';
    } catch {root.textContent='Case records unavailable';}
  };

  // Parallel projection of saved member vertices, with a depth and ID buffer for picking.
  function model(canvas,d,choose,paint,layer){
    const ctx=canvas.getContext('2d'),faces=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
    function centered(pts){
      const center=[0,1,2].map(i=>{const v=pts.map(p=>p[i]);return (Math.min(...v)+Math.max(...v))/2;});
      return pts.map(p=>p.map((x,i)=>x-center[i]));
    }
    const pts=centered(d.members.flatMap(m=>m.v));
    let yaw,pitch,drag,selection,visible,buffer,z,ids,frame;
    function reset(){yaw=d.case===2 ? .94 : -.57; pitch=.48;request();}
    function request(){if(!frame)frame=requestAnimationFrame(draw);}
    function draw(){
      frame=0;
      if(!canvas.clientWidth||!visible)return;
      const ratio=Math.min(drag?1:2,devicePixelRatio||1);
      const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
      if(canvas.width!==w||canvas.height!==h||!buffer){
        canvas.width=w;canvas.height=h;buffer=ctx.createImageData(w,h);
        z=new Float32Array(w*h);ids=new Int16Array(w*h);
      }
      z.fill(-Infinity);ids.fill(-1);
      const pixels=buffer.data;pixels.fill(0);
      const cs=Math.cos(yaw),sn=Math.sin(yaw),up=Math.sin(pitch),forward=Math.cos(pitch);
      // In segment view, draw the linked pieces in front of the translucent context.
      // Use the same ordering for picking so hidden pieces stay selectable on rotation.
      const related=canvas.trace;
      const layers=related?d.members.map(m=>m===selection?2:related.has(m)?1:0)
        :layer?d.members.map(layer):null;
      const points=pts.map(([x,y,v])=>{
        const depth=y*cs-x*sn;
        return [x*cs+y*sn,-depth*up-v*forward,v*up-depth*forward];
      });
      const bounds=[0,1].map(i=>{const a=points.map(p=>p[i]);return [Math.min(...a),Math.max(...a)];});
      const scale=(choose ? .93:.87)*Math.min(w/(bounds[0][1]-bounds[0][0]),h/(bounds[1][1]-bounds[1][0]));
      for(const p of points)for(let i=0;i<2;i++)p[i]=((i?h:w)+(2*p[i]-bounds[i][0]-bounds[i][1])*scale)/2;
      // Keep structural colour scales intact. Narrow strips need a lighter seam.
      const seamWidth=(d.case===2 ? .26 : .48)*ratio;
      function triangle(a,b,c,color,id,edge1,edge2){
        const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
        if(Math.abs(det)<.001)return;
        const x0=Math.floor(Math.min(a[0],b[0],c[0])),x1=Math.ceil(Math.max(a[0],b[0],c[0]));
        const y0=Math.floor(Math.min(a[1],b[1],c[1])),y1=Math.ceil(Math.max(a[1],b[1],c[1]));
        const eps1=.55*ratio*Math.hypot(dx,dy)/Math.abs(det),eps2=.55*ratio*Math.hypot(ex-dx,ey-dy)/Math.abs(det);
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
          const px=x-a[0],py=y-a[1],u=(px*ey-py*ex)/det,v=(py*dx-px*dy)/det;
          if(u<0||v<0||u+v>1.0000001)continue;
          const depth=(layers?layers[id]*20000:0)+a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]),j=y*w+x;
          if(z[j]>depth)continue;
          z[j]=depth;ids[j]=id;
          const k=j*4;
          if(paint&&!layer){
            const shade=(edge1&&v<eps1||edge2&&1-u-v<eps2)?.68:1;
            pixels[k]=color[0]*shade;pixels[k+1]=color[1]*shade;pixels[k+2]=color[2]*shade;
          }else{
            // Measure distance in screen pixels to the two real edges of this face.
            const distance=Math.min(v/eps1,(1-u-v)/eps2)*.55*ratio;
            const mix=Math.max(0,Math.min(1,seamWidth+.45-distance));
            pixels[k]=color[0]+mix*(251-color[0]);
            pixels[k+1]=color[1]+mix*(250-color[1]);
            pixels[k+2]=color[2]+mix*(246-color[2]);
          }
          pixels[k+3]=layers&&layers[id]===0?78:255;
        }
      }
      for(let j=0;j<points.length/8;j++){
        const m=d.members[j],id=j;
        if(!visible.has(m))continue;
        const rgb=related?.has(m)?(m===selection?[255,116,16]:[255,166,58])
          :paint?paint(m):canvas.evidence&&m!==selection?({A:[44,126,119],B:[111,123,174],C:[206,152,77]})[m.cuts[0].grade]:m===selection?[255,167,30]:m.cuts.length?[36,69,255]:[209,190,170];
        for(const [a,b,c,e] of faces){
          const [A,B,C,E]=[a,b,c,e].map(k=>points[8*j+k]);
          const u=B.map((v,i)=>v-A[i]),v=E.map((v,i)=>v-A[i]);
          const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
          const light=.69+.31*Math.abs(n[0]*.32-n[1]*.77+n[2]*.55)/Math.max(1,Math.hypot(...n));
          const color=rgb.map(channel=>channel*light);
          triangle(A,B,C,color,id,true,true);triangle(C,E,A,color,id,true,true);
        }
      }
      ctx.putImageData(buffer,0,0);
      if(canvas.joint){
        const [x,y,v]=centered(d.members.flatMap(m=>m.v).concat([canvas.joint])).at(-1);
        const px=((x*cs+y*sn)*2-bounds[0][0]-bounds[0][1])*scale/2+w/2;
        const py=((-(y*cs-x*sn)*up-v*forward)*2-bounds[1][0]-bounds[1][1])*scale/2+h/2;
        ctx.beginPath();ctx.arc(px,py,9*ratio,0,Math.PI*2);
        ctx.lineWidth=6*ratio;ctx.strokeStyle='white';ctx.stroke();
        ctx.lineWidth=3*ratio;ctx.strokeStyle='#e04310';ctx.stroke();
        ctx.beginPath();ctx.arc(px,py,3*ratio,0,Math.PI*2);ctx.fillStyle='#e04310';ctx.fill();
      }
    }
    new ResizeObserver(request).observe(canvas);
    reset();
    if(!choose){visible=new Set(d.members);return;}
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch];};
    canvas.onpointermove=e=>{
      if(!drag)return;
      yaw=drag[2]+(e.clientX-drag[0])*.009;
      pitch=Math.max(-1.48,Math.min(1.48,drag[3]+(e.clientY-drag[1])*.009));request();
    };
    canvas.onpointerup=e=>{
      if(drag&&ids&&Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY)<5){
        const rect=canvas.getBoundingClientRect();
        const id=ids[Math.floor((e.clientY-rect.top)*canvas.height/rect.height)*canvas.width+Math.floor((e.clientX-rect.left)*canvas.width/rect.width)];
        if(id>=0)choose(d.members[id]);
      }
      drag=null;request();
    };
    canvas.onpointercancel=()=>{drag=null;request();};
    return {reset,update(rows,m){visible=new Set(rows);selection=m;request();}};
  }
  function shelterPanels(d){
    const root=document.getElementById('patchwork'),el=q=>root.querySelector(q);
    const all=d.members,sp=m=>m.cuts[0].species;
    const group=[...new Set(all.map(sp))].sort((a,b)=>all.filter(m=>sp(m)===b).length-all.filter(m=>sp(m)===a).length||a.localeCompare(b));
    const data={panels:d.panels},pc=x=>(x*100).toFixed(1)+'%';
const map=el('.pw-map'),faces={R:'Roof',D:'Deck',N:'North wall',S:'South wall',E:'Rear wall'};
let layer=false,face='R'
function plot(u){
 face=u;const p=data.panels[u],wall=p.axis===2,W=wall?p.W:p.L,H=wall?p.L:p.W;
 map.setAttribute('viewBox',[0,0,W,H].join(' '));map.replaceChildren()
 function rect(x,y,w,h,c){
 const r=document.createElementNS('http://www.w3.org/2000/svg','rect')
 for(const [k,v] of Object.entries({x,y,width:w,height:h,fill:c}))r.setAttribute(k,v)
 map.append(r);return r
 }
 el('.pw-ratio').textContent=pc(p.wood/p.rect)+' wood'
 el('.pw-counts').textContent=p.rows.length+' rows · '+p.boards+' pieces · '+Math.round(W)+' × '+Math.round(H)+' mm'
 el('.pw-link').hidden=true;el('.pw-piece').textContent='Select a board to trace its source.'
 for(const [id,a,b,c,d]of p.pieces){
 let m=all.find(v=>v.id===id),k=m.cuts[0],i=group.indexOf(k.species),tone=group.length-i;
 let r=rect(...(wall?[c+W/2,H-b+p.origin,d-c,b-a]:[a-p.origin,H/2-d,b-a,d-c]),'hsl('+ (25+i%5*3)+' 48% '+(49+tone*.82+(k.timber%7)*2)+'%)')
 r.style.cursor='pointer';r.setAttribute('data-id',id);r.setAttribute('tabindex',0);r.setAttribute('aria-label',id+' '+k.species)
 r.onclick=()=>{el('.pw-link').hidden=false;el('.pw-link').onclick=()=>document.getElementById('stock-case1').dataset.member=id;map.querySelectorAll('[stroke]').forEach(v=>v.removeAttribute('stroke'));r.setAttribute('stroke','#1438ed');r.setAttribute('stroke-width',7);el('.pw-piece').textContent=[k.species,k.id,m.size.map(v=>v.toFixed(1)).join(' × ')+' mm'].join(' · ')}
 r.onkeydown=e=>{if(e.key==='Enter')r.onclick()}
 }
 if(layer)for(const [a,b,c,d]of p.bands){const r=rect(...(wall?[c+W/2,H-b,d-c,b-a]:[a,H/2-d,b-a,d-c]),'#153bff');r.style.pointerEvents='none';r.setAttribute('opacity','.29')}
 el('.pw-choices').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.u===face))
}
for(const [u,name]of Object.entries(faces)){const b=document.createElement('button');b.textContent=name;b.dataset.u=u;b.onclick=()=>plot(u);el('.pw-choices').append(b)}
el('.pw-bear').onclick=()=>{layer=!layer;el('.pw-bear').textContent=layer?'Hide supports':'Show supports';plot(face)};plot(face)
  }
  function setup(root,d){
    if(d.case===1)shelterPanels(d);
    const i=d.case, members=d.members, noun=i===2?'strips':'members';
    const notes=['','900 × 1,800 mm entrance · 122 supported joints · 0 recuts',
      '80 stations · 64 mm spacing · 1,264 contacts',
      '1,443 mm bays · 481 mm truss spacing · 2,300 mm eaves'];
    const checks=['','Karamba · 4.56 mm lateral. Check joints and anchors.',
      'Karamba · Peak displacement 3.18 mm with an off-centre 1 kN load plus self-weight. Connection capacity unverified.',
      'Karamba · 4.68 mm lateral. Check joints and anchors.'];
    const method=['','Two to four whole lengths form each row. The search fits all five surfaces together. Each joint overlaps a common support.',
      'Each strip uses one continuous piece. We paired longer and shorter strips in '+d.batches+' orders of up to six pieces.',
      'Six pairs of upper and lower posts meet at side beams. End access only.'];
    root.innerHTML=`
    <div class="cs-head"><h2>${names[i]} / Allocation</h2><a href="#available-stock">Available Stock ↗</a><a download href="${path(i)}.csv?v=56">${i===1?'Stock ledger':d.assigned===d.total?'Cut list':'Trial list'} CSV ↓</a></div>
    <div class="cs-change"><a href="#allocation${i}" class="rl-return">Stock by role ↗</a> · <span>${notes[i]}</span></div>
    <div class="cs-tools">
      <div class="cs-toggle"><strong>${d.assigned} / ${d.total} allocated</strong></div>
      <select aria-label="Filter by role"><option value="">All roles</option>${i===2?['Seat','Back','Side','Lower'].map(n=>`<option value="${n}">${n} · both sides</option>`).join(''):''}${[...new Set(members.map(m=>m.role))].sort().map(r=>`<option>${r}</option>`).join('')}</select>
      ${i===1?`<select class="pw-species" aria-label="Filter by species"><option value="">All species · 243</option>${[...new Set(members.map(m=>m.cuts[0].species))].sort().map(n=>`<option value="${n}">${n} · ${members.filter(m=>m.cuts[0].species===n).length}</option>`).join('')}</select>`:''}
      <input type="search" aria-label="Member, segment or species" placeholder="Member, segment or species">
    </div>
    <div class="confidence53"><button type="button" data-grade-map aria-pressed="false">Show evidence grades</button><span><b>A</b> Multi-view ${d.evidence.A} &nbsp; <b>B</b> Single view ${d.evidence.B} &nbsp; <b>C</b> 2D estimate ${d.evidence.C}</span><small>Segments by evidence · Orange marks selection. Strength unverified.</small></div><div class="cs-grid">
      <div class="cs-stage">
        <canvas aria-label="Drag to rotate, select a member or use the list"></canvas>
        <div><span>Drag to rotate · Click to inspect</span><button data-reset>Reset view</button></div>
      </div>
      <div class="cs-side">
        <div class="cs-step"><button data-step="-1" aria-label="Previous member">←</button><select aria-label="Select member"></select><button data-step="1" aria-label="Next member">→</button></div>
        <div class="cs-info" aria-live="polite"></div><div class="cut53" hidden></div>
      </div>
    </div>
    <p class="cs-caption">${checks[i]}</p>
    ${i===2?`<details><summary>Karamba · Three load cases</summary>
      <p>Peak displacement under self-weight alone was 1.24 mm. Adding 1 kN at the centre gave 2.21 mm. Moving it off centre gave 3.18 mm. All three checks balanced forces and moments with no support uplift.</p>
      <p>Linear elastic model · six unanchored pads · ideal paired ties and four terminal triangles · assumed density 500 kg/m³ and E = 10 GPa. Timber properties, fasteners and pad friction need verification.</p></details>`:''}
    <details><summary>${i===1?'Whole-length allocation':'Design choices & cutting method'}</summary>
    <p>${method[i]}</p>
    ${i===1?`<p>164 timbers → 243 whole segments. The Cubbyhouse solver checked every assignment. No second trim or kerf was deducted. The layout search found a feasible solution within its time limit.</p><p>136 segments rely on 2D estimates. Verify sizes and connections before fabrication.</p>`:`<p>Each design draws from 714 candidates. ${i===2?'':'Integer programming reserves cutting lanes. '}The Cubbyhouse solver assigns each order. The search does not prove a global optimum.</p>
    <p>For C segments, only 90% of estimated thickness counts toward a blank. Preparation reserves 3 mm on each axis and between parallel blanks, with one layer through the thickness. Crosscuts allow 3 mm. Intervals start at the prepared end.</p>
    <p>${d.timbers} timbers → ${d.segments} segments → ${d.blanks} blanks → ${d.parts} cut parts → ${d.assigned} ${noun}. ${d.evidence.C} segments rely on 2D estimates. Verify dimensions before cutting.</p>`}</details>`;
    const q=s=>root.querySelector(s), role=q('.cs-tools select'),input=q('input'),list=q('.cs-step select'),info=q('.cs-info');
    const species=q('.pw-species');
    let status=0,rows,current,term='';
    const canvas=q('canvas'),scene=model(canvas,d,m=>inspect(m));
    const grade=q('[data-grade-map]'),legend=q('.confidence53 small'),normalLegend=legend.textContent;
    const trace=document.createElement('button');
    trace.type='button';
    trace.dataset.traceToggle='';
    grade.before(trace);
    let tracing=false;
    function updateTrace(m){
      const id=m?.cuts[0]?.id;
      const group=tracing&&id?rows.filter(part=>part.cuts.some(c=>c.id===id)):null;
      canvas.trace=group?new Set(group):null;
      trace.disabled=!id;
      trace.setAttribute('aria-pressed',String(Boolean(group)));
      trace.textContent=group?id+' · '+group.length+(group.length===1?' part':' parts')+' ×':'Trace segment';
      legend.textContent=group?'Orange · same segment in this view. Other members fade.':normalLegend;
    }
    function showGrades(on){
      canvas.evidence=on;
      grade.setAttribute('aria-pressed',String(on));
      grade.textContent=on?'Show allocation':'Show evidence grades';
    }
    trace.onclick=()=>{
      tracing=!tracing;
      if(tracing)showGrades(false);
      updateTrace(current);
      scene.update(rows,current);
    };
    if(d.assigned!==d.total||members.some(m=>!m.cuts.length)) throw Error('Incomplete order must return to form');
    // One allocated face at a time. The source segment includes preparation and kerf.
function drawCut(m){
  const c=m.cuts[0], [L,W,T]=c.dim;
  const all=members.filter(v=>v.cuts[0].id===c.id);
  const footprint=all.reduce((sum,v)=>sum+v.size[0]*v.size[1]*v.size[2],0);
  const width=640,height=Math.min(320,Math.max(114,width*W/L));
  const drawings=all.map((part,n)=>{
    const u=part.cuts[0], x=width*u.x[0]/L,y=height*u.y[0]/W;
    const w=width*(u.x[1]-u.x[0])/L,h=height*(u.y[1]-u.y[0])/W;
    const label=part.id+' · '+dims(part.size)+' mm';
    return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+(part===m?'#c95821':'#547684')+'" stroke="#fffdf6" stroke-width="1" data-part="'+n+'" role="button" tabindex="0" aria-label="'+label+'"><title>'+label+'</title></rect>';
  });
  const box=q('.cut53');
  box.innerHTML='<div class="cut53-top"><strong>'+c.id+'</strong><span>'+all.length+(all.length===1?' blank':' blanks')+'</span></div>'+
    '<p>'+dims(c.dim)+' mm · L × W × T</p>'+
    '<svg viewBox="0 0 '+width+' '+height+'" aria-label="Select any blank in the length by width plan" role="group">'+drawings.join('')+'</svg>'+
    '<div class="cut53-key"><span>Selected</span><span>Other blanks</span><span>Outside blanks</span></div>'+
    '<p>'+ (100*footprint/(L*W*T)).toFixed(1)+'% of this segment by volume · Width shown schematically.</p>'+
    (all.length>1?'<select aria-label="Select another blank from this segment">'+all.map((v,n)=>'<option value="'+n+'" '+(m===v?'selected':'')+'>'+v.id+' · '+v.role+'</option>').join('')+'</select>':'');
  function select(n){
    const part=all[Number(n)];
    if(!part)return;
    if(!rows.includes(part)){role.value=input.value='';if(species)species.value='';status=0;current=part;filter();}
    else inspect(part);
    q('.cut53 select')?.focus({preventScroll:true});
  }
  box.onclick=e=>{if(e.target.hasAttribute('data-part'))select(e.target.dataset.part);};
  box.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.hasAttribute('data-part')){e.preventDefault();select(e.target.dataset.part);}};
  box.onchange=e=>select(e.target.value);
}
function inspect(m){
      q('.cut53').hidden=!m||i===1;
      if(i!==1&&m)drawCut(m);
      current=m;updateTrace(m);scene.update(rows,m);
      for(const b of root.querySelectorAll('[data-step]'))b.disabled=rows.length<2;
      if(!m){info.textContent='No matching members.';return;}
      list.value=m.id;
      const uses=m.cuts.filter(c=>[c.id,c.species].some(s=>s.toLowerCase().includes(term)));
      info.innerHTML=`<div class="cs-tag">${m.role} · ${m.cuts.length?'Allocated':'Missing'} · ${rows.indexOf(m)+1}/${rows.length}</div>
      <h3>${dims(m.size)} mm</h3><small>${i===1?'Whole segment':'Blank'} · L × W × T ${dims(m.finished)!==dims(m.size.slice(1))?' / Finished section '+dims(m.finished)+' mm':''}</small>
      ${!m.cuts.length?`<p>${m.reason}.${m.longest&&m.reason==='Blank too short'?' Longest at this section · '+mm(m.longest)+' mm.':m.longest?' No source assigned in the partial order.':''}</p>`:
      m.cuts.map((c,k)=>`<a href="#available-stock" data-piece-id="${c.id}" class="cs-source${term&&uses.includes(c)?' cs-hit':''}">
        <img src="assets/material-stock/${c.timber}-photo.jpg" alt="">
        <span>${c.species} · Evidence ${c.grade} &nbsp; ↗<br>${c.id}<br>${mm(c.on[0])}–${mm(c.on[1])} mm on member</span>

        <small>${i===1?'Full length and section · no recut':`${mm(c.x[0])}–${mm(c.x[1])} mm along stock · ${mm(c.y[0])}–${mm(c.y[1])} across`}</small></a>`).join('')}`;
    }
    function filter(){
      term=input.value.trim().toLowerCase();
      rows=members.filter(m=>(!species||!species.value||species.value===m.cuts[0].species)&&(!role.value||m.role===role.value||roleKey(i,m)===role.value)&&(!status||(status===1)===!!m.cuts.length)&&
        [m.id,...m.cuts.flatMap(c=>[c.id,c.species])].some(s=>s.toLowerCase().includes(term)));
      const snapshot=sources(rows);
      q('.confidence53 span').innerHTML=['A','B','C'].map((g,n)=>'<b>'+g+'</b> '+['Multi-view','Single view','2D estimate'][n]+' '+snapshot.counts[g]).join(' &nbsp; ');
      q('.cs-toggle strong').textContent=rows.length===members.length?d.assigned+' / '+d.total+' allocated':rows.length+' '+noun+' · '+snapshot.segments.length+' segments';
      list.innerHTML=rows.length?rows.map(m=>`<option>${m.id}</option>`).join(''):'<option>0 results</option>';
      for(const b of root.querySelectorAll('[data-status]'))b.setAttribute('aria-pressed',Number(b.dataset.status)===status);
      inspect(rows.includes(current)?current:rows.find(m=>m.cuts.length)||rows[0]);
    }
    q('.rl-return').onclick=()=>{
      const selection=current&&role.value?roleKey(i,current):'';
      if(selection!==roleState(i).name)changeRole(i,selection);
      roleState(i).open=true;
    };
    role.onchange=input.oninput=filter;if(species)species.onchange=filter;
    list.onchange=()=>inspect(rows[list.selectedIndex]);
    root.onclick=e=>{
      const button=e.target.closest('button'),link=e.target.closest('[data-piece-id]');
      if(link)document.getElementById('available-stock').dataset.segment=link.dataset.pieceId;
      if(!button)return;
      const b=button.dataset;
      if('gradeMap' in b){
        tracing=false;updateTrace(current);showGrades(!canvas.evidence);
        scene.update(rows,current);
      }
      if('reset' in b){tracing=false;scene.reset();if(species)species.value='';status=0;input.value=role.value='';current=null;filter();}
      if('status' in b){status=Number(b.status);filter();}
      if(b.step)inspect(rows[(rows.indexOf(current)+rows.length+Number(b.step))%rows.length]);
    };
    filter();
    return ()=>{if(species&&(root.dataset.member||root.dataset.find))species.value='';if(root.dataset.member){
      const id=root.dataset.member;delete root.dataset.member;
      tracing=root.hasAttribute('data-trace-stock');
      root.removeAttribute('data-trace-stock');
      if(tracing)showGrades(false);
      const match=members.find(m=>m.id===id);
      const requested=root.dataset.ledgerRole;
      delete root.dataset.ledgerRole;
      status=0;role.value=match&&roleKey(i,match)===requested?requested:'';input.value='';filter();
      if(match)inspect(match);
    } else if(root.dataset.find){tracing=false;status=0;role.value='';input.value=root.dataset.find;delete root.dataset.find;filter();}};
  }
  async function activate(){
    const root=document.querySelector('.case-detail:not([hidden]) .cs');
    if(!root)return;
    const i=Number(root.dataset.cs);
    try{
      if(!views.has(i)){
        const d=await data(i);
        if(!views.has(i))views.set(i,setup(root,d));
      }
      views.get(i)();
    }catch(error){console.error(error);root.textContent='Could not load allocation. Reload to retry.';}
  }
  const mounted=new WeakSet();
  async function preview(canvas){
    if(mounted.has(canvas))return;
    mounted.add(canvas);
    try{model(canvas,await data(Number(canvas.dataset.preview)));}
    catch{mounted.delete(canvas);canvas.replaceWith(document.createTextNode('Model unavailable')); }
  }
  async function feedback(canvas){
    if(mounted.has(canvas))return;
    mounted.add(canvas);
    const report=document.getElementById('load-value');
    try{
      const [d,loads]=await Promise.all([data(2),fetch('assets/built/bench-response.json?v=56').then(r=>r.json())]);
      if(d.inputs!==loads.inputs)throw Error('Bench geometry mismatch');
      const controls=document.getElementById('load-choice');
      const max=Math.max(...loads.cases.map(c=>c.peak));
      let active,selected;
      const palette=[[25,46,229],[50,173,240],[253,213,119],[223,63,21]];
      function color(m){
        const v=3*active.values[m.id]/max,k=Math.min(2,Math.floor(v));
        return palette[k].map((x,i)=>x+(palette[k+1][i]-x)*(v-k));
      }
      const scene=model(canvas,d,m=>{selected=m.id;describe();},color);
      function describe(){
        report.innerHTML=`<span class="sg-label">Peak displacement</span><h2>${active.peak.toFixed(2)} mm</h2>
          <p>${selected===active.member?'Peak':'Selected'} · ${selected} · ${active.values[selected].toFixed(2)} mm</p>`;
      }
      function show(c){
        active=c;selected=c.member;
        Array.from(controls.children).forEach((b,i)=>b.setAttribute('aria-pressed',loads.cases[i]===c));
        scene.update(d.members);describe();
      }
      for(const c of loads.cases){
        const b=document.createElement('button');b.textContent=c.label;b.onclick=()=>show(c);controls.append(b);
      }
      document.querySelector('[data-home]').onclick=()=>{scene.reset();show(active);};
      show(loads.cases[2]);
    }catch(e){console.error(e);report.textContent='Load results unavailable. Reload to retry.';}
  }
  function frameFeedback(){
    const i=Number(location.hash.match(/^#response([123])$/)?.[1]||1);
    for(const link of document.querySelectorAll('.rnav a'))link.setAttribute('aria-current',link.hash==='#response'+i);
    for(const page of document.querySelectorAll('[data-response]'))page.hidden=+page.dataset.response!==i;
    if(i===2){feedback(document.getElementById('load-view'));return;}
    const page=document.querySelector('[data-response="'+i+'"]');
    if(mounted.has(page))return;
    mounted.add(page);
    const el=s=>page.querySelector(s);
    Promise.all([data(i),fetch('assets/built/karamba'+i+'.json?v=56').then(r=>r.json())]).then(([d,r])=>{
      if(d.inputs!==r.inputs||d.total!==r.assigned)throw Error('Analysis mismatch');
      const canvas=el('canvas'), sel=el('select');
      const names={SW_ONLY:'Self-weight',SW_SNOW:'Dead + snow',SW_ROOF_DEAD:'Dead',SW_UPLIFT:'Dead + uplift',D:'Dead',S:'Snow',L:'Floor live',SERVICE_D_L:'Dead + floor live',SERVICE_D_S:'Dead + snow',W_UP:'Uplift'};
      const label=k=>names[k]||k.replace(/^(SENSITIVITY_D_|SW_)/,'Dead + ').replace('W_UP','uplift').replace(/W(IND_)?([XY])_(POS|NEG)/,(_,a,b,c)=>'Wind '+(c==='POS'?'+':'−')+b);
      for(const c of r.cases)sel.add(new Option(label(c.key),c.key));
      const palette=[[25,46,229],[50,173,240],[253,213,119],[223,63,21]];
      let c,member;
      const scene=model(canvas,d,m=>{canvas.joint=null;el('.r-pin').textContent='';member=m.id;describe();},m=>{
        const v=Math.min(3,3*c.values[m.id]/c.peak),k=Math.min(2,Math.floor(v));
        return palette[k].map((x,i)=>x+(palette[k+1][i]-x)*(v-k));
      });
      function describe(){
        el('.r-member').textContent=member+' · '+c.values[member].toFixed(3)+' mm ↗';
        el('.r-member').onclick=()=>document.getElementById('stock-case'+i).dataset.member=member;
      }
      function show(pin){
        canvas.joint=null;el('.r-pin').textContent='';
        c=r.cases.find(x=>x.key===sel.value);
        member=c.member;
        if(typeof pin==='string'){
          const loc=r[pin];
          member=loc.member;
          canvas.joint=loc.point;
          el('.r-pin').textContent=({uplift:'Uplift',seat:i===1?'Floor bearing':'Beam seat',lap:'Post lap',cleat:'Brace link'})[pin]+' · '+loc.force.toFixed(2)+' kN · '+member;
        }
        el('.r-limit').textContent=c.peak.toFixed(3)+' mm';
        el('.r-peak').textContent=c.peak.toFixed(2)+' mm';
        el('.r-drift').textContent='Horizontal peak '+c.h.toFixed(2)+' mm';
        scene.update(d.members.filter(m=>m.id in c.values));describe();
      }
      for(const b of page.querySelectorAll('[data-load]')){
        b.textContent=label(b.dataset.load)+' ↗';
        b.onclick=()=>{sel.value=b.dataset.load;show(b.dataset.pin);el('.cs-response').scrollIntoView({block:'center'})}
      }
      for(const a of page.querySelectorAll('[data-joint]'))a.onclick=()=>document.getElementById('stock-case'+i).dataset.member=a.dataset.joint;
      sel.onchange=show;sel.value=r.wind;
      el('[data-reset-frame]').onclick=()=>{scene.reset();sel.value=r.wind;show()};
      show();
    }).catch(e=>{console.error(e);el('.r-peak').textContent='Check model file';mounted.delete(page)});
  }

  // One role selection per case, shared by the hierarchy and the allocation chapter.
  const roleKey=(i,m)=>i===2?m.role.replace(/^(Left|Right) /,''):m.role;
  const roleStates=new Map();
  function roleState(i){
    if(!roleStates.has(i))roleStates.set(i,{name:'',grade:'',species:'',page:0,member:'',open:false});
    return roleStates.get(i);
  }
  function changeRole(i,name,member=''){
    const state=roleState(i);
    Object.assign(state,{name,member,grade:'',species:'',page:0,open:!!name});
  }
  function sources(rows){
    const byId=new Map();
    for(const member of rows){
      const c=member.cuts[0];
      if(!byId.has(c.id))byId.set(c.id,{...c,parts:[]});
      byId.get(c.id).parts.push(member);
    }
    const segments=[...byId.values()];
    const counts=Object.fromEntries(['A','B','C'].map(g=>[g,segments.filter(x=>x.grade===g).length]));
    const species=[...new Set(segments.map(c=>c.species))].sort();
    const timbers=new Set(segments.map(c=>c.timber)).size;
    return {segments,counts,species,timbers};
  }
  const evidenceText=c=>['A','B','C'].map(g=>`<span><i class="rg-${g}">${g}</i> ${c[g]}</span>`).join('');
  const stockSize=d=>d.map(x=>Number(x.toFixed(2))).join(' × ');
  const ledgerViews=new WeakMap();
  function renderLedger(el,d,design=false){
    const i=d.case, state=roleState(i), members=d.members;
    const roles=[...new Set(members.map(m=>roleKey(i,m)))];
    const limit=10;
    const keys=members.filter(m=>!state.name||roleKey(i,m)===state.name);
    const {segments,counts,species}=sources(keys);
    const focus=segments.find(c=>c.parts.some(m=>m.id===state.member));
    if(focus)segments.unshift(...segments.splice(segments.indexOf(focus),1));
    const text=state.name||'All roles';
    const title=design?'Material Allocation':names[i]+' / Material Allocation';
    el.innerHTML=`
      <div class="rl-head">
        <h3>${title}</h3>
        ${design?`<a href="#allocation${i}">Open allocation ↗</a>`:`<a href="#hierarchy${i}">Structural Hierarchy ↗</a>`}
      </div>
      <div class="rl-key">
        ${design?`<strong>${text}</strong>`:`<select aria-label="Choose member role">${['',...roles].map(r=>`<option value="${r}" ${state.name===r?'selected':''}>${r||'All roles'}</option>`).join('')}</select>`}
        <span aria-live="polite"></span>
      </div>
      <div class="rl-filters">
        <div role="group" aria-label="Filter segments by evidence">
          <button type="button" data-grade="">All ${segments.length}</button>
          ${Object.keys(counts).map(g=>`<button type="button" data-grade="${g}" ${!counts[g]?'disabled':''}><i class="rg-${g}">${g}</i> ${counts[g]}</button>`).join('')}
        </div>
        <select aria-label="Filter source species"><option value="">All species</option>
          ${species.map(s=>`<option ${s===state.species?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>
      <div class="rl-sub">Evidence per segment · A multi-view / B single view / C 2D estimate</div>
      <div class="rl-columns"><span>Timber / segment<small class="rl-unit"> · Stock L × W × T</small></span><span>Stock L × W × T · mm</span><span>Parts</span></div>
      <div class="rl-rows"></div>
      <div class="rl-foot"><button type="button" data-turn="-1">← Previous</button><span aria-live="polite"></span><button type="button" data-turn="1">Next →</button></div>`;
    const q=sel=>el.querySelector(sel);
    const filter=q('[aria-label="Filter source species"]');
    function rows(){
      const bySpecies=segments.filter(c=>!state.species||state.species===c.species);
      const hits=bySpecies.filter(c=>!state.grade||c.grade===state.grade);
      const stats=q('.rl-key span');
      const number=(n,unit)=>n+' '+unit+(n===1?'':'s');
      const nt=new Set(hits.map(c=>c.timber)).size, nm=hits.reduce((sum,c)=>sum+c.parts.length,0);
      stats.textContent=number(nt,'timber')+' → '+number(hits.length,'segment')+' → '+number(nm,i===2?'strip':'member');
      if(hits.length!==segments.length)stats.textContent+='  ·  '+segments.length+' segments in '+(state.name||'this case');
      for(const button of el.querySelectorAll('[data-grade]')){
        const g=button.dataset.grade;
        const count=g?bySpecies.filter(c=>c.grade===g).length:bySpecies.length;
        button.disabled=!count;
        button.lastChild.nodeValue=g?' '+count:'All '+count;
      }
      const end=Math.max(0,Math.ceil(hits.length/limit)-1);
      state.page=Math.max(0,Math.min(state.page,end));
      const offset=state.page*limit;
      el.querySelectorAll('[data-grade]').forEach(b=>b.setAttribute('aria-pressed',String(state.grade===b.dataset.grade)));
      const list=hits.slice(offset,offset+limit);
      q('.rl-rows').innerHTML=list.map(c=>`
        <details class="rl-row" ${c===focus&&state.page===0?'open':''}>
          <summary>
            <span class="rl-source"><img alt="" loading="lazy" src="assets/material-stock/${c.timber}-photo.jpg">
              <span><strong>${c.species}</strong><small>${c.id}</small></span></span>
            <span class="rl-size"><i class="rg-${c.grade}">${c.grade}</i> ${stockSize(c.dim)}</span>
            <span class="rl-number">${c.parts.length}</span>
          </summary>
          <div class="rl-parts">
            <div class="rl-sub"><a href="#available-stock" data-source-id="${c.id}">View timber ${c.timber} ↗</a> · ${i===1?'Whole length':'Blank L × W × T · mm'}</div>
            ${c.parts.map(m=>`<a class="rl-part" href="#stock-case${i}" data-cut-id="${m.id}" ${m.id===state.member?'aria-current="true"':''}>
             <span>${m.id} · ${m.role}</span><span>${stockSize(m.size)} ↗</span></a>`).join('')}
          </div>
        </details>`).join('')||'<p>No segments match both filters. <button data-clear type="button">Clear filters</button></p>';
      q('.rl-foot span').textContent=hits.length?`${offset+1}–${offset+list.length} of ${hits.length} segments`:'0 segments';
      q('[data-turn="-1"]').disabled=state.page===0;
      q('[data-turn="1"]').disabled=state.page===end;
      q('.rl-foot').hidden=hits.length<=limit;
    }
    if(!design)q('[aria-label="Choose member role"]').onchange=e=>{
      changeRole(i,e.target.value);state.open=true;
      renderLedger(el,d);
    };
    filter.onchange=()=>{
      state.species=filter.value;state.page=0;
      if(state.grade&&!segments.some(c=>c.grade===state.grade&&(!state.species||c.species===state.species)))state.grade='';
      clearUnmatchedMember();rows();
    };
    function clearUnmatchedMember(){
      if(focus&&((state.grade&&focus.grade!==state.grade)||(state.species&&focus.species!==state.species)))state.member='';
    }
    el.onclick=e=>{
      const a=e.target.closest('[data-grade],[data-turn],[data-clear],[data-source-id],[data-cut-id],a');
      if(!a)return;
      const b=a.dataset;
      if('sourceId' in b)document.getElementById('available-stock').dataset.segment=b.sourceId;
      else if('cutId' in b){
        const target=document.getElementById('stock-case'+i);
        target.dataset.member=b.cutId;
        target.dataset.ledgerRole=state.name;
        state.member=b.cutId;
      }else if('grade' in b){state.grade=b.grade;state.page=0;rows();}
      else if('turn' in b){state.page+=Number(b.turn);rows();el.scrollIntoView({block:'start'});}
      else if('clear' in b){state.page=0;state.grade=state.species=filter.value='';rows();}
      else if(design)state.open=true;
      if('grade' in b)clearUnmatchedMember();
    };
    rows();
  }

  async function allocationChapter(page){
    const i=Number(page.id.slice(-1)),state=roleState(i);
    const el=page.querySelector('.rl-ledger'),toggle=page.querySelector('[data-stock-toggle]');
    const zoom=page.querySelector('[data-fit]');
    page.querySelectorAll('.mp-tabs a').forEach(a=>a.onclick=()=>{
      const other=roleState(Number(a.hash.slice(-1)));
      other.open=state.open;
    });
    function update(){
      toggle.textContent=state.open?'Example map':'By role';
      toggle.setAttribute('aria-pressed',String(state.open));
      zoom.hidden=state.open;
      page.classList.toggle('role-open',state.open);
      el.hidden=!state.open;
    }
    toggle.onclick=()=>{state.open=!state.open;allocationChapter(page);};
    update();
    if(!state.open)return;
    try { renderLedger(el,await data(i)); }
    catch(error){console.error(error);el.textContent='Could not load the stock ledger. Reload to retry.';}
  }


  // Read the very same members and finished sections as the allocation viewer.
  const roleViews=new WeakSet();
  async function hierarchy(root){
    if(roleViews.has(root)){ledgerViews.get(root)?.();return;}
    roleViews.add(root);
    const i=Number(root.dataset.hierarchy);
    let d;
    try { d=await data(i); }
    catch {
      roleViews.delete(root);
      root.querySelector('.hr-load').textContent='Model unavailable. Reload to retry.';
      return;
    }
    const navy='#10279a', blue='#183eff', mid='#507afa', light='#88b3ff', orange='#ed852e';
    // Dimension screens match dimension_roles and allowed_roles in the stock study.
    const beam='T 35–100 mm · W ≥ 1.5 × T';
    const backing='T 18–65 mm with W ≤ 110 mm, or '+beam;
    const lists={
      1:[
        ['Primary',navy,'Roof beams, floor beams and three sills.',beam],
        ['Secondary',mid,'Cross beams support the deck and roof boards.',beam],
        ['Post',blue,'Upper and lower posts carry the frame.', 'Both sides ≥ 70 mm · Long side ≤ 2 × short side'],
        ['Brace',orange,'Rakers and diagonals restrain sideways movement.',backing],
        ['Deck',light,'Whole boards span between floor supports.','T 20–65 mm · W ≥ 1.5 × T'],
        ['Wall Backing','#3660d3','Rails support the wall boards.',backing],
        ['Wall Cladding','#89a3ec','Boards enclose the three walls.','T 6–40 mm · W ≥ 2 × T'],
        ['Roof Covering','#abcaff','Roof boards still need a weather layer.','T 6–40 mm with W ≥ 2 × T, or T 20–65 mm with W ≥ 1.5 × T']
      ],
      2:[
        ['Seat',blue,'Left and right seating surfaces.'],
        ['Back',mid,'Strips rise from each seat to the crest.'],
        ['Crest',navy,'The central ridge connects the two profiles.'],
        ['Side',light,'Outer strips form the sides of the seat.'],
        ['Lower','#315bbd','Lower strips define the base contour.']
      ],
      3:[
        ['Primary',navy,'Eight side belts, four eave beams and seven truss ties.'],
        ['Secondary',mid,'Roof rails, king posts and truss struts.'],
        ['Post',blue,'Two short posts at each of six supports.'],
        ['Rafter',light,'Pairs of rafters define the seven pitched frames.'],
        ['Brace',orange,'Knee braces, side diagonals and six outer rakers.']
      ]
    };
    const key=m=>roleKey(i,m);
    const groups=lists[i].map(([name,color,description,rule])=>{
      const members=d.members.filter(m=>key(m)===name);
      const sections=new Map();
      for(const m of members){
        const label=dims(m.finished);
        sections.set(label,(sections.get(label)||0)+1);
      }
      return {name,color,description,rule,members,sections,rgb:color.slice(1).match(/../g).map(x=>parseInt(x,16))};
    });
    const groupOf=new Map(groups.flatMap(g=>g.members.map(m=>[m,g])));
    const q=sel=>root.querySelector(sel);
    if(groupOf.size!==d.total||groups.some(g=>!g.members.length)){
      q('.hr-load').textContent='Role totals do not match the case ledger.';return;
    }
    let current=null, member=null, isolated=false;
    q('.hr-load').innerHTML=`
      <div class="hr-view">
        <canvas aria-label="${names[i]} member roles, drag to rotate" role="img"></canvas>
        <div class="hr-tools"><span>Drag to rotate · Pick a piece</span><button type="button" data-isolate aria-pressed="false">Isolate</button><button type="button" data-home>Reset view</button></div>
      </div>
      <div class="hr-info" aria-live="polite"></div>
      <div class="hr-roles" role="group" aria-label="Member roles">
        ${[null,...groups].map((g,k)=>`<button type="button" style="--swatch:${g?g.color:'#001eff'}" data-role-index="${k}"><i></i><span>${g?g.name:'All members'}</span><b>${g?g.members.length:d.total}</b></button>`).join('')}
      </div>
      <div class="hr-piece">
        <select aria-label="Select an individual member"></select>
        <span class="hr-dims"></span>
        <a class="hr-cut" href="#stock-case${i}">Inspect cut ↗</a>
      </div>`;
    const canvas=q('canvas'),select=q('select'),cut=q('.hr-cut');
    const buttons=Array.from(root.querySelectorAll('[data-role-index]'));
    const scene=model(canvas,d,m=>show(groupOf.get(m),m),m=>{
      if(m===member)return [252,158,33];
      return current&&groupOf.get(m)!==current?[206,215,235]:groupOf.get(m).rgb;
    },m=>m===member?2:current&&groupOf.get(m)!==current?0:1);
    const side=q('.hr-info');
    const mmRange=(ms,n)=>{
      const v=ms.map(m=>m.finished[n]);
      return Number(Math.min(...v).toFixed(2))+'–'+Number(Math.max(...v).toFixed(2));
    };
    const ledger=q('.rl-ledger');
    const state=roleState(i);
    const next=q('.hr-foot a:last-child');
    next.onclick=()=>{state.open=true;};
    function refresh(){
      scene.update(isolated&&current?current.members:d.members,member);
      q('[data-isolate]').disabled=!current;
      q('[data-isolate]').setAttribute('aria-pressed',String(isolated));
      q('[data-isolate]').textContent=isolated?'Show all':'Isolate';
      cut.hidden=!member;
      q('.hr-dims').textContent=member?dims(member.finished)+' mm · L '+mm(member.size[0])+' mm':'';
      select.value=member?member.id:'';
    }
    function show(g,m=null){
      member=m;current=g;
      if(!g)isolated=false;
      const rows=g?g.members:d.members;
      const selection=g?.name||'';
      if(state.name!==selection||state.member!==(m?.id||''))changeRole(i,selection,m?.id);
      const totals=sources(rows);
      ledger.hidden=!g;
      if(g)renderLedger(ledger,d,true);
      next.textContent=g?'Allocation · '+selection+' →':'Material Allocation →';
      buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String((groups[k-1]||null)===g)));
      let section='',text='';
      if(g){
        section=g.rule||[...g.sections].map(([size,n])=>size+' mm'+(g.sections.size>1?' ('+n+')':'')).join('  ·  ');
        text=g.description;
        if(i===2&&g.name!=='Crest')text+=' '+rows.filter(x=>x.role.startsWith('Left')).length+' left · '+rows.filter(x=>x.role.startsWith('Right')).length+' right.';
      }
      side.innerHTML=`<div class="hr-title"><strong>${g?g.name:names[i]}</strong><span>${rows.length} / ${d.total}</span></div>
        <div class="hr-purpose">${g?text:'Select a role to see its section, or pick a member to trace its cut.'}</div>
        ${g?`<div class="hr-section"><small>${i===1?'Section rule':'Finished section · W × T'}</small>${section}</div>`:''}
        ${g&&i===1?`<div class="hr-range">In this design · W ${mmRange(rows,0)} · T ${mmRange(rows,1)} mm</div>`:''}`;
      if(g){
        const kinds=totals.species.length<=3?totals.species.join(' · '):totals.species.length+' species';
        side.insertAdjacentHTML('beforeend',`<a class="rl-summary" href="#allocation${i}"><span>${totals.segments.length} segments · ${kinds} ↗</span><span class="rl-counts">${evidenceText(totals.counts)}</span></a>`);
        side.querySelector('.rl-summary').onclick=()=>{state.open=true;};
      }
      select.replaceChildren(new Option('Inspect a member…',''),...rows.map(x=>new Option(x.id+'  ·  '+dims(x.finished)+' mm',x.id)));
      refresh();
    }
    buttons.forEach((button,k)=>button.onclick=()=>show(groups[k-1]||null));
    select.onchange=()=>{
      const m=d.members.find(x=>x.id===select.value);
      show(m?groupOf.get(m):current,m||null);
    };
    cut.onclick=()=>{
      if(member)Object.assign(document.getElementById('stock-case'+i).dataset,{member:member.id,ledgerRole:current.name});
    };
    q('[data-isolate]').onclick=()=>{isolated=!isolated;refresh();};
    q('[data-home]').onclick=()=>{isolated=false;scene.reset();show(null);};
    const sync=()=>show(groups.find(g=>g.name===state.name)||null,d.members.find(m=>m.id===state.member)||null);
    ledgerViews.set(root,sync);
    sync();
  }


  function renderChapter(){
    activate();
    const panel=document.querySelector('[data-chapter]:not([hidden])');
    if(!panel)return;
    for(const el of panel.querySelectorAll('[data-preview]'))if(!el.closest('[hidden]'))preview(el);
    const hr=panel.querySelector('[data-hierarchy]:not([hidden])');
    if(hr)hierarchy(hr);
    if(panel.id==='allocation'){
      const page=panel.querySelector('.mp-page:not([hidden])');
      if(page)allocationChapter(page);
    }
    if(panel.id==='feedback')frameFeedback();
  }
  addEventListener('research:chapter',renderChapter);renderChapter();
})();
