const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(x,d=2)=>Number(x).toLocaleString('en-US',{maximumFractionDigits:d});
const get=async url=>{const r=await fetch(url);if(!r.ok)throw Error(`Record unavailable: ${url}`);return r.json();};
function barMarkup(length,segments){
 return `<div class="saved-bar">${segments.map(s=>`<span class="${s.kind}" style="width:${100*s.length/length}%" title="${esc(s.label)}: ${fmt(s.length)} mm"></span>`).join('')}</div><div class="bar-caption">${segments.map(s=>`${esc(s.label)} ${fmt(s.length)} mm`).join(' · ')}</div>`;
}
function unavailable(target,record,label){
 const host=$(target);if(!host)return;
 const message=document.createElement('p');message.className='figure-error';message.setAttribute('role','status');
 message.append(document.createTextNode(label+' could not load. '));
 const link=document.createElement('a');link.href=record;link.textContent='Open the saved record';
 const reload=document.createElement('a');reload.href='';reload.textContent='Reload this page';
 message.append(link,reload);host.prepend(message);
}
get('assets/narrative/defect-experiments.json').then(experiments=>{
 function defect(demand){
  const e=experiments.find(e=>e.configuration.demands[0].length_mm===demand),r=e.after_cutting;
  const segments=demand===600?[
   {kind:'installed',length:r.used_mm,label:'600 mm probe part'},
   {kind:'kerf',length:r.allocation_kerf_mm,label:'Allocation kerf'},
   {kind:'residual',length:r.selected_offcut_mm,label:'Retained offcut'},
   {kind:'kerf',length:r.preparation_kerf_mm,label:'Preparation kerf'},
   {kind:'excluded',length:r.excluded_mm,label:'Excluded region'}
  ]:[{kind:'retained',length:r.retained_unselected_mm,label:'Retained continuous segment'},
      {kind:'kerf',length:r.preparation_kerf_mm,label:'Preparation kerf'},
      {kind:'excluded',length:r.excluded_mm,label:'Excluded region'}];
  $('#defect-ledger').innerHTML=`<div class="eyebrow">1,104.9 mm SOURCE / SAVED SCENARIO</div>${barMarkup(r.source_length_mm,segments)}`;
  $('#defect-outcome').className='defect-value';
  $('#defect-outcome').innerHTML=demand===600?'<strong>600 mm fits.</strong><small>Saved result: OPTIMAL for this isolated demand. ≈225 mm retained offcut after the 3 mm allocation kerf.</small>':'<strong>900 mm no longer fits.</strong><small>Saved result: OPTIMAL before the exclusion → INFEASIBLE after it. The remaining continuous segment is ≈830 mm.</small>';
  all('[data-demand]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.demand)===demand?'true':'false'));
 }
 all('[data-demand]').forEach(b=>b.addEventListener('click',()=>defect(Number(b.dataset.demand))));defect(900);
}).catch(()=>unavailable('#defect-ledger','assets/narrative/defect-experiments.json','The saved trim scenario'));
