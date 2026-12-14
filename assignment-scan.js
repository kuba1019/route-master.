(()=> {
 const API='https://route-master-api.onrender.com',tokenKey='rm_access_token';
 const main=document.querySelector('main.wrap');if(!main)return;
 const panel=document.createElement('section');panel.className='card scan-card';
 panel.innerHTML='<div class="scan-head"><div><h2>Skanuj asygnatę</h2><p class="muted">Zrób zdjęcie listy adresów. Aplikacja odczyta tekst i przygotuje trasę na wybrany dzień.</p></div><span class="scan-mark">OCR</span></div><label class="scan-upload" for="assignmentPhoto"><span class="scan-camera">▧</span><b>Wykonaj zdjęcie lub wybierz z galerii</b><small>Najlepiej fotografuj całą asygnatę, prosto i w dobrym świetle.</small></label><input id="assignmentPhoto" type="file" accept="image/*" capture="environment" hidden><div class="scan-progress" id="scanProgress"></div><div class="scan-fields"><label>DATA TRASY<input id="assignmentDate" type="date"></label><label>ADRES STARTOWY<input id="assignmentStart" placeholder="np. magazyn, baza lub pierwszy adres"></label></div><label class="scan-label" for="assignmentStops">ADRESY ODCZYTANE Z ASYGNATY — JEDEN ADRES W LINII</label><textarea id="assignmentStops" rows="7" placeholder="Po wykonaniu zdjęcia adresy pojawią się tutaj. Sprawdź i popraw je przed zapisem."></textarea><div class="scan-actions"><button type="button" class="secondary" id="scanAgain">Wybierz inne zdjęcie</button><button type="button" class="primary" id="saveAssignment">Zapisz trasę na ten dzień</button></div><p class="muted scan-note">Rozpoznawanie tekstu odbywa się w przeglądarce. Przed zapisem sprawdź numery budynków, kody pocztowe i nazwy ulic.</p>';
 main.insertBefore(panel,main.firstChild);
 const style=document.createElement('style');style.textContent='.scan-card{grid-column:1/-1}.scan-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.scan-head h2{margin-bottom:5px}.scan-mark{background:#eaf1ff;color:#155eef;border-radius:9px;padding:7px 10px;font-size:11px;font-weight:800}.scan-upload{display:flex;flex-direction:column;align-items:center;text-align:center;gap:7px;padding:22px 14px;margin:12px 0;border:1.5px dashed #9bb7e9;border-radius:14px;background:#f7faff;color:#18345d;cursor:pointer}.scan-upload small,.scan-note{color:#718096;font-size:12px}.scan-camera{font-size:30px;color:#155eef}.scan-fields{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.scan-fields label,.scan-label{display:block;font-size:11px;font-weight:800;color:#61718a}.scan-fields input,.scan-card textarea{display:block;width:100%;margin-top:5px;border:1px solid #d6dfec;border-radius:10px;padding:11px;font:inherit;font-size:14px;background:#fff}.scan-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:12px}.scan-actions button{flex:1;min-width:145px}.scan-progress{font-size:12px;color:#155eef;margin:8px 0;min-height:18px}.scan-note{margin-top:10px}@media(max-width:520px){.scan-fields{grid-template-columns:1fr}.scan-card{padding:15px}}';document.head.append(style);
 const $=id=>document.getElementById(id);
 $('assignmentDate').value=new Date().toLocaleDateString('en-CA');
 let selected=null;
 $('assignmentPhoto').addEventListener('change',async e=>{
  selected=e.target.files?.[0];if(!selected)return;
  if(!selected.type.startsWith('image/')){$('scanProgress').textContent='Wybierz plik graficzny.';return}
  if(selected.size>15*1024*1024){$('scanProgress').textContent='Zdjęcie jest za duże. Maksymalny rozmiar to 15 MB.';return}
  $('scanProgress').textContent='Przygotowanie rozpoznawania tekstu…';
  try{
   if(!window.Tesseract){await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';s.onload=resolve;s.onerror=()=>reject(new Error('Nie udało się załadować modułu OCR. Sprawdź internet.'));document.head.append(s)})}
   $('scanProgress').textContent='Odczytywanie asygnaty… może to potrwać kilkadziesiąt sekund.';
   const result=await Tesseract.recognize(selected,'pol',{logger:m=>{if(m.status==='recognizing text')$('scanProgress').textContent='Odczytywanie tekstu: '+Math.round((m.progress||0)*100)+'%'}});
   const raw=(result.data.text||'').split(/\r?\n/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
   const candidates=raw.filter(line=>/\d{2}-\d{3}/.test(line)||/\b(ul\.?|aleja|al\.?|plac|pl\.?|os\.?|osiedle|rondo|droga|szosa|straat)\b/i.test(line)||/\b\p{L}[\p{L}-]{2,}\s+\d+[a-zA-Z]?(?:\/\d+)?\b/u.test(line));
   const cleaned=(candidates.length?candidates:raw).filter(line=>line.length>5&&!/^(data|kierowca|asygnata|nr\s*zlecenia|lp\.?|strona)\b/i.test(line));
   $('assignmentStops').value=[...new Set(cleaned)].join('\n');
   $('scanProgress').textContent='Odczytano '+cleaned.length+' możliwych wierszy adresowych. Sprawdź i popraw listę.';
  }catch(err){$('scanProgress').textContent=err.message||'Nie udało się odczytać zdjęcia.'}
 });
 $('scanAgain').onclick=()=>{$('assignmentPhoto').click()};
 $('saveAssignment').onclick=async()=>{
  const token=localStorage.getItem(tokenKey)||'',date=$('assignmentDate').value,start=$('assignmentStart').value.trim(),stops=$('assignmentStops').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  if(!token){$('scanProgress').textContent='Zaloguj się na konto ROUTE MASTER, aby zapisać trasę.';return}
  if(!date||!start||!stops.length){$('scanProgress').textContent='Uzupełnij datę, adres startowy i przynajmniej jeden adres z asygnaty.';return}
  const btn=$('saveAssignment');btn.disabled=true;$('scanProgress').textContent='Zapisywanie trasy…';
  try{
   const response=await fetch(API+'/api/routes',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({name:'Asygnata — '+date,start_address:start,end_address:null,stops,service_date:date})});
   let data={};try{data=await response.json()}catch{}if(!response.ok)throw new Error(data.error||'Nie udało się zapisać trasy.');
   $('scanProgress').textContent='Trasa na dzień '+date+' została zapisana na Twoim koncie. Liczba adresów: '+stops.length+'.';
   $('assignmentPhoto').value='';selected=null;
  }catch(err){$('scanProgress').textContent=err.message||'Błąd zapisu.'}
  finally{btn.disabled=false}
 };
})();