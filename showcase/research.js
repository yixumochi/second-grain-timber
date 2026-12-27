// Keep the reading entry light. Load saved-data viewers when their chapter opens.
const started = new Map();
function start(path) {
  if (!started.has(path)) {
    if(path==='./workflow.js'){
      const status=document.getElementById('load-status');
      if(!status.classList.contains('error')){status.hidden=false;status.textContent='Loading saved evidence…';}
    }
    const version=path==='./workflow.js'?'20261108':'round3';
    started.set(path, import(path+'?v='+version).catch(() => {
      started.delete(path);
      const status=document.getElementById('load-status');
      status.hidden=false;status.className='error';
      status.innerHTML='An interactive viewer could not load. <a href="">Reload this page</a> or <a href="technical.html">open the technical appendix</a>.';
    }));
  }
}
function activate() {
  const chapter=document.body.dataset.activeChapter;
  if (chapter==='allocation' && document.getElementById('allocation-ledger').open) start('./workflow.js');
  if (!chapter || chapter==='cover'||['overview','design','allocation','feedback','cases'].includes(chapter)||chapter.startsWith('film-')||['diagram','object'].includes(document.body.dataset.chapterView)) return;
  if(chapter==='materials'&&!document.getElementById('material-tools').open) return;
  if(chapter==='algorithm'&&!document.getElementById('method-tools').open) return;
  start('./workflow.js');
  start('./narrative.js');
  if (chapter==='algorithm') { start('./method-interactions.js');start('./compact-motion.js'); }
  if (chapter==='algorithm'||/^case\d$/.test(chapter)) start('./response-motion.js');
}
addEventListener('research:chapter',activate);
activate();

document.querySelectorAll('.ai-archive-block, #allocation-ledger').forEach(el=>el.addEventListener('toggle',()=>{if(el.open){activate();window.dispatchEvent(new Event('resize'));}}));
