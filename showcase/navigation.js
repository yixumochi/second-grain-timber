/* Navigation stays available even when an optional data viewer fails to load. */
(() => {
  const aliases = {evidence:'materials',boundaries:'cases',films:'cases'};
  Object.assign(aliases,{algorithm:'design','design-workflow':'design','ai-agent-briefs':'briefs','ai-form-change':'case2','ai-structural-change':'feedback','film-design-agent':'design','film-stock-allocation':'allocation','allocation-ledger':'allocation',nodes:'feedback','revision-decisions':'feedback'});
  for (let i=1;i<=3;i++) aliases['case'+i+'-verification']='feedback';
  const titles = {cover:'Reclaimed timber research',overview:'Designing with reclaimed timber',materials:'Material Intelligence',algorithm:'Computational Design',design:'Computational Design',allocation:'Material Allocation',feedback:'Structural analysis',cases:'Daylight studies',case1:'Timber Shelter',case2:'Contour Bench',case3:'Open Pavilion','film-design-agent':'Design Agent Video','film-stock-allocation':'Stock → Cut Part → Building'};
  const primaryRoutes = {materials:'material-stock',algorithm:'design'};
  titles.comparison='Three briefs compared';
  titles.briefs='Design Agent';
  titles['material-stock']='Material Stock';
  titles['available-stock']='Available Stock';
  primaryRoutes['material-stock']='material-stock';
  const picker=document.querySelector('.mobile64 select');
  const routes=[...document.querySelectorAll('.chapter-nav a')];
  if(picker){
    for(const route of routes)picker.add(new Option(route.textContent,route.hash));
    picker.onchange=()=>{location.hash=picker.value};
  }
  let active;
  let example='1';
  function hydrateMedia(panel) {
    const attributes = ['src', 'srcset', 'poster', 'href'];
    const pending = panel.querySelectorAll(attributes.map(name => '[data-media-' + name + ']').join(','));
    const videos = new Set();
    pending.forEach(element => {
      if (element.closest('[hidden]')) return;
      for (const name of attributes) {
        const key = 'data-media-' + name;
        const value = element.getAttribute(key);
        if (value === null) continue;
        if (!element.hasAttribute(name)) element.setAttribute(name, value);
        element.removeAttribute(key);
        if (name === 'src') {
          const video = element.closest('video');
          if (video) videos.add(video);
        }
      }
    });
    videos.forEach(video => video.load());
  }
  function navigate() {
    let hash;
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch { hash = ''; }

    const target = document.getElementById(hash);
    // A chapter tab keeps the selected project. A numbered link always selects its own.
    example=hash.match(/^(?:brief|design|hierarchy|allocation|case|stock-case|response)([123])$/)?.[1]||example;
    const brief='brief'+example;
    document.querySelectorAll('[data-hierarchy]').forEach(p=>p.hidden=p.dataset.hierarchy!==example);
    document.querySelectorAll('.mp-page').forEach(page=>page.hidden=!page.id.endsWith(example));
    document.querySelectorAll('.brief-panel').forEach(p=>p.hidden=p.id!==brief);
    document.querySelectorAll('#briefs .cs-choices a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+brief?'true':'false'));
    const requested = aliases[hash] || (target?.closest('[data-chapter]')?.dataset.chapter) || hash;
    // Skip links and in-figure anchors must never select a different chapter.
    const chapter = Object.hasOwn(titles,requested) ? requested : hash ? active || 'overview' : 'cover';
    const changed = active !== chapter;
    const navChapter = (hash==='films'||hash==='depth-study') ? hash : /^case\d$/.test(chapter) ? 'cases' : primaryRoutes[chapter] || chapter;
    document.querySelectorAll('[data-chapter]').forEach(el => { el.hidden = el.dataset.chapter !== chapter; });
    const indexLink = document.querySelector('[data-index-link]');
    indexLink.setAttribute('aria-label', '00 System map');
    document.querySelectorAll('.chapter-nav a').forEach(link => {
      if (link.hash === '#' + navChapter) {
        link.setAttribute('aria-current','page');
        const nav = link.parentElement;
        if (nav && nav.scrollWidth > nav.clientWidth) {
          nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
        }
      }
      else link.removeAttribute('aria-current');
    });
    if(picker)picker.value='#'+navChapter;
    document.body.dataset.activeChapter = chapter;
    const title = hash==='films' ? 'Project films' : hash==='depth-study' ? '54-board AI study' : titles[chapter];
    document.title = title + ' — SECOND GRAIN';
    const panel = document.querySelector('[data-chapter="' + chapter + '"]');
    const records = panel.querySelector(':scope > [data-evidence-view]');
    let viewChanged = false;
    if (records) {
      const diagram = panel.querySelector(':scope > [data-diagram-view]');
      const scene = panel.querySelector(':scope > [data-object-view]');
      const view = hash === 'main' ? document.body.dataset.chapterView
        : records.contains(target) ? 'evidence' : diagram.contains(target) ? 'diagram' : 'object';
      viewChanged = document.body.dataset.chapterView !== view;
      records.hidden = view !== 'evidence';
      diagram.hidden = view !== 'diagram';
      scene.hidden = view !== 'object';
      document.body.dataset.chapterView = view;
    } else {
      delete document.body.dataset.chapterView;
    }
    document.body.classList.toggle('mapping',chapter==='design'||chapter==='allocation');
    hydrateMedia(panel);
    document.querySelectorAll('video').forEach(video => { if (video.closest('[hidden]')) video.pause(); });
    const projectTab = target?.matches('.mp-page, .brief-panel');
    const anchor = target && !projectTab && target !== panel && !target.matches('[data-diagram-view]') && !target.closest('[hidden]') ? target : null;
    const entering = (changed || viewChanged) && active;
    if (anchor && hash !== 'main') {
      let disclosure = anchor.closest('details');
      while (disclosure) {
        disclosure.open = true;
        disclosure = disclosure.parentElement?.closest('details');
      }
      if (entering) {
        if (anchor.tabIndex < 0 && !anchor.hasAttribute('tabindex')) anchor.tabIndex = -1;
        anchor.focus({preventScroll:true});
      }
      anchor.scrollIntoView({block:'start',behavior:'instant'});
    } else if ((entering || target === panel || projectTab) && hash !== 'main') {
      if (entering) {
        const heading = [...panel.querySelectorAll('h1,h2')].find(item => !item.closest('[hidden]'));
        const previousRoute = /^case\d$/.test(active) ? 'cases' : primaryRoutes[active] || active;
        const cardRoute = chapter === 'overview' ? previousRoute : active;
        const card = panel.querySelector(`.sg a[href="#${cardRoute}"]`);
        if (card) card.focus({preventScroll:true});
        else if (heading) { heading.tabIndex = -1; heading.focus({preventScroll:true}); }
      }
      const currentHash = location.hash;
      requestAnimationFrame(() => {
        if (location.hash === currentHash) window.scrollTo({top:0,behavior:'instant'});
      });
    }
    if (hash === 'main') { const main=document.getElementById('main');main.tabIndex=-1;main.focus({preventScroll:true}); }
    active = chapter;
    window.dispatchEvent(new CustomEvent('research:chapter',{detail:{chapter,changed}}));
  }
  document.querySelectorAll('[data-diagram-zoom]').forEach(button => button.addEventListener('click', () => {
    const scroll = document.getElementById(button.getAttribute('aria-controls'));
    const enlarged = scroll.classList.toggle('is-enlarged');
    button.setAttribute('aria-pressed', String(enlarged));
    button.textContent = enlarged ? 'Fit diagram' : 'Zoom diagram';
    if (enlarged) scroll.scrollIntoView({block:'start',behavior:'instant'});
    else scroll.scrollLeft = 0;
  }));
  addEventListener('hashchange',navigate);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',navigate,{once:true});
  else navigate();
})();
