/* Round 3 logic with no browser code: reply reconciliation, suggestion check, diff, Word export. */
(function(root){
const E=typeof module!=='undefined'?require('./engine.js'):root.BriefReadyEngine;
const CATS=['pages','features','timeline','budget','platform','design','resp','goal','audience','host','done','revisions','support','usability','quality','scope'];
const VMAP={design:'design',usability:'usability',timeline:'timeline',quality:'quality',scope:'scope'};
const field=i=>i.f==='vague'?VMAP[i.cat]:i.f==='brand'?'design':i.f;
const UNSURE=/\b(not sure|no idea|don['’]?t know|tbd|maybe|perhaps|later|let you know|will confirm|will decide)\b|\?\s*$/i;
const KEYS={done:/sign[- ]?off|approv|(?:done|finished|complete) when/i,host:/hosting|domain/i,support:/maintenance|support|after launch|training/i,revisions:/revision/i,budget:/budget.*\d|\d.*budget/i,resp:/\b(?:i|we)\b.*\b(?:text|photos?|logo|content|images?)\b/i,audience:/audience/i,platform:/custom (?:code|built)|your (?:call|choice)/i};
const asked=items=>{const seen=new Set();return items.filter(i=>i.ask&&(i.l==='U'||i.l==='M')).sort((a,b)=>a.pri-b.pri).filter(i=>!seen.has(i.ask)&&seen.add(i.ask)).slice(0,8)};
function reconcile(items,reply,questions,round=1){
  let out=items.slice(),n=0;const changes=[],src='reply '+round;
  const open=asked(items),lines=(questions||'').split('\n');
  const byNum=k=>{const l=lines.find(x=>x.startsWith(k+'. '));return l&&open.find(i=>l.includes(i.ask))||open[k-1]};
  const put=(f,s,q,extra={})=>{
    const old=out.filter(i=>i.f===f&&i.l==='C');
    if(old.some(i=>i.qt===q&&i.src===src))return;
    const v=extra.v||q,single=['budget','timeline','revisions'].includes(f)||extra.k==='count';
    const replaced=single?old.filter(i=>i.v!==v&&i.src!==src&&(f!=='pages'||i.k==='count')):[];
    const closed=out.filter(i=>(i.l==='U'||i.l==='M')&&field(i)===f);
    out=out.filter(i=>!replaced.includes(i)&&!closed.includes(i));
    out.push({id:`r${round}-${n++}`,l:'C',f,qt:q,s,e:s+q.length,v,src,t:'Answered by the client',...(extra.k&&{k:extra.k})});
    changes.push({field:f,from:replaced.map(i=>i.v).join(', ')||(closed.length?'Open':'Not listed'),to:v,quote:q});
  };
  const found=(text,base,only)=>E.analyze(text).filter(i=>i.l==='C'&&(!only||i.f===only)).map(i=>(put(i.f,base+i.s,i.qt,{v:i.v,k:i.k}),i));
  let free=reply;
  for(const m of reply.matchAll(/^[ \t]*(\d+)[.):][ \t]*(.*\S)[ \t]*$/gm)){
    const item=byNum(+m[1]);if(!item)continue;
    free=free.slice(0,m.index)+' '.repeat(m[0].length)+free.slice(m.index+m[0].length);
    const q=m[2],s=m.index+m[0].indexOf(q),f=field(item);
    if(UNSURE.test(q)){changes.push({field:f,from:'Open',to:'Still unclear',quote:q});continue}
    if(!found(q,s,f).length)put(f,s,q,f==='pages'||f==='features'?{k:'deliv'}:{});
  }
  for(const m of free.matchAll(/[^\n.!?]*(?:\.(?=\d)[^\n.!?]*)*[.!?]?/g)){
    const q=m[0].trim();if(!q)continue;const s=m.index+m[0].indexOf(q);
    const no=/\b(?:no|drop|remove|skip|don['’]?t (?:need|want))\b(.*)/i.exec(q);
    if(no)out.filter(i=>i.f==='features'&&i.l==='C'&&no[1].toLowerCase().includes(i.v.toLowerCase().replace('online ',''))).forEach(i=>{out=out.filter(x=>x!==i);changes.push({field:'features',from:i.v,to:'Removed',quote:q})});
    if(UNSURE.test(q))continue;
    found(q,s);
    for(const[f,re]of Object.entries(KEYS))if(re.test(q)&&out.some(i=>(i.l==='U'||i.l==='M')&&field(i)===f))put(f,s,q);
  }
  return{items:out,changes};
}
function checkSuggestions(text,list,items){
  const accepted=[],rejectedItems=[];let rejected=0;
  for(const x of Array.isArray(list)?list:[]){
    let reason='';
    if(!x||typeof x.quote!=='string'||!x.quote.trim())reason='Missing or empty quote';
    else if(!Number.isInteger(x.start)||x.start<0)reason='Invalid character position';
    else if(!CATS.includes(x.category))reason=`Unknown category (${x.category||'none'})`;
    else if(text.slice(x.start,x.start+x.quote.length)!==x.quote)reason='Quote does not match word-for-word at stated position';
    if(reason){rejected++;rejectedItems.push({quote:typeof x?.quote==='string'?x.quote:'',start:x?.start,category:x?.category||'',reason});continue}
    if([...items,...accepted].some(i=>i.f===x.category&&!i.src&&i.qt&&i.s<x.start+x.quote.length&&x.start<i.e))continue;
    accepted.push({id:`s${x.start}-${x.category}`,l:'S',f:x.category,qt:x.quote,s:x.start,e:x.start+x.quote.length,v:x.quote,t:'Suggested: '+x.category,...(['pages','features'].includes(x.category)&&{k:'deliv'})});
  }
  return{accepted,rejected,rejectedItems};
}
const confirm=(items,id)=>{const s=items.find(i=>i.id===id);if(!s)return items;return items.filter(i=>!((i.l==='U'||i.l==='M')&&field(i)===s.f)).map(i=>i===s?{...i,l:'C'}:i)};
const confirmAll=items=>items.filter(i=>i.l==='S').reduce((acc,s)=>confirm(acc,s.id),items);
const dismissAll=items=>items.filter(i=>i.l!=='S');
function diff(a,b){
  const x=a.split('\n'),y=b.split('\n'),L=Array.from({length:x.length+1},()=>Array(y.length+1).fill(0));
  for(let i=x.length-1;i>=0;i--)for(let j=y.length-1;j>=0;j--)L[i][j]=x[i]===y[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const r=[];let i=0,j=0;
  while(i<x.length||j<y.length){
    if(x[i]===y[j]&&i<x.length){r.push([' ',x[i]]);i++;j++}
    else if(i<x.length&&(j>=y.length||L[i+1][j]>=L[i][j+1]))r.push(['-',x[i++]]);
    else r.push(['+',y[j++]]);
  }
  return r;
}
/* Keep hand edits when a draft is rebuilt. */
function merge(cur,old,next){
  if(cur===old)return next;
  const key=l=>(/^([A-Z][A-Za-z ]+): /.exec(l)||[])[1],o=old.split('\n'),c=cur.split('\n');
  const mine=c.filter(l=>l.trim()&&!o.includes(l)),used=new Set();
  const res=next.split('\n').map(l=>{const m=key(l)&&mine.find(z=>key(z)===key(l));if(!m)return l;used.add(m);return o.includes(l)?m:l});
  const extra=mine.filter(l=>!used.has(l)&&!key(l));
  return[...res,...(extra.length?['',...extra]:[])].join('\n');
}
const crc=b=>{let c=-1;for(const v of b){c^=v;for(let k=0;k<8;k++)c=c>>>1^(0xEDB88320&-(c&1))}return~c>>>0};
function zip(files){
  const te=new TextEncoder(),parts=[],dir=[];let off=0,size=0;
  const head=(len,vals)=>{const d=new DataView(new ArrayBuffer(len));let p=0;for(const[n,v]of vals){n===4?d.setUint32(p,v,true):d.setUint16(p,v,true);p+=n}return new Uint8Array(d.buffer)};
  for(const[name,text]of files){
    const n=te.encode(name),d=te.encode(text);
    const common=[[2,20],[2,0x800],[2,0],[4,0x00210000],[4,crc(d)],[4,d.length],[4,d.length],[2,n.length],[2,0]];
    parts.push(head(30,[[4,0x04034b50],...common]),n,d);
    dir.push(head(46,[[4,0x02014b50],[2,20],...common,[2,0],[2,0],[2,0],[4,0],[4,off]]),n);
    off+=30+n.length+d.length;size+=46+n.length;
  }
  const all=[...parts,...dir,head(22,[[4,0x06054b50],[2,0],[2,0],[2,files.length],[2,files.length],[4,size],[4,off],[2,0]])];
  const out=new Uint8Array(all.reduce((a,p)=>a+p.length,0));let p=0;for(const a of all){out.set(a,p);p+=a.length}return out;
}
function docx(text){
  const x=s=>s.replace(/[\x00-\x08\x0b-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const ns='http://schemas.openxmlformats.org/';
  return zip([['[Content_Types].xml',`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`],
  ['_rels/.rels',`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="r1" Type="${ns}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`],
  ['word/document.xml',`<w:document xmlns:w="${ns}wordprocessingml/2006/main"><w:body>${text.split('\n').map((l,i)=>`<w:p><w:r>${i?'':'<w:rPr><w:b/><w:sz w:val="32"/></w:rPr>'}<w:t xml:space="preserve">${x(l)}</w:t></w:r></w:p>`).join('')}</w:body></w:document>`]]);
}
const api={reconcile,checkSuggestions,confirm,confirmAll,dismissAll,diff,merge,docx,asked,CATS};
if(typeof module!=='undefined')module.exports=api;else root.BR3=api;
})(typeof window!=='undefined'?window:globalThis);
