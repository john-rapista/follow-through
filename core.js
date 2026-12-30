'use strict';
/* Data is a flat map: key -> [value, time changed]. The newest change to each key wins,
   so two devices can be merged safely. A null value means deleted. */
const KEY='followthrough.data', CFG='followthrough.sync';
const load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
let kv=load(KEY)||{};
let onChange=()=>{};
let saveFailed=false;
function persist(){try{localStorage.setItem(KEY,JSON.stringify(kv));saveFailed=false}catch(e){saveFailed=true}}
const get=k=>kv[k]?kv[k][0]:undefined;
function put(k,v){kv[k]=[v,Math.max(Date.now(),(kv[k]?kv[k][1]:0)+1)];persist();onChange()}
const all=p=>Object.keys(kv).filter(k=>k.startsWith(p)&&kv[k][0]!==null).map(k=>({id:k.slice(p.length),...kv[k][0]}));
const okKey=k=>/^(log|week|ms|habit|phase|pillar|book|meta)\/[\w\-\/]+$/.test(k);
function merge(a,b){const o={...a};for(const k in b){const v=b[k];if(!okKey(k)||!Array.isArray(v)||typeof v[1]!=='number')continue;if(!o[k]||v[1]>o[k][1])o[k]=v}return o}

/* Dates, always local */
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const D=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const add=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((D(b)-D(a))/864e5);
const today=()=>iso(new Date());
const monday=s=>add(s,-((D(s).getDay()+6)%7));
const fmt=(s,o)=>D(s).toLocaleDateString('en-NZ',o);

const phases=()=>all('phase/').sort((a,b)=>a.from<b.from?-1:1);
const startDate=()=>(phases()[0]||{from:'2027-01-01'}).from;
const endDate=()=>{const p=phases();return p.length?p[p.length-1].to:'2027-12-31'};
const phaseOf=s=>{const p=phases();return p.find(x=>s>=x.from&&s<=x.to)||(s<startDate()?p[0]:p[p.length-1])};
const habits=()=>all('habit/').sort((a,b)=>(a.order||0)-(b.order||0));
const logged=(s,h)=>get('log/'+s+'/'+h)||0;
const count=(h,a,b)=>{let n=0;for(let d=a;d<=b;d=add(d,1))if(logged(d,h))n++;return n};

/* The window a promise is counted over, and how many times it is due in it */
function span(h,s){
  let a,b;
  if(h.period==='month'){a=s.slice(0,8)+'01';const d=D(a);b=iso(new Date(d.getFullYear(),d.getMonth()+1,0))}
  else if(h.period==='fortnight'){const p=get('meta/payday');if(!p)return null;a=add(p,Math.floor(diff(p,s)/14)*14);b=add(a,13)}
  else{a=monday(s);b=add(a,6)}
  const full=diff(a,b)+1, S=startDate(), E=endDate();
  if(h.period!=='fortnight'){if(a<S)a=S;if(b>E)b=E}
  const days=diff(a,b)+1;
  if(days<1)return null;
  const ph=phaseOf(a<S?S:a);
  let t=ph&&h.targets?(h.targets[ph.id]||0):0;
  if(t&&days<full)t=Math.max(1,Math.round(t*days/full));
  if(t>1&&h.period==='week'){const w=get('week/'+add(monday(s),-7));if(w&&w.light)t=Math.ceil(t/2)}
  return{a,b,target:t};
}
/* Three promises for the day: whichever are most behind. Ticks made on the day itself are
   ignored for the ranking, so the list does not move while you use it. */
function dayPlan(s){
  const due=[],met=[];
  for(const h of habits()){
    const w=span(h,s);if(!w||!w.target)continue;
    const other=count(h.id,w.a,w.b)-(logged(s,h.id)?1:0), left=w.target-other;
    const item={h,w,done:other+(logged(s,h.id)?1:0)};
    if(left<=0){met.push(item);continue}
    item.u=h.period==='fortnight'?2:left/(diff(s,w.b)+1);
    due.push(item);
  }
  due.sort((x,y)=>y.u-x.u);
  return{top:due.slice(0,3),more:due.slice(3),met};
}
function weekScore(ws){
  let kept=0,due=0;const rows=[];
  for(const h of habits()){
    if(h.period!=='week')continue;
    const w=span(h,ws<startDate()?startDate():ws);
    if(!w||!w.target||monday(w.a)!==ws)continue;
    const n=count(h.id,w.a,w.b);rows.push({h,n,t:w.target});
    kept+=Math.min(n,w.target);due+=w.target;
  }
  return{kept,due,rows};
}
/* A comeback is any day you kept a promise straight after at least one empty day */
function yearStats(){
  const by={};
  for(const k in kv)if(k.startsWith('log/')&&kv[k][0]){const d=k.slice(4,14);by[d]=(by[d]||0)+1}
  const S=startDate(),comebacks=new Set();let last=null,total=0,days=0;
  for(const d of Object.keys(by).filter(d=>d>=S&&d<=endDate()).sort()){
    days++;total+=by[d];
    if(last&&diff(last,d)>1)comebacks.add(d);
    last=d;
  }
  return{by,comebacks,total,days,last};
}
function widgetData(){
  const t=today(),p=dayPlan(t),w=weekScore(monday(t)),y=yearStats();
  return{date:t,week:monday(t),done:p.top.filter(x=>logged(t,x.h.id)).length,of:p.top.length,kept:w.kept,due:w.due,days:y.days,comebacks:y.comebacks.size};
}

/* Ticks promises from what is already recorded in Loaded and Money. A tick you remove by hand stays removed. */
const readLS=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
function recorded(){
  const r={loaded:new Set(),money:new Set(),savings:new Set()};
  const w=(readLS('loaded.data')||{}).workouts||{};
  for(const id in w)if(w[id]&&w[id].start&&w[id].ex&&w[id].ex.length)r.loaded.add(iso(new Date(w[id].start)));
  for(const l of (readLS('mlt-state')||{}).log||[]){if(!l||!l.date)continue;if(l.kind==='spend')r.money.add(l.date);if(l.kind==='save'&&+l.amt>0)r.savings.add(l.date)}
  return r;
}
let rec={loaded:new Set(),money:new Set(),savings:new Set()};
function pullLinks(){
  rec=recorded();let n=0;const S=startDate(),t=today();
  for(const h of habits())if(h.link&&rec[h.link])for(const d of rec[h.link]){const k='log/'+d+'/'+h.id;if(d>=S&&d<=t&&!kv[k]){kv[k]=[2,Date.now()];n++}}
  if(n){persist();onChange()}
  const g=habits().find(h=>h.link==='loaded'),s=g&&t>=S?span(g,t):null;
  try{s&&s.target?localStorage.setItem('followthrough.goal',s.target):localStorage.removeItem('followthrough.goal')}catch(e){}
  return n;
}

/* Private sync: one encrypted file, plus counts only for the widget */
const b64=u=>{let s='';u=new Uint8Array(u);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0));
async function keyFrom(pass,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:310000},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(o,pass){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const c=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyFrom(pass,salt),new TextEncoder().encode(JSON.stringify(o)));
  return JSON.stringify({v:1,salt:b64(salt),iv:b64(iv),data:b64(c)})}
async function unseal(t,pass){const j=JSON.parse(t);
  try{return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(j.iv)},await keyFrom(pass,unb64(j.salt)),unb64(j.data))))}
  catch(e){throw Error('That passphrase does not open the saved copy. Use the one you set on your first device.')}}

let cfg=load(CFG);
const sync={state:cfg?'Not synced yet':'Off',busy:false,timer:null};
async function gh(c,path,opt={}){
  const r=await fetch('https://api.github.com/repos/'+c.repo+path,{...opt,cache:'no-store',headers:{Authorization:'Bearer '+c.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
  if(r.status===401)throw Error('GitHub did not accept the token. It may have expired.');
  if(r.status===403)throw Error('The token cannot write to this repository. Give it Contents: read and write.');
  return r;
}
async function readFile(c,n){const r=await gh(c,'/contents/'+n);if(r.status===404)return{};if(!r.ok)throw Error('GitHub returned error '+r.status+'.');
  const j=await r.json();return{sha:j.sha,text:new TextDecoder().decode(unb64(j.content))}}
const writeFile=(c,n,text,sha)=>gh(c,'/contents/'+n,{method:'PUT',body:JSON.stringify({message:'Update',content:b64(new TextEncoder().encode(text)),...(sha?{sha}:{})})});
const same=(a,b)=>{const x=Object.keys(a),y=Object.keys(b);return x.length===y.length&&x.every(k=>b[k]&&b[k][1]===a[k][1])};
async function syncWith(c){
  const r=await gh(c,'');
  if(r.status===404)throw Error('Repository not found. Check the name, and that the token includes it.');
  if(!r.ok)throw Error('GitHub returned error '+r.status+'.');
  if((await r.json()).private!==true)throw Error('That repository is public. Choose a private one.');
  for(let i=0;i<4;i++){
    const f=await readFile(c,'data.enc.json');
    const remote=f.text?await unseal(f.text,c.pass):{};
    kv=merge(kv,remote);persist();
    if(!same(kv,remote)){
      const w=await writeFile(c,'data.enc.json',await seal(kv,c.pass),f.sha);
      if(w.status===409||w.status===422)continue;
      if(!w.ok)throw Error('Could not save to GitHub (error '+w.status+').');
    }
    const wd=JSON.stringify(widgetData()),g=await readFile(c,'widget.json');
    if(g.text!==wd)await writeFile(c,'widget.json',wd,g.sha);
    return;
  }
  throw Error('Another device was saving at the same time. Try again.');
}
