/* Round 3 interface. Uses the globals defined in app.js. */
(()=>{
const KEYS=['brief','chk','qs'],STORE='briefready.v3';
const NAMES={pages:'Pages',features:'Features',timeline:'Deadline',budget:'Budget',platform:'Platform',design:'Design',resp:'Who provides content',goal:'Goal',audience:'Audience',host:'Hosting and domain',done:'Definition of done',revisions:'Revisions',support:'Support after launch',usability:'Usability',quality:'Quality',scope:'Scope'};
let id=null,text='',replies=[],aiReport=null;
const note=m=>$('#note').textContent=m;
const same=(a,b)=>a.text===b.text&&KEYS.every(k=>a.edited[k]===b.edited[k]);
const load=()=>{try{const d=JSON.parse(localStorage.getItem(STORE))||{};Object.keys(d).forEach(k=>{if(!d[k].versions.some(v=>v.text.trim()))delete d[k]});const seen={},auto=b=>b.versions[0].text.startsWith(b.name);
  Object.keys(d).forEach(k=>{const sig=JSON.stringify(d[k].versions.map(v=>[v.text,KEYS.map(n=>v.edited[n])])),o=seen[sig];
    if(!o){seen[sig]=k;return}
    if(auto(d[o]))d[o].name=d[k].name;if(auto(d[k])||d[k].name===d[o].name)delete d[k]});
  Object.values(d).forEach(b=>b.versions=b.versions.filter((v,i,all)=>!i||!same(v,all[i-1])));return d}catch(_){return{}}};
const persist=d=>{try{localStorage.setItem(STORE,JSON.stringify(d));return true}catch(_){note('Could not save: browser storage is blocked or full.');return false}};
const vals=()=>Object.fromEntries(KEYS.map(k=>[k,$('#'+k).value]));
const renderAiBox=()=>{
  const box=$('#ai-results');if(!box)return;
  const sug=items.filter(i=>i.l==='S'),rej=aiReport?.rejected||0,rejList=aiReport?.rejectedItems||[];
  if(!sug.length&&!rej){box.innerHTML='';return}
  const bulk=sug.length>1?`<div class="ai-bulk"><button class="p" data-ai-all="ok">Confirm all</button><button data-ai-all="no">Dismiss all</button></div>`:'';
  const listHtml=sug.length?`<div class="ai-items">${sug.map(s=>`<div class="ai-item"><div class="ai-item-body"><div class="ai-item-top"><span class="chip">Suggested</span><strong>${esc(NAMES[s.f]||s.f)}</strong><span class="ai-pos">chars ${s.s}–${s.e}</span></div><blockquote>“${esc(s.qt)}”</blockquote></div><div class="ai-item-act"><button class="p" data-ok="${s.id}">Confirm</button><button data-no="${s.id}">Dismiss</button></div></div>`).join('')}</div>`:'';
  const rejHtml=rejList.length?`<details class="ai-rejected"><summary>${rejList.length} ${rejList.length===1?'item':'items'} rejected by quote check</summary><ul>${rejList.map(r=>`<li><b>${esc(NAMES[r.category]||r.category||'Unknown')}</b>${r.quote?` — “${esc(r.quote)}”`:''}: ${esc(r.reason)}</li>`).join('')}</ul></details>`:'';
  box.innerHTML=`<div class="ai-sum"><div class="ai-counts"><span class="ai-ok">${sug.length} pending Suggested</span>${rej?`<span class="ai-rej">${rej} rejected (unverified)</span>`:''}</div>${bulk}</div>${listHtml}${rejHtml}`;
};
const show=()=>{$('#orig').innerHTML=highlight(text,items);renderList();renderAiBox();KEYS.forEach(renderDoc)};
function list(){
  const d=load(),vs=d[id]?.versions||[];
  $('#saved').innerHTML='<option value="">'+(Object.keys(d).length?'Open a saved brief':'Nothing saved yet')+'</option>'+Object.entries(d).map(([k,b])=>`<option value="${k}"${k===id?' selected':''}>${esc(b.name)}</option>`).join('');
  const o=vs.map((v,i)=>`<option value="${i}">Version ${i+1}, ${new Date(v.at).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}</option>`).join('');
  $('#va').innerHTML=$('#vb').innerHTML=o;
  $('#cmpbox').hidden=vs.length<2;$('#cmphint').hidden=vs.length>1;
  if(vs.length){$('#va').value=Math.max(0,vs.length-2);$('#vb').value=vs.length-1}
}
const empty=()=>!text.trim()||$('#res').hidden;
const NEED='Paste a client request and review it first.';
function save(why){
  if(empty())return note('Nothing to save yet. '+NEED);
  const d=load(),now={text,edited:vals()};
  id=id||Object.keys(d).find(k=>same(d[k].versions.at(-1),now))||'b'+Date.now();
  const b=d[id]||{versions:[]},typed=$('#name').value.trim(),old=b.name;
  const taken=n=>Object.keys(d).some(k=>k!==id&&d[k].name.toLowerCase()===n.toLowerCase());
  if(typed&&taken(typed)){if(!b.versions.length)id=null;return note('Name already used.')}
  let name=typed||old||text.slice(0,40),n=2;const base=name;
  while(taken(name))name=base+' ('+n++ +')';
  b.name=name;$('#name').value=name;
  const last=b.versions.at(-1);
  if(last&&same(last,now)){d[id]=b;if(persist(d)){list();note(old&&old!==name?'Name updated.':'Already saved.')}return}
  b.versions.push({at:Date.now(),note:why,text,items,drafts,edited:vals(),replies});d[id]=b;
  if(persist(d)){list();note('Brief saved: '+name)}
}
window.onReviewed=()=>{id=null;text=$('#inp').value;replies=[];aiReport=null;$('#name').value='';$('#reply').value='';$('#changes').textContent='';$('#diff').textContent='';$('#aimsg').textContent='';renderAiBox();note('');list()};
function rebuild(next){
  const cur=vals(),fresh={brief:buildBrief(text,next),chk:buildChk(next),qs:buildQs(next)};
  items=next;KEYS.forEach(k=>$('#'+k).value=BR3.merge(cur[k],drafts[k],fresh[k]));drafts=fresh;show();
}
$('#save').onclick=()=>save('saved');
$('#saved').onchange=e=>{
  const k=e.target.value,b=load()[k];if(!b)return;const v=b.versions.at(-1);
  id=k;({text,items,drafts,replies}=v);aiReport=null;$('#aimsg').textContent='';note('');$('#reply').value='';delete $('#del').dataset.sure;$('#del').textContent='Delete';filter='all';$('#inp').value=text;$('#name').value=b.name;
  KEYS.forEach(n=>$('#'+n).value=v.edited[n]);show();list();$('#changes').textContent='';$('#diff').textContent='';
};
$('#del').onclick=e=>{
  const d=load();if(!d[id])return note('Open a saved brief first.');
  if(!e.target.dataset.sure){e.target.dataset.sure=1;e.target.textContent='Confirm delete';return}
  delete d[id];persist(d);id=null;list();delete e.target.dataset.sure;e.target.textContent='Delete';note('Deleted.');
};
$('#cmp').onclick=()=>{
  const vs=load()[id]?.versions;if(!vs||vs.length<2)return note('Save at least two versions to compare.');
  const all=v=>KEYS.map(k=>v.edited[k]).join('\n\n');
  if(all(vs[$('#va').value])===all(vs[$('#vb').value]))return $('#diff').textContent='These two versions are the same. Choose two different versions.';
  $('#diff').innerHTML=BR3.diff(all(vs[$('#va').value]),all(vs[$('#vb').value])).map(([m,l])=>`<div class="${m==='+'?'add':m==='-'?'rem':''}">${m} ${esc(l)}</div>`).join('');
};
$('#apply').onclick=()=>{
  const r=$('#reply').value.trim();if(!r)return $('#changes').textContent='Paste the client’s reply first.';
  if(replies.includes(r))return $('#changes').textContent='This reply has already been applied.';
  const res=BR3.reconcile(items,r,$('#qs').value,replies.length+1);
  if(!res.changes.length)return $('#changes').innerHTML='<div class="chg warn"><b>Nothing was updated</b><p>We could not tell which question this answers. Please check the spelling, or write a full sentence.</p></div>';
  save('before reply');
  replies=[...replies,r];rebuild(res.items);save('reply '+replies.length);
  $('#changes').innerHTML=`<h4>${res.changes.length} ${res.changes.length>1?'answers':'answer'} from the client</h4>`+res.changes.map(c=>{
    const open=c.to==='Still unclear',gone=c.to==='Removed';
    const tag=open?'Still needs an answer':gone?'Removed':['Open','Not listed'].includes(c.from)?'Added to brief':'Changed';
    const value=open?c.quote:gone?c.from:c.to;
    return `<div class="chg${open||gone?' warn':''}"><div><b>${esc(NAMES[c.field]||c.field)}</b><span>${tag}</span></div><p>${esc(value)}</p>${tag==='Changed'?`<small>Before: <s>${esc(c.from)}</s></small>`:''}${value===c.quote?'':`<small>Client wrote: “${esc(c.quote)}”</small>`}</div>`}).join('');
};
const handleAiAction=e=>{
  const ok=e.target.dataset.ok,no=e.target.dataset.no,all=e.target.dataset.aiAll;
  if(ok)rebuild(BR3.confirm(items,ok));
  else if(no)rebuild(items.filter(i=>i.id!==no));
  else if(all==='ok')rebuild(BR3.confirmAll(items));
  else if(all==='no')rebuild(BR3.dismissAll(items));
};
$('#list').addEventListener('click',handleAiAction);
$('#ai-results').addEventListener('click',handleAiAction);
$('#ai').onclick=async()=>{
  const m=$('#aimsg'),sent=text;
  if(!window.AI_URL)return m.textContent='AI backend URL is not configured yet in config.js (see SETUP_AI.md). No customer API key is needed once deployed.';
  m.textContent='Asking AI for extra findings and checking every quote word for word…';$('#ai').disabled=true;
  try{
    const r=await fetch(window.AI_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:sent}),signal:AbortSignal.timeout(60000)});
    if(!r.ok)throw Error(r.status===429?'the service is busy, try again shortly':'the service is unavailable');
    const out=await r.json();
    if(sent!==text)return m.textContent='The request changed, so these results were discarded.';
    const{accepted,rejected,rejectedItems}=BR3.checkSuggestions(sent,out,items);
    aiReport={rejected,rejectedItems};
    items=[...items.filter(i=>!accepted.some(x=>x.id===i.id)),...accepted];filter='all';show();
    m.textContent=`${accepted.length} accepted as Suggested, ${rejected} rejected by the word-for-word quote check. Confirm the ones that are right.`;
  }catch(e){m.textContent='Suggestions failed: '+e.message+'. Your brief is unchanged.'}
  finally{$('#ai').disabled=false}
};
function download(data,type,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function pdf(body){
  const plain=body.replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/…/g,'...').replace(/₹/g,'Rs ').replace(/[–—]/g,'-');
  const fallback=()=>{const w=window.open('');if(!w)return note('Allow pop-ups, then try PDF again.');w.document.write('<pre style="white-space:pre-wrap;font:14px sans-serif">'+esc(body)+'</pre>');w.document.close();w.print()};
  if(/[^\x00-\xff]/.test(plain))return fallback();
  const make=()=>{const d=new jspdf.jsPDF();d.setFontSize(11);let y=18;for(const l of d.splitTextToSize(plain,178)){if(y>280){d.addPage();y=18}d.text(l,16,y);y+=6}d.save('brief.pdf')};
  if(window.jspdf)return make();
  const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';s.onload=make;s.onerror=()=>{s.remove();fallback()};document.head.appendChild(s);
}
document.querySelectorAll('[data-dl]').forEach(b=>b.onclick=()=>{
  if(empty())return note('Nothing to download yet. '+NEED);
  const t=$('#brief').value,k=b.dataset.dl;
  if(k==='md')download(t.split('\n').map((l,i)=>i?l+(l?'  ':''):'# '+l).join('\n'),'text/markdown','brief.md');
  else if(k==='docx')download(BR3.docx(t),'application/vnd.openxmlformats-officedocument.wordprocessingml.document','brief.docx');
  else pdf(t);
});
/* Round 2 bug: the editors stayed hidden, so outputs could not be edited. */
KEYS.forEach(k=>{const b=document.createElement('button');b.textContent='Edit';$(`#p-${k} .hd div`).prepend(b);
  b.onclick=()=>{const t=$('#'+k),open=t.hidden;t.hidden=!open;$('#d-'+k).hidden=open;b.textContent=open?'Done':'Edit';if(!open)renderDoc(k)}});
list();
})();
