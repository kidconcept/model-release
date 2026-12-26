'use strict';
const $=id=>document.getElementById(id), form=$('form'), canvas=$('signature'), ctx=canvas.getContext('2d');
// The keyboard and browser bars can change the visible height independently of CSS units.
const visibleViewport = window.visualViewport;
if (visibleViewport) {
  const fitViewport = () => {
    if (visibleViewport.scale === 1) {
      document.documentElement.style.setProperty('--visible-height', Math.floor(visibleViewport.height) + 'px');
    }
  };
  fitViewport();
  visibleViewport.addEventListener('resize', fitViewport);
}
const date=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const terms=form.elements.terms.value;
const productionForm=$('productionForm');
let production={};
try{production=JSON.parse(localStorage.getItem('kidconcept-production-v2')||'{}')}catch(e){}
function productionReady(){return ['production','producer','location'].every(k=>typeof production[k]==='string'&&production[k].trim())}
let saving = false;
function canSaveRelease() {
  return productionReady() && !saving && form.elements.participant.value.trim() !== ''
    && form.elements.contact.value.trim() !== ''
    && form.elements.consent.checked && signed && form.elements.terms.value.trim() !== '';
}
function updateSigningAvailability() {
  const ready = productionReady();
  $('productionNotice').hidden = ready;
  $('save').disabled = !canSaveRelease();
}
function settings(){for(const k of ['production','producer','location','date'])productionForm.elements[k].value=production[k]||'';view('settings')}
productionForm.onsubmit=e=>{e.preventDefault();const next=Object.fromEntries(new FormData(productionForm));try{localStorage.setItem('kidconcept-production-v2',JSON.stringify(next));production=next;clearSignature();form.elements.consent.checked=false;updateSigningAvailability();view('new')}catch(e){alert('Could not save settings: '+e.message)}};
$('settingsTab').onclick=settings;
const database=new Promise((resolve,reject)=>{const r=indexedDB.open('kidconcept-field-release',1);r.onupgradeneeded=()=>r.result.createObjectStore('releases',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
async function store(mode, action){const db=await database;return new Promise((resolve,reject)=>{const tx=db.transaction('releases',mode),r=action(tx.objectStore('releases'));tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
let signed=false,active=null, last;
function clearSignature(){ctx.clearRect(0,0,canvas.width,canvas.height);signed=false;active=null;updateSigningAvailability()}
// Fit the displayed pad into the existing PDF image slot without stretching the handwriting.
function signatureImage() {
  const output = document.createElement('canvas');
  output.width = 960;
  output.height = 320;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const scale = Math.min(output.width / width, output.height / height);
  output.getContext('2d').drawImage(canvas, 0, 0, width * scale, height * scale);
  return output.toDataURL('image/png');
}
function point(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height]}
canvas.addEventListener('pointerdown',e=>{if(active!==null)return;active=e.pointerId;canvas.setPointerCapture(active);last=point(e)});
canvas.addEventListener('pointermove',e=>{if(e.pointerId!==active)return;const p=point(e);ctx.strokeStyle='#132f56';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...last);ctx.lineTo(...p);ctx.stroke();if (!signed && Math.hypot(p[0]-last[0],p[1]-last[1])>0) { signed=true; updateSigningAvailability(); }last=p});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(e.pointerId===active)active=null});
$('clear').onclick=clearSignature;
form.addEventListener('input',e=>{if(e.target.name!=='consent'){if(signed){clearSignature();$('message').textContent='Form changed. Please confirm consent and sign again.'}form.elements.consent.checked=false}updateSigningAvailability()});
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function report(e){$('message').textContent='Operation failed: '+e.message}
form.onsubmit=async e=>{e.preventDefault();if(!productionReady()){settings();return}if(!canSaveRelease())return;saving=true;updateSigningAvailability();try{const r={...production,date:production.date||date(),...Object.fromEntries(new FormData(form)),id:crypto.randomUUID(),signedAt:new Date().toISOString(),signature:signatureImage()};await store('readwrite',s=>s.add(r));const retainedTerms=r.terms;form.reset();form.elements.terms.value=retainedTerms;clearSignature();$('message').textContent='';$('confirmedName').textContent=r.participant;const dl=$('confirmedProduction');dl.replaceChildren();for(const [key,value] of Object.entries({'Documentary':r.production,'Producer':r.producer,'Location':r.location,'Date':r.date})){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=key;dd.textContent=value;dl.append(dt,dd)}view('confirmation');$('thankYouTitle').focus({preventScroll:true});$('confirmedStatus').textContent='';}catch(e){report(e)}finally{saving=false;updateSigningAvailability()}};
$('nextRelease').onclick = event => { event.preventDefault(); openForm(); };
let records=[];
let exportingContacts = false;
async function refresh(){records=(await store('readonly',s=>s.getAll())).sort((a,b)=>b.signedAt.localeCompare(a.signedAt));render()}
function render() {
  const target = $('records');
  target.replaceChildren();
  $('exportTimes').disabled = $('exportContacts').disabled = exportingContacts || records.length === 0;
  if (!records.length) target.textContent = 'No saved forms yet.';
  for (const record of records) {
    const row = document.createElement('article');
    row.className = 'record';
    const details = document.createElement('div');
    details.className = 'record-details';
    const name = document.createElement('strong');
    name.textContent = record.participant;
    const summary = document.createElement('div');
    summary.textContent = record.production + ' · ' + record.date;
    const contact = document.createElement('div');
    contact.textContent = 'Contact: ' + (record.contact || 'Not provided');
    details.append(name, contact, summary);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'delete-record';
    button.textContent = 'Delete';
    button.setAttribute('aria-label', 'Delete release for ' + record.participant);
    button.onclick = async () => {
      if (!confirm('Permanently delete the signed release for ' + record.participant + '? This cannot be undone.')) return;
      button.disabled = true;
      try {
        await store('readwrite', releases => releases.delete(record.id));
        records = records.filter(saved => saved.id !== record.id);
        render();
      } catch (error) {
        button.disabled = false;
        alert('Could not delete the release: ' + error.message);
      }
    };
    row.append(details, button);
    target.append(row);
  }
}
function view(name){for(const id of ['new','saved','settings','confirmation'])$(id).hidden=id!==name;const link=$('footerLink');link.textContent=name==='saved'?'Back to form':'Saved forms';link.href=name==='saved'?'#new':'#saved';if(name==='saved'){$('exportStatus').textContent='';$('exportTimes').disabled=$('exportContacts').disabled=true;refresh().catch(e=>{$('records').textContent=e.message})}if(name==='new')updateSigningAvailability();window.scrollTo(0,0)}
function openForm() { productionReady() ? view('new') : settings(); }
$('footerLink').onclick = event => {
  event.preventDefault();
  if ($('saved').hidden) view('saved');
  else openForm();
};
// The contact field accepts phone numbers too. Only email addresses belong in the export.
function contactsText(entries, withTimes = false) {
  const clean = value => String(value ?? '').trim().replace(/[\t\r\n]+/g, ' ');
  return entries.map(record => {
    if (withTimes) return [clean(record.participant), clean(record.signedAt)].join('\t');
    const emails = String(record.contact ?? '').match(/[^\s<>,;:()@]+@[^\s<>,;:()@]+\.[a-z0-9-]+/gi) || [];
    return [clean(record.participant), emails.join('; ')].join('\t');
  }).join('\n');
}
async function copyContacts(text) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* Try the fallback. */ }
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.append(field);
  try {
    field.select();
    return document.execCommand('copy');
  } catch { return false; }
  finally { field.remove(); }
}
$('exportContacts').onclick = () => exportList(false);
$('exportTimes').onclick = () => exportList(true);
async function exportList(withTimes) {
  if (exportingContacts || !records.length) return;
  const status = $('exportStatus');
  const snapshot = records.slice();
  exportingContacts = true;
  $('exportTimes').disabled = $('exportContacts').disabled = true;
  status.textContent = '';
  try {
    const text = contactsText(snapshot, withTimes);
    if (await copyContacts(text)) {
      status.textContent = withTimes
        ? 'Copied names and signing times (UTC) for ' + snapshot.length + ' release' + (snapshot.length === 1 ? '.' : 's.')
        : 'Copied ' + snapshot.length + ' contact' + (snapshot.length === 1 ? '' : 's') + ' to clipboard.';
    } else {
      status.textContent = 'Clipboard unavailable. Select and copy the list manually.';
      window.prompt(withTimes ? 'Copy names and signing times (UTC)' : 'Copy names and emails:', text);
    }
  } catch (error) {
    status.textContent = (withTimes ? 'Could not copy signing times. ' : 'Could not copy contacts: ') + error.message;
  } finally {
    exportingContacts = false;
    $('exportTimes').disabled = $('exportContacts').disabled = !records.length;
  }
}
$('backup').onclick=async()=>{try{const all=await store('readonly',s=>s.getAll());download(new Blob([JSON.stringify({version:1,records:all},null,2)],{type:'application/json'}),'field-release-backup-'+date()+'.json')}catch(e){alert(e.message)}};
async function readiness(){try{if(!('serviceWorker'in navigator))throw Error('Service worker unavailable');await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready; if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));await database;const c=await caches.open('kidconcept-field-release-v18');const ok=(await Promise.all(['./index.html','./style.css','./app.js','./pdf.js','./manifest.webmanifest','./icon-192.svg','./icon-512.svg'].map(a=>c.match(a)))).every(Boolean);$('offline').textContent=ok?'● Offline ready · stored on this device':'Offline setup incomplete';}catch(e){$('offline').textContent='Offline setup failed: '+e.message}}
updateSigningAvailability();if(!productionReady())settings();
readiness();
let installPrompt;
const installButton = $('install');
const installHelp = $('installHelp');
installButton.hidden = window.matchMedia('(display-mode: standalone)').matches;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  installHelp.hidden = true;
});
installButton.onclick = async () => {
  if (installPrompt) {
    const prompt = installPrompt;
    installPrompt = null;
    try {
      await prompt.prompt();
      return;
    } catch { /* The browser menu also provides installation. */ }
  }
  installHelp.textContent = 'In Android Chrome, open ⋮ and choose Add to Home screen or Install app.';
  installHelp.hidden = false;
};
window.addEventListener('appinstalled', () => {
  installButton.hidden = true;
  installHelp.hidden = true;
});
