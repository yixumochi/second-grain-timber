/* Supplemental drawings from the paired photo study and V56 member ledger. */
(() => {
  const base = 'assets/research57/';
  const get = id => document.getElementById(id);
  const format = (v, digits=0) => v.toLocaleString('en-US',{maximumFractionDigits:digits});
  const labels = ['Timber Shelter','Contour Bench','Open Pavilion'];
  const sizes = ['Full length','Seat profile','Open passage'];
  const press = (el,k) => el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key===String(k))));
  function switches(parent, id, name, keys, value, onPick){
    const el = parent.querySelector('.'+id);
    el.setAttribute('role','group');
    el.setAttribute('aria-label',name);
    el.classList.add('rx-options');
    el.innerHTML = keys.map(([key,title])=>`<button type="button" data-key="${key}">${title}</button>`).join('');
    press(el,value);
    el.onclick=e=>{
      const btn=e.target.closest('button');
      if (btn){press(el,btn.dataset.key);onPick(btn.dataset.key);}
    };
  }
  const head=(tag,title,extra='')=>`<div class="rx-head"><div><small>${tag}</small><h2>${title}</h2></div>${extra}</div>`;
  const memberLink=(i,id,title)=>`<a data-rx-member="${id}" href="#stock-case${i}">${title} ↗</a>`;
  document.addEventListener('click',event=>{
    const link=event.target.closest('[data-rx-member]');
    if(link && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      const view=get(link.hash.slice(1));
      view.dataset.member=link.dataset.rxMember;
      view.toggleAttribute('data-trace-stock',Boolean(link.closest('#comparison')));
    }
  });
  function fir({trace,stock}){
    const el=get('fir-trace');
    el.innerHTML=head('Material allocation &nbsp; / &nbsp; Fir 120452','One piece of fir, three futures','<div class="choose"></div>')+
      `<div class="rx-pair rx-story"><div class="rx-cut">
       <div class="rx-between"><b>120452-V37-S01</b><span>Evidence B · Single view</span></div>
       <div class="rx-strip"><img loading="lazy" width="1152" height="373" src="assets/material-stock/120452-raw.jpg" alt="Seller view of reclaimed fir"><i>S01</i></div>
       <div class="rx-between"><span>1,665 × 186 × 39.6 mm</span><span>Estimated segment</span></div>
       <details class="rx-source"><summary>Why did this board move from A to B?</summary>
       <p>The yield spread passed (20.06 pp ≤ 25 pp), but aspect ratio error reached 33.99%, above 30%. I retested view 03 at three scales with and without a flip. This board is separate from the 54-board study.</p>
       <a href="#depth-study">Explore the 54-board comparison ↗</a></details>
       <div class="rx-brief"></div><div class="rx-plan"></div>
       <div class="rx-open"></div>
       </div><div class="rx-iso" aria-live="polite"></div></div>
       <div class="rx-under"><span>Three alternative uses of the same segment. Share refers to S01 alone.</span><a href="#quantity">Compare all allocations ↗</a></div>`;
    const [L,W,T]=stock;
    const plans=[
      ['Keep the 900 mm entrance clear and use whole lengths.','Shift the floor joints and support each seam.','One uncut sill','1 × 1,665 mm · full section'],
      ['Keep the seat curve and all 80 profiles.','Tighten the spacing to 64 mm and retain the contacts.','Twelve bench pieces','2 strips · 69.85 × 32 mm · 6 pieces each'],
      ['Keep both ends open and the eaves at 2,300 mm.','Split the posts and shorten both bays to 1,443 mm.','A belt and a beam','1,478 × 85 and 1,443 × 90 mm · 35 mm thick']
    ];
    function show(k){
      const i=+k, cuts=trace[i], [brief,change,title,dim]=plans[i];
      let v=0;
      const map=cuts.map(({id,cut:[x,r,y,b,t]},j)=>{
        v+=(r-x)*(b-y)*t;
        const lab=i===0?'Sill 01':i===1?Number(id.split('_')[1].slice(1)):j?'Beam':'Belt';
        return `<a href="#stock-case${i+1}" data-rx-member="${id}" aria-label="Inspect ${id}" title="${id} · ${format(r-x,1)} mm" style="left:${100*x/L}%;top:${100*y/W}%;width:${100*(r-x)/L}%;height:${100*(b-y)/W}%">${lab}</a>`;
      }).join('');
      el.querySelector('.rx-brief').innerHTML=`<small>Keep &nbsp; / &nbsp; ${sizes[i]}</small><h3>${brief}</h3><p>${change}</p>`;
      el.querySelector('.rx-plan').innerHTML=map;
      el.querySelector('.rx-open').innerHTML=`<span>${dim}</span> ${memberLink(i+1,cuts[0].id,'Inspect in 3D')}`;
      el.querySelector('.rx-iso').innerHTML=`<div class="rx-between"><small>0${i+1} &nbsp; / &nbsp; ${labels[i]}</small><span>Orange · S01</span></div><img width="600" height="320" src="${base}trace${i+1}.svg" alt="${title} in ${labels[i]}"><div class="rx-between"><h3>${title}</h3><strong>${(v*100/L/W/T).toFixed(i?2:0)}%</strong></div><div class="rx-between"><a href="#brief${i+1}">Designer &amp; agent ↗</a><span>Blank volume</span></div>`;
    }
    switches(el,'choose','Choose a brief',labels.map((t,i)=>[i,t]),0,show);
    show(0);
  }
  function depth({pairs,orders,single}){
    const el=get('depth-study');
    el.innerHTML=head('AI study &nbsp; / &nbsp; 54 comparisons against seller labels','When does depth help?','<div class="subset"></div>')+
      `<p class="rx-summary">I used the same outline and listed width, withholding length and thickness. <button type="button" class="toFusion60">My six-order fusion rule ↓</button></p>
      <div class="rx-pair rx-test"><div>
        <div class="score60"></div>
        <div class="rx-controls"><div class="measure"></div><div class="correction"></div></div>
        <div class="rx-scores" aria-live="polite"></div>
        <div class="rx-hist" role="group" aria-label="Select a board to inspect its errors"></div>
        <div class="rx-between rx-key"><span>↑ VGGT closer</span><span>↓ 2D closer</span></div>
        <div class="rx-result"></div>
      </div><div class="rx-specimen"></div></div>
      <p class="rx-under">Seller photos and labels from Earthwise Salvage. Screening used listed sizes and excluded C. Six B boards are too few to generalise. We have no field measurements of yield, strength or crack depth.</p>
      <section class="rx-detail fusion60"><small>My method &nbsp; / &nbsp; Input order</small><h3>How I combine six VGGT predictions</h3>
        <div class="rx-controls"><div class="trees"></div>
          <div class="fusion-films">
            <button type="button" data-watch="fir-fusion" aria-haspopup="dialog" aria-controls="film-screen"><span aria-hidden="true">▶</span> Fir 120452 · VGGT film · 0:18</button>
            <a href="#ms-fusion">Maple 111530 · Point cloud replay ↗</a>
          </div>
        </div>
        <div class="weights60"><span>First image</span><b>Main ×2</b><b>Neutral ×1</b><b>Other ×0.25</b><span>→ weighted surface</span></div>
        <div class="rx-matrix"></div><div class="rx-rule"></div>
        <div class="rx-pair rx-notes"><div><small>Pretrained models</small><p>SAM 2.1 isolates timber. VGGT predicts depth from the RGB photos. I register matching pixels across input orders.</p></div>
        <div><small>My weighting rule</small><p>Confidence and distance from the median set the base weight. I keep it within 5 pixels of a suspect mark. By 10 pixels, the first view carries its full multiplier.</p></div></div>
        <div class="routes60"><div><b>A · Multiple views</b>Test agreement. If aspect error exceeds 30% or yield spread exceeds 25 pp, try B.</div><div><b>B · One full view</b>Retest at three scales with and without flipping. Fir 120452 moves here at 33.99% aspect error.</div><div><b>C · Outline</b>When depth fails, use the outline and 88% of listed thickness. Hold if the outline fails.</div></div>
        <div class="rx-under"><span>Weights are heuristic. Evidence grades describe geometry only.</span><a href="#pavilion-evidence">See which 13 primary members rely on C ↗</a></div>
      </section>`;
    el.querySelector('.toFusion60').onclick=()=>{
      const section=el.querySelector('.fusion60');
      section.tabIndex=-1;
      section.focus({preventScroll:true});
      section.scrollIntoView({block:'start',behavior:'instant'});
    };
    let dim='L',grade='all',offset=1,id='111535';
    const q=s=>el.querySelector('.rx-'+s);
    function render(){
      const target=dim==='L'?'length':'thickness';
      const group=pairs.filter(r=>grade==='all'||r.grade===grade);
      const samples=(key,start)=>group.map(r=>{
        const [listed]=r[key],plane=r[key][start],fusion=r[key][start+1],one=single[r.id][key][(start-1)/2];
        const [e2,e1,e3]=[plane,one,fusion].map(x=>Math.abs(x/listed-1)*100);
        return {...r,listed,plane,one,fusion,e2,e1,e3,gain:e2-e3};
      });
      const rows=samples(dim,offset).sort((a,b)=>b.gain-a.gain);
      const median=(group,k)=>{
        const a=group.map(r=>r[k]).sort((a,b)=>a-b);
        return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;
      };
      const n=rows.filter(r=>r.gain>0).length,max=Math.max(...rows.map(r=>Math.abs(r.gain)),1);
      const comparisons=[['L',1,'Length'],['L',3,'Length · corrected'],['T',1,'Thickness'],['T',3,'Thickness · corrected']];
      const scores=el.querySelector('.score60');
      scores.innerHTML=`<small>Median absolute percentage error · Lower is better</small>
        <table><thead><tr><th scope="col">Seller label</th><th scope="col">2D + EXIF</th><th scope="col">VGGT single</th><th scope="col">VGGT fused</th></tr></thead><tbody>`+
        comparisons.map(([key,start,label])=>{
          const batch=samples(key,start),values=['e2','e1','e3'].map(k=>median(batch,k));
          return `<tr class="${key===dim&&offset===start?'active':''}"><th scope="row"><button type="button" data-dim="${key}" data-start="${start}" aria-pressed="${key===dim&&offset===start}">${label}</button></th>`+
            values.map(x=>`<td class="${x===Math.min(...values)?'best':''}">${x.toFixed(2)}%</td>`).join('')+'</tr>';
        }).join('')+'</tbody></table>'+
        `<p>${grade==='all'?'Fusion leads on raw length. After phone correction, 2D leads on both dimensions.':grade==='B'?'Only six examples. Compare individual boards before drawing conclusions.':'These 48 boards passed the multi-view checks.'} <span>Phone correction is exploratory and uses other batches from the same model.</span></p>`;
      scores.onclick=e=>{
        const button=e.target.closest('button');
        if(!button)return;
        dim=button.dataset.dim;offset=+button.dataset.start;
        press(el.querySelector('.measure'),dim);press(el.querySelector('.correction'),offset);
        render();
        scores.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      };
      q('scores').innerHTML=`<small>${target} · ${offset===1?'raw':'corrected'} · 2D error minus fused error (pp)</small>`;
      q('hist').innerHTML=rows.map(r=>`<button type="button" title="${r.id} · ${r.gain.toFixed(2)} pp" aria-label="Board ${r.id}, gain ${r.gain.toFixed(2)} percentage points" data-id="${r.id}"><i style="height:${Math.max(1,46*Math.abs(r.gain)/max)}%;${r.gain>=0?'bottom:50%':'top:50%;background:#878ea6'}"></i></button>`).join('');
      q('result').innerHTML=`<b>VGGT closer on ${n} of ${rows.length} boards</b><p>${'Select a bar to inspect a '+target+' estimate.'}</p>`;
      function inspect(r){
        id=r.id;
        for(const b of q('hist').children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
        q('specimen').innerHTML=`<div class="rx-between"><b>${r.id} &nbsp; / &nbsp; ${r.grade}</b><span>Listed width · ${format(r.width,1)} mm</span></div>
          <img loading="lazy" src="${base}${id}.jpg" alt="Archived photograph of board ${id}">
          <div class="rx-between"><small>${target} · mm</small><b>Listed &nbsp; ${format(r.listed,1)}</b></div>
          <div class="rx-between"><span>2D + EXIF</span><b>${format(r.plane,1)}</b></div>
          <div class="rx-between"><span>VGGT single</span><b>${format(r.one,1)}</b></div>
          <div class="rx-between"><span>VGGT fusion</span><b>${format(r.fusion,1)}</b></div>
          <label class="rx-pick">Inspect board <select>${rows.map(s=>`<option value="${s.id}" ${s.id===id?'selected':''}>${s.id} · ${s.grade}</option>`).join('')}</select></label>`;
        q('specimen').querySelector('select').onchange=e=>{
          inspect(rows.find(s=>s.id===e.target.value));
          q('specimen').querySelector('select').focus({preventScroll:true});
        };
      }
      q('hist').onclick=e=>{const b=e.target.closest('button'); if(b)inspect(rows.find(r=>r.id===b.dataset.id));};
      inspect(rows.find(r=>r.id===id)||rows[0]);
    }
    switches(el,'measure','Withheld dimension',[['L','Length'],['T','Thickness']],dim,k=>{dim=k;render()});
    switches(el,'subset','Evidence group',[['all','All 54'],['A','A · 48'],['B','B · 6']],grade,k=>{grade=k;render()});
    switches(el,'correction','Phone model correction',[[1,'Raw'],[3,'Corrected']],1,k=>{offset=+k;render()});
    render();
    function matrix(k){
      const d=orders[k];
      q('matrix').innerHTML=d.orders.map((o,j)=>`<div><img loading="lazy" src="${base}${k}-${o}.png" alt="Point cloud for order ${o}"><span>${o.split('').join(' ')} <b>${d.yields[j].toFixed(2)}%</b></span></div>`).join('');
      q('rule').innerHTML=`<div><img loading="lazy" src="${base}${k}-fused.png" alt="Fused cloud"><small>Fused &nbsp; / &nbsp; ${format(d.n)} observations</small></div><p><b>${d.rng.toFixed(2)} pp</b> single-cut yield spread across orders. Blue marks disagreement. ${k==='111269'?'Additional tests raise it to 25.29 pp, above 25 pp. Retesting one view gives 13.54 pp and routes this board to B.':k==='111530'?'Orders starting with view 03 carry 69.8% of the weight. Its 14,744 points guide the cut.':'View 02 supplies the cutting surface. The other views help test consistency.'}</p>`;
    }
    switches(el,'trees','Input order examples',[['111530','111530 · Maple'],['115601','115601 · Elm'],['111269','111269 · Maple']],'111530',matrix);
    matrix('111530');
  }
  function pavilion({primary,scan}){
    const el=get('pavilion-evidence');
    el.innerHTML=head('Open Pavilion &nbsp; / &nbsp; Fixed brief','Two missing strips change the grid','<a href="#response3">Karamba3D · 8 loads ↗</a>')+
    `<div class="rx-numbers"><div><strong>17 / 19</strong>Strips at 1,500 mm</div><div><strong>32</strong>Failed allocations</div><div><strong>1,443 mm</strong>First fit in the search</div><div><strong>−7.46%</strong>Grid area</div></div>
     <div class="search60"></div>
     <div class="rx-pair"><div><div class="rx-between"><h3>19 primary members</h3><span>North at top</span></div>
       <div class="rx-floor"></div>
       <div class="rx-legend"><span>A · 4 multiple views</span><span>B · 2 single view</span><span>C · 13 outlines</span></div>
     </div><div class="rx-selection" aria-live="polite"></div></div>
     <div class="rx-under"><span>Evidence grades describe geometry. Verify all 13 C sections and reassess the frame.</span><a href="#fir-trace">Trace fir 120452 ↗</a></div>
     <details open class="rx-detail"><summary>How the braces keep both ends open</summary>
      <div class="rx-pair rx-walk"><img loading="lazy" width="1100" height="720" src="${base}section.png" alt="Two post tiers keep the eaves at 2,300 mm. External anchor axes span 2,643 mm."><img loading="lazy" width="1100" height="534" src="${base}walk.png" alt="One possible path between inner braces spaced 1,303 mm apart below 1.70 m. Check headroom at the sides."></div>
      <p>In the earlier 1,500 mm study the side diagonals reduced longitudinal drift from 38.49 to 2.80 mm. Transverse drift stayed at 82.88 mm until six outer braces brought it to 1.67 mm. The final frame uses different sections and a smaller grid.</p>
      <a href="#response3">Final frame · 4.68 mm peak horizontal movement ↗</a></details>`;
    window.mountBaySearch(el.querySelector('.search60'),scan);
    const map=el.querySelector('.rx-floor');
    function name(m){
      if(m.id.includes('TIE'))return 'Tie '+Number(m.id.slice(4,6));
      const side=m.y<721?'North':'South',bay=m.x<1443?1:2;
      return side+(m.id.includes('BELT')?' belt '+bay+(m.id.endsWith('_0')?'a':'b'):' beam '+bay);
    }
    for(const belt of [false,true]){
      const part=document.createElement('div');
      part.innerHTML=`<b>${belt?'8 belts':'4 beams + 7 ties'}</b><div class="rx-grid"></div>`;
      map.append(part);
      for(const m of primary.filter(r=>r.id.includes('BELT')===belt)){
        const tie=m.id.includes('TIE'),x=tie?6+88*m.x/2886:m.x<1443?28:72,y=tie?50:(m.y<721?12:88)+(belt?(m.id.endsWith('_1')?6:-6):0);
        part.lastChild.insertAdjacentHTML('beforeend',`<button type="button" class="rx-grade${m.grade} ${tie?'rx-tie':''}" style="left:${x}%;top:${y}%" title="${name(m)} · ${m.seg}" aria-label="${name(m)}, grade ${m.grade}" data-id="${m.id}">${tie?Number(m.id.slice(4,6)):''}</button>`);
      }
    }
    function select(m){
      map.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===m.id)));
      const siblings=primary.filter(t=>t.seg===m.seg);
      const reason=m.seg.startsWith('118384-')?'This segment falls 27.4 mm short of the original bay. The revised grid fits ties 6 and 7 side by side. Verify length and section first.':m.seg.startsWith('120452-')?'The same fir segment supplies a north belt and a south beam. Both need 35 mm thickness.':`${siblings.length} of the 19 primary members come from this segment. ${m.grade==='C'?'The thickness comes from a 2D outline and a nominal allowance.':'Check timber strength separately.'}`;
      el.querySelector('.rx-selection').innerHTML=`<small>${m.seg} &nbsp; / &nbsp; Grade ${m.grade}</small><h3>${name(m)} · ${m.species}</h3><p>${reason}</p><div class="rx-between"><span>Segment length</span><b>${format(m.stock,1)} mm</b></div><div class="rx-between"><span>Blank</span><b>${format(m.length)} × ${m.width} × 35 mm</b></div>${memberLink(3,m.id,'Locate this member in 3D')}`;
    }
    map.onclick=e=>{const b=e.target.closest('button'); if(b)select(primary.find(m=>m.id===b.dataset.id));};
    select(primary.find(m=>m.id==='C3_F06_TIE'));
  }
  function bench({ribs}){
    const el=get('bench-spacing');
    el.innerHTML=head('Contour Bench &nbsp; / &nbsp; Fixed profile','The same curve, 970 mm shorter','<div class="pitch"></div>')+
    `<div class="rx-pair rx-bench"><svg role="img" aria-label="Plan of 80 bench profiles at two spacings" viewBox="-20 -50 6110 1600"></svg><div class="rx-caption" aria-live="polite"></div></div>`;
    function change(which){
      const plan=(t,c)=>{
        const rib=ribs.map(([u,v],i)=>`<path stroke-width="${t*.66}" d="M${(i*2+.5)*t},${u} V${v}"/>`).join('');
        const crest=ribs.map((r,i)=>[(i*2+.5)*t,r[2]]);
        return `<g stroke="${c}" fill="none">${rib}<polyline stroke-width="19" points="${crest.map(r=>r.join(',')).join(' ')}"/>${[0,19,39,59,79].map(i=>`<circle r="34" fill="${c}" cx="${crest[i][0]}" cy="${crest[i][1]}"/>`).join('')}</g>`;
      };
      el.querySelector('svg').innerHTML=(which==='final'?'':plan(38.1,'#a3a7b8'))+(which==='initial'?'':plan(32,'#002bea'));
      el.querySelector('.rx-caption').innerHTML=`<small>Plan &nbsp; / &nbsp; 80 profiles</small><h3>${which==='initial'?'6,058 mm':which==='final'?'5,088 mm':'6,058 → 5,088 mm'}</h3><p>${which==='initial'?'The earlier search left 13 parts unassigned at 38.1 mm strip thickness.':which==='final'?'32 mm strips fit all 716 pieces while preserving 1,264 modelled contacts.':'Grey shows the first study. Blue shows the allocated seat. Reducing strip thickness from 38.1 to 32 mm changes the pitch from 76.2 to 64 mm.'}</p><a href="#brief2">Review the brief ↗</a>`;
    }
    switches(el,'pitch','Profile spacing',[['both','Overlay'],['initial','76.2 mm'],['final','64 mm']],'both',change);
    change('both');
  }
  const exhibits={'fir-trace':fir,'depth-study':depth,'pavilion-evidence':pavilion,'bench-spacing':bench};
  let records;
  function mount(){
    for(const [id,draw] of Object.entries(exhibits)){
      const el=get(id);
      if(!el||el.closest('[hidden]')||el.dataset.ready)continue;
      el.dataset.ready='1';
      records??=Promise.all(['records.json','comparison60.json'].map(name=>
        fetch(base+name).then(r=>{if(!r.ok)throw Error(r.status);return r.json()})
      )).then(([existing,study])=>({...existing,...study}));
      records.then(data=>{
        draw(data);
        if(location.hash==='#'+id && !el.closest('[hidden]')) el.scrollIntoView({block:'start',behavior:'instant'});
      }).catch(err=>{
        console.error(err);
        el.innerHTML='<p>Study unavailable. <button type="button">Try again</button></p>';
        el.querySelector('button').onclick=()=>{records=null;delete el.dataset.ready;mount()};
      });
    }
  }
  addEventListener('research:chapter',mount);
  document.addEventListener('DOMContentLoaded',mount);
})();
