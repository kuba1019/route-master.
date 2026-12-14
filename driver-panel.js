(()=> {
  const API='https://route-master-api.onrender.com';
  const tokenKey='rm_access_token';
  const main=document.querySelector('main.wrap');
  if(!main)return;
  const panel=document.createElement('section');
  panel.className='card jobs-panel';
  panel.innerHTML='<div class="jobs-head"><div><h2>Moje zlecenia</h2><p class="muted">Dodawaj własne adresy i obsługuj swoje dostawy oraz wizyty.</p></div><button class="secondary" id="jobsRefresh" type="button">Odśwież</button></div><div id="jobsList" class="jobs-list"><p class="muted">Zaloguj się, aby dodawać i obsługiwać własne zlecenia.</p></div>';
  main.append(panel);
  const create=document.createElement('form');create.className='job-create';
  create.innerHTML='<h3>Dodaj własne zlecenie</h3><div class="job-create-grid"><label>NAZWA KLIENTA<input name="customer_name" maxlength="160" placeholder="np. Jan Kowalski"></label><label>ADRES<input name="address" maxlength="500" required placeholder="Ulica, numer, kod i miasto"></label><label>TELEFON<input name="phone" type="tel" maxlength="40" placeholder="+48…"></label><label>TERMIN<input name="scheduled_at" type="datetime-local"></label><label class="job-create-wide">UWAGI<textarea name="notes" rows="2" maxlength="2000" placeholder="Informacje o dostawie lub wizycie"></textarea></label></div><button class="primary" type="submit">Dodaj do moich zleceń</button><div class="status" id="jobCreateStatus"></div>';
  panel.insertBefore(create,panel.querySelector('.jobs-list'));
  const style=document.createElement('style');
  style.textContent='.jobs-panel{grid-column:1/-1}.job-create{margin:14px 0;padding:15px;background:#f8faff;border:1px solid #e4ebf6;border-radius:13px}.job-create h3{font-size:14px;margin:0 0 12px}.job-create-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.job-create label{font-size:11px;font-weight:750;color:#61718a}.job-create input,.job-create textarea{display:block;width:100%;margin-top:5px;border:1px solid #d6dfec;border-radius:9px;padding:10px;font:inherit;font-size:14px}.job-create-wide{grid-column:1/-1}.job-create button{margin-top:10px}@media(max-width:520px){.job-create-grid{grid-template-columns:1fr}.job-create-wide{grid-column:auto}}.jobs-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.jobs-head h2{margin-bottom:4px}.jobs-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-top:12px}.job-card{border:1px solid #e3eaf4;border-radius:14px;padding:14px;background:#fbfdff;min-width:0}.job-title{font-weight:750;color:#18345d;margin-bottom:6px}.job-address{font-size:13px;line-height:1.45;margin-bottom:8px;overflow-wrap:anywhere}.job-meta{font-size:12px;color:#66758d;margin:5px 0;overflow-wrap:anywhere}.job-status{display:inline-block;border-radius:20px;padding:5px 9px;background:#edf3ff;color:#1553c7;font-size:11px;font-weight:750;margin:4px 0 9px}.job-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}.job-actions button{flex:1;min-width:110px}.job-empty{padding:16px;border:1px dashed #d6dfec;border-radius:12px;color:#687891;font-size:13px}@media(max-width:520px){.jobs-head{align-items:flex-start}.jobs-panel{padding:15px}}';
  document.head.append(style);
  const $=id=>document.getElementById(id);
  const labels={new:'Nowe',assigned:'Przydzielone',in_progress:'W realizacji',delivered:'Dostarczono',failed:'Nieudana próba'};
  let busy=false;
  async function load(){
    const token=localStorage.getItem(tokenKey)||'';
    const host=$('jobsList');
    if(!token){host.innerHTML='<div class="job-empty">Zaloguj się, aby zarządzać własnymi zleceniami.</div>';return}
    if(busy)return;busy=true;$('jobsRefresh').disabled=true;
    host.textContent='Pobieranie zleceń…';
    try{
      const response=await fetch(API+'/api/jobs',{headers:{Authorization:'Bearer '+token}});
      let data={};try{data=await response.json()}catch{}
      if(!response.ok)throw new Error(data.error||'Nie udało się pobrać zleceń.');
      if(!Array.isArray(data)||!data.length){host.innerHTML='<div class="job-empty">Nie masz jeszcze zleceń. Dodaj pierwsze zlecenie powyżej.</div>';return}
      host.innerHTML='';
      data.forEach(job=>{
        const card=document.createElement('article');card.className='job-card';
        const title=document.createElement('div');title.className='job-title';title.textContent=job.customer_name||'Zlecenie klienta';
        const address=document.createElement('div');address.className='job-address';address.textContent=job.address||'Brak adresu';
        const status=document.createElement('span');status.className='job-status';status.textContent=labels[job.status]||job.status||'Nieznany status';
        card.append(title,address,status);
        if(job.phone){const p=document.createElement('div');p.className='job-meta';p.textContent='Telefon: '+job.phone;card.append(p)}
        if(job.scheduled_at){const p=document.createElement('div');p.className='job-meta';p.textContent='Termin: '+new Date(job.scheduled_at).toLocaleString('pl-PL');card.append(p)}
        if(job.notes){const p=document.createElement('div');p.className='job-meta';p.textContent='Uwagi: '+job.notes;card.append(p)}
        if(job.driver_name){const p=document.createElement('div');p.className='job-meta';p.textContent='Kierowca: '+job.driver_name;card.append(p)}
        const actions=document.createElement('div');actions.className='job-actions';const nav=document.createElement('div');nav.className='job-actions';const google=document.createElement('a');google.className='secondary';google.textContent='Nawiguj Google Maps';google.href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(job.address||'')+'&travelmode=driving';google.target='_blank';google.rel='noopener';google.style.cssText='display:block;text-align:center;text-decoration:none;padding:10px;border-radius:10px;flex:1;font-size:12px;font-weight:700';const waze=document.createElement('a');waze.className='secondary';waze.textContent='Nawiguj Waze';waze.href='https://waze.com/ul?q='+encodeURIComponent(job.address||'')+'&navigate=yes';waze.target='_blank';waze.rel='noopener';waze.style.cssText=google.style.cssText;nav.append(google,waze);card.append(nav);
        const addAction=(label,next)=>{const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=label;b.onclick=()=>update(job.id,next,b);actions.append(b)};
        if(job.status==='new'||job.status==='assigned')addAction('Rozpocznij', 'in_progress');
        if(job.status==='in_progress'){addAction('Dostarczono','delivered');addAction('Nieudana próba','failed')}
        if(job.status==='failed')addAction('Ponów realizację','in_progress');
        if(actions.childElementCount)card.append(actions);
        host.append(card);
      });
    }catch(e){host.innerHTML='';const err=document.createElement('div');err.className='job-empty';err.textContent=e.message;host.append(err)}
    finally{busy=false;$('jobsRefresh').disabled=false}
  }
  async function update(id,status,button){
    const token=localStorage.getItem(tokenKey)||'';button.disabled=true;
    try{
      const response=await fetch(API+'/api/jobs/'+encodeURIComponent(id)+'/status',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({status})});
      let data={};try{data=await response.json()}catch{}
      if(!response.ok)throw new Error(data.error||'Nie udało się zmienić statusu.');
      await load();
    }catch(e){button.disabled=false;const host=$('jobsList');const note=document.createElement('p');note.className='muted';note.textContent=e.message;host.prepend(note)}
  }
  create.addEventListener('submit',async e=>{
    e.preventDefault();const form=e.currentTarget,fd=new FormData(form),v=Object.fromEntries(fd.entries()),btn=form.querySelector('button[type="submit"]'),status=$('jobCreateStatus');
    const token=localStorage.getItem(tokenKey)||'';if(!token){status.textContent='Najpierw zaloguj się na swoje konto.';return}
    if(v.scheduled_at)v.scheduled_at=new Date(v.scheduled_at).toISOString();else v.scheduled_at=null;
    btn.disabled=true;status.textContent='Zapisywanie…';
    try{const response=await fetch(API+'/api/jobs',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(v)});let data={};try{data=await response.json()}catch{}if(!response.ok)throw new Error(data.error||'Nie udało się dodać zlecenia.');form.reset();status.textContent='Zlecenie dodane.';await load()}catch(err){status.textContent=err.message}finally{btn.disabled=false}
  });
  $('jobsRefresh').addEventListener('click',load);
  window.addEventListener('route-master-auth-changed',load);
  load();
})();