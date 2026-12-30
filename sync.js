'use strict';
/* Private sync for Habits, Loaded and Money. One encrypted file for each in your own private GitHub repository.
   Everything is compared record by record: a workout, a food item, an expense, a loan. New records from both phones are kept.
   If the same record was changed on two phones, the newest change wins. */
window.Sync=(()=>{
  const CFG='followthrough.sync',FILE={plan:'data.enc.json',loaded:'loaded.enc.json',money:'money.enc.json'},RAW={plan:'followthrough.data',loaded:'loaded.data',money:'mlt-state'};
  const me=document.documentElement.dataset.app;
  const rd=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},wr=(k,v)=>{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))};
  const SH=a=>'followthrough.s.'+a,MT='followthrough.s.meta',meta=()=>rd(MT)||{},setMeta=(a,m)=>{const x=meta();x[a]=m;wr(MT,x)};
  const hash=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return((b>>>0).toString(36)+(a>>>0).toString(36))};
  const hv=v=>hash(JSON.stringify(v)),sig=m=>hash(Object.keys(m).sort().map(k=>k+m[k][1]).join());

  /* ---- each app's data as a flat list of records, and back again ---- */
  const LC=['workouts','routines','exercises','meas','prefs','foods'],MA=['log','debts','cats','goals','accounts','rules'],MSKIP=new Set([...MA,'learn','bankSeen','rates','fxDate','lastBackup','snooze','theme']);
  const cut=k=>{const i=k.indexOf('/');return[k.slice(0,i),k.slice(i+1)]};
  const SHAPE={
    loaded:{
      flat(o){const r={};for(const c of LC)for(const id in o[c]||{})if(!(c==='prefs'&&id==='live'))r[c+'/'+id]=o[c][id];
        for(const d in o.food||{})((o.food[d]||{}).items||[]).forEach((x,i)=>{r['food/'+d+'/'+(x.id||'n'+i)]=x});return r},
      build(m,o){const n={...o,food:{}};for(const c of LC)n[c]={};if(o.prefs&&o.prefs.live)n.prefs.live=o.prefs.live;
        for(const k in m){if(m[k][0]===null)continue;const[c,id]=cut(k);if(c==='food'){const[d]=cut(id);(n.food[d]=n.food[d]||{id:d,items:[]}).items.push(m[k][0])}else if(LC.includes(c))n[c][id]=m[k][0]}
        for(const d in n.food)n.food[d].items.sort((a,b)=>(a.at||0)-(b.at||0));return n}},
    money:{
      flat(o){const r={};for(const c of MA){const l=(o[c]||[]).filter(x=>x&&x.id);l.forEach(x=>{r[c+'/'+x.id]=x});if(c!=='log')r['order/'+c]=l.map(x=>x.id)}
        for(const k in o.learn||{})r['learn/'+k]=o.learn[k];for(const k of o.bankSeen||[])r['seen/'+k]=1;for(const k in o)if(!MSKIP.has(k)&&o[k]!==undefined)r['set/'+k]=o[k];return r},
      build(m,o){const n={...o,learn:{},bankSeen:[]},by={};MA.forEach(c=>{by[c]={}});
        for(const k in m){const v=m[k][0];if(v===null)continue;const[c,id]=cut(k);if(by[c])by[c][id]=v;else if(c==='learn')n.learn[id]=v;else if(c==='seen')n.bankSeen.push(id);else if(c==='set')n[id]=v}
        for(const c of MA){const old=(o[c]||[]).filter(Boolean),pos={};((m['order/'+c]||[])[0]||old.map(x=>x.id)).forEach((id,i)=>{pos[id]=i});const at=x=>pos[x.id]===undefined?1e9:pos[x.id];
          n[c]=[...Object.values(by[c]),...old.filter(x=>!x.id)];c==='log'?n[c].sort((a,b)=>String(a.date).localeCompare(b.date)||(a.ts||0)-(b.ts||0)):n[c].sort((a,b)=>at(a)-at(b))}return n}}};

  /* ---- what this phone has, with the time each record last changed ---- */
  const hook={},gen=a=>localStorage.getItem('followthrough.s.gen.'+a)||'',mine={};for(const a in RAW)mine[a]=gen(a);
  const bump=a=>{const g=Date.now().toString(36)+Math.random().toString(36).slice(2,6);localStorage.setItem('followthrough.s.gen.'+a,g);mine[a]=g};
  const read=a=>hook[a]?hook[a].get():rd(RAW[a]);
  function stamp(a){
    if(a==='plan'){const kv=read(a)||{};return{m:{...kv},sure:!hook[a]||gen(a)===mine[a]}}
    const o=read(a),old=rd(SH(a)),sh=old||{},now=Date.now();if(!o||typeof o!=='object')return{m:{},sure:false,none:true};
    const f=SHAPE[a].flat(o),m={},live=k=>!/^(set|order|prefs)\//.test(k),had=Object.keys(sh).filter(k=>live(k)&&sh[k][0]).length,has=Object.keys(f).filter(live).length;
    /* if another window saved since this one loaded, or everything is suddenly gone, a missing record does not mean it was deleted */
    const sure=(!hook[a]||gen(a)===mine[a])&&!(had>=5&&!has);let ch=!old;
    for(const k in f){const h=hv(f[k]),p=sh[k];if(p&&p[0]===h)m[k]=[f[k],p[1]];else{const t=!old?1:p?Math.max(now,p[1]+1):now;sh[k]=[h,t];m[k]=[f[k],t];ch=true}}
    for(const k in sh)if(!(k in f)){if(!sh[k][0])m[k]=[null,sh[k][1]];else if(sure){const t=Math.max(now,sh[k][1]+1);sh[k]=[0,t];m[k]=[null,t];ch=true}}
    if(ch&&sure){wr(SH(a),sh);bump(a)}return{m,sure};
  }
  function merge(mineM,remote){const o={...mineM};for(const k in remote){const v=remote[k];if(!Array.isArray(v)||typeof v[1]!=='number')continue;if(!o[k]||v[1]>=o[k][1])o[k]=v}return o}
  function apply(a,m){
    if(a==='plan'){hook[a]?hook[a].set(m):wr(RAW[a],m)}
    else{const n=SHAPE[a].build(m,read(a)||{});hook[a]?hook[a].set(n):wr(RAW[a],n);const sh={};for(const k in m)sh[k]=[m[k][0]===null?0:hv(m[k][0]),m[k][1]];wr(SH(a),sh)}
    bump(a);
  }
  const differs=(x,y)=>{const a=Object.keys(x),b=Object.keys(y);return a.length!==b.length||a.some(k=>!y[k]||y[k][1]!==x[k][1]||(y[k][0]===null)!==(x[k][0]===null)||(x[k][0]!==y[k][0]&&JSON.stringify(x[k][0])!==JSON.stringify(y[k][0])))};

  /* ---- encryption: nothing readable leaves the phone ---- */
  const b64=u=>{let s='';u=new Uint8Array(u);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},unb64=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0));
  const keys={};let salt0=null;
  async function keyFrom(pass,salt){const id=pass+b64(salt);if(keys[id])return keys[id];const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
    return keys[id]=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:310000},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
  const pipe=async(u,s)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
  async function seal(o,pass){let u=new TextEncoder().encode(JSON.stringify(o)),z=0;if(window.CompressionStream){u=await pipe(u,new CompressionStream('gzip'));z=1}
    salt0=salt0||crypto.getRandomValues(new Uint8Array(16));const iv=crypto.getRandomValues(new Uint8Array(12)),c=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyFrom(pass,salt0),u);
    return JSON.stringify({v:z?2:1,salt:b64(salt0),iv:b64(iv),data:b64(c)})}
  async function unseal(t,pass){const j=JSON.parse(t);let u;
    try{u=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(j.iv)},await keyFrom(pass,unb64(j.salt)),unb64(j.data)))}catch(e){throw Error('That passphrase does not open the saved copy. Use the one you set on your first device.')}
    if(j.v===2){if(!window.DecompressionStream)throw Error('This browser is too old to open the saved copy. Update it first.');u=await pipe(u,new DecompressionStream('gzip'))}
    return JSON.parse(new TextDecoder().decode(u))}

  /* ---- GitHub ---- */
  async function gh(c,path,opt={}){
    const r=await fetch('https://api.github.com/repos/'+c.repo+path,{...opt,cache:'no-store',headers:{Authorization:'Bearer '+c.token,Accept:opt.raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
    if(r.status===401)throw Error('GitHub did not accept the token. It may have expired.');
    if(r.status===403||r.status===429)throw Error(r.headers.get('x-ratelimit-remaining')==='0'||r.status===429?'GitHub asked us to slow down. It will try again later.':'The token cannot write to this repository. Give it Contents: read and write.');return r}
  async function list(c){const r=await gh(c,'/contents/');if(r.status===404)return{};if(!r.ok)throw Error('GitHub returned error '+r.status+'.');const o={};for(const f of await r.json())o[f.name]=f.sha;return o}
  const getFile=async(c,n)=>{const r=await gh(c,'/contents/'+n,{raw:1});if(!r.ok)throw Error('GitHub returned error '+r.status+'.');return r.text()};
  const putFile=(c,n,text,sha)=>gh(c,'/contents/'+n,{method:'PUT',body:JSON.stringify({message:'Update',content:b64(new TextEncoder().encode(text)),...(sha?{sha}:{})})});
  const wait=ms=>new Promise(r=>setTimeout(r,ms));

  let checked='',later=false;
  async function one(a,c,shas){
    for(let i=0;i<5;i++){
      if(meta()[a]&&meta()[a].off)return false;
      let L=stamp(a);const rs=shas[FILE[a]],last=meta()[a]||{};let remote=null;
      if(!rs&&(L.none||!Object.keys(L.m).length))return false;
      if(rs&&(rs!==last.sha||!L.sure)){remote=await unseal(await getFile(c,FILE[a]),c.pass);L=stamp(a)}
      let m=L.m,changed=false;
      if(remote){m=merge(L.m,remote);if(differs(m,L.m)||!L.sure){if(hook[a]&&hook[a].busy&&hook[a].busy()){later=true;return false}apply(a,m);changed=true}}
      else if(!rs&&!L.sure&&!L.none)return false;
      const need=!rs||(remote?differs(m,remote):sig(m)!==last.h);
      if(!need){setMeta(a,{sha:rs,h:sig(m)});return changed}
      const w=await putFile(c,FILE[a],await seal(m,c.pass),rs);
      if(w.status===409||w.status===422){await wait(1200);Object.assign(shas,await list(c));touched=touched||changed;continue}
      if(!w.ok)throw Error('Could not save to GitHub (error '+w.status+').');
      setMeta(a,{sha:(await w.json()).content.sha,h:sig(m)});return changed}
    throw Error('Another device was saving at the same time. Try again.')}
  let touched=false;
  async function run(c){
    if(checked!==c.repo+c.token){const r=await gh(c,'');if(r.status===404)throw Error('Repository not found. Check the name, and that the token includes it.');if(!r.ok)throw Error('GitHub returned error '+r.status+'.');
      if((await r.json()).private!==true)throw Error('That repository is public. Choose a private one.');checked=c.repo+c.token}
    const shas=await list(c);later=touched=false;for(const a in FILE)if(await one(a,c,shas))touched=true;
    if(F.widget){const t=F.widget(),m=meta();if(m.widget!==t||!shas['widget.json']){const w=await putFile(c,'widget.json',t,shas['widget.json']);if(w.ok){const x=meta();x.widget=t;wr(MT,x)}}}
    if(touched&&F.changed)F.changed();if(later)touch(6000)}

  const time=()=>new Date().toLocaleTimeString('en-NZ',{hour:'numeric',minute:'2-digit'}),tell=s=>{F.state=s;document.querySelectorAll('[data-syncstate]').forEach(e=>{e.textContent=s})};
  let busy=false,again=false,timer=0;
  async function auto(){
    clearTimeout(timer);timer=0;const c=rd(CFG);if(!c){for(const a of['loaded','money'])if(rd(SH(a)))try{stamp(a)}catch(e){}return}
    if(busy){again=true;return}busy=true;try{for(const a of['loaded','money'])stamp(a);tell('Syncing');await run(c);tell('Synced '+time())}catch(e){tell(e instanceof TypeError?'Waiting for a connection':e.name==='QuotaExceededError'?'This phone is out of storage':e.message)}
    busy=false;if(again){again=false;touch()}}
  const touch=(ms=5000)=>{if(!rd(CFG))return;clearTimeout(timer);timer=setTimeout(auto,ms)};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden||timer)auto()});addEventListener('online',auto);
  /* a page brought back from memory may be older than what is saved */
  addEventListener('pageshow',e=>{if(!e.persisted)return;for(const a in hook)if(hook[a].reread&&gen(a)!==mine[a]){hook[a].reread();mine[a]=gen(a)}auto()});
  document.addEventListener('click',async e=>{if(!e.target.closest('[data-syncnow]'))return;if(!rd(CFG))return Family.visit('./#sync');await auto();if(F.say)F.say(F.state)});
  const F={state:rd(CFG)?'Not synced yet':'Off',run,auto,touch,cfg:()=>rd(CFG),
    attach(a,h){hook[a]=h;mine[a]=gen(a);auto()},
    set(c){wr(CFG,c);tell('Synced '+time())},
    async turnOn(c){const old=rd(CFG);if(!old||old.repo!==c.repo||old.pass!==c.pass)wr(MT,null);else{const m=meta();for(const a in FILE)if(m[a]&&m[a].off)delete m[a];wr(MT,m)}checked='';while(busy)await wait(200);busy=true;try{await run(c)}finally{busy=false}wr(CFG,c);tell('Synced '+time())},
    off(){clearTimeout(timer);timer=0;wr(CFG,null);wr(MT,null);tell('Off')},
    /* after Forgot PIN, Money stays off this phone until the passphrase is entered again */
    hold(a){localStorage.removeItem(SH(a));setMeta(a,{off:1})}};
  return F;
})();
