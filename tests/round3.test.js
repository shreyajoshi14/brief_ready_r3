const test=require('node:test'),assert=require('node:assert');
const E=require('../engine.js'),R=require('../round3.js');
const items=E.analyze(E.SAMPLE),qs=E.buildQs(items);
test('numbered reply confirms items with verbatim quotes',()=>{
  const n=R.asked(items).findIndex(i=>i.f==='budget')+1;
  const reply=`${n}. Around ₹40,000`;
  const r=R.reconcile(items,reply,qs);
  assert.ok(r.items.some(i=>i.f==='budget'&&i.l==='C'));
  assert.ok(!r.items.some(i=>i.f==='budget'&&i.l!=='C'));
  r.items.filter(i=>i.src).forEach(i=>assert.equal(reply.slice(i.s,i.e),i.qt));
});
test('unsure answer stays open',()=>{
  const r=R.reconcile(items,'1. Not sure yet',qs);
  assert.equal(r.items.length,items.length);
});
test('free-text reply fills done and budget, and a later budget replaces it',()=>{
  const a=R.reconcile(items,'Budget is $500. I will sign off after a final review.',qs);
  assert.match(E.buildBrief(E.SAMPLE,a.items),/Budget: \$500/);
  assert.doesNotMatch(E.buildBrief(E.SAMPLE,a.items),/Definition of done: To be/);
  const b=R.reconcile(a.items,'Budget is now $800.','',2);
  assert.match(E.buildBrief(E.SAMPLE,b.items),/Budget: \$800\n/);
});
test('suggestions need the exact quote at the exact position',()=>{
  const t='Folks should be able to reserve a table.',q='reserve a table',s=t.indexOf(q);
  const r=R.checkSuggestions(t,[{quote:q,start:s,category:'features'},{quote:q,start:s+1,category:'features'},{quote:'pay online',start:0,category:'features'},{quote:q,start:s,category:'invented'}],[]);
  assert.equal(r.accepted.length,1);assert.equal(r.rejected,3);assert.equal(r.accepted[0].l,'S');
  assert.equal(r.rejectedItems.length,3);
  assert.match(r.rejectedItems[0].reason,/word-for-word/);
  assert.match(r.rejectedItems[2].reason,/Unknown category/);
  assert.doesNotMatch(E.buildBrief(t,r.accepted),/Features: reserve/);
  assert.match(E.buildBrief(t,R.confirm(r.accepted,r.accepted[0].id)),/Features: reserve a table/);
});
test('confirmAll and dismissAll handle multiple suggestions',()=>{
  const t='People should be able to reserve a table and pay at the counter.';
  const r=R.checkSuggestions(t,[
    {quote:'reserve a table',start:t.indexOf('reserve a table'),category:'features'},
    {quote:'pay at the counter',start:t.indexOf('pay at the counter'),category:'scope'}
  ],[]);
  assert.equal(r.accepted.length,2);
  const confirmed=R.confirmAll(r.accepted);
  assert.ok(confirmed.every(i=>i.l==='C'));
  assert.equal(R.dismissAll(r.accepted).length,0);
});
test('negated feature is not confirmed',()=>assert.ok(!E.analyze('We do not need a blog.').some(i=>i.v==='Blog')));
test('diff and hand edits',()=>{
  assert.deepEqual(R.diff('a\nb','a\nc').map(x=>x[0]),[' ','-','+']);
  assert.equal(R.merge('Goal: mine','Goal: x','Goal: x'),'Goal: mine');
});
