/* Household calculations are pure; the same module runs in browser and Node tests. */
(function(root){
  'use strict';
  const defaults={members:[{id:'v1',name:'Vegetarian 1',diet:'veg'},{id:'v2',name:'Vegetarian 2',diet:'veg'},
    {id:'e1',name:'Eggetarian',diet:'egg'},{id:'n1',name:'Non-vegetarian 1',diet:'nonveg'},
    {id:'n2',name:'Non-vegetarian 2',diet:'nonveg'}],cooks:2,burners:4,induction:1,airfryer:1,sandwich:1,
    cooker3:1,cooker5:1,fridge:true,mixer:false,approach:'shared',maxMinutes:60};
  const times={b:'08:00',l:'13:00',d:'20:00'};
  const clone=x=>JSON.parse(JSON.stringify(x));
  const dietOf=r=>r.diet||(r.keys?(r.keys.includes('eggs')?'egg':'veg'):'unknown');
  const compatible=(member,recipe)=>{const d=dietOf(recipe);return d==='veg'||d==='egg'&&member.diet!=='veg'||d==='nonveg'&&member.diet==='nonveg';};
  function attendees(plan,slot,profile){
    return profile.members.map(m=>({...m,...(plan.attendance?.[slot]?.[m.id]||{eating:true,portions:1,time:times[slot]})})).filter(m=>m.eating);
  }
  function recipients(plan,slot,recipe,profile){
    const assigned=plan.assignments?.[slot]?.[recipe.id];
    return attendees(plan,slot,profile).filter(m=>compatible(m,recipe)&&(!assigned||assigned.includes(m.id)));
  }
  const servings=(plan,slot,recipe,mult,profile)=>recipients(plan,slot,recipe,profile).reduce((n,m)=>n+m.portions*mult,0);
  function totals(plan,recipes,profile,slots=['b','l','d']){
    const out={};
    slots.forEach(sl=>(plan.m[sl]||[]).forEach(([id,k])=>{
      const recipe=recipes[id];if(!recipe)return;
      const n=servings(plan,sl,recipe,k,profile);if(n>0)out[id]=(out[id]||0)+n;
    }));return out;
  }
  function personNutrition(plan,slot,person,recipes,profile){
    const total={};(plan.m[slot]||[]).forEach(([id,k])=>{
      const r=recipes[id];if(!r)return;
      const m=recipients(plan,slot,r,profile).find(m=>m.id===person);if(!m)return;
      Object.entries(r.nutr).forEach(([key,n])=>total[key]=(total[key]||0)+n*m.portions*k);
    });return total;
  }
  function equipmentIssues(r,h){
    const uses=(r.uses||'').toLowerCase(),issues=[];
    if(/pressure cooker/.test(uses)&&!h.cooker3&&!h.cooker5)issues.push('pressure cooker unavailable');
    if(/mixer|blender/.test(uses)&&!h.mixer)issues.push('confirm mixer availability');
    if(/air fryer/.test(uses)&&!/optional| or /.test(uses)&&!h.airfryer)issues.push('air fryer unavailable');
    if(/sandwich maker/.test(uses)&&!/optional| or /.test(uses)&&!h.sandwich)issues.push('sandwich maker unavailable');
    if(!h.fridge&&/refrigerat|fridge/.test((r.steps||[]).join(' ').toLowerCase()))issues.push('recipe requires refrigeration');
    return issues;
  }
  // Preparation that waits on its own (soaking, sprouting, marinating, fermenting, resting, chilling, straining
  // curd) does not occupy a cook, a burner or a cooker: it becomes a "start by" reminder. Only cooking work and
  // equipment are scheduled. (Audit B14: soaking was counted as hands-on work, repeated per serving, and held a
  // cooker, so rajma and phulka for five showed ~3,300 minutes.)
  const PASSIVE=/\b(soak|sprout|marinat|ferment|rest|chill|cool|strain|hung|hang)/i;
  const ACTIVE=/\b(boil|pressure-cook|fry|roast|bake|grill|steam|toast|knead|saut[eé])/i;
  function prepKind(t){
    const hi=t?.prerequisiteMinutes?.[1]||0,text=(t?.prerequisites||[]).join(' ');
    if(!hi)return 'none';
    const passive=PASSIVE.test(text),active=ACTIVE.test(text);
    if(passive&&!active)return 'passive';
    if(passive&&hi>180)return 'mixed-long';   // e.g. soak overnight, then pressure-cook: the soak is the long part
    return 'active';
  }
  // Assumed pot sizes, in servings, for dishes cooked in one pot. Shown to the person with the estimate.
  const POT_SERVINGS={cooker3:6,cooker5:10,burner:8};
  const ONE_AT_A_TIME=/tawa|sandwich maker|air fryer|griddle|dosa|phulka|roti/i;
  const fmt=m=>String(Math.floor(((m%1440)+1440)%1440/60)).padStart(2,'0')+':'+String(((m%60)+60)%60).padStart(2,'0');
  const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  // A minute offset from midnight of `date` (YYYY-MM-DD) as words. Without a date, days are counted.
  function when(date,minute){
    const days=Math.floor(minute/1440);
    if(!date)return (days===0?'':days===-1?'previous day ':(-days)+' days before ')+fmt(minute);
    const [y,mo,d]=date.split('-').map(Number),t=new Date(y,mo-1,d+days,12);
    return DAYS[t.getDay()]+' '+t.getDate()+' '+MONTHS[t.getMonth()]+', '+fmt(minute);
  }
  function workload(plan,slot,recipes,h,date){
    const slots=Array.isArray(slot)?slot:[slot];
    const amounts=totals(plan,recipes,h,slots),cookFree=Array(h.cooks).fill(0);
    const resources={burner:Array(h.burners+h.induction).fill(0),airfryer:Array(h.airfryer).fill(0),sandwich:Array(h.sandwich).fill(0),
      cooker3:Array(h.cooker3).fill(0),cooker5:Array(h.cooker5).fill(0)};
    const tasks=[],unknown=[],ahead=[],notes=[];
    Object.entries(amounts).forEach(([id,n])=>{
      const r=recipes[id],t=r.timing,issues=equipmentIssues(r,h);
      if(issues.length){unknown.push(r.title+': '+issues.join(', '));return;}
      if(!t?.cookMinutes||!t.prerequisiteMinutes){unknown.push(r.title+': preparation time not reviewed');return;}
      const uses=(r.uses||'').toLowerCase();
      const required=/air fryer/.test(uses)&&!/optional| or /.test(uses)?['airfryer']:
        /sandwich maker/.test(uses)&&!/optional| or /.test(uses)?['sandwich']:['burner'];
      if(/pressure cooker|cooker/.test(uses)){
        const choices=['cooker3','cooker5'].filter(k=>resources[k].length);
        choices.sort((a,b)=>Math.min(...resources[a])-Math.min(...resources[b]));if(choices[0])required.push(choices[0]);else required.push('cooker3');
      }
      if(required.some(k=>!resources[k].length)){unknown.push(r.title+': equipment unavailable');return;}
      // Batches: a pot dish scales in one pot up to the assumed size; items made one at a time repeat the whole
      // recipe per batch (an upper bound: shared resting and set-up usually make extra batches quicker).
      const kind=prepKind(t),each=ONE_AT_A_TIME.test(uses+' '+r.title);
      const potSize=Math.min(...required.map(k=>POT_SERVINGS[k]||Infinity));
      const perBatch=each?(r.yield||1):Math.max(r.yield||1,Number.isFinite(potSize)?potSize:(r.yield||1));
      const batches=Math.max(1,Math.ceil(n/perBatch));
      const activePrep=kind==='active'?t.prerequisiteMinutes[1]:0;
      const duration=t.cookMinutes[1]*batches+activePrep;
      const resourceIndices=required.map(k=>resources[k].indexOf(Math.min(...resources[k])));
      const choices=dietOf(r)==='veg'?cookFree.map((_,i)=>i):[h.cooks-1];
      let cook=choices.sort((a,b)=>cookFree[a]-cookFree[b])[0];
      const start=Math.max(cookFree[cook],...required.map((k,i)=>resources[k][resourceIndices[i]]));
      const end=start+duration;cookFree[cook]=end;
      required.forEach((k,i)=>resources[k][resourceIndices[i]]=end);
      tasks.push({id,cook:cook+1,start,end,batches,servings:n,resources:required,perBatch,upperBound:each&&batches>1});
      if(kind==='passive'||kind==='mixed-long')ahead.push({id,title:r.title,text:(t.prerequisites||[])[0]||'',minutes:t.prerequisiteMinutes.slice(),taskStart:start});
      if(kind==='mixed-long')notes.push(r.title+': the step before cooking also involves cooking that is not separated in the recipe; check it.');
    });
    const eaterTimes=slots.flatMap(sl=>attendees(plan,sl,h).map(m=>m.time));
    if(new Set(eaterTimes).size>1)unknown.push('Different eating times: plan fresh portions or safe refrigeration/reheating separately.');
    let minutes=unknown.length?null:Math.max(0,...cookFree);
    // A hands-on session this long is not a plan, it is a data problem: say so instead of printing a number.
    if(minutes!==null&&minutes>300){unknown.push('The estimate came out over 5 hours of cooking; the recipe timings need review before this can be planned.');minutes=null;}
    const target=eaterTimes[0];let startBy=null,cookStart=null;
    if(minutes!==null&&target){const [hours,mins]=target.split(':').map(Number);cookStart=hours*60+mins-minutes;startBy=when(date,cookStart);}
    const startAhead=minutes!==null&&target?ahead.map(a=>{
      const begin=cookStart+a.taskStart,lead=a.minutes[1];
      return {id:a.id,title:a.title,text:a.text,hours:a.minutes.map(m=>Math.round(m/6)/10),startBy:when(date,begin-lead),latest:when(date,begin-a.minutes[0])};
    }):[];
    const upper=tasks.some(t=>t.upperBound);
    return {tasks,unknown,minutes,startBy,ahead:startAhead,notes,upperBound:upper,
      basis:'Hands-on time only: soaking, sprouting and marinating happen on their own beforehand (see "Start ahead"). Assumes '+h.cooks+(h.cooks===1?' cook':' cooks')+' and pots of about '+POT_SERVINGS.cooker3+' servings (3 L cooker), '+POT_SERVINGS.cooker5+' (5 L cooker) or '+POT_SERVINGS.burner+' (pan on a burner); items made one at a time repeat the recipe time per batch'+(upper?', so this is an upper bound':'')+'. Recipe timings are estimates, not measured in a kitchen.'};
  }
  function validateProfile(h){
    if(!h||!Array.isArray(h.members)||h.members.length!==5)return 'Household needs five members.';
    if(new Set(h.members.map(m=>m.id)).size!==5||h.members.some(m=>!['v1','v2','e1','n1','n2'].includes(m.id)||typeof m.name!=='string'||m.name.length>60||!['veg','egg','nonveg'].includes(m.diet)))return 'Invalid household member.';
    for(const k of ['cooks','burners','induction','airfryer','sandwich','cooker3','cooker5'])if(!Number.isInteger(h[k])||h[k]<(['cooks','burners'].includes(k)?1:0)||h[k]>8)return 'Invalid kitchen capacity.';
    if(typeof h.fridge!=='boolean'||typeof h.mixer!=='boolean'||!['shared','mixed'].includes(h.approach)||!Number.isFinite(h.maxMinutes)||h.maxMinutes<10||h.maxMinutes>240)return 'Invalid household preference.';
    return null;
  }
  const api={defaults,clone,times,compatible,attendees,recipients,servings,totals,personNutrition,equipmentIssues,workload,validateProfile};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.KitchenHousehold=api;
})(typeof globalThis!=='undefined'?globalThis:this);
