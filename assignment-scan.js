(()=>{
 const API='https://route-master-api.onrender.com',tokenKey='rm_access_token';
 const main=document.querySelector('main.wrap');if(!main)return;
 const panel=document.createElement('section');panel.className='card scan-card';
 panel.innerHTML='<div class="scan-head"><div><h2>Skaner asygnat</h2><p class="muted">Wystarczy odczytać adres dostawy. Ustaw asygnatę w kadrze; po skanie aplikacja zaproponuje adresy do sprawdzenia.</p></div><span class="scan-mark">AUTO SCAN</span></div><div class="scanner-view" id="scannerView"><video id="scannerVideo" autoplay muted playsinline></video><canvas id="scannerGuide"></canvas><div class="scanner-frame"><i></i><i></i><i></i><i></i></div><div class="scanner-status" id="scannerStatus">Uruchom aparat, aby rozpocząć skanowanie.</div></div><div class="scanner-controls"><button type="button" class="primary" id="startScanner">Uruchom skaner</button><button type="button" class="secondary" id="manualScan" disabled>Skanuj teraz</button><button type="button" class="secondary" id="stopScanner" disabled>Zatrzymaj</button></div><div class="scanner-controls"><button type="button" class="secondary" id="chooseAssignmentImage">Wybierz zdjęcie asygnaty</button><input id="assignmentImageFile" type="file" accept="image/*" capture="environment" hidden></div><div class="scan-progress" id="scanProgress"></div><div class="scan-result" id="scanResult" hidden><div class="scan-result-head"><b>Wyrównany skan dokumentu</b><button type="button" class="secondary" id="rescan">Skanuj ponownie</button></div><canvas id="scannedDocument"></canvas></div><div class="scan-fields"><label>DATA TRASY<input id="assignmentDate" type="date"></label><label>ADRES STARTOWY<input id="assignmentStart" placeholder="np. magazyn, baza lub pierwszy adres"></label></div><label class="scan-label" for="assignmentStops">ADRES DOSTAWY — SPRAWDŹ I POPRAW PRZED UŁOŻENIEM TRASY</label><textarea id="assignmentStops" rows="5" placeholder="Adresy klientów odczytane z asygnaty. Sprawdź je przed zapisem."></textarea><label class="scan-label" for="assignmentParts">POZYCJE TOWARU (OPCJONALNIE)</label><textarea id="assignmentParts" rows="6" placeholder="Klient lub adres | nazwa części | numer katalogowy | ilość"></textarea><label class="scan-label" for="assignmentRaw">PEŁNY TEKST ODCZYTANY ZE SKANU</label><textarea id="assignmentRaw" rows="5" placeholder="Tutaj pojawi się tekst rozpoznany z dokumentu."></textarea><div class="scan-actions"><button type="button" class="primary" id="saveAssignment">Ułóż trasę, zapisz i pokaż na mapie</button></div><p class="muted scan-note">Skan jest przetwarzany lokalnie w przeglądarce. Nie zapisujemy zdjęcia w galerii ani nie wysyłamy obrazu na serwer. Przed zapisem sprawdź adresy, numery katalogowe i ilości.</p>';
 main.insertBefore(panel,main.firstChild);
 const style=document.createElement('style');style.textContent='.scan-card{grid-column:1/-1}.scan-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.scan-head h2{margin-bottom:5px}.scan-mark{background:#eaf1ff;color:#155eef;border-radius:9px;padding:7px 10px;font-size:11px;font-weight:800;white-space:nowrap}.scanner-view{position:relative;width:100%;height:min(58vh,470px);min-height:260px;overflow:hidden;border-radius:16px;background:#101827;margin:14px 0}.scanner-view video{width:100%;height:100%;object-fit:cover}.scanner-view canvas{position:absolute;inset:0;width:100%;height:100%;opacity:.95;pointer-events:none}.scanner-frame{position:absolute;inset:10% 8%;border:1px solid rgba(255,255,255,.55);border-radius:8px;pointer-events:none}.scanner-frame i{position:absolute;width:24px;height:24px;border-color:#50e3a4;border-style:solid}.scanner-frame i:nth-child(1){top:-2px;left:-2px;border-width:4px 0 0 4px}.scanner-frame i:nth-child(2){top:-2px;right:-2px;border-width:4px 4px 0 0}.scanner-frame i:nth-child(3){bottom:-2px;left:-2px;border-width:0 0 4px 4px}.scanner-frame i:nth-child(4){bottom:-2px;right:-2px;border-width:0 4px 4px 0}.scanner-status{position:absolute;bottom:12px;left:12px;right:12px;background:rgba(8,18,32,.82);color:white;padding:10px 12px;border-radius:10px;text-align:center;font-size:13px}.scanner-controls{display:flex;gap:8px;flex-wrap:wrap}.scanner-controls button{flex:1;min-width:120px}.scan-progress{font-size:12px;color:#155eef;margin:9px 0;min-height:18px}.scan-result{margin:12px 0;padding:10px;background:#f5f8fc;border-radius:12px}.scan-result-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-size:13px}.scan-result canvas{display:block;width:100%;height:auto;border-radius:6px;background:white}.scan-fields{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.scan-fields label,.scan-label{display:block;font-size:11px;font-weight:800;color:#61718a}.scan-fields input,.scan-card textarea{display:block;width:100%;margin-top:5px;border:1px solid #d6dfec;border-radius:10px;padding:11px;font:inherit;font-size:14px;background:#fff}.scan-actions{display:flex;gap:9px;margin-top:12px}.scan-actions button{width:100%}.scan-note{margin-top:10px;color:#718096;font-size:12px}@media(max-width:520px){.scan-fields{grid-template-columns:1fr}.scan-card{padding:15px}.scanner-view{height:52vh;min-height:250px}}';document.head.append(style);
 const $=id=>document.getElementById(id);
 $('assignmentDate').value=new Date().toLocaleDateString('en-CA');
 let stream=null,cvReady=null,scanTimer=null,stable=0,lastQuad=null,processing=false,front=false;
 const guide=$('scannerGuide'),gctx=guide.getContext('2d'),video=$('scannerVideo');
 function status(msg){$('scannerStatus').textContent=msg}
 function stop(){if(scanTimer){clearInterval(scanTimer);scanTimer=null}if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}video.srcObject=null;$('startScanner').disabled=false;$('manualScan').disabled=true;$('stopScanner').disabled=true}
 function loadOpenCV(){if(window.cv&&window.cv.Mat)return Promise.resolve(window.cv);if(cvReady)return cvReady;cvReady=new Promise((resolve,reject)=>{let settled=false,script=document.querySelector('script[data-rm-opencv]');const finish=(err)=>{if(settled)return;settled=true;clearInterval(check);clearTimeout(timeout);err?reject(err):resolve(window.cv)};const checkReady=()=>{if(window.cv&&window.cv.Mat)finish();};const check=setInterval(checkReady,200);const timeout=setTimeout(()=>finish(new Error('Moduł skanera nie uruchomił się. Odśwież stronę i spróbuj ponownie.')),60000);if(!script){script=document.createElement('script');script.src='https://docs.opencv.org/4.x/opencv.js';script.async=true;script.dataset.rmOpencv='1';script.onload=checkReady;script.onerror=()=>finish(new Error('Nie udało się pobrać OpenCV. Sprawdź połączenie z internetem.'));document.head.append(script)}else{script.addEventListener('load',checkReady,{once:true});script.addEventListener('error',()=>finish(new Error('Nie udało się pobrać OpenCV.')),{once:true});checkReady()}if(window.cv&&!window.cv.Mat){try{window.cv.onRuntimeInitialized=checkReady}catch{}}});return cvReady}
 async function acquireCamera(){
  const attempts=[
   {audio:false,video:{facingMode:{exact:'environment'},width:{ideal:1280},height:{ideal:720}}},
   {audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}},
   {audio:false,video:true}
  ];
  let lastError=null;
  for(const constraints of attempts){
   try{return await navigator.mediaDevices.getUserMedia(constraints)}
   catch(error){lastError=error;if(['NotAllowedError','PermissionDeniedError','SecurityError','NotReadableError'].includes(error.name))break}
  }
  throw lastError||new Error('Nie udało się uzyskać dostępu do aparatu.');
 }
 async function start(){
  if(stream)return;
  $('startScanner').disabled=true;$('manualScan').disabled=true;$('stopScanner').disabled=true;
  processing=false;stable=0;lastQuad=null;
  try{
   status('Sprawdzanie dostępu do aparatu…');
   if(!window.isSecureContext)throw new Error('Aparat wymaga bezpiecznego połączenia HTTPS. Otwórz ROUTE MASTER pod adresem https://route-master-0j2d.onrender.com.');
   if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('Ta wersja przeglądarki nie udostępnia aparatu. Otwórz ROUTE MASTER w aktualnym Chrome.');
   video.muted=true;video.autoplay=true;video.playsInline=true;video.setAttribute('playsinline','');video.setAttribute('autoplay','');video.setAttribute('muted','');
   status('Oczekiwanie na zgodę na użycie tylnego aparatu…');
   stream=await acquireCamera();
   video.srcObject=stream;
   const play=video.play();if(play&&typeof play.then==='function')await play;
   await new Promise((resolve,reject)=>{
    if(video.readyState>=2&&video.videoWidth>0){resolve();return}
    let done=false;
    const finish=err=>{if(done)return;done=true;clearTimeout(timer);video.removeEventListener('loadedmetadata',ready);video.removeEventListener('loadeddata',ready);video.removeEventListener('canplay',ready);err?reject(err):resolve()};
    const ready=()=>{if(video.videoWidth>0&&video.videoHeight>0)finish()};
    const timer=setTimeout(()=>finish(new Error('Aparat został uruchomiony, ale nie przekazuje obrazu. Zamknij inne aplikacje korzystające z kamery i sprawdź uprawnienie Aparat dla ROUTE MASTER.')),12000);
    video.addEventListener('loadedmetadata',ready);video.addEventListener('loadeddata',ready);video.addEventListener('canplay',ready);ready();
   });
   guide.width=video.videoWidth;guide.height=video.videoHeight;
   // Enable a real document capture immediately; OpenCV is optional, not a gate.
   $('manualScan').disabled=false;
   $('stopScanner').disabled=false;
   status('Aparat działa. Możesz skanować od razu; automatyczne wykrywanie uruchamia się w tle…');
   $('scanProgress').textContent='Podgląd aparatu jest aktywny. Trwa ładowanie modułu wykrywania krawędzi.';
   loadOpenCV().then(()=>{
    if(!stream)return;
    $('manualScan').disabled=false;
    status('Pokaż całą asygnatę. Trzymaj telefon nieruchomo — skaner sam wykryje i zeskanuje kartkę.');
    $('scanProgress').textContent='Szukam krawędzi dokumentu. Najlepiej połóż asygnatę na ciemnym, kontrastowym tle.';
    if(scanTimer)clearInterval(scanTimer);
    scanTimer=setInterval(detect,350);
   }).catch(error=>{
    if(!stream)return;
    $('scanProgress').textContent='Automatyczne wykrywanie jest niedostępne: '+(error.message||'błąd ładowania')+'. Możesz nadal zeskanować dokument przyciskiem „Skanuj teraz”.';
    status('Aparat działa. Ustaw całą asygnatę w ramce i naciśnij „Skanuj teraz”.');
    $('manualScan').disabled=false;
    $('stopScanner').disabled=false;
   });
  }catch(error){
   stop();
   const message=error?.name==='NotAllowedError'||error?.name==='PermissionDeniedError'?'Brak zgody na aparat. W Androidzie otwórz Informacje o aplikacji ROUTE MASTER → Uprawnienia → Aparat → Zezwól.':error?.name==='NotReadableError'?'Aparat jest zajęty przez inną aplikację. Zamknij ją i spróbuj ponownie.':error?.message||'Nie można uruchomić aparatu.';
   status(message);$('scanProgress').textContent=message;
  }
 }
 function detect(){
  if(!stream||processing||!window.cv||video.readyState<2)return;
  let src=null,gray=null,blur=null,edges=null,adaptive=null,contours=null,hierarchy=null,kernel=null;
  try{
   gctx.drawImage(video,0,0,guide.width,guide.height);
   src=cv.imread(guide);gray=new cv.Mat();blur=new cv.Mat();edges=new cv.Mat();adaptive=new cv.Mat();contours=new cv.MatVector();hierarchy=new cv.Mat();
   cv.cvtColor(src,gray,cv.COLOR_RGBA2GRAY);
   cv.GaussianBlur(gray,blur,new cv.Size(5,5),0);
   cv.Canny(blur,edges,35,125);
   cv.adaptiveThreshold(blur,adaptive,255,cv.ADAPTIVE_THRESH_GAUSSIAN_C,cv.THRESH_BINARY,31,9);
   kernel=cv.getStructuringElement(cv.MORPH_RECT,new cv.Size(5,5));
   cv.morphologyEx(adaptive,adaptive,cv.MORPH_CLOSE,kernel);
   let best=null,bestArea=0;
   for(const mask of [edges,adaptive]){
    const found=new cv.MatVector(),h=new cv.Mat();
    cv.findContours(mask,found,h,cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE);
    for(let i=0;i<found.size();i++){
     const c=found.get(i),peri=cv.arcLength(c,true),approx=new cv.Mat();
     cv.approxPolyDP(c,approx,.018*peri,true);
     const area=Math.abs(cv.contourArea(approx));
     if(approx.rows===4&&area>guide.width*guide.height*.075&&area>bestArea&&cv.isContourConvex(approx)){
      bestArea=area;best=quadPoints(approx);
     }
     approx.delete();c.delete();
    }
    found.delete();h.delete();
   }
   if(best){
    best=sortCorners(best);drawGuide(best);
    if(lastQuad&&quadClose(best,lastQuad))stable++;else stable=0;
    lastQuad=best;
    if(stable>=3){status('Wykryto asygnatę. Skanuję i prostuję dokument…');capture(best)}
   }else{
    gctx.clearRect(0,0,guide.width,guide.height);stable=0;lastQuad=null;
    status('Szukam obrysu kartki… połóż jedną asygnatę płasko na ciemnym tle i pokaż wszystkie cztery rogi.');
   }
  }catch(e){status('Wykrywanie dokumentu: '+(e.message||'błąd analizy obrazu'))}
  finally{[src,gray,blur,edges,adaptive,contours,hierarchy,kernel].forEach(m=>{if(m)m.delete()})}
 }
 function quadPoints(mat){const data=mat.data32S;if(!data||data.length<8)throw new Error('Nieprawidłowy wynik wykrywania krawędzi kartki.');return Array.from({length:4},(_,i)=>({x:data[i*2],y:data[i*2+1]}))}
 function sortCorners(p){const sum=p.map(a=>a.x+a.y),diff=p.map(a=>a.x-a.y);return[p[sum.indexOf(Math.min(...sum))],p[diff.indexOf(Math.max(...diff))],p[sum.indexOf(Math.max(...sum))],p[diff.indexOf(Math.min(...diff))]]}
 function quadClose(a,b){return a.every((p,i)=>Math.hypot(p.x-b[i].x,p.y-b[i].y)<guide.width*.025)}
 function drawGuide(p){gctx.clearRect(0,0,guide.width,guide.height);gctx.strokeStyle='#32e69a';gctx.lineWidth=Math.max(4,guide.width*.004);gctx.beginPath();p.forEach((v,i)=>i?gctx.lineTo(v.x,v.y):gctx.moveTo(v.x,v.y));gctx.closePath();gctx.stroke()}
 function capture(points){if(processing)return;processing=true;if(scanTimer){clearInterval(scanTimer);scanTimer=null}$('manualScan').disabled=true;$('stopScanner').disabled=true;status('Prostowanie skanu dokumentu…');try{const cv=window.cv;const width=Math.round(Math.max(Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y),Math.hypot(points[2].x-points[3].x,points[2].y-points[3].y)));const height=Math.round(Math.max(Math.hypot(points[3].x-points[0].x,points[3].y-points[0].y),Math.hypot(points[2].x-points[1].x,points[2].y-points[1].y)));if(width<250||height<250)throw new Error('Kartka jest za mała w kadrze. Przybliż telefon.');const input=cv.imread(guide),srcPts=cv.matFromArray(4,1,cv.CV_32FC2,points.flatMap(p=>[p.x,p.y])),dstPts=cv.matFromArray(4,1,cv.CV_32FC2,[0,0,width-1,0,width-1,height-1,0,height-1]),matrix=cv.getPerspectiveTransform(srcPts,dstPts),output=new cv.Mat();cv.warpPerspective(input,output,matrix,new cv.Size(width,height),cv.INTER_CUBIC,cv.BORDER_REPLICATE);const canvas=$('scannedDocument');canvas.width=width;canvas.height=height;cv.imshow(canvas,output);input.delete();srcPts.delete();dstPts.delete();matrix.delete();output.delete();$('scanResult').hidden=false;stop();status('Skan wykonany. Rozpoznaję tekst…');ocr(canvas)}catch(e){processing=false;stop();status(e.message||'Nie udało się zeskanować dokumentu. Spróbuj ponownie.');$('startScanner').disabled=false}}
 async function scanImageFile(file){
  if(!file||processing)return;
  if(!/^image\//i.test(file.type)){status('Wybierz plik graficzny JPG, PNG lub WEBP.');return}
  processing=true;$('scanProgress').textContent='Wczytuję zdjęcie asygnaty…';$('scanResult').hidden=false;
  try{
   let bitmap;
   if(window.createImageBitmap)bitmap=await createImageBitmap(file);
   else bitmap=await new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{URL.revokeObjectURL(url);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Nie można otworzyć wybranego zdjęcia.'))};img.src=url});
   const maxSide=2600,ratio=Math.min(1,maxSide/Math.max(bitmap.width,bitmap.height));
   const canvas=$('scannedDocument');canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
   canvas.getContext('2d',{willReadFrequently:true}).drawImage(bitmap,0,0,canvas.width,canvas.height);
   if(bitmap.close)bitmap.close();
   $('scanResult').hidden=false;status('Zdjęcie wczytane. Rozpoznaję adres dostawy…');
   processing=false;await ocr(canvas);
  }catch(e){processing=false;status(e.message||'Nie udało się wczytać zdjęcia.');$('scanProgress').textContent=e.message||'Błąd wczytywania zdjęcia.'}
 }
 $('chooseAssignmentImage').onclick=()=>$('assignmentImageFile').click();
 $('assignmentImageFile').onchange=e=>{const file=e.target.files&&e.target.files[0];if(file)scanImageFile(file);e.target.value=''};
 async function ocr(canvas){
  try{
   $('scanProgress').textContent='Poprawiam kontrast i odczytuję polski tekst…';
   if(!window.Tesseract){
    await new Promise((resolve,reject)=>{
     const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
     s.onload=resolve;s.onerror=()=>reject(new Error('Nie udało się załadować silnika OCR.'));document.head.append(s);
    });
   }
   const prepared=document.createElement('canvas'),scale=Math.max(2,Math.min(3,2400/Math.max(canvas.width,canvas.height)));
   prepared.width=Math.round(canvas.width*scale);prepared.height=Math.round(canvas.height*scale);
   const pctx=prepared.getContext('2d',{willReadFrequently:true});
   pctx.imageSmoothingEnabled=true;pctx.imageSmoothingQuality='high';pctx.drawImage(canvas,0,0,prepared.width,prepared.height);
   const image=pctx.getImageData(0,0,prepared.width,prepared.height),px=image.data;
   let min=255,max=0;
   for(let i=0;i<px.length;i+=4){const v=.299*px[i]+.587*px[i+1]+.114*px[i+2];if(v<min)min=v;if(v>max)max=v;px[i]=px[i+1]=px[i+2]=v}
   const range=Math.max(45,max-min);
   for(let i=0;i<px.length;i+=4){const v=Math.max(0,Math.min(255,(px[i]-min)*255/range));px[i]=px[i+1]=px[i+2]=v}
   pctx.putImageData(image,0,0);
   const result=await Tesseract.recognize(prepared,'pol+eng',{
    logger:m=>{if(m.status==='recognizing text')$('scanProgress').textContent='Odczytywanie tekstu: '+Math.round((m.progress||0)*100)+'%'}
   });
   const raw=(result.data.text||'').split(/\r?\n/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
   const fullText=result.data.text||'';
   const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
   const deliveryHint=/adres\s+dostaw|miejsce\s+dostaw|dostaw[ay]\s+do|odbiorca|nabywca|punkt\s+dostaw|adres\s+klienta/i;
   const postal=/\b\d{2}[- ]?\d{3}\b/;
   const street=/\b(ul\.?|ulica|al\.?|aleja|pl\.?|plac|os\.?|osiedle|rondo|droga|szosa|skwer)\b/i;
   const house=/\b\d{1,4}[a-zA-Z]?(?:\s*\/\s*\d{1,4}[a-zA-Z]?)?\b/;
   const reject=/^(data|kierowca|asygnata|nr\s*zlecenia|lp\.?|strona|telefon|nip|regon|nr\s+klienta)\b/i;
   const scoreAddress=s=>{
    const t=norm(s);let n=0;
    if(postal.test(s))n+=5;if(street.test(t))n+=4;if(house.test(s))n+=2;
    if(/\b(\d{2}[- ]?\d{3})\b/.test(s)&&/[a-ząćęłńóśźż]{3,}/i.test(t))n+=3;
    if(/[a-ząćęłńóśźż]{3,}.*\b\d{1,4}[a-z]?\b/i.test(t))n+=2;
    if(deliveryHint.test(s))n+=5;
    if(reject.test(s)||s.length<5||s.length>180)n-=7;
    if(/\b(nip|regon|tel\.?|fax|www\.|@)\b/i.test(s))n-=8;
    return n;
   };
   const candidates=[];
   for(let i=0;i<raw.length;i++)for(const size of [1,2,3]){
    const chunk=raw.slice(i,i+size).join(', ').replace(/\s+/g,' ').trim();
    if(chunk.length<=160){const score=scoreAddress(chunk);if(score>=5)candidates.push({text:chunk,score,index:i})}
   }
   const marked=raw.findIndex(line=>deliveryHint.test(line));
   candidates.sort((a,b)=>(b.score+(marked>=0&&Math.abs(b.index-marked)<=3?5:0))-(a.score+(marked>=0&&Math.abs(a.index-marked)<=3?5:0)));
   const chosen=[...new Set(candidates.map(x=>x.text))].slice(0,8);
   $('assignmentRaw').value=fullText;
   $('assignmentStops').value=chosen.join('\n');
   $('assignmentParts').value='';
   $('scanProgress').textContent=chosen.length
    ?'Odczyt zakończony. Proponowane adresy dostawy: '+chosen.length+'. Sprawdź właściwy adres i popraw go przed ułożeniem trasy.'
    :'Nie udało się automatycznie wybrać adresu. Pełny tekst jest niżej — wpisz lub wklej adres dostawy. Możesz też wybrać zdjęcie w lepszej jakości.';
   status('Skan dokumentu gotowy.');$('scanResult').scrollIntoView({behavior:'smooth',block:'nearest'});
  }catch(e){$('scanProgress').textContent=e.message||'Błąd odczytu tekstu.';status('Obraz zeskanowany, ale OCR nie powiódł się.')}
  finally{processing=false}
 }
 $('startScanner').onclick=start;$('stopScanner').onclick=()=>{stop();status('Skaner zatrzymany.')};function fallbackCapture(){
  try{
   gctx.drawImage(video,0,0,guide.width,guide.height);
   // Do not crop to a fixed central box: wrinkled/rotated manifests often extend
   // beyond it. Keep the complete camera frame so OCR can still read the sheet.
   const x=0,y=0,w=guide.width,h=guide.height;
   const canvas=$('scannedDocument');canvas.width=w;canvas.height=h;
   canvas.getContext('2d',{willReadFrequently:true}).drawImage(guide,x,y,w,h,0,0,w,h);
   $('scanResult').hidden=false;stop();status('Obraz dokumentu przechwycony. Rozpoznaję tekst…');ocr(canvas);
  }catch(e){processing=false;status('Nie udało się przechwycić dokumentu: '+(e.message||e));}
 }
 $('manualScan').onclick=()=>{
  if(!stream||processing)return;
  if(!window.cv||!window.cv.Mat){processing=true;fallbackCapture();return}
  const cv=window.cv;
  try{
   gctx.drawImage(video,0,0,guide.width,guide.height);
   const m=cv.imread(guide),gray=new cv.Mat(),edges=new cv.Mat(),contours=new cv.MatVector(),hierarchy=new cv.Mat();
   cv.cvtColor(m,gray,cv.COLOR_RGBA2GRAY);cv.Canny(gray,edges,60,160);cv.findContours(edges,contours,hierarchy,cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE);
   let best=null,area=0;
   for(let i=0;i<contours.size();i++){const c=contours.get(i),a=new cv.Mat();cv.approxPolyDP(c,a,.025*cv.arcLength(c,true),true);const ar=Math.abs(cv.contourArea(a));if(a.rows===4&&ar>area){area=ar;best=quadPoints(a)}a.delete();c.delete()}
   [m,gray,edges,contours,hierarchy].forEach(x=>x.delete());
   if(best&&area>guide.width*guide.height*.12)capture(sortCorners(best));
   else{status('Nie wykryto krawędzi kartki. Wykonuję skan z obszaru ramki…');processing=true;fallbackCapture()}
  }catch(e){status('Wykrywanie krawędzi nie powiodło się. Wykonuję skan z ramki…');processing=true;fallbackCapture()}
 };
 $('rescan').onclick=()=>{processing=false;$('scanResult').hidden=true;$('scanProgress').textContent='';$('assignmentRaw').value='';$('assignmentStops').value='';$('assignmentParts').value='';start()};
 $('saveAssignment').onclick=async()=>{
  const token=localStorage.getItem(tokenKey)||'',date=$('assignmentDate').value;
  const startField=$('assignmentStart'),deliveryStops=$('assignmentStops').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const rawText=$('assignmentRaw').value.trim(),partLines=$('assignmentParts').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const manifest=partLines.map(line=>{const c=line.split('|').map(x=>x.trim());return{customer_or_address:c[0]||null,description:c[1]||line,catalog_number:c[2]||null,quantity:c[3]&&/^\d+(?:[,.]\d+)?$/.test(c[3])?Number(c[3].replace(',','.')):null,raw_line:line}});
  if(!date||!deliveryStops.length){$('scanProgress').textContent='Wpisz datę i co najmniej jeden adres dostawy odczytany z asygnaty.';return}
  if(deliveryStops.length>25){$('scanProgress').textContent='Jedna trasa może zawierać maksymalnie 25 przystanków.';return}
  const btn=$('saveAssignment');btn.disabled=true;
  try{
   let startAddress=startField.value.trim(),routeStops=[...deliveryStops],usedGps=false;
   if(!startAddress){
    $('scanProgress').textContent='Pobieram GPS jako punkt startowy…';
    try{
     if(typeof window.RM_GET_GPS==='function'&&typeof window.RM_REVERSE_GPS==='function'){
      const pos=await window.RM_GET_GPS(),address=await window.RM_REVERSE_GPS(pos);
      if(address){startAddress=address;usedGps=true;startField.value=address;window.RM_GPS_ADDRESS=address}
     }
    }catch(gpsErr){}
    if(!startAddress){
     startAddress=deliveryStops[0];routeStops=deliveryStops.slice(1);
     if(!routeStops.length)routeStops=[deliveryStops[0]];
     startField.value=startAddress;
    }
   }
   document.getElementById('start').value=startAddress;
   document.getElementById('end').value='';
   document.getElementById('stops').innerHTML='';
   routeStops.forEach(address=>{const row=document.createElement('div'),input=document.createElement('input'),remove=document.createElement('button');row.className='stop';input.placeholder='Adres klienta';input.value=address;remove.className='remove';remove.textContent='×';remove.onclick=()=>row.remove();row.append(input,remove);document.getElementById('stops').append(row)});
   $('scanProgress').textContent='Wyznaczam trasę z adresów asygnaty…';
   if(typeof window.ROUTE_MASTER_PLAN!=='function')throw new Error('Planer nie jest gotowy. Odśwież stronę.');
   const ok=await window.ROUTE_MASTER_PLAN();
   if(ok!==true)throw new Error(document.getElementById('status')?.textContent||'Nie udało się wyznaczyć trasy. Sprawdź adresy i dopisz kod pocztowy oraz miejscowość.');
   const planned=window.ROUTE_MASTER_CURRENT;
   if(!planned?.all?.length||!planned.route)throw new Error('Planer nie zwrócił gotowej trasy.');
   const optimized=planned.all.slice(1,-1).map(p=>p.name);
   if(!token){$('scanProgress').textContent='Trasa z asygnaty została obliczona i wyświetlona na mapie. Zaloguj się, aby zapisać ją na koncie.';document.getElementById('map').scrollIntoView({behavior:'smooth',block:'center'});return}
   $('scanProgress').textContent='Trasa obliczona. Zapisuję ją na koncie…';
   const response=await fetch(API+'/api/routes',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({name:'Asygnata — '+date,start_address:planned.all[0].name,end_address:planned.all[planned.all.length-1].name===planned.all[0].name?null:planned.all[planned.all.length-1].name,stops:optimized,service_date:date,manifest,assignment_text:rawText})});
   let data={};try{data=await response.json()}catch{}
   if(!response.ok)throw new Error(data.error||'Trasa została obliczona, ale nie udało się jej zapisać na koncie.');
   $('scanProgress').textContent='Gotowe. Trasa obliczona i zapisana. Przystanki: '+optimized.length+', pozycji wykazu: '+manifest.length+'.';
   window.scrollTo({top:document.getElementById('map').getBoundingClientRect().top+window.scrollY-90,behavior:'smooth'});
  }catch(e){$('scanProgress').textContent=e.message||'Wystąpił błąd podczas układania trasy.'}
  finally{btn.disabled=false}
 };
 window.addEventListener('pagehide',stop);
})();