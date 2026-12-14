(()=> {
 const API='https://route-master-api.onrender.com',tokenKey='rm_access_token';
 const main=document.querySelector('main.wrap');if(!main)return;
 const panel=document.createElement('section');panel.className='card scan-card';
 panel.innerHTML='<div class="scan-head"><div><h2>Skanuj asygnatę</h2><p class="muted">Zrób zdjęcie listy adresów. Aplikacja odczyta tekst i przygotuje trasę na wybrany dzień.</p></div><span class="scan-mark">OCR</span></div><label class="scan-upload" for="assignmentPhoto"><span class="scan-camera">▧</span><b>Wykonaj zdjęcie lub wybierz z galerii</b><small>Najlepiej fotografuj całą asygnatę, prosto i w dobrym świetle.</small></label><input id="assignmentPhoto" type="file" accept="image/*" capture="environment" hidden><div class="scan-progress" id="scanProgress"></div><div class="scan-fields"><label>DATA TRASY<input id="assignmentDate" type="date"></label><label>ADRES STARTOWY<input id="assignmentStart" placeholder="np. magazyn, baza lub pierwszy adres"></label></div><label class="scan-label" for="assignmentStops">ADRESY DOSTAW — JEDEN ADRES W LINII</label><textarea id="assignmentStops" rows="5" placeholder="Adresy klientów odczytane z asygnaty. Sprawdź je przed zapisem."></textarea><label class="scan-label" for="assignmentParts">CZĘŚCI Z ASYGNATY — JEDNA POZYCJA W LINII</label><textarea id="assignmentParts" rows="6" placeholder="Adres lub klient | nazwa części | numer katalogowy | ilość&#10;Przykład: Warsztat ABC, ul. Leśna 4 | filtr oleju | HU 7020 z | 2"></textarea><label class="scan-label" for="assignmentRaw">PEŁNY TEKST ODCZYTANY ZE ZDJĘCIA</label><textarea id="assignmentRaw" rows="5" placeholder="Tutaj będzie pełny tekst z asygnaty do kontroli."></textarea><div class="scan-actions"><button type="button" class="secondary" id="scanAgain">Wybierz inne zdjęcie</button><button type="button" class="primary" id="saveAssignment">Ułóż trasę, zapisz i pokaż na mapie</button></div><p class="muted scan-note">Rozpoznawanie tekstu odbywa się w przeglądarce. Przed zapisem sprawdź numery budynków, kody pocztowe i nazwy ulic.</p>';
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
   const addressRe=/\d{2}-\d{3}|\b(ul\.?|aleja|al\.?|plac|pl\.?|os\.?|osiedle|rondo|droga|szosa|straat)\b|\b\p{L}[\p{L}-]{2,}\s+\d+[a-zA-Z]?(?:\/\d+)?\b/iu;
   const candidates=raw.filter(line=>addressRe.test(line));
   const cleaned=(candidates.length?candidates:raw).filter(line=>line.length>5&&!/^(data|kierowca|asygnata|nr\s*zlecenia|lp\.?|strona)\b/i.test(line));
   $('assignmentRaw').value=result.data.text||'';
   $('assignmentStops').value=[...new Set(cleaned)].join('\n');
   const partLines=raw.filter(line=>line.length>2&&!/^(data|kierowca|asygnata|nr\s*zlecenia|lp\.?|strona|klient|adres|ilość|ilosc|szt\.?|towar|nazwa|indeks|symbol)\b/i.test(line));
   $('assignmentParts').value=partLines.map(line=>' | '+line+' |  | ').join('\n');
   $('scanProgress').textContent='Odczytano '+cleaned.length+' możliwych adresów i '+partLines.length+' wierszy wykazu. Sprawdź przypisanie części do klientów, numery katalogowe i ilości.';
  }catch(err){$('scanProgress').textContent=err.message||'Nie udało się odczytać zdjęcia.'}
 });
 $('scanAgain').onclick=()=>{$('assignmentPhoto').click()};
 $('saveAssignment').onclick=async()=>{
  const token=localStorage.getItem(tokenKey)||'',date=$('assignmentDate').value,start=$('assignmentStart').value.trim(),stops=$('assignmentStops').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),rawText=$('assignmentRaw').value.trim(),partLines=$('assignmentParts').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const manifest=partLines.map(line=>{const c=line.split('|').map(x=>x.trim());return{customer_or_address:c[0]||null,description:c[1]||line,catalog_number:c[2]||null,quantity:c[3]&&/^\d+(?:[,.]\d+)?$/.test(c[3])?Number(c[3].replace(',','.')):null,raw_line:line}});
  if(!token){$('scanProgress').textContent='Zaloguj się na konto ROUTE MASTER, aby zapisać trasę.';return}
  if(!date||!start||!stops.length){$('scanProgress').textContent='Uzupełnij datę, adres startowy i przynajmniej jeden adres z asygnaty.';return}
  if(stops.length>25){$('scanProgress').textContent='Jedna trasa może zawierać maksymalnie 25 przystanków.';return}
  const btn=$('saveAssignment');btn.disabled=true;
  try{
   $('scanProgress').textContent='Przekazuję adresy do planera i układam kolejność według odległości drogowych…';
   document.getElementById('start').value=start;
   document.getElementById('end').value='';
   document.getElementById('stops').innerHTML='';
   stops.forEach(address=>{const row=document.createElement('div'),input=document.createElement('input'),remove=document.createElement('button');row.className='stop';input.placeholder='Adres klienta';input.value=address;remove.className='remove';remove.textContent='×';remove.onclick=()=>row.remove();row.append(input,remove);document.getElementById('stops').append(row)});
   if(typeof window.ROUTE_MASTER_PLAN!=='function')throw new Error('Planer nie jest jeszcze gotowy. Odśwież stronę.');
   const planOk=await window.ROUTE_MASTER_PLAN();
   if(planOk!==true)throw new Error('Planowanie nie powiodło się. Popraw adresy i spróbuj ponownie.');
   const planned=window.ROUTE_MASTER_CURRENT;
   if(!planned?.all?.length||!planned.route)throw new Error('Brak świeżego wyniku planowania. Trasa nie została zapisana.');
   const optimized=planned.all.slice(1,-1).map(p=>p.name);
   const response=await fetch(API+'/api/routes',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({name:'Asygnata — '+date,start_address:planned.all[0].name,end_address:planned.all[planned.all.length-1].name===planned.all[0].name?null:planned.all[planned.all.length-1].name,stops:optimized,service_date:date,manifest,assignment_text:rawText})});
   let data={};try{data=await response.json()}catch{}if(!response.ok)throw new Error(data.error||'Trasa została obliczona, ale nie udało się zapisać jej na koncie.');
   $('scanProgress').textContent='Gotowe. Trasa na '+date+' została zapisana. Przystanki: '+optimized.length+', pozycji części: '+manifest.length+'. Sprawdź wykaz części w zapisanej trasie.';
   window.scrollTo({top:document.getElementById('map').getBoundingClientRect().top+window.scrollY-90,behavior:'smooth'});
  }catch(err){$('scanProgress').textContent=err.message||'Wystąpił błąd podczas układania trasy.'}
  finally{btn.disabled=false}
 };
})();