/* Reminders for all three apps. This phone works out the days and times; the reminder service only gets
   those, the kind of reminder and the phone's notification address. Nothing you log ever leaves for this. */
window.Remind=(()=>{
  const API='https://aqehomllrjjjnxfyxrtf.supabase.co/functions/v1/ft-remind',K='followthrough.remind',DUE='followthrough.due',WORDS='followthrough.bills';
  const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),p2=n=>String(n).padStart(2,'0');
  const key=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),day=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)},plus=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return key(d)};
  const DN=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],ALL='1111111',GYM={1:'0010000',2:'0100100',3:'1010100',4:'1101100',5:'1111100',6:'1111110',7:ALL};
  /* id, unused, name, what it is, on to begin with, time, days. No days means the dates come from somewhere else. */
  const KINDS=[
    ['tick','','Tick off your day','A nudge to open Habits before bed',1,'20:30',ALL],
    ['gym','','Gym days','Follows your plan until you choose your own days',1,'17:30',''],
    ['water','','Water','A few small nudges through the day',1,'09:30',ALL],
    ['due','','Payments due','Loans and bills you pay yourself in Money. Automatic ones are left out.',1,'18:00'],
    ['payday','','Payday','Move your savings before you spend',1,'09:00'],
    ['checkin','','Sunday check in','Look back at your week',1,'18:00','0000001'],
    ['body','','How you feel','Once a week: sleep, energy and strength',1,'10:00','0000001'],
    ['month','','New month','Look at your plan and pick the next steps',1,'09:00'],
    ['read','','Reading','Two pages counts',0,'21:30',ALL],
    ['english','','English','Ten minutes, out loud or in writing',0,'12:30','0101000'],
    ['study','','Study','One hour, or fifteen minutes on a bad week',0,'10:00','0000010'],
    ['people','','Someone who matters','Call, message or meet up',0,'15:00','0000001'],
    ['sleep','','Wind down','Put the phone away for the night',0,'22:15',ALL],
    ['backup','','Back up','On the first of the month. Not needed if Private sync is on.',0,'10:00']];
  const GROUPS=[['Every day',['tick','gym','water','read','sleep']],['Money',['due','payday']],['Every week',['checkin','body','english','study','people']],['Every month',['month','backup']]];
  const by=id=>KINDS.find(k=>k[0]===id);
  const st=()=>Object.assign({on:{},t:{},d:{},n:3,last:'17:30',due:'both'},read(K)),save=s=>{write(K,s);soon()};
  const isOn=(s,k)=>s.on[k[0]]===undefined?!!k[4]:!!s.on[k[0]],time=(s,k)=>s.t[k[0]]||k[5];
  const mins=t=>+t.slice(0,2)*60+ +t.slice(3),clock=m=>p2(Math.floor(m/60))+':'+p2(m%60),say=t=>{const h=+t.slice(0,2);return(h%12||12)+(t.slice(3)==='00'?'':':'+t.slice(3))+(h<12?' am':' pm')};
  /* the plan's stages and payday come from Habits, which shares this phone's storage */
  const kv=()=>{const d=read('followthrough.data')||{};return{get:k=>d[k]&&d[k][0],all:p=>Object.keys(d).filter(k=>k.startsWith(p)&&d[k][0]).map(k=>({id:k.slice(p.length),...d[k][0]}))}};
  const stagesAll=()=>kv().all('phase/').sort((a,b)=>a.from<b.from?-1:1);
  const stages=()=>{const h=kv(),g=h.get('habit/gym');return h.all('phase/').sort((a,b)=>a.from<b.from?-1:1).map(p=>({from:p.from,to:p.to,n:Math.min(7,(g&&g.targets&&g.targets[p.id])||0)}))};
  const water=s=>{const a=mins(time(s,by('water'))),z=Math.max(a,mins(s.last)),n=s.n;return[...new Set(Array.from({length:n},(_,i)=>clock(Math.round((n>1?a+(z-a)*i/(n-1):a)/15)*15)))]};
  const words=()=>read(WORDS)||{b:{},pay:{}};
  const paydays=()=>{const m=Object.keys(words().pay).filter(d=>d>=key(new Date())).sort(),h=habitPaydays();return m.length?[...m,...h.filter(d=>d>plus(m[m.length-1],7))]:h};
  const habitPaydays=()=>{const p=kv().get('meta/payday');if(!p)return[];const t=key(new Date()),end=plus(t,120);let x=p;while(x<t)x=plus(x,14);const o=[];for(;x<=end;x=plus(x,14))o.push(x);return o};
  const firsts=()=>{const d=new Date();return[1,2,3,4].map(i=>key(new Date(d.getFullYear(),d.getMonth()+i,1)))};
  function plan(more){const s=st(),o=[],sg=stages(),from=sg.length?sg[0].from:'2027-01-01';
    for(const k of KINDS){if(!isOn(s,k)&&!(more&&more.includes(k[0])))continue;const id=k[0],t=[time(s,k)];
      if(id==='gym'&&!s.d.gym){(sg.some(p=>p.n)?sg:[{from,n:3}]).forEach(p=>{if(p.n)o.push({id,t,d:GYM[p.n],from:p.from,...(p.to?{to:p.to}:{})})});continue}
      if(id==='water'){o.push({id,t:water(s),d:ALL});continue}
      if(id==='due'){const D=read(DUE)||[];if(!D.length)continue;if(s.due!=='day')o.push({id:'due1',t,on:D.map(x=>plus(x,-1))});if(s.due!=='before')o.push({id:'due0',t:['09:00'],on:D});continue}
      if(id==='payday'){const on=paydays();if(on.length)o.push({id,t,on});continue}
      if(id==='month'||id==='backup'){o.push({id,t,on:firsts()});continue}
      const d=s.d[id]||k[6];if(/1/.test(d))o.push({id,t,d,...(id==='tick'||id==='checkin'?{from}:{})})}
    return o}
  const days=d=>d===ALL?'Every day':d==='1111100'?'Monday to Friday':d==='0000011'?'Weekends':DN.filter((_,i)=>d[i]==='1').join(', ')||'No days chosen';
  function sum(s,k){const id=k[0],t=say(time(s,k));
    if(id==='water')return s.n+' times a day, '+t+' to '+say(s.last);
    if(id==='due')return(read(DUE)||[]).length?{both:'The day before and on the day',before:'The day before',day:'On the day'}[s.due]:'Nothing due in Money yet';
    if(id==='payday')return paydays().length?'Every payday at '+t:'Set your payday in Habits first';
    if(id==='month'||id==='backup')return'The 1st of each month at '+t;
    if(id==='gym'&&!s.d.gym){const n=stages().filter(p=>p.n),now=key(new Date()),c=n.find(p=>now<=p.to)||n[n.length-1];return days(GYM[c?c.n:3])+' at '+t}
    return days(s.d[id]||k[6])+' at '+t}

  /* ---- talking to the reminder service ---- */
  /* In the real iPhone app the phone keeps the reminders itself: the next 60, renewed each time the app opens or something changes. No service is involved. */
  const NR=window.webkit?.messageHandlers?.janusRemind;let np='default';const perm=()=>NR?np:Notification.permission;
  if(NR)NR.postMessage({ask:'state'}).then(v=>{np=v;refresh();draw();push()},()=>{});
  const SAY={tick:["Tick off your day", "Two minutes, then you are done.", "./"],gym:["Gym day", "Ten minutes of movement still counts. Already been? Nice.", "loaded.html"],water:["Time for some water", "Have a glass now.", "./"],due1:["A payment is due tomorrow", "Open Money to see which one.", "money.html"],due0:["A payment is due today", "Open Money to see which one.", "money.html"],payday:["It is payday", "Move your savings first.", "money.html"],checkin:["Sunday check in", "Look back at your week.", "./#checkin"],body:["How do you feel?", "Think about your sleep, energy and strength this week.", "./"],month:["A new month", "Look at your plan and pick the next steps.", "./"],read:["Reading time", "Two pages counts.", "./"],english:["Ten minutes of English", "Out loud or in writing.", "./"],study:["Study time", "One hour, or fifteen minutes on a bad week.", "./"],people:["Someone who matters", "Call, message or make a plan to meet.", "./"],sleep:["Time to wind down", "Put the phone away for the night.", "./"],backup:["Back up your apps", "Save a copy from the menu.", "./"]};
  function next(){const o=[],now=Date.now(),t0=key(new Date());for(const p of plan())for(let i=0;i<62;i++){const d=plus(t0,i);if((p.from&&d<p.from)||(p.to&&d>p.to))continue;if(p.on?!p.on.includes(d):p.d[(day(d).getDay()+6)%7]!=='1')continue;
    for(const t of p.t){const x=day(d);x.setHours(+t.slice(0,2),+t.slice(3));if(+x<=now+5e3)continue;const w=tell(p,d,t);if(w)o.push({at:+x,id:p.id,title:w[0],body:w[1],url:SAY[p.id][2]})}}
    /* the phone holds 60 at most, so payments and once-a-week ones get their place before water and the daily ones */
    const T=(a,b)=>a.at-b.at;o.forEach(x=>{if(x.id==='water'&&o.some(y=>y.id!=='water'&&Math.abs(y.at-x.at)<6e5))x.at-=18e5});const big=o.filter(x=>/due|payday|month|checkin/.test(x.id)).sort(T).slice(0,24),rest=o.filter(x=>!big.includes(x)).sort(T).slice(0,60-big.length);return[...big,...rest].sort(T)}
  /* What each reminder says, from what is on this phone. An empty answer means there is nothing left to remind you about. */
  const low=n=>/^[A-Z][a-z]/.test(n)?n[0].toLowerCase()+n.slice(1):n,list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1],dot=x=>x.replace(/[.\s]*$/,'.');
  function tell(p,d,t){const id=p.id,s=st(),base=SAY[id],h=kv(),t0=key(new Date()),mon=x=>plus(x,-((day(x).getDay()+6)%7)),dn=x=>day(x).toLocaleDateString('en-NZ',{weekday:'long'});
    const did=(x,i)=>!!h.get('log/'+x+'/'+i),ph=stagesAll().find(x=>d>=x.from&&d<=x.to),goal=q=>ph&&q.targets&&+q.targets[ph.id]||0,week=i=>{let n=0;for(let x=mon(d);x<=plus(mon(d),6);x=plus(x,1))if(did(x,i))n++;return n};
    const H=h.all('habit/').filter(q=>q.period==='week'&&goal(q)).sort((a,b)=>(a.order||0)-(b.order||0)),due=q=>!did(d,q.id)&&week(q.id)<goal(q);
    if(id==='due1'||id==='due0'){const on=id==='due1'?plus(d,1):d,py=id==='due0'&&isOn(s,by('payday'))&&!s.hide&&words().pay[on]||[],all=words().b[on],w=all&&all.filter(x=>!py.some(q=>q[0]===x[0])),when=id==='due1'?'tomorrow':'today';if(all&&all.length&&!w.length)return null;if(!w||!w.length||s.hide)return base;
      return w.length===1?[w[0][0]+' is due '+when,w[0][1]+(id==='due1'?', due '+dn(on)+'.':'. Tick it off in Money once it is paid.')]:[w.length+' payments due '+when,dot(list(w.map(x=>x[0]+' '+x[1])))]}
    if(id==='payday'){const w=words().pay[d]||[],pay=w.filter(x=>!x[2]),hold=w.filter(x=>x[2]),q=h.all('habit/').find(x=>x.link==='savings'),sv=q&&q.name.replace(/\s+on payday$/i,'');if(s.hide||!w.length&&!sv)return base;
      return['It is payday',[pay.length?'Pay '+list(pay.map(x=>x[0]+' '+x[1])):'',hold.length?'Set aside '+list(hold.map(x=>x[1]+' for '+x[0])):'',sv||''].filter(Boolean).map(dot).join(' ')]}
    if(id==='tick'){if(!H.length)return base;const l=H.filter(due);if(!l.length)return null;const few=l.slice(0,3).map(q=>low(q.name));return['How did today go?','Tick what you did. Still open this week: '+dot(few.join('; '))]}
    if(id==='water'){const a=p.t,i=a.indexOf(t)+1;return['Time for some water',i===a.length?'Last one for today.':'Glass '+i+' of '+a.length+'.']}
    if(id==='checkin'){if(mon(d)!==mon(t0))return base;let k=0,n=0;H.forEach(q=>{k+=Math.min(week(q.id),goal(q));n+=goal(q)});return n?['Sunday check in','You did '+k+' of '+n+' this week. Take two minutes to look back.']:base}
    if(id==='month'){const x=stagesAll().find(q=>q.from===d),m=day(d).toLocaleDateString('en-NZ',{month:'long'});return x?[x.name+' starts today',x.focus?dot(x.focus):base[1]]:[m+' starts today',base[1]]}
    if(id==='gym'){const q=h.all('habit/').find(x=>x.link==='loaded')||h.all('habit/').find(x=>x.id==='gym'),W=Object.values((read('loaded.data')||{}).workouts||{}).filter(w=>w&&w.start&&w.ex&&w.ex.length).sort((a,b)=>b.start-a.start),l=W[0];
      if(l&&key(new Date(l.start))===d||q&&did(d,q.id))return null;const g=q?goal(q):0,n=q?week(q.id):0;if(!s.d.gym&&g&&n>=g)return null;
      const last=l?'Last time: '+(l.name||'Workout')+', '+(plus(key(new Date(l.start)),6)>=t0?dn(key(new Date(l.start))):day(key(new Date(l.start))).toLocaleDateString('en-NZ',{day:'numeric',month:'long'})):'';
      const b=[g?(n?n+' of '+g+' done this week':g+' to do this week'):'',last].filter(Boolean).map(dot).join(' ');return['Gym day',b||base[1],g?n+' of '+g:'',last.replace(/,[^,]*$/,'')]}
    if(/read|english|study|people/.test(id)){const q=H.find(x=>x.id===id);if(!q)return base;if(!due(q))return null;const n=week(id),g=goal(q);return[q.name,(n?n+' of '+g+' done this week.':g===1?'Once this week.':g+' times this week.')+(q.small?' Short on time? '+dot(q.small[0].toUpperCase()+q.small.slice(1)):''),n+' of '+g]}
    return base}
  /* for the Next up widget: the gym, payday, payments and any habits you have a reminder for, over the next ten days */
  function upcoming(){const s=st(),o=[],now=Date.now(),t0=key(new Date()),end=plus(t0,10),W=words(),on=(d,h,m)=>{const x=day(d);x.setHours(h,m||0);return+x};
    for(const p of plan(['gym','payday']))if(/^(gym|payday|read|english|study|people)$/.test(p.id))for(let d=t0;d<=end;d=plus(d,1)){if((p.from&&d<p.from)||(p.to&&d>p.to)||(p.on?!p.on.includes(d):p.d[(day(d).getDay()+6)%7]!=='1'))continue;
      const t=p.t[0],at=on(d,+t.slice(0,2),+t.slice(3)),w=at>now&&tell(p,d,t);if(w)o.push({at,name:p.id==='gym'?'Gym':p.id==='payday'?'Payday':w[0],note:p.id==='payday'?'':w[2]||'',sub:w[3]||'',day:false,money:false,url:SAY[p.id][2]})}
    for(const d of read(DUE)||[]){if(d<t0||d>end)continue;const at=on(d,23),py=W.pay[d]||[],l=(W.b[d]||[]).filter(x=>!py.some(q=>q[0]===x[0]));if(s.hide||!W.b[d])o.push({at,name:'Payment due',note:'',sub:'',day:true,money:true,url:'money.html'});else l.forEach(x=>o.push({at,name:x[0]+' due',note:x[1],sub:'',day:true,money:true,url:'money.html'}))}
    return o.sort((a,b)=>a.at-b.at).slice(0,30)}
  const can=()=>!!NR||'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window,un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const call=async b=>{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});if(!r.ok)throw 0;return r.json()};
  const live=()=>!!st().sub&&can()&&perm()==='granted';
  let tm,busy=false,msg='';const soon=()=>{clearTimeout(tm);tm=setTimeout(push,1200)};
  async function push(force){if(!live())return;if(NR){try{return await NR.postMessage({list:next()})===true}catch(e){return false}}const p=plan(),tz=Intl.DateTimeFormat().resolvedOptions().timeZone,sig=JSON.stringify([p,tz]),s=st();if(force!==true&&s.sent===sig&&Date.now()-(s.at||0)<5*864e5)return;
    try{const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();if(!sub){const{key}=await call({hello:1});sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:un64(key)})}
      const r=await call({save:{sub:sub.toJSON(),tz,plan:p}});if(!r.ok)throw 0;const n=st();n.sent=sig;n.at=Date.now();write(K,n);return true}catch(e){return false}}
  async function turnOn(){busy=true;msg='';draw();
    try{if((NR?np=await NR.postMessage({ask:'on'}):await Notification.requestPermission())!=='granted'){msg='Notifications are not allowed yet.';return}
      const s=st();s.sub=1;write(K,s);
      if(!await push(true)){const n=st();delete n.sub;write(K,n);msg='Could not reach the reminder service. Check your connection and try again.'}
    }catch(e){msg='This did not work. Try again.'}finally{busy=false;draw()}}
  async function turnOff(){busy=true;draw();try{if(NR){await NR.postMessage({list:[]});const s=st();delete s.sub;write(K,s);msg='';busy=false;return draw()}const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();if(sub){await call({stop:sub.endpoint});await sub.unsubscribe()}const s=st();delete s.sub;delete s.sent;write(K,s);msg=''}catch(e){msg='Could not turn them off. Check your connection and try again.'}busy=false;draw()}
  async function test(){busy=true;msg='';draw();try{if(NR){await NR.postMessage({test:1});msg='Lock your phone now. The test arrives in about ten seconds.';busy=false;return draw()}await push(true);const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription(),r=await call({test:sub.endpoint});msg=r.ok?'Lock your phone now. The test arrives in about ten seconds.':'It did not go through. Turn reminders off and on again.'}catch(e){msg='Could not reach the reminder service. Check your connection and try again.'}busy=false;draw()}

  /* ---- the screen ---- */
  let R,at='';const back='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',head=n=>`<div class="shead"><button type="button" data-r="back" aria-label="Back">${back}</button><h2>${esc(n)}</h2></div>`;
  function top(){const ios=/iPhone|iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    if(!can())return`<p>${ios&&!navigator.standalone?'On an iPhone, reminders only work from the app on your Home Screen. Open Janus from there and come back here.':'This browser cannot show reminders. Open the app on your phone.'}</p>`;
    if(perm()==='denied')return'<p>Notifications are blocked for this app. Allow them in your phone’s settings, under Notifications, then come back here.</p>';
    if(live())return`<p>On for this device. Tap a reminder to change it.</p><div class="two2"><button type="button" class="go2 q" data-r="test" ${busy?'disabled':''}>Send a test</button><button type="button" class="go2 q" data-r="off" ${busy?'disabled':''}>Turn off all</button></div>${ios?'<p>No pop-up or sound? In iPhone Settings, open Notifications, then this app. Turn on Lock Screen, Banners and Sounds, and set Banner Style to Persistent so it stays until you swipe it away.</p>':''}`;
    return`<p>Choose what you want below, then turn them on.</p><button type="button" class="go2" data-r="on" ${busy?'disabled':''}>${busy?'Turning on':'Turn on reminders'}</button>`}
  const step=(l,id,t)=>`<div class="tm"><span>${l}</span><button type="button" data-r="-${id}" aria-label="${l} earlier">−</button><b>${say(t)}</b><button type="button" data-r="+${id}" aria-label="${l} later">+</button></div>`;
  const pills=(a,v,c)=>`<div class="nn">${a.map(([k,n])=>`<button type="button" data-r="${c}${k}" aria-pressed="${String(v)===String(k)}">${n}</button>`).join('')}</div>`;
  function draw(){if(!R||!R.open)return;const s=st(),y=R.scrollTop;
    if(!at){R.innerHTML=head('Reminders')+top()+(msg?`<p role="status"><b>${esc(msg)}</b></p>`:'')+GROUPS.map(([n,ids])=>`<h3 class="mh">${n}</h3><div class="mg">`+ids.map(by).map(k=>`<div class="rr"><button type="button" class="mrow" data-r="open:${k[0]}"><span class="mt"><b>${k[2]}</b><small>${esc(isOn(s,k)?sum(s,k):'Off')}</small></span></button><button type="button" class="sw" role="switch" data-r="sw:${k[0]}" aria-checked="${isOn(s,k)}" aria-label="${k[2]}"></button></div>`).join('')+'</div>').join('')+(NR?'<p class="end">These are set on your iPhone and work without internet. Open Janus at least once a week to keep them going.</p>':'<p class="end">The reminder service only gets the kind of reminder, its days and times, and this device’s notification address. It never gets names, amounts or anything you log.</p>')}
    else{const k=by(at),id=k[0];let h=head(k[2])+`<p>${esc(k[3])}</p><div class="tm"><span>${isOn(s,k)?'On':'Off'}</span><button type="button" class="sw" role="switch" data-r="sw:${id}" aria-checked="${isOn(s,k)}" aria-label="${k[2]}"></button></div>`;
      if(id==='water')h+=`<h3>How many times a day</h3>${pills([2,3,4,5,6].map(n=>[n,n]),s.n,'n')}<h3>When</h3>${step('First','t',time(s,k))}${step('Last','l',s.last)}`;
      else if(id==='due')h+=`<h3>When</h3>${pills([['both','Both'],['before','The day before'],['day','On the day']],s.due,'u')}${s.due!=='day'?step('Day before','t',time(s,k)):''}${s.due!=='before'?'<p>On the day comes at 9 am.</p>':''}`;
      else{if(k[6]!==undefined){const now=key(new Date()),n=stages().filter(p=>p.n),c=n.find(p=>now<=p.to)||n[n.length-1],d=s.d[id]||k[6]||GYM[c?c.n:3];h+=`<h3>Days</h3><div class="wd">${DN.map((x,i)=>`<button type="button" data-r="d${i}" aria-pressed="${d[i]==='1'}" aria-label="${x}">${x[0]}</button>`).join('')}</div>`;if(id==='gym')h+=s.d.gym?'<button type="button" class="go2 q" data-r="follow">Follow my plan instead</button>':'<p>These change by themselves when your plan moves to the next stage.</p>'}
        h+=`<h3>Time</h3>${step('Remind me at','t',time(s,k))}`}
      if(NR&&(id==='due'||id==='payday'))h+=`<h3>Names and amounts</h3>${pills([['0','Show'],['1','Hide']],s.hide?1:0,'h')}<p>What a reminder says stays on your iPhone.</p>`;
      if(NR&&isOn(s,k)){const x=next().find(x=>x.id.replace(/\d$/,'')===id);if(x)h+=`<h3>Next one</h3><div class="nx"><small>${esc(new Date(x.at).toLocaleDateString('en-NZ',{weekday:'long',day:'numeric',month:'long'})+', '+say(clock(new Date(x.at).getHours()*60+new Date(x.at).getMinutes())))}</small><b>${esc(x.title)}</b><span>${esc(x.body)}</span></div>`}
      R.innerHTML=h}
    R.scrollTop=y}
  function away(){const e=R;if(matchMedia('(prefers-reduced-motion:reduce)').matches||!e.animate){e.dataset.ghost=1;e.close();delete e.dataset.ghost;return refresh()}
    e.animate([{transform:'none'},{transform:'translateX(100%)'}],{duration:220,easing:'cubic-bezier(.5,0,.9,.6)'}).onfinish=()=>{e.dataset.ghost=1;e.close();delete e.dataset.ghost;refresh()}}
  const refresh=()=>document.querySelectorAll('[data-remind] small').forEach(x=>x.textContent=state());
  function goBack(){if(at){at='';msg='';return draw()}away()}
  function on(c){const s=st(),id=at;
    if(c==='back')return goBack();if(c==='on')return turnOn();if(c==='off')return turnOff();if(c==='test')return test();
    if(c.startsWith('open:')){at=c.slice(5);R.scrollTop=0;return draw()}
    if(c.startsWith('sw:')){const k=by(c.slice(3));s.on[k[0]]=!isOn(s,k);save(s);return draw()}
    const k=by(id);
    if(c==='follow')delete s.d.gym;
    else if(c[0]==='n')s.n=+c.slice(1);else if(c[0]==='u')s.due=c.slice(1);else if(c[0]==='h')s.hide=+c.slice(1);
    else if(c[0]==='d'){const b=[...R.querySelectorAll('.wd button')].map(x=>x.getAttribute('aria-pressed')==='true'?'1':'0');b[+c[1]]=b[+c[1]]==='1'?'0':'1';if(!b.includes('1'))return;s.d[id]=b.join('')}
    else{const v=c[1]==='l'?s.last:time(s,k),n=Math.max(300,Math.min(1425,mins(v)+(c[0]==='+'?15:-15)));
      if(id==='water'){if(c[1]==='l'){if(n<mins(time(s,k))+60)return;s.last=clock(n)}else{if(n>mins(s.last)-60)return;s.t.water=clock(n)}}else s.t[id]=clock(n)}
    save(s);draw()}
  function open(){if(!R){R=document.createElement('dialog');R.id='rem';document.body.append(R);R.addEventListener('click',e=>{e.stopPropagation();if(e.target===R)return away();const b=e.target.closest('[data-r]');if(b&&!b.disabled)on(b.dataset.r)});R.addEventListener('close',e=>e.stopPropagation());R.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();goBack()})}
    at='';msg='';R.showModal();draw();R.scrollTop=0;if(document.activeElement&&R.contains(document.activeElement))document.activeElement.blur()}
  document.addEventListener('click',e=>{if(e.target.closest('[data-remind]')){e.preventDefault();e.stopPropagation();open()}},true);
  const state=()=>live()?'On for this device':'Not on yet';
  addEventListener('load',()=>setTimeout(push,2500));document.addEventListener('visibilitychange',()=>{if(!document.hidden)soon();else if(NR)push()});addEventListener('pagehide',()=>{if(NR)push()});
  return{open,state,plan,upcoming,due(d,w){const same=JSON.stringify(d)===JSON.stringify(read(DUE)||[]),as=!w||JSON.stringify(w)===JSON.stringify(read(WORDS));if(!same)write(DUE,d);if(!as)write(WORDS,w);if(!same||!as)soon()}};
})();
