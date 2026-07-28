'use strict';
const $=id=>document.getElementById(id);
const state={items:[],active:0};
const ids=['dateSource','customDate','format','formatCustom','showLocation','locationText','caption','order','font','fontSize','color','opacity','background','bgColor','stroke','strokeColor','shadow','underline','position','padding','lineHeight','quality','outputType','keepMetadataName'];

$('customDate').value=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);
function setting(){return Object.fromEntries(ids.map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value]));}
function escName(s){return s.replace(/[^\p{L}\p{N}._-]+/gu,'_');}
function loadImage(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>res({img,url});img.onerror=rej;img.src=url;});}
async function addFiles(list){
 for(const file of list){if(!file.type.startsWith('image/'))continue; const {img,url}=await loadImage(file); let exif={}; try{exif=await exifr.parse(file,['DateTimeOriginal','CreateDate','GPSLatitude','GPSLongitude','latitude','longitude']);}catch{} state.items.push({file,img,url,exif});}
 state.active=Math.max(0,state.items.length-list.length); renderThumbs(); await preview();
}
function renderThumbs(){
 $('count').textContent=state.items.length?`${state.items.length}枚選択中`:'写真は選択されていません'; $('thumbs').innerHTML='';
 state.items.forEach((it,i)=>{const im=document.createElement('img');im.src=it.url;im.className='thumb'+(i===state.active?' active':'');im.onclick=()=>{state.active=i;renderThumbs();preview();};$('thumbs').append(im);});
}
function getDate(it,s){if(s.dateSource==='custom')return new Date(s.customDate);if(s.dateSource==='now')return new Date();if(s.dateSource==='taken'){const d=it.exif?.DateTimeOriginal||it.exif?.CreateDate;if(d)return new Date(d);}return new Date(it.file.lastModified||Date.now());}
function pad(n){return String(n).padStart(2,'0');}
function fmt(d,p){if(!d||isNaN(d))d=new Date();return p.replace(/yyyy/g,d.getFullYear()).replace(/MM/g,pad(d.getMonth()+1)).replace(/M/g,d.getMonth()+1).replace(/dd/g,pad(d.getDate())).replace(/d/g,d.getDate()).replace(/HH/g,pad(d.getHours())).replace(/mm/g,pad(d.getMinutes())).replace(/ss/g,pad(d.getSeconds()));}
function linesFor(it,s){const pattern=s.format==='custom'?s.formatCustom:s.format;const vals={date:fmt(getDate(it,s),pattern),location:'',caption:s.caption.trim()};if(s.showLocation){vals.location=s.locationText.trim()||((it.exif?.latitude??it.exif?.GPSLatitude)!=null?`${Number(it.exif.latitude??it.exif.GPSLatitude).toFixed(6)}, ${Number(it.exif.longitude??it.exif.GPSLongitude).toFixed(6)}`:'位置情報なし');}return s.order.split('-').map(k=>vals[k]).filter(Boolean);}
function draw(it,s,canvas){
 const img=it.img;canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const c=canvas.getContext('2d');c.drawImage(img,0,0);const min=Math.min(canvas.width,canvas.height),fs=Math.max(12,min*Number(s.fontSize)/100),padPx=min*Number(s.padding)/100,lh=fs*Number(s.lineHeight)/10;const lines=linesFor(it,s);c.font=`700 ${fs}px ${s.font}`;c.textBaseline='top';const widths=lines.map(x=>c.measureText(x).width),w=Math.max(...widths,0),h=lines.length*lh;let x=padPx,y=padPx;const pos=s.position;if(pos.includes('right'))x=canvas.width-padPx-w;else if(pos.includes('center')&&!pos.includes('left')&&!pos.includes('right'))x=(canvas.width-w)/2;if(pos.startsWith('bottom'))y=canvas.height-padPx-h;else if(pos.startsWith('center'))y=(canvas.height-h)/2;c.globalAlpha=Number(s.opacity)/100;
 lines.forEach((text,i)=>{let tx=x;if(pos.endsWith('center')||pos==='center')tx=x+(w-widths[i])/2;else if(pos.endsWith('right'))tx=x+(w-widths[i]);const ty=y+i*lh;if(s.background){c.fillStyle=s.bgColor;c.fillRect(tx-fs*.25,ty-fs*.12,widths[i]+fs*.5,fs*1.18);}if(s.shadow){c.shadowColor='rgba(0,0,0,.75)';c.shadowBlur=fs*.12;c.shadowOffsetX=fs*.05;c.shadowOffsetY=fs*.05;}if(s.stroke){c.strokeStyle=s.strokeColor;c.lineWidth=Math.max(1,fs*.07);c.strokeText(text,tx,ty);}c.fillStyle=s.color;c.fillText(text,tx,ty);c.shadowColor='transparent';if(s.underline){c.fillRect(tx,ty+fs*1.03,widths[i],Math.max(1,fs*.045));}});c.globalAlpha=1;
}
async function preview(){if(!state.items.length){const c=$('preview');c.width=1200;c.height=700;const x=c.getContext('2d');x.fillStyle='#111827';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.font='42px system-ui';x.textAlign='center';x.fillText('写真を選択してください',600,350);return;}draw(state.items[state.active],setting(),$('preview'));}
function blobFrom(canvas,type,q){return new Promise(res=>canvas.toBlob(res,type,q));}
function ext(type){return type==='image/png'?'png':type==='image/webp'?'webp':'jpg';}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);}
$('files').onchange=e=>addFiles([...e.target.files]);$('camera').onchange=e=>addFiles([...e.target.files]);
$('clear').onclick=()=>{state.items.forEach(x=>URL.revokeObjectURL(x.url));state.items=[];renderThumbs();preview();};
$('dateSource').onchange=()=>{$('customWrap').hidden=$('dateSource').value!=='custom';preview();};$('format').onchange=()=>{$('formatCustomWrap').hidden=$('format').value!=='custom';preview();};
$('fontSize').oninput=()=>{$('sizeOut').value=$('fontSize').value;preview();};$('opacity').oninput=()=>{$('opacityOut').value=$('opacity').value;preview();};$('padding').oninput=()=>{$('paddingOut').value=$('padding').value;preview();};$('lineHeight').oninput=()=>{$('lineOut').value=(Number($('lineHeight').value)/10).toFixed(1);preview();};$('quality').oninput=()=>{$('qualityOut').value=$('quality').value;};
ids.forEach(id=>{if(!['fontSize','opacity','padding','lineHeight','quality','dateSource','format'].includes(id))$(id).addEventListener('input',preview);});$('refresh').onclick=preview;
$('saveOne').onclick=async()=>{if(!state.items.length)return alert('写真を選択してください');const s=setting(),it=state.items[state.active],c=document.createElement('canvas');draw(it,s,c);const b=await blobFrom(c,s.outputType,Number(s.quality)/100),base=s.keepMetadataName?it.file.name.replace(/\.[^.]+$/,''):`写真_${state.active+1}`;download(b,escName(base)+'_日付入り.'+ext(s.outputType));};
$('saveAll').onclick=async()=>{if(!state.items.length)return alert('写真を選択してください');if(typeof JSZip==='undefined')return alert('ZIP機能を読み込めませんでした。インターネット接続を確認してください。');const zip=new JSZip(),s=setting();$('progress').hidden=false;$('status').textContent='処理中…';for(let i=0;i<state.items.length;i++){const it=state.items[i],c=document.createElement('canvas');draw(it,s,c);const b=await blobFrom(c,s.outputType,Number(s.quality)/100),base=s.keepMetadataName?it.file.name.replace(/\.[^.]+$/,''):`写真_${i+1}`;zip.file(escName(base)+'_日付入り.'+ext(s.outputType),b);$('progress').value=Math.round((i+1)/state.items.length*80);}const out=await zip.generateAsync({type:'blob'},m=>$('progress').value=80+Math.round(m.percent*.2));download(out,'写真日付スタンプ_'+new Date().toISOString().slice(0,10)+'.zip');$('progress').value=100;$('status').textContent='保存ファイルを作成しました。';};
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});preview();
