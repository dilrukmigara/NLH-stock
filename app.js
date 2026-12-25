'use strict'
const $=id=>document.getElementById(id),els=['name','price','shop','phone','note'],editor=$('editor'),panel=$('panel'),info=$('info')
let db,rows=[],photo='',editing=null,dirty=false,busy=false,timer
const price=v=>'Rs. '+Number(v).toLocaleString('en-US',{maximumFractionDigits:2})
function node(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
function image(src){let n=node('img');n.src=src;n.loading='lazy';n.alt='Item photo';return n}
function action(txt,fn,cls){let n=node('button',txt,cls);n.onclick=fn;return n}
function toast(s){clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,2400)}
function tx(fn,mode='readwrite'){return new Promise((ok,no)=>{let t=db.transaction('stock',mode),s=t.objectStore('stock'),req=fn(s);t.oncomplete=()=>ok(req?.result);t.onabort=()=>no(t.error)})}
function render(){
 $('count').textContent=rows.length;$('today').textContent=rows.filter(r=>new Date(r.created).toDateString()===new Date().toDateString()).length
 const shops=new Set(rows.map(r=>r.shop.toLowerCase()));$('shops').textContent=shops.size
 $('known').replaceChildren(...[...new Set(rows.map(r=>r.shop))].map(n=>new Option(n,n)))
 let a=rows.filter(r=>$('q').value.trim().toLowerCase().split(/\s+/).every(k=>els.map(f=>r[f]).join(' ').toLowerCase().includes(k)))
 a.sort([(a,b)=>b.updated-a.updated,(a,b)=>a.price-b.price,(a,b)=>b.price-a.price,(a,b)=>a.shop.localeCompare(b.shop)][$('order').selectedIndex])
 $('list').replaceChildren()
 for(let r of a){let b=action('',()=>detail(r),'item'),d=node('span',r.name);d.append(node('b',price(r.price)),node('small',r.shop+' · '+r.phone));b.append(image(r.photo),d);$('list').append(b)}
 if(!a.length){let e=node('div',null,'empty');e.append(node('strong',rows.length?'No matches':'Ready for your first find?'),node('p',rows.length?'Try another name or phone number.':'New Item ඔබලා බඩුවේ photo එක සහ මිල එකතු කරන්න.','muted'));$('list').append(e)}
}
async function refresh(){
 let all=await tx(s=>s.getAll(),'readonly');rows=all.filter(x=>x.id!=='draft').sort((a,b)=>b.updated-a.updated)
 $('draft').hidden=!all.some(x=>x.id==='draft');render()
}
function display(title){$('title').textContent=title;info.replaceChildren();panel.showModal();panel.scrollTop=0}
function detail(r){
 display('Item details')
 const call=node('a','Call '+r.phone);call.href='tel:'+r.phone.replace(/[^+0-9]/g,'')
 const pair=node('div',null,'pair');pair.append(call,action('Edit',()=>{panel.close();start(r)}))
 info.append(image(r.photo),node('h2',r.name),node('strong',price(r.price)+' per unit'),node('p',r.shop),node('p',r.note),node('p',new Date(r.created).toLocaleString(),'muted'),pair,action('Delete item',async()=>{if(confirm('Delete '+r.name+' and its photo?')){await tx(s=>s.delete(r.id));panel.close();await refresh()}},'danger'))
}
$('exit').onclick=()=>panel.close()
$('q').oninput=render;$('order').onchange=render
function preview(){if(photo)$('preview').src=photo;else $('preview').removeAttribute('src');$('preview').hidden=!photo;$('prompt').hidden=!!photo}
function fields(){return Object.fromEntries(els.map(k=>[k,$(k+'F').value.trim()]))}
async function start(item,restore=false){
 if(!restore&&!$('draft').hidden){if(!confirm('An unfinished item exists. Continue that draft first?'))return;return start(null,true)}
 if(restore)item=await tx(s=>s.get('draft'),'readonly')
 editing=item?.id==='draft'?item.editing:item?.id||null
 dirty=restore;photo=item?.photo||'';preview()
 for(let k of els)$(k+'F').value=item?.[k]??''
 $('heading').textContent=editing?'Edit item':'New Item';$('msg').textContent='';$('reuse').hidden=!rows.length
 editor.showModal();editor.scrollTop=0
}
$('newItem').onclick=()=>start();$('draft').onclick=()=>start(null,true)
async function auto(){
 dirty=true;try{await tx(s=>s.put({...fields(),photo,id:'draft',editing}));$('draft').hidden=false}catch{$('msg').textContent='Draft not saved. Check device storage.'}
}
for(let k of els)$(k+'F').oninput=auto
$('reuse').onclick=()=>{$('shopF').value=rows[0].shop;$('phoneF').value=rows[0].phone;auto()}
$('shopF').onchange=()=>{let r=rows.find(x=>x.shop===$('shopF').value);if(r){$('phoneF').value=r.phone;auto()}}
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
 let f=fields(),msg=$('msg');f.price=f.price.replace(/,/g,'')
 if(!photo||!f.name||!f.shop||!/^\d{1,10}(\.\d{1,2})?$/.test(f.price)||+f.price<=0||!/^\+?[0-9 ()-]+$/.test(f.phone)||f.phone.replace(/\D/g,'').length<7){msg.textContent='Add a photo, name, positive price, shop and valid phone number.';return}
 let now=Date.now(),r={...f,price:+f.price,photo,id:editing||crypto.randomUUID(),created:rows.find(x=>x.id===editing)?.created||now,updated:now}
 lock(true)
 try{await tx(s=>{s.put(r);s.delete('draft')});editor.close();$('q').value='';$('order').selectedIndex=0;await refresh();window.scrollTo(0,0);toast('Saved on this device')}
 catch{msg.textContent='Save failed. Check free space and retry.'}finally{lock(false)}
}
$('backup').onclick=()=>{
 display('Backup & restore')
 let dl=node('a','Download backup · '+rows.length+' items','cta'),file=node('input'),m=node('p')
 file.type='file';file.accept='.json,application/json'
 let url=URL.createObjectURL(new Blob(['{"nlh":1,"items":[',...rows.map((r,i)=>(i?',':'')+JSON.stringify(r)),']}'],{type:'application/json'}))
 dl.href=url;dl.download='NLH-stock-'+Date.now()+'.json';panel.onclose=()=>{setTimeout(()=>URL.revokeObjectURL(url),30000);panel.onclose=null}
 info.append(node('p','Save a copy in Files or iCloud Drive. Includes photos and phone numbers. Keep it private. Unfinished drafts are excluded.'),dl,node('strong','Restore a backup'),node('p','Adds missing items. Existing IDs stay unchanged.'),file,m)
 file.onchange=async()=>{if(!file.files.length)return;try{
 let data=JSON.parse(await file.files[0].text())
 if(data.nlh!==1||!Array.isArray(data.items)||!data.items.every(r=>typeof r.id==='string'&&r.id!=='draft'&&Number.isFinite(r.updated)&&Number.isFinite(r.created)&&Number.isFinite(r.price)&&r.price>0&&['name','shop','phone','note','photo'].every(k=>typeof r[k]==='string')&&r.photo.startsWith('data:image/jpeg;base64,')))throw Error()
 let ids=new Set(rows.map(x=>x.id)),add=data.items.filter(r=>!ids.has(r.id))
 await tx(s=>{for(let r of add)s.add(r)});await refresh();m.textContent='Restored '+add.length+' items.';dl.hidden=true
 }catch{m.textContent='Restore failed. Check your backup and free space.'}}
}
function fail(){$('warning').hidden=false;$('warning').textContent='Storage unavailable. Use Safari in a normal tab over HTTPS.';$('status').textContent='Unavailable'}
async function init(){
 try{
 if(!crypto.randomUUID)throw Error()
 db=await new Promise((ok,no)=>{let r=indexedDB.open('nlh-stock-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('stock',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=no})
 await refresh();$('newItem').disabled=false;$('status').textContent='On device'
 if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('status').textContent='Offline ready'}).catch(()=>{})}
 }catch{fail()}
}
init()
