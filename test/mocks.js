// Mocks mínimos do Apps Script para testar Code.gs no navegador ou no Node.
var __EMAIL = 'glenda@institutogiranda.com.br';
var __MAIL = [];
function __Sheet(name){this.name=name;this.rows=[];}
__Sheet.prototype={
 getLastRow(){return this.rows.length},getMaxRows(){return Math.max(1000,this.rows.length)},
 getRange(r,c,nr,nc){const sh=this;return{
  setValues(v){v.forEach((row,i)=>{sh.rows[r-1+i]=sh.rows[r-1+i]||[];row.forEach((x,j)=>sh.rows[r-1+i][c-1+j]=String(x))});return this},
  getDisplayValues(){const out=[];for(let i=0;i<nr;i++){const row=sh.rows[r-1+i]||[];out.push([...Array(nc)].map((_,j)=>row[c-1+j]??''))}return out},
  setFontWeight(){return this},setNumberFormat(){return this}}},
 appendRow(v){this.rows.push(v.map(String))},setFrozenRows(){}};
var __SS={sheets:{},getSheetByName(n){return this.sheets[n]||null},insertSheet(n){return this.sheets[n]=new __Sheet(n)},getSheets(){return Object.values(this.sheets)},deleteSheet(s){delete this.sheets[s.name]},getId(){return 'SS1'},getUrl(){return 'https://docs.google.com/spreadsheets/d/SS1'}};
var SpreadsheetApp={create(){__SS.sheets={'Página1':new __Sheet('Página1')};return __SS},openById(){return __SS}};
var __PROPS={};
var PropertiesService={getScriptProperties(){return{getProperty:k=>__PROPS[k]||null,setProperty:(k,v)=>{__PROPS[k]=v}}}};
var Session={getActiveUser(){return{getEmail:()=>__EMAIL}}};
var LockService={getScriptLock(){return{waitLock(){},releaseLock(){}}}};
var Logger={log(){}};
var __uid=0;
var Utilities={getUuid(){return (++__uid).toString(16).padStart(10,'0')+'-aaaa'},formatDate(d,tz,f){const p=n=>String(n).padStart(2,'0');const D=globalThis.__NOW||d;
 return f.replace('yyyy',D.getFullYear()).replace('MM',p(D.getMonth()+1)).replace('dd',p(D.getDate())).replace('HH',p(D.getHours())).replace('mm',p(D.getMinutes())).replace(/^u$/,String(((D.getDay()+6)%7)+1))}};
var __DR={n:0,items:{}};
function __it(a){let i=0;return{hasNext:()=>i<a.length,next:()=>a[i++]}}
function __mk(tipo,nome,pai,extra){const id='D'+(++__DR.n);const o=Object.assign({id,tipo,nome,pai,trash:false},extra||{});__DR.items[id]=o;return __wrap(o)}
function __wrap(o){const kids=t=>Object.values(__DR.items).filter(x=>x.pai===o.id&&x.tipo===t&&!x.trash).map(__wrap);return{
 getId:()=>o.id,getName:()=>o.nome,getUrl:()=>o.tipo==='pasta'?'https://drive.google.com/drive/folders/'+o.id:'https://drive.google.com/file/d/'+o.id+'/view',
 getFolders:()=>__it(kids('pasta')),getFiles:()=>__it(kids('arq')),getFoldersByName:n=>__it(kids('pasta').filter(x=>x.getName()===n)),
 createFolder:n=>__mk('pasta',n,o.id),createFile:b=>__mk('arq',b.nome,o.id,{size:b.bytes.length,mime:b.mime}),
 getParents:()=>__it(o.pai&&__DR.items[o.pai]?[__wrap(__DR.items[o.pai])]:[]),setSharing(){},isTrashed:()=>o.trash,setTrashed(v){o.trash=v},
 getSize:()=>o.size||0,getMimeType:()=>o.mime||'',getDateCreated:()=>new Date(2026,11,20)}}
var DriveApp={createFolder:n=>__mk('pasta',n,''),getFolderById:id=>{const o=__DR.items[id];if(!o)throw new Error('no folder');return __wrap(o)},Access:{},Permission:{}};
Utilities.base64Decode=s=>Buffer.from(s,'base64');Utilities.newBlob=(bytes,mime,nome)=>({bytes,mime,nome});
var ScriptApp={getProjectTriggers(){return[]},newTrigger(){return{timeBased(){return{everyHours(){return{create(){}}}}}}},getService(){return{getUrl:()=>'https://script.google.com/a/macros/x/exec'}}};
var MailApp={sendEmail(o){__MAIL.push(o)}};
var HtmlService={};
