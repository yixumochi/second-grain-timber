// Only the source-material viewer needs these modules.
function activate(){
  if(document.body.dataset.activeChapter!=='materials'||!document.getElementById('material-tools').open)return;
  Promise.all([import('./workflow.js?v=44'),import('./narrative.js?v=44')]).catch(()=>{
    const status=document.getElementById('load-status');
    status.hidden=false;
    status.textContent='Material viewer unavailable. Reload to retry.';
  });
}
addEventListener('research:chapter',activate);
document.getElementById('material-tools').addEventListener('toggle',activate);
activate();
