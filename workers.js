'use strict'
const $=id=>document.getElementById(id),els=['name','rates','phone','note'],editor=$('editor'),panel=$('panel'),info=$('info')
let db,rows=[],photo='',editing=null,dirty=false,busy=false,timer

function node(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
function image(src){let n=node('img');n.src=src;n.loading='lazy';n.alt='Worker photo';return n}
function action(txt,fn,cls){let n=node('button',txt,cls);n.onclick=fn;return n}
function toast(s){clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,2400)}
function tx(fn,mode='readwrite'){return new Promise((ok,no)=>{let t=db.transaction('people',mode),s=t.objectStore('people'),req=fn(s);t.oncomplete=()=>ok(req?.result);t.onabort=()=>no(t.error)})}
const towns=['Lathpadura','Baduraliya','Mathugama','Agalawaththa']

const jobs=[
['මේසන් වැඩ','Masonry',1,'mesan bas concrete brick plaster'],
['වඩු වැඩ','Carpentry',1,'wadu wood furniture'],
['ජලනළ වැඩ','Plumbing',2,'paippa pipe bata leak බට පයිප්ප'],
['විදුලි වැඩ','Electrical',1,'electrician wiring current'],
['පින්තාරු වැඩ','Painting',1,'paint painter'],
['JCB වැඩ','Excavation',3,'backhoe machine digging'],
['ඉඩම් සුද්ද කිරීම','Land clearing',3,'idam sudda brush cutting'],
['ගෙදර වැඩ','Housekeeping',2,'gedara cleaning house help'],
['දවසේ කුලී වැඩ','Day labour',5,'kuli dawase helper labourer'],
['වෙල්ඩින්','Welding',1,'weld iron'],
['ටයිල් වැඩ','Tiling',1,'tile flooring'],
['වහල වැඩ','Roofing',1,'wahala roof'],
['ගෙවතු වැඩ','Gardening',3,'garden'],
['වාහන අලුත්වැඩියා','Vehicle repairs',4,'bike mechanic car'],
['ගෘහ උපකරණ','Appliance repairs',4,'fridge washing machine'],
['වායු සමීකරණ','AC services',4,'air conditioner'],
['බඩු ප්‍රවාහනය','Moving & transport',5,'lorry delivery'],
['ආහාර පිසීම','Cooking',2,'catering cook'],
, // retired service ID retained for saved records
['ඉලෙක්ට්‍රොනික වැඩ','Electronics',4,'phone mobile repair'],
['ගොවිතැන් වැඩ','Farm work',3,'farm paddy'],
, // retired service ID retained for saved records
['වතුර මෝටර්','Water pumps',4,'motor pump well'],
['සූර්ය බලශක්ති','Solar power',1,'solar panel'],
['කැමරා සවි කිරීම','CCTV installation',4,'camera'],
, // retired service ID retained for saved records
['වෙනත් වැඩ','Other services',5,'handyman odd jobs']]

const names=jobs.map(j=>j[0]+' · '+j[1])
for(const [key,arr] of [['areas',towns],['jobs',names]])arr.forEach((title,i)=>{
 let l=node('label'),c=node('input');c.type='checkbox';c.value=i;c.onchange=auto;l.append(c,' '+title);$(key).append(l)
})
function selected(k){return Array.from($(k).querySelectorAll('input:checked'),c=>+c.value)}
function lines(r){return [r.jobs.map(i=>names[i]).filter(Boolean).join(', ')||'Select a new service',r.areas.map(i=>towns[i]).join(', '),r.phone||'No phone',r.consent?'Phone publication allowed':'Phone private',r.rates,r.note,r.listed?'Added to WorkLink':'Not yet added']}
function render(){
 let counts=names.map((n,i)=>rows.filter(r=>r.jobs.includes(i)).length)
 $('count').textContent=rows.length;$('trades').textContent=counts.filter(Boolean).length+'/24';$('target').textContent=counts.filter(n=>n>=2).length+'/24'
 let value=$('order').value||'all'
 $('order').replaceChildren(new Option('All services · '+rows.length,'all'),...names.map((n,i)=>new Option(counts[i]+' · '+n,i)).filter(Boolean));$('order').value=value
 let result=rows.filter(r=>(value==='all'||r.jobs.includes(+value))&&$('q').value.toLowerCase().trim().split(/\s+/).every(k=>[r.name,...lines(r),...r.jobs.map(i=>jobs[i]?.[3])].join(' ').toLowerCase().includes(k)))
 $('list').replaceChildren()
 for(let r of result){let b=action('',()=>detail(r),'item'),d=node('span',r.name),l=lines(r);if(r.photo)b.append(image(r.photo));d.append(node('b',l[0]),node('small',l[1]+' · '+l[2]),node('small',l[6]));b.append(d);$('list').append(b)}
 if(!result.length)$('list').append(node('div',rows.length?'No matches.':'New Worker ඔබලා විස්තර එකතු කරන්න.','empty'))
}
async function refresh(){
 let all=await tx(s=>s.getAll(),'readonly');rows=all.filter(x=>x.id!=='draft').sort((a,b)=>b.updated-a.updated)
 $('draft').hidden=!all.some(x=>x.id==='draft');render()
}
function display(title){$('title').textContent=title;info.replaceChildren();panel.showModal();panel.scrollTop=0}

function detail(r){
 display('Worker details')
 if(r.photo)info.append(image(r.photo))
 info.append(node('h2',r.name),...lines(r).filter(Boolean).map(t=>node('p',t)),node('p',new Date(r.created).toLocaleString(),'muted'))
 if(r.phone){let call=node('a','Call '+r.phone);call.href='tel:'+r.phone;info.append(call)}
 info.append(action('Edit',()=>{panel.close();start(r)},'cta'),action('Delete worker',async()=>{if(confirm('Remove '+r.name+' from this device?')){await tx(s=>s.delete(r.id));panel.close();await refresh()}},'danger'))
}
$('exit').onclick=()=>panel.close()
$('q').oninput=render;$('order').onchange=render
function preview(){if(photo)$('preview').src=photo;else $('preview').removeAttribute('src');$('preview').hidden=!photo;$('prompt').hidden=!!photo}

function fields(){return {...Object.fromEntries(els.map(k=>[k,$(k+'F').value.trim()])),jobs:selected('jobs'),areas:selected('areas'),consent:$('consent').checked,listed:$('listed').checked}}
async function start(item,restore=false){
 if(!restore&&!$('draft').hidden){if(!confirm('An unfinished worker exists. Continue that draft first?'))return;return start(null,true)}
 if(restore)item=await tx(s=>s.get('draft'),'readonly')
 editing=item?.id==='draft'?item.editing:item?.id||null
 dirty=restore;photo=item?.photo||'';preview()
 for(let k of els)$(k+'F').value=item?.[k]??''
 
 for(let k of ['jobs','areas'])for(let c of $(k).querySelectorAll('input'))c.checked=item?.[k].includes(+c.value)||false
 for(let k of ['consent','listed'])$(k).checked=item?.[k]||false
 $('extra').open=false;$('heading').textContent=editing?'Edit worker':'New Worker';$('msg').textContent=''
 editor.showModal();editor.scrollTop=0
}
$('newItem').onclick=()=>start();$('draft').onclick=()=>start(null,true)
async function auto(){
 dirty=true;try{await tx(s=>s.put({...fields(),photo,id:'draft',editing}));$('draft').hidden=false}catch{$('msg').textContent='Draft not saved. Check device storage.'}
}
for(let k of els)$(k+'F').oninput=auto

$('phoneF').oninput=()=>{$('consent').checked=false;auto()}
$('consent').onchange=$('listed').onchange=auto
$('removePhoto').onclick=()=>{photo='';preview();auto()}
function lock(v){busy=v;for(let id of ['save','camera','gallery','close','discard'])$(id).disabled=v}
for(let id of ['camera','gallery'])$(id).onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 lock(true);$('msg').textContent='Preparing photo…'
 const url=URL.createObjectURL(file)
 try{
 let img=new Image();img.src=url;await img.decode()
 let c=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight))
 c.width=Math.round(img.naturalWidth*scale);c.height=Math.round(img.naturalHeight*scale)
 let ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height)
 let data=c.toDataURL('image/jpeg',.86);if(!data.startsWith('data:image/jpeg;base64,'))throw Error()
 photo=data;preview();$('msg').textContent='';await auto()
 }catch{$('msg').textContent='Could not read photo. Try a JPEG or take another photo.'}
 finally{URL.revokeObjectURL(url);e.target.value='';lock(false)}
}
$('close').onclick=()=>editor.close();editor.oncancel=e=>{if(busy)e.preventDefault()}
$('discard').onclick=async()=>{if(!dirty||confirm('Discard these unsaved changes?')){await tx(s=>s.delete('draft'));editor.close();await refresh()}}
$('form').onsubmit=async e=>{
 e.preventDefault();if(busy)return
 let f=fields(),msg=$('msg')
 f.phone=f.phone.replace(/[ ()-]/g,'')
 if(!f.name||!f.areas.length||!f.jobs.length||(f.phone&&!/^(0|\+94)\d{9}$/.test(f.phone))||(f.consent&&!f.phone)){msg.textContent='Enter name, area and service. Check the optional phone and consent.';return}
 let now=Date.now(),r={...f,photo,id:editing||crypto.randomUUID(),created:rows.find(x=>x.id===editing)?.created||now,updated:now}
 lock(true)
 try{await tx(s=>{s.put(r);s.delete('draft')});editor.close();$('q').value='';$('order').selectedIndex=0;await refresh();window.scrollTo(0,0);toast('Saved on this device')}
 catch{msg.textContent='Save failed. Check free space and retry.'}finally{lock(false)}
}
function escapeHTML(value){
 return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
}

function htmlBackup(items){
 const parts=['<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>NLH Workers</title><style>body{font:16px/1.6 system-ui;color:#103b32;margin:auto;padding:18px;max-width:700px}article{border-bottom:1px solid #ccc;break-inside:avoid;padding:14px 0;overflow-wrap:anywhere}p{white-space:pre-wrap;margin:4px}img{max-width:100%;max-height:240px}</style><h1>NLH Workers · '+items.length+'</h1>Private backup<main data-workers="'+items.length+'">']
 for(let {photo,...r} of items){
 parts.push('<article data-worker="'+encodeURIComponent(JSON.stringify(r))+'">',photo?'<img src="'+photo+'">':'','<h2>'+escapeHTML(r.name)+'</h2>',...lines(r).filter(Boolean).map(v=>'<p>'+escapeHTML(v)+'</p>'),new Date(r.created).toLocaleString(),'</article>')}
 return new Blob([...parts,'</main>'],{type:'text/html;charset=utf-8'})
}
function readBackup(text){
 if(!text.trimStart().startsWith('<'))return JSON.parse(text)
 const count=text.match(/<main data-workers="(\d+)">/),items=[]
 for(let [,record,photo=''] of text.matchAll(/<article data-worker="([^"]+)">(?:<img src="(data:image\/jpeg;base64,[A-Za-z0-9+/]+=*)">)?<h2>/g))items.push({...JSON.parse(decodeURIComponent(record)),photo})
 if(!count||items.length!==+count[1]||!text.trimEnd().endsWith('</main>'))throw Error()
 return {workers:1,items}
}
$('backup').onclick=()=>{
 display('Worker backup')
 const file=node('input'),m=node('p'),urls=[]
 file.type='file';file.accept='.json,.html,.htm,application/json,text/html'
 function download(ext,cls){
  const a=node('a','Download '+ext.toUpperCase()+' · '+rows.length+' workers',cls)
  a.href='#'
  a.onclick=e=>{
   try{
    const blob=ext==='html'?htmlBackup(rows):new Blob(['{"workers":1,"items":[',...rows.map((r,i)=>(i?',':'')+JSON.stringify(r)),']}'],{type:'application/json'})
    const url=URL.createObjectURL(blob);urls.push(url);a.href=url
    a.download='NLH-Workers-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+ext
   }catch{e.preventDefault();m.textContent='Cannot export. Try JSON or check available memory.'}
  }
  return a
 }
 const dl=download('html','cta'),json=download('json','')
 panel.onclose=()=>{setTimeout(()=>urls.forEach(u=>URL.revokeObjectURL(u)),60000);panel.onclose=null}
 info.append(node('p','Save a copy in Files or iCloud Drive. Includes photos and phone numbers. Keep it private. Unfinished drafts are excluded.'),dl,node('p','HTML opens offline with every photo and detail.','muted'),json,node('strong','Restore HTML or JSON'),node('p','Adds missing workers. Existing IDs stay unchanged.'),file,m)
 file.onchange=async()=>{if(!file.files.length)return;try{
 let data=readBackup(await file.files[0].text())

 if(data.workers!==1||!Array.isArray(data.items)||!data.items.every(r=>typeof r.id==='string'&&r.id!=='draft'&&Number.isFinite(r.updated)&&Number.isFinite(r.created)&&[...els,'photo'].every(k=>typeof r[k]==='string')&&(!r.photo||/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(r.photo))&&(!r.phone||/^(0|\+94)\d{9}$/.test(r.phone))&&['jobs','areas'].every(k=>Array.isArray(r[k])&&r[k].length&&r[k].every(i=>Number.isInteger(i)&&i>=0&&i<(k==='jobs'?27:4)))))throw Error()
 let ids=new Set(rows.map(x=>x.id)),add=data.items.filter(r=>!ids.has(r.id))
 await tx(s=>{for(let r of add)s.add(r)});await refresh();m.textContent='Restored '+add.length+' workers.';dl.hidden=json.hidden=true
 }catch{m.textContent='Restore failed. Check your backup and free space.'}}
}
function fail(){$('warning').hidden=false;$('warning').textContent='Storage unavailable. Use Safari in a normal tab over HTTPS.';$('status').textContent='Unavailable'}
async function init(){
 try{
 $('backup').disabled=true; if(!crypto.randomUUID)throw Error()
 db=await new Promise((ok,no)=>{let r=indexedDB.open('nlh-workers-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('people',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=no})
 await refresh();$('backup').disabled=false;$('newItem').disabled=false;$('status').textContent='On device'
 if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('status').textContent='Offline ready'}).catch(()=>{})}
 }catch{fail()}
}
init()
