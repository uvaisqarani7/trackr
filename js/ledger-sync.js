// Track only the records a user changed. A durable operation records both what
// they saw and their edit, so an offline retry can compare against today's row.
const ledgerSync = (() => {
  const prefix = 'trackr-ledger-v1:';
  const baselines = {transactions:new Map(), goals:new Map(), reminders:new Map()};
  const inflight = new Map();
  let sequence = 0;
  let generation = 0;

  function stable(value){
    if(Array.isArray(value)) return value.map(stable);
    if(value && typeof value === 'object')
      return Object.fromEntries(Object.keys(value).sort().map(k => [k, stable(value[k])]));
    return value;
  }
  function equal(a,b){ return JSON.stringify(stable(a)) === JSON.stringify(stable(b)); }
  function normalize(table, row){
    if(!row) return null;
    if(table === 'transactions'){
      return {id:row.id, type:row.type, date:row.date, amount:Number(row.amount), category:row.category,
        account:row.account ?? null, note:row.note || '', debtId:row.debtId || null,
        createdAt:new Date(row.createdAt || row.date+'T00:00:00Z').toISOString()};
    }
    if(table === 'reminders'){
      const monthly = row.repeat === 'monthly';
      return {id:row.id, title:row.title, repeat:row.repeat,
        dueDay:monthly ? Number(row.dueDay) : null, dueDate:monthly ? null : row.dueDate,
        amount:roundMoney(Number(row.amount) || 0), note:row.note || '',
        remindDaysBefore:Number(row.remindDaysBefore) || 0, lastDismissedPeriod:row.lastDismissedPeriod || null};
    }
    const contributions = (row.contributions || []).map(c => ({...c})).sort((a,b)=>a.id.localeCompare(b.id));
    return {id:row.id, name:row.name, target:Number(row.target), initialSaved:roundMoney(row.initialSaved || 0),
      note:row.note || '', targetDate:row.targetDate || null, contributions};
  }
  function remember(table, rows){
    baselines[table] = new Map(rows.map(r=>[r.id,normalize(table,r)]));
  }

  function changesFor(user,table,rows){
    const old = baselines[table];
    const changes = [];
    const next = new Map();
    for(const row of rows){
      const after = normalize(table,row);
      const before = old.get(row.id) || null;
      if(!equal(before,after)) changes.push({user,table,id:row.id,before,after});
      next.set(row.id,after);
    }
    for(const [id,before] of old){
      if(!next.has(id)) changes.push({user,table,id,before,after:null});
    }
    return {changes,next};
  }
  function enqueue(op){
    const key = prefix+op.user+':'+String(Date.now()).padStart(15,'0')+':'+String(++sequence).padStart(8,'0')+':'+crypto.randomUUID();
    localStorage.setItem(key, JSON.stringify(op));
    generation++;
    return key;
  }
  function capture(user,table,rows){
    const {changes,next} = changesFor(user,table,rows);
    if(user) for(const op of changes) enqueue(op);
    baselines[table] = next;
  }
  function journal(user){
    const items = [];
    const start = prefix+user+':';
    for(let i=0; i<localStorage.length; i++){
      const key = localStorage.key(i);
      if(key && key.startsWith(start)) items.push({key,op:JSON.parse(localStorage.getItem(key))});
    }
    return items.sort((a,b)=>a.key.localeCompare(b.key));
  }
  // Three-way merge by field. Individual contributions have stable ids, so two
  // devices can add to the same goal independently and the total is recomputed.
  function mergeFields(before,after,remote,preferLocal){
    const result = {...remote};
    for(const key of new Set([...Object.keys(before),...Object.keys(after)])){
      if(equal(before[key],after[key])) continue;
      if(!preferLocal && !equal(remote[key],before[key]) && !equal(remote[key],after[key])) throw new Error('conflict');
      if(after[key] === undefined) delete result[key]; else result[key]=after[key];
    }
    return result;
  }
  function merge(op,remote,preferLocal=false){
    const {before,after} = op;
    if(equal(remote,after)) return remote;
    if(equal(remote,before)) return after;
    if(!before || !after || !remote){
      if(preferLocal) return after;
      throw new Error('conflict');
    }
    if(op.table !== 'goals') return mergeFields(before,after,remote,preferLocal);
    const {contributions:a,...oldGoal} = before;
    const {contributions:b,...newGoal} = after;
    const {contributions:c,...currentGoal} = remote;
    const byId = list=>Object.fromEntries(list.map(x=>[x.id,x]));
    const parts = mergeFields(byId(a),byId(b),byId(c),preferLocal);
    return normalize('goals',{...mergeFields(oldGoal,newGoal,currentGoal,preferLocal),contributions:Object.values(parts)});
  }

  async function write(op){
    for(let attempt=0; attempt<4; attempt++){
      const own = q=>q.eq('user_id',op.user).eq('id',op.id);
      const {data:row,error} = await own(supabaseClient.from(op.table).select('*')).maybeSingle();
      if(error) throw error;
      const {decode,encode} = ledgerRowCodecs[op.table];
      const remote = row ? normalize(op.table,decode(row)) : null;
      let next;
      try{ next = merge(op,remote); }catch(e){
        if(e.message!=='conflict') throw e;
        return {conflict:true,remote};
      }
      if(op.legacy && !remote && next) return {conflict:true,remote};
      if(equal(next,remote)) return {remote};
      let response;
      if(!row){
        response = await supabaseClient.from(op.table).insert({...encode(next,op.user),sync_guarded:true});
        if(response.error?.code==='23505') continue;
      }else{
        const mutation = next ? supabaseClient.from(op.table).update({
          ...encode(next,op.user),sync_guarded:true,sync_revision:row.sync_revision+1
        }) : supabaseClient.from(op.table).delete();
        response = await own(mutation).eq('sync_revision',row.sync_revision).select('id');
        if(!response.error && !response.data.length) continue;
      }
      if(response.error) throw response.error;
      return {remote:next};
    }
    throw new Error('This record is busy. Please retry sync.');
  }

  async function drain(user){
    const blocked = new Set();
    for(const {key,op} of journal(user)){
      if(op.review) continue;
      const group = op.table+'/'+op.id;
      if(blocked.has(group)) continue;
      if(!navigator.onLine) break;
      let result;
      try{ result = await write(op); }catch(e){
        // A parent debt may still be in the older queue. Keep its child queued.
        if(e.code==='23503'){ blocked.add(group); continue; }
        if(!e.code || !/^(22|23|42)/.test(e.code)) break;
        result = {conflict:true, error:e.message};
      }
      if(result.conflict){
        blocked.add(group);
        localStorage.setItem(key,JSON.stringify({...op,review:true,remote:result.remote,reason:result.error || 'Another device changed this record.'}));
        window.dispatchEvent(new CustomEvent('trackr-ledger-conflict',{detail:{user}}));
      }else localStorage.removeItem(key);
      if(Object.hasOwn(result,'remote')){
        window.dispatchEvent(new CustomEvent('trackr-ledger-result',{detail:{op,remote:result.remote}}));
      }
    }
  }
  function flush(user){
    if(!user || !navigator.onLine) return Promise.resolve();
    if(inflight.has(user)) return inflight.get(user);
    const run = async()=>{
      let seen;
      do { seen=generation; await drain(user); } while(seen!==generation && navigator.onLine);
    };
    const promise = (navigator.locks ? navigator.locks.request(prefix+user,run) : Promise.resolve().then(run))
      .finally(()=>inflight.delete(user));
    inflight.set(user,promise);
    return promise;
  }
  function overlay(user,table,rows){
    const map = new Map(rows.map(r=>[r.id,r]));
    for(const {op} of journal(user)){
      if(op.table!==table || op.review) continue;
      if(op.after) map.set(op.id,op.after); else map.delete(op.id);
    }
    return [...map.values()];
  }
  return {capture,remember,enqueue,journal,merge,normalize,equal,flush,overlay,
    get generation(){return generation;}};
})();
