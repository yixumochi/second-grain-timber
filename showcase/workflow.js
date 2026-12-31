import {mountCloud} from './material-cloud.js?v=20261108';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'Not recorded').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error('Saved record could not be loaded ('+r.status+').');return r.json();};
let material,cloudDispose;
function route(){if(document.body.dataset.activeChapter==='materials'&&material)showStep();}
addEventListener('research:chapter',route);
function showStep(){
 if(!material||cloudDispose)return;
 cloudDispose=mountCloud($('#cloud'),material.cloud,{box:$('#cloud-box'),color:$('#cloud-color'),filter:$('#cloud-filter'),reset:$('#cloud-reset')});
 $('#cloud-color').dispatchEvent(new Event('change'));
 $('#cloud-box').dispatchEvent(new Event('change'));
}
$('#unit-toggle').addEventListener('click',e=>{
 const inch=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',inch);
 $('#source-dimensions').textContent=inch?'43.5 × 7.375 × 7.125 in':'1104.90 × 187.325 × 180.975 mm';
 e.currentTarget.textContent=inch?'Show millimetres':'Show source inches';
});
all('[data-cloud-view]').forEach(b=>b.addEventListener('click',()=>{
 $('#cloud-filter').value=b.dataset.cloudView;$('#cloud-filter').dispatchEvent(new Event('change'));
}));
get('assets/material.json').then(m=>{
 material=m;
 $('#cloud-filter').innerHTML='<option value="all">All views</option>'+Object.entries(m.cloud.view_labels||{}).map(([k,v])=>`<option value="${esc(k)}">View ${esc(v)}</option>`).join('');
 $('#source-photo').src=m.views[0].photo;
 route();
 document.dispatchEvent(new CustomEvent('material-ready',{detail:m}));
}).catch(()=>{
 const status=$('#load-status');status.hidden=false;status.textContent='Source record unavailable. Reload to retry.';
});
all('[data-scroll]').forEach(a=>a.addEventListener('click',e=>{
 e.preventDefault();const target=document.getElementById(a.dataset.scroll);
 target?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
}));
