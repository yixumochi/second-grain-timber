(() => {
  'use strict';
  const panel=document.querySelector('#available-stock'), root=panel.querySelector('#av-content');
  const dialog=panel.querySelector('dialog'), assets='assets/material-stock/';
  const fit=window.stockDesignFit, pageSize=18;
  const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const mm=value=>value.toFixed(1);
  const dims=values=>values.map(mm).join(' × ');
  // Keep seller trade names at the stated precision. Generic Fir is not Douglas Fir.
  const labels=['Douglas Fir','Yellow Cedar','Coastal Cedar','English Elm','White Oak',
    'Black Walnut','Fir','Maple','Hemlock','Poplar','Oak','Spruce','Elm','Cedar','Madrone','Sapele','Ironwood'];
  const species=title=>labels.find(name=>new RegExp('\\b'+name+'\\b','i').test(title))||'Unspecified';
  const samples=['117755','111269','112337','120237','111690','119298','120607','114899','83214',
    '118490','120004','99397','111433','119937','120001','120257','115601','118338'];
  const gradeNames={A:'Multi-view 3D',B:'Single-view 3D',C:'2D outline · 88% thickness assumed'};
  const shortId=s=>s.parent.id+' / '+String(s.index+1).padStart(2,'0');
  const vol=rows=>rows.reduce((a,s)=>a+s.volume,0);
  const count=(n,word)=>n+' '+word+(n===1?'':'s');

  // Axonometric drawings use millimetres on all axes, with a common scale across rows.
  function drawing({l,w,t},zoom=false){
    const d=w*.62, h=w*.48, width=l+d, height=t+h;
    const view=zoom?`-20 -20 ${width+40} ${height+40}`:`-16 ${(height-510)/2} 4040 510`;
    return `<svg class="av-piece" viewBox="${view}" aria-hidden="true" preserveAspectRatio="xMinYMid meet">
      <path fill="#d4dcff" d="M0 ${h}l${d} -${h}h${l}l-${d} ${h}Z"/>
      <path fill="#7489ff" d="M0 ${h}h${l}v${t}H0Z"/>
      <path fill="#001eff" d="M${l} ${h}l${d} -${h}v${t}l-${d} ${h}Z"/>
    </svg>`;
  }

  function setup(timbers){
    const segments=timbers.flatMap(parent=>parent.cuts.map(([id,l,w,t],index)=>({
      id,l,w,t,parent,index,species:species(parent.title),match:fit.matches[id],volume:l*w*t/1e9
    })));
    const roles=window.stockRoles;
    for(const s of segments)s.roles=roles.expand(s);
    const groups=[...new Set(segments.map(s=>s.species))].map(name=>{
      const rows=segments.filter(s=>s.species===name);
      const photo=samples.find(id=>rows.some(s=>s.parent.id===id))||rows[0].parent.id;
      return {name,photo,n:rows.length};
    }).sort((a,b)=>b.n-a.n||a.name.localeCompare(b.name));
    root.innerHTML=`
      ${roles.markup()}
      <div class="av-species-head">
        <label>Species <select id="av-species"><option value="">All species</option>${[...groups].sort((a,b)=>a.name.localeCompare(b.name)).map(g=>`<option value="${g.name}">${g.name} (${g.n})</option>`).join('')}</select></label>
        <div><span>Segments by seller label</span><button type="button" data-move="-1" aria-label="Previous species">←</button><button type="button" data-move="1" aria-label="More species">→</button></div>
      </div>
      <div class="av-species" role="group" aria-label="Species by segment count">
        ${groups.map(g=>`<button type="button" data-species="${g.name}" aria-pressed="false">
          <img src="${assets}${g.photo}-photo.jpg" alt=""><span>${g.name}<small>${g.n}</small></span></button>`).join('')}
      </div>
      <form class="av-filters" aria-label="Filter segments">
        <label>Search<input name="term" type="search" placeholder="ID or species" autocomplete="off"></label>
        <button type="button" class="av-toggle" aria-controls="av-size av-evidence av-fit av-order" aria-expanded="false">Filters +</button>
        <fieldset id="av-size"><legend>Minimum size · mm</legend>
          ${['Length','Width','Thickness'].map((name,i)=>`<label>${['L','W','T'][i]}<input name="${name.toLowerCase()}" aria-label="Minimum ${name.toLowerCase()} in mm" type="number" min="0" step="any" inputmode="decimal" placeholder="0"></label>`).join('')}
        </fieldset>
        <label id="av-evidence">Evidence<select name="grade"><option value="">All grades</option><option>A</option><option>B</option><option>C</option></select></label>
        <label id="av-fit">Size match<select name="fit"><option value="">All segments</option><option value="yes">Matched</option><option value="no">Unmatched</option></select></label>
        <label id="av-order">Sort by<select name="order"><option value="l">Longest</option><option value="w">Widest</option><option value="t">Thickest</option><option value="volume">Volume ↓</option><option value="species">Species A–Z</option><option value="id">Segment ID</option></select></label>
        <button type="reset">Reset</button>
      </form>
      <div class="av-results">
        <div class="av-meta"><div aria-live="polite"></div><button type="button" data-export>Export CSV ↓</button></div>
        <div class="av-thead av-grid" aria-hidden="true"><span>Timber / Cut</span><span>Species</span><span class="av-scale"><i>0</i><i>1</i><i>2</i><i>3</i><i>4 m</i></span><span>Length</span><span>Width</span><span>Thickness</span><span>Photo</span><span>Size match</span><span></span></div>
        <div class="av-list" role="list" aria-label="Estimated cut segments"></div>
        <div class="av-pages"><button data-page="-1">← Previous</button><span></span><button data-page="1">Next →</button></div>
      </div>
      <p class="sg-small av-note">Seller names · Estimated cuts · Verify dimensions, condition and availability. <a href="#ms-fit">Size rules ↗</a></p>`;
    const q=s=>root.querySelector(s),form=q('.av-filters'), select=q('#av-species'),strip=q('.av-species');
    const allButtons=selector=>root.querySelectorAll(selector);
    const picker=roles.bind(root,segments,filter);
    let results=[],page=0;
    const pages=()=>Math.ceil(results.length/pageSize);
    const toggle=q('.av-toggle');
    function toggleLabel(){
      const used=[...form.querySelectorAll('[type=number],select')].filter(el=>el.value&&el.value!=='l').length;
      toggle.textContent='Filters'+(used?' ('+used+')':'')+(form.classList.contains('is-open')?' −':' +');
    }
    toggle.onclick=()=>{
      toggle.setAttribute('aria-expanded',String(form.classList.toggle('is-open')));
      toggleLabel();
    };
    function filter(){
      toggleLabel();
      const v=Object.fromEntries(new FormData(form)),term=v.term.trim().toLowerCase().replace(/^#/,'');
      const selected=select.value;
      for(const btn of allButtons('[data-species]'))btn.setAttribute('aria-pressed',String(btn.dataset.species===selected));
      results=segments.filter(s=>(!selected||selected===s.species)&&(!v.grade||s.parent.grade===v.grade)
        &&(!v.fit||Boolean(s.match)===(v.fit==='yes'))&&s.l>=Number(v.length)&&s.w>=Number(v.width)&&s.t>=Number(v.thickness)
        &&(!term||[s.id,shortId(s),s.species,s.parent.title,s.match?.[0]||''].some(x=>x.toLowerCase().includes(term))));
      results=picker.apply(results);
      q('.av-thead span:nth-child(2)').textContent='Species / '+picker.basis();
      const order=v.order;
      results.sort((a,b)=>(order==='species'?a.species.localeCompare(b.species):order==='id'?0:b[order]-a[order])||a.id.localeCompare(b.id,undefined,{numeric:true}));
      page=0;render();
    }
    function render(){
      const n=results.length,matched=results.filter(s=>s.match).length, start=page*pageSize;
      panel.querySelector('.av-total').innerHTML=`<span>${count(n,'segment')}</span><span>${count(new Set(results.map(s=>s.parent.id)).size,'timber')}</span><span>${vol(results).toFixed(3)} m³</span>`;
      q('.av-meta div').textContent=n?`${start+1}–${Math.min(start+pageSize,n)} of ${n}  ·  ${matched} fit the catalogue  ·  ${n-matched} outside`:'No matching segments. Try a smaller size or reset filters.';
      q('[data-export]').disabled=!n;
      q('.av-list').innerHTML=results.slice(start,start+pageSize).map(s=>`<div role="listitem">
        <button type="button" class="av-row av-grid" data-piece="${s.id}" aria-haspopup="dialog">
        <span class="av-id">${shortId(s)}</span>
        <span class="av-name">${s.species}<small class="role55">${picker.label(s)}</small>${s.roles.product?'<small class="role55-flag">'+s.roles.product+'</small>':''}</span>
        <span class="av-profile">${drawing(s)}</span>
        <span class="av-length">${mm(s.l)}</span><span class="av-width">${mm(s.w)}</span><span class="av-thick">${mm(s.t)}</span>
        <span class="av-grade">${s.parent.grade}</span>
        <span class="av-match" title="${s.match?fit.sizes[s.match[0]].join(' × ')+' mm':'No matching component size'}">${s.match?`${s.match[0]} × ${s.match[1]}`:'No match'}</span>
        <span class="av-arrow" aria-hidden="true">↗</span></button></div>`).join('');
      q('.av-pages').hidden=pages()<=1;
      q('.av-pages span').textContent=`${page+1} / ${pages()}`;
      q('[data-page="-1"]').disabled=!page;
      q('[data-page="1"]').disabled=page+1>=pages();
    }
    function show(s){
      const r=s.parent,box=window.stockCallouts[r.id].boxes[s.index];
      const [a,b,c,d,e,f]=box,H=r.special?384:r.grade==='C'?242:373;
      const focus=(x1,x2,y1,y2)=>`M${x1} ${y1}H${x2}V${y2}H${x1}Z`;
      const outline=focus(a,b,c,d)+(r.grade==='C'?'':focus(a,b,e,f));
      const match=s.match, size=match&&fit.sizes[match[0]];
      const reasons=[s.l<303?'length':'',s.w<43?'width':'',s.t<15?'thickness':''].filter(Boolean);
      const family=segments.filter(p=>p.parent===r);
      dialog.innerHTML=`<div class="av-detail-head"><h2 id="av-detail-title">${s.species} &nbsp; / &nbsp; ${shortId(s)}</h2><button data-close autofocus>Close ×</button></div>
        <div class="av-detail-main"><img class="av-photo" src="${assets}${r.id}-photo.jpg" alt="Seller photo for ${r.id}">
          <div><div class="av-drawing">${drawing(s,true)}</div>
          <h3>${dims([s.l,s.w,s.t])} mm</h3>
          <p>${s.id} &nbsp; · &nbsp; ${s.volume.toFixed(5)} m³</p>
          <p>${r.grade} &nbsp; / &nbsp; ${gradeNames[r.grade]}</p></div>
        </div>
        ${roles.detail(s)}
        <div class="av-source"><a href="${escape(r.url)}" target="_blank" rel="noopener noreferrer">${escape(r.title)} ↗</a>
        <span>Listed · ${dims(r.dims)} mm</span></div>
        <div class="av-cuts"><div>${family.map(p=>`<button data-piece="${p.id}" aria-pressed="${s===p}">Cut ${p.index+1}</button>`).join('')}</div><span>${r.rate.toFixed(1)}% timber yield</span></div>
        <div class="av-plan">
          <img src="${assets}${r.id}-cut.jpg" width="1152" height="${H}" alt="Cut ${s.index+1} highlighted on the original timber">
          <svg viewBox="0 0 1152 ${H}" aria-hidden="true">${r.grade==='C'&&!r.special?`<image href="${assets}labels/${r.id}.png" width="1152" height="242" preserveAspectRatio="none"/>`:''}
          <path fill="#f6f1e8" fill-opacity=".68" fill-rule="evenodd" d="M0 0H1152V${H}H0Z${outline}"/>
          <path d="${outline}" fill="none" stroke="#001eff" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
        </div>
        <div class="av-outcome"><h3>Catalogue fit</h3><p>${match?`${match[0]} &nbsp; · &nbsp; ${count(match[1],'part')} at ${size.join(' × ')} mm`:`No match · Insufficient ${reasons.join(' and ')}`}</p></div>
        <div class="cs-uses" data-uses></div>
        <p class="sg-small">22 component sizes · 3 mm allowance per dimension · Strength unverified</p>
        ${r.notes.length?`<details><summary>Review notes</summary><p>${escape(r.notes.join(' '))}</p></details>`:''}`;
      window.showStockUses?.(s.id,dialog.querySelector('[data-uses]'));
      if(!dialog.open){dialog.showModal();dialog.scrollTop=0;}
      else dialog.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    }
    const refreshArrows=()=>{
      q('[data-move="-1"]').disabled=strip.scrollLeft<1;
      q('[data-move="1"]').disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-1;
    };
    const motion=matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth';
    strip.onscroll=refreshArrows;
    new ResizeObserver(refreshArrows).observe(strip);
    for(const btn of allButtons('[data-move]'))btn.onclick=()=>strip.scrollBy({left:Number(btn.dataset.move)*strip.clientWidth*.92,behavior:motion});
    select.onchange=()=>{
      filter();
      const tile=strip.querySelector('[aria-pressed="true"]');
      strip.scrollTo({left:tile?tile.offsetLeft:0,behavior:motion});
    };
    strip.onclick=e=>{
      const tile=e.target.closest('[data-species]');if(!tile)return;
      select.value=select.value===tile.dataset.species?'':tile.dataset.species;
      filter();
    };
    form.oninput=filter;
    form.onsubmit=e=>e.preventDefault();
    form.onreset=event=>{
      event.preventDefault();
      picker.reset();
      select.value='';
      strip.scrollLeft=0;
      for(const field of form.querySelectorAll('input'))field.value='';
      for(const field of form.querySelectorAll('select'))field.selectedIndex=0;
      filter();
    };
    for(const el of allButtons('[data-page]'))el.onclick=()=>{
      page+=Number(el.dataset.page);render();
      q('.av-results').scrollIntoView({block:'start',behavior:'instant'});
      q('.av-row').focus({preventScroll:true});
    };
    function choose(e){
      const button=e.target.closest('[data-piece]');
      if(button)show(segments.find(s=>s.id===button.dataset.piece));
      if(e.target.closest('[data-close]'))dialog.close();
    }
    q('.av-list').onclick=dialog.onclick=choose;
    q('[data-export]').onclick=()=>{
      const data=[['Segment ID','Timber ID','Cut','Seller species','Length mm','Width mm','Thickness mm','Volume m3','Evidence grade','Matched size','Parts','Part L x W x T mm','Parent yield %','Seller listing','Whole section roles','Profile rules','Case blank roles','Roles used','Strength','Checks','Seller product flag','Case eligibility'],
        ...results.map(s=>[s.id,s.parent.id,s.index+1,s.species,s.l,s.w,s.t,s.volume.toFixed(9),s.parent.grade,s.match?.[0]||'',s.match?.[1]||0,
          s.match?fit.sizes[s.match[0]].join(' x '):'',s.parent.rate,s.parent.url,s.roles.whole.join(' | '),s.roles.why.join(' | '),s.roles.blank.join(' | '),s.roles.used.join(' | '),'Unverified',roles.check,s.roles.product,s.roles.product?'On hold':'Candidate'])];
      const csv=data.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
      a.download='Second-Grain-Available-Stock-'+results.length+'.csv';
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    };
    openSegment=id=>{
      const s=segments.find(x=>x.id===id);
      if(s)show(s);
    };
    filter();
    followLink();
  }
  let openSegment;
  function followLink(){
    if(!panel.hidden && openSegment && panel.dataset.segment){
      openSegment(panel.dataset.segment);
      delete panel.dataset.segment;
    }
  }
  let started=false;
  function activate(){
    if(panel.hidden){if(dialog.open)dialog.close();return;}
    if(started){followLink();return;}
    started=true;
    window.loadTimberStock().then(setup).catch(error=>{
      root.textContent='Stock unavailable. Reload to retry.';console.error(error);
    });
  }
  addEventListener('research:chapter',activate);
  activate();
})();

document.addEventListener('click',event=>{
 if(!event.target.closest('[data-held-link]'))return;
 document.getElementById('stock-hold').hidePopover();
 let tries=0;
 function showHeld(){
   const box=document.querySelector('#available-stock [data-product]');
   if(!box){if(++tries<80)setTimeout(showHeld,60);return;}
   const clear=document.querySelector('#available-stock button[type="reset"]');
   if(clear)clear.click();
   box.checked=true;
   box.dispatchEvent(new Event('change',{bubbles:true}));
   box.scrollIntoView({block:'center'});
 }
 setTimeout(showHeld,100);
});
