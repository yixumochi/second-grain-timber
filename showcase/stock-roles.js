(() => {
  const {segments,templates}=window.stockRoleAudit;
  const names=['Primary','Secondary','Post','Brace','Rafter','Deck','Wall Cladding','Wall Backing','Roof Covering','Roof Backing','Stud','Opening Trimmer','Bench strip'];
  const rules={
    rail:'Rail → Primary + Wall Backing · 35–100 mm thick, W ≥ 1.5 T',
    joist:'Joist → Secondary · 35–100 mm thick, W ≥ 1.5 T',
    post:'Post · both sides ≥ 70 mm, aspect ratio ≤ 2',
    cladding:'Wall Cladding · 6–40 mm thick, W ≥ 2 T',
    deck:'Deck · 20–65 mm thick, W ≥ 1.5 T',
    stud:'Stud + Opening Trimmer · 35–65 mm thick, W ≥ 65 mm',
    backing:'Wall + Roof Backing · 18–65 mm thick, W ≤ 110 mm'
  };
  const modes={
    combined:['Combined','Whole section or cut blank. Each segment counts once per role. Held segments are excluded from roles.'],
    whole:['Whole section','Size only. Held segments are excluded. Primary and Secondary share one rule.'],
    blank:['Case blanks','Fits at least one Bench or Pavilion blank after preparation. Each fit is tested separately.'],
    used:['Case use','Distinct segments assigned in the three independent designs. A segment can appear in several roles.']
  };
  const ruleList=keys=>'<ul>'+keys.map(k=>'<li>'+rules[k]+'</li>').join('')+'</ul>';
  const special='Cladding or deck also permits roof covering. Primary, secondary or wall backing also permits bracing.';
  const mm=n=>Number(n.toFixed(3));
  const fmt=q=>[q.l,q.w,q.t].map(mm).join(' × ');
  const source='<a href="#reuse-path">Seattle code &amp; reuse ↗</a>';
  const check='Verify actual dimensions, species, grade documentation, defects and decay before structural use.';
  const tolerance='Bench and Pavilion reserve 3 mm per dimension. For C segments, these designs allow for 10% less thickness. This checks a single blank without nesting or competing orders.';
  function expand(s){
    const d=segments[s.id];
    if(d.product)return {...d,whole:[],blank:[],combined:[],used:[]};
    const blank=[...new Set(d.fit.map(i=>templates[i].role))];
    return {...d,blank,combined:[...new Set([...d.whole,...blank])]};
  }
  function markup(){
    return `<section class="roles55" aria-label="Candidate timber roles">
      <div class="roles55-top"><h2>Roles</h2><div class="roles55-modes" role="group" aria-label="Role basis">
      ${Object.entries(modes).map(([mode,[name]])=>`<button type="button" data-basis="${mode}">${name}</button>`).join('')}</div>
      <details class="roles55-info"><summary>Rules &amp; checks</summary>
      <div><b>Section rules · W = width, T = thickness</b>${ruleList(Object.keys(rules))}
      <p>${special} One segment can match several roles. Counts overlap.</p>
      <p><b>Case blanks</b> · ${tolerance} Shelter uses whole lengths. Bench strips use the cladding profile in the solver. Pavilion rafters use the secondary profile.</p>
      <p><b>Strength unverified</b> · ${check} ${source}</p>
      <p>35 segments from 12 listings are on hold. The seller identifies laminated timber or butcher block. Bonding and structural grade need verification.</p>
      <small>Project filters · desk_preliminary.py / dimension_roles &amp; ROLE_MAP · desk_cubbyhouse.py / allowed_roles</small></div></details></div>
      <div class="roles55-bar" role="group" aria-label="Filter by role"></div>
      <div class="roles55-note"><span></span><label><input type="checkbox" data-product> On hold <b></b></label><b>Strength unverified</b></div></section>`;
  }
  function bind(root,all,refresh){
    const bar=root.querySelector('.roles55-bar'),note=root.querySelector('.roles55-note span');
    const product=root.querySelector('[data-product]');
    product.onchange=refresh;
    let mode='combined',value='';
    const choices=()=>names.filter(n=>all.some(x=>x.roles[mode].includes(n)));
    const match=(s,n=value)=>n&&s.roles.product?false:n==='none'?!s.roles[mode].length:!n||s.roles[mode].includes(n);
    function controls(){
      let opts=choices();
      const first=opts.slice(0,5),extra=opts.slice(5);
      bar.innerHTML=['',...first].map(n=>`<button type="button" data-role="${n}">${n||'All'} <b></b></button>`).join('')+
        `<select aria-label="More roles"><option value="">More roles</option>${[...extra,'none'].map(n=>`<option value="${n}"></option>`).join('')}</select>`;
      for(const b of root.querySelectorAll('[data-basis]'))b.setAttribute('aria-pressed',String(b.dataset.basis===mode));
      note.textContent=modes[mode][1];
    }
    function apply(rows){
      product.nextElementSibling.textContent='('+rows.filter(s=>s.roles.product&&match(s)).length+')';
      if(product.checked)rows=rows.filter(s=>s.roles.product);
      const count=n=>rows.filter(s=>match(s,n)).length;
      for(const b of bar.querySelectorAll('[data-role]')){
        b.setAttribute('aria-pressed',String(b.dataset.role===value));
        b.querySelector('b').textContent=count(b.dataset.role);
      }
      const select=bar.querySelector('select');
      for(const opt of select.options)if(opt.value){
        const title=opt.value==='none'?(mode==='used'?'Unused':'No fit'):opt.value;
        opt.textContent=title+'  ·  '+count(opt.value);
      }
      select.value=Array.from(select.options).some(x=>x.value===value)?value:'';
      select.classList.toggle('chosen',!!select.value);
      return rows.filter(s=>match(s));
    }
    root.querySelector('.roles55-modes').onclick=e=>{
      const btn=e.target.closest('[data-basis]');if(!btn||btn.dataset.basis===mode)return;
      mode=btn.dataset.basis;
      if(value==='none'||!choices().includes(value))value='';
      controls();refresh();
    };
    bar.onclick=e=>{
      const b=e.target.closest('[data-role]');if(!b)return;
      value=b.dataset.role===value?'':b.dataset.role;refresh();
    };
    bar.onchange=e=>{value=e.target.value;refresh();};
    controls();
    return {apply,reset(){value='';mode='combined';product.checked=false;controls();},label(s){
      if(s.roles.product)return 'On hold';
      const v=s.roles[mode];
      if(!v.length)return mode==='used'?'Unused':'No fit';
      return (value||names.find(n=>v.includes(n)))+(v.length>1?' +'+(v.length-1):'');
    },basis(){return modes[mode][0];}};
  }
  function detail(s){
    const d=s.roles;
    const line=(key,roles)=>`<div><b>${key}</b><span>${roles.join(' · ')||'None'}</span></div>`;
    const explain=d.why.length?ruleList(d.why):'<p>No whole-section profile matches the estimated width and thickness.</p>';
    return `<section class="roles55-detail"><h3>Role check</h3>
    ${d.product?'<p class="role55-review"><strong>'+d.product+' · On hold.</strong> Excluded from all three designs pending product, bond and grade verification.</p>':''}
    ${!d.whole.length&&d.blank.length?'<p>The original section matches no profile. A smaller blank fits after cutting.</p>':''}
    ${line('Whole section',d.whole)}${line('Case blanks',d.blank)}${line('Case use',d.used)}
    <details><summary>Why these roles?</summary>
    <p>W ${mm(s.w)} mm · T ${mm(s.t)} mm · W / T ${(s.w/s.t).toFixed(3)}</p>
    ${explain}<p>${special}</p>
    <b>Shortest blank per section · L × W × T in mm</b>
    <ul>${templates.map((q,i)=>`<li>${d.product?'On hold':d.fit.includes(i)?'Fits':'Outside'} · ${q.role} · ${fmt(q)}</li>`).join('')}</ul>
    <p>${tolerance}</p></details>
    <p><strong>Strength unverified.</strong> ${check} ${source}</p></section>`;
  }
  window.stockRoles={markup,bind,expand,detail,check};
})();
