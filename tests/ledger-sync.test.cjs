const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const source = name => readFileSync(join(__dirname,'..',name),'utf8');
const copy = obj => JSON.parse(JSON.stringify(obj));
const user = 'test-user';
function db(){
  const records=new Map();
  let onUpdate;
  return {records,interleave(fn){onUpdate=fn;},from(table){
    let action,body;
    const match={};
    const query={
      select(){action ||= 'read'; return query;},
      insert(row){action='insert';body=copy(row);return query;},
      update(row){action='update';body=copy(row);return query;},
      delete(){action='delete';return query;},
      eq(k,v){match[k]=v;return query;},
      maybeSingle(){return query;},
      order(){return query;},
      range(){return query;},
      then(resolve,reject){
        try{
          if(action==='update' && onUpdate){const fn=onUpdate;onUpdate=null;fn();}
          if(action==='read' && !match.id){
            const data=[...records.entries()].filter(([key,row])=>key.startsWith(table+':') &&
              Object.entries(match).every(([k,v])=>row[k]===v)).map(([,row])=>copy(row));
            return resolve({data,error:null});
          }
          const key=table+':'+(match.id || body.id);
          const row=records.get(key);
          const matches=row && Object.entries(match).every(([k,v])=>row[k]===v);
          let data=null,error=null;
          if(action==='read') data=matches ? copy(row) : null;
          if(action==='insert'){
            if(row) error={code:'23505'};
            else records.set(key,{...body,sync_revision:0});
          }
          if(action==='update' || action==='delete'){
            data=matches ? [{id:row.id}] : [];
            if(matches && action==='update') records.set(key,{...row,...body});
            if(matches && action==='delete') records.delete(key);
          }
          resolve({data,error});
        }catch(e){reject(e);}
      }
    };
    return query;
  }};
}
function device(server, store=new Map()){
  const listeners=new EventTarget();
  const ls={get length(){return store.size;},key:i=>[...store.keys()][i],getItem:k=>store.get(k)??null,
    setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
  const context=vm.createContext({window:Object.assign(listeners,{supabase:{createClient:()=>server}}),
    location:{hash:'',search:''},navigator:{onLine:true},localStorage:ls,crypto,CustomEvent,console,Date});
  for(const path of ['js/money-math.js','js/ledger-sync.js','js/supabase.js']) vm.runInContext(source(path),context);
  const api=vm.runInContext('ledgerSync',context);
  return {api,context,store,ls,flush:()=>api.flush(user),change:(table,records)=>api.capture(user,table,records),
    init:(table,rows)=>api.remember(table,rows),conflicts:()=>api.journal(user).filter(x=>x.op.review)};
}
const tx=(amount=100,id='one')=>({id,amount,date:'2026-11-01',createdAt:'2026-11-01T00:00:00.000Z',type:'expense',category:'Food',note:'',account:'Cash'});
async function pair(){
  const server=db(), a=device(server), b=device(server), initial=tx();
  a.change('transactions',[initial]); await a.flush(); b.init('transactions',[initial]);
  return {a,b,server,initial};
}
test('stale laptop adding a different transaction preserves phone edit',async()=>{
  const {a,b,server,initial}=await pair();
  a.change('transactions',[tx(120)]); await a.flush();
  b.change('transactions',[initial,tx(50,'two')]); await b.flush();
  assert.equal(server.records.get('transactions:one').amount,120);
  assert.equal(server.records.get('transactions:two').amount,50);
});
test('same-field offline conflict survives restart and retains both values',async()=>{
  const {a,b,server}=await pair(); a.change('transactions',[tx(120)]); await a.flush();
  b.context.navigator.onLine=false; b.change('transactions',[tx(135)]); await b.flush();
  const reboot=device(server,b.store); await reboot.flush();
  assert.equal(server.records.get('transactions:one').amount,120);
  assert.equal(reboot.conflicts()[0].op.after.amount,135);
});
test('concurrent revision change between read and update is rechecked',async()=>{
  const {a,server}=await pair(); a.change('transactions',[tx(120)]);
  server.interleave(()=>{const row=server.records.get('transactions:one');row.amount=130;row.sync_revision++;});
  await a.flush(); assert.equal(server.records.get('transactions:one').amount,130);assert.equal(a.conflicts().length,1);
});
test('two offline edits on one device replay in order and another device cannot resurrect a deletion',async()=>{
  const {a,b,server}=await pair();
  a.change('transactions',[tx(120)]); a.change('transactions',[tx(140)]); await a.flush();
  assert.equal(server.records.get('transactions:one').amount,140);
  a.change('transactions',[]); await a.flush(); b.change('transactions',[tx(110)]); await b.flush();
  assert.equal(server.records.size,0); assert.equal(b.conflicts().length,1);
});
test('dated contributions from separate devices merge and survive later edits/deletions',async()=>{
  const server=db(), a=device(server),b=device(server);
  const goal={id:'g',name:'Bike',target:1000,initialSaved:50,note:'First bike',targetDate:null,contributions:[]};
  a.change('goals',[goal]); await a.flush();b.init('goals',[goal]);
  const part={id:'a',amount:100,date:'2026-11-01'};
  const other={id:'b',amount:20,date:'2026-11-02'};
  a.change('goals',[{...goal,contributions:[part]}]); await a.flush();
  b.change('goals',[{...goal,contributions:[other]}]); await b.flush();
  let row=server.records.get('goals:g');
  assert.equal(row.saved_amount,170);assert.equal(row.note,'First bike');assert.deepEqual(row.contributions,[part,other]);
  a.change('goals',[{...goal,contributions:[{...part,amount:70}]}]);await a.flush();
  b.change('goals',[goal]); await b.flush();row=server.records.get('goals:g');
  assert.equal(row.saved_amount,120);assert.equal(row.contributions.length,1);assert.equal(row.contributions[0].date,part.date);
});
test('legacy totals open as starting savings and existing local details can be restored without double counting',async()=>{
  const server=db(), a=device(server);
  const row={id:'g',user_id:user,name:'Bike',target_amount:1000,saved_amount:150,note:'',contributions:null,deadline:null,sync_revision:0};
  server.records.set('goals:g',row);
  const before=vm.runInContext('fromGoalRow',a.context)(row);
  assert.equal(before.initialSaved,150);a.init('goals',[before]);
  a.change('goals',[{...before,initialSaved:50,note:'My bike',contributions:[{id:'a',amount:100,date:'2026-11-01'}]}]);
  await a.flush();assert.equal(server.records.get('goals:g').saved_amount,150);assert.equal(server.records.get('goals:g').contributions.length,1);
});
test('existing browser money tests and EMI regressions pass',()=>{
  const elements=new Map(),create=()=>({appendChild(){}});
  const document={getElementById(id){if(!elements.has(id)) elements.set(id,create());return elements.get(id);},createElement:create};
  const html=source('test.html').match(/<script>([\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(source('js/money-math.js')+html,{document,console});
  assert.match(elements.get('summary').textContent,/All \d+ tests passed/);
});
test('reviewing one conflicting field preserves independent account changes',async()=>{
  const {a,b,server}=await pair();
  a.change('transactions',[{...tx(120),note:'Phone note'}]);await a.flush();
  b.change('transactions',[tx(135)]);await b.flush();
  const {op,key}=b.conflicts()[0];
  const after=b.api.merge(op,op.remote,true);
  b.api.enqueue({user,table:op.table,id:op.id,before:op.remote,after});
  b.ls.removeItem(key);await b.flush();
  assert.equal(server.records.get('transactions:one').amount,135);
  assert.equal(server.records.get('transactions:one').particulars,'Phone note');
});
test('legacy queue cannot recreate a deleted transaction from a stale whole-list upload',async()=>{
  const server=db(),a=device(server), row=tx();
  a.api.enqueue({user,table:'transactions',id:row.id,before:null,after:a.api.normalize('transactions',row),legacy:true});
  await a.flush();assert.equal(server.records.size,0);assert.equal(a.conflicts().length,1);
});


test('a phone reminder saved offline reaches desktop and shares its completion and deletion',async()=>{
  const server=db(), phone=device(server), desktop=device(server);
  const reminder={id:'rem_old_device_id',title:'Monthly bill',repeat:'monthly',dueDay:31,
    dueDate:null,amount:2300.50,note:'Check autopay',remindDaysBefore:2,lastDismissedPeriod:null};
  const desktopPull=()=>desktop.context.window.trackrSync.pullReminders(user);
  phone.context.navigator.onLine=false;
  phone.change('reminders',[reminder]);
  assert.equal((await desktopPull()).length,0);
  const reopened=device(server,phone.store);
  await reopened.flush();
  let [saved]=await desktopPull();
  assert.deepEqual(copy(saved),reminder);
  assert.equal((await desktop.context.window.trackrSync.pullReminders('another-account')).length,0);

  desktop.init('reminders',[saved]);
  desktop.change('reminders',[{...saved,lastDismissedPeriod:'2026-12'}]);
  await desktop.flush();
  phone.context.navigator.onLine=true;
  phone.change('reminders',[{...reminder,note:'Reviewed on phone'}]);
  await phone.flush();
  [saved]=await desktopPull();
  assert.equal(saved.lastDismissedPeriod,'2026-12');
  assert.equal(saved.note,'Reviewed on phone');

  desktop.init('reminders',[saved]);
  desktop.change('reminders',[]);
  await desktop.flush();
  assert.equal((await desktopPull()).length,0);
});

test('a one-time reminder preserves its date and completed state in the cloud',async()=>{
  const server=db(), phone=device(server);
  const reminder={id:'once',title:'Renew',repeat:'once',dueDay:null,dueDate:'2026-12-30',
    amount:0,note:'',remindDaysBefore:0,lastDismissedPeriod:'done'};
  phone.change('reminders',[reminder]);
  await phone.flush();
  const rows=await phone.context.window.trackrSync.pullReminders(user);
  assert.deepEqual(copy(rows),[reminder]);
});
