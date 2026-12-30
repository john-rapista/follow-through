'use strict';
const $=s=>document.querySelector(s), V=$('#view'), S=$('#sheet');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ICON={books:'<path d="M12 6.5C10 5 7 4.6 4 5v13.5c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5zM12 6.5V20"/>',today:'<rect x="4" y="4" width="16" height="16" rx="5"/><path d="M8.5 12.2l2.4 2.4 4.6-5"/>',week:'<path d="M4 7h16M4 12h11M4 17h7"/>',plan:'<path d="M6 21V4M6 5h11l-2.5 4L17 13H6"/>',year:'<rect x="4" y="4" width="6" height="6" rx="2"/><rect x="14" y="4" width="6" height="6" rx="2"/><rect x="4" y="14" width="6" height="6" rx="2"/><rect x="14" y="14" width="6" height="6" rx="2"/>'};
const svg=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
const GEAR=svg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5"/>');
let tab='today', day=today(), wk=monday(today()), lastToday=today();
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const PER={week:'a week',fortnight:'a fortnight',month:'a month'}, THIS={week:'this week',fortnight:'this fortnight',month:'this month'};
const GENRES=['Thriller or mystery','Literary fiction','Contemporary fiction','Social commentary','Romance','Fantasy','Other'];
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)}
const head=(t,s)=>`<header class="pagehead"><h1>${t}</h1>${s?`<p>${s}</p>`:''}</header>`;


function render(){
  if(habits().length){pullLinks();const g=widgetData(),t=today();Family.glance(t<startDate()?'Starts '+fmt(startDate(),{day:'numeric',month:'short'}):t>endDate()?'Year done':!g.of||g.done>=g.of?'All done today':g.done+' of '+g.of+' today')}
  const y=scrollY;
  if(!habits().length){V.innerHTML=welcome();$('#tabs').innerHTML='';return}
  V.innerHTML={today:vToday,week:vWeek,plan:vPlan,books:vBooks,ideas:vIdeas,year:vYear}[tab]();
  $('#tabs').innerHTML=[['today','Today'],['week','Week'],0,['books','Books'],['year','Year']].map(x=>{if(!x)return '<button class="plus" data-a="add" aria-label="Add"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>';const[k,n]=x;return `<button data-a="tab" data-v="${k}" ${k===tab?'aria-current="page"':''}>${svg(ICON[k])}${n}</button>`}).join('');
  scrollTo(0,y);
}
const welcome=()=>`<h1 style="margin-top:12vh">Do what you said you would</h1>
<p class="soft" style="margin-top:14px">Load your plan file to begin. It stays on this phone unless you turn on private sync.</p>
<button class="btn" data-a="pick">Load my plan</button>
<button class="btn quiet" data-a="syncform">Restore from private sync</button>
<button class="link" data-a="paste" style="margin-top:10px">Paste the plan as text instead</button>`;

function promise(x,s){
  const v=logged(s,x.h.id),link=x.h.link,u=link&&(link==='loaded'?'loaded.html':'money.html'),auto=v&&link&&rec[link]&&rec[link].has(s);
  const id=esc(x.h.id),sm=x.h.small||'',C=2*Math.PI*26,t=x.w.target,f=Math.min(1,x.done/t);
  const ringS=`<circle cx="29" cy="29" r="26" stroke="var(--rule)"/>${f?`<circle cx="29" cy="29" r="26" stroke="var(--acc)" stroke-dasharray="${f>=1?'none':f*C+' '+C}"/>`:''}`;
  return `<article class="p"><button class="tick ${v===2?'full':v===1?'part':''}" data-a="tick" data-id="${id}" aria-pressed="${!!v}" aria-label="${esc(x.h.name)}"><svg class="rg" viewBox="0 0 58 58" aria-hidden="true">${ringS}</svg><span>${TICK}</span></button>
<div><button class="nm" data-a="tick" data-id="${id}" tabindex="-1">${esc(x.h.name)}</button><p class="soft small">${x.done} of ${t} ${THIS[x.h.period]}${v===1?'. Small version done':v===2?(auto?'. Ticked from '+(link==='loaded'?'Loaded':'Money'):'. Done today'):''}</p>
${v===2?'':`<div class="pills">${sm?`<button data-a="small" data-id="${id}" aria-pressed="${v===1}">${esc(sm.charAt(0).toUpperCase()+sm.slice(1))}</button>`:''}${u&&!v?`<a href="${u}">Open ${link==='loaded'?'Loaded':'Money'}</a>`:''}</div>`}</div></article>`;
}
const active=ys=>plural(ys.days,'active day');
const acts=ws=>`<div class="acts"><button data-a="tab" data-v="plan">Plan</button>${ws?`<button data-a="checkin" data-v="${ws}">Check in</button>`:''}<button data-a="pause">Pause</button></div>`;
function vToday(){
  const t=today(),st=startDate();
  if(t>endDate())return head('The year is done','Open Year to see what you kept.');
  if(t<st)return before(t,st);
  
  if(day<st||day>t)day=t;
  const ys=yearStats(),p=dayPlan(day),ph=phaseOf(day),ws=monday(day);
  const days=[];for(let i=0;i<7;i++){const d=add(ws,i),k=ys.by[d];days.push([fmt(d,{weekday:'short'}).slice(0,3),+d.slice(8),(k?(ys.comebacks.has(d)?'c':'k'):'')+(d===day?' on':''),`data-a="day" data-v="${d}" ${d>t||d<st?'disabled':''} aria-label="${fmt(d,{weekday:'long',day:'numeric',month:'long'})}${k?', done':''}"`])}
  let msg='';
  if(day===t){
    if(ys.comebacks.has(t))msg=`<div class="note back"><b>You came back.</b> That is comeback number ${ys.comebacks.size} this year.</div>`;
    else if(!ys.by[t]&&ys.last&&diff(ys.last,t)>1)msg=`<div class="note back"><b>You have missed ${plural(diff(ys.last,t)-1,'day')}.</b> Nothing to catch up on. One small version today counts as a comeback.</div>`;
  }
  const ask=habits().some(h=>h.period==='fortnight')&&!get('meta/payday')?`<div class="note"><b>When is your next payday?</b><p class="soft small">This sets when your fortnightly habits come up.</p><button class="link" data-a="payday">Set payday</button></div>`:'';
  const sun=D(t).getDay()===0&&day===t&&!(get('week/'+ws)||{}).worked?`<div class="note"><b>Sunday check-in</b><p class="soft small">Three questions, about five minutes.</p><button class="link" data-a="checkin" data-v="${ws}">Start check-in</button></div>`:'';
  const kn=p.top.filter(x=>logged(day,x.h.id)).length,of=p.top.length;
  return acts(ws)+Family.line('This week',active(ys))+Family.week(days)+
`${saveFailed?'<p class="err">Your phone is not saving changes. Free up storage, then export a backup from Settings.</p>':''}${msg}${sun}
<div class="sect"><h2>${day===t?'Today':fmt(day,{weekday:'long'})}</h2><span>${of?kn+' of '+of+' done':'All done'}</span></div>${of?p.top.map(x=>promise(x,day)).join(''):'<p class="soft">Everything due is done. Enjoy the rest of the day.</p>'}
${p.more.length?`<details ${openD.more?'open':''} data-d="more"><summary>${p.more.length} more open, no rush</summary>${p.more.map(x=>promise(x,day)).join('')}</details>`:''}
${p.met.length?`<details ${openD.met?'open':''} data-d="met"><summary>Already done (${p.met.length})</summary>${p.met.map(x=>promise(x,day)).join('')}</details>`:''}
${ask}`;
}
const openD={};
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.d;if(k)openD[k]=e.target.open},true);
function before(t,st){
  const ph=phases()[0],n=diff(t,st);
  const hs=habits().filter(h=>h.targets&&h.targets[ph.id]);
  return acts('')+`<div class="dash"><b>${n===1?'Your year starts tomorrow':`Your year starts in ${n} days`}</b><p class="soft">${esc(ph.focus)}</p></div><h2>${esc(ph.name)}</h2><div class="card">${hs.map(h=>`<div class="row"><span>${esc(h.name)}</span><span class="soft small">${h.targets[ph.id]} ${PER[h.period]}</span></div>`).join('')}</div>
${get('meta/payday')?'':'<div class="note"><b>When is your next payday?</b><p class="soft small">This sets when your fortnightly habits come up.</p><button class="link" data-a="payday">Set payday</button></div>'}
<h2>Get ready</h2><div>${all('ms/').filter(m=>m.by&&m.by<=ph.to).sort((a,b)=>a.by<b.by?-1:1).map(msRow).join('')||'<p class="soft">Nothing to prepare.</p>'}</div>`;
}
function vWeek(){
  const st=monday(startDate()),cur=monday(today());if(wk<st)wk=st;
  const w=weekScore(wk),c=get('week/'+wk)||{},prev=get('week/'+add(wk,-7))||{};
  const range=fmt(wk,{day:'numeric',month:'short'})+' to '+fmt(add(wk,6),{day:'numeric',month:'short'});
  return head('Week',wk>today()?range:`${w.kept} of ${w.due} done, ${range}`)+
`<div class="row" style="border:0"><button class="link" data-a="wk" data-v="-7" ${wk<=st?'style="visibility:hidden"':''}>Previous week</button><button class="link" data-a="wk" data-v="7" ${wk>=cur?'style="visibility:hidden"':''}>Next week</button></div>
${prev.light?'<p class="soft small">Lighter week: targets are halved.</p>':''}${prev.change?`<div class="note"><b>What you said you would change</b><p style="margin-top:4px">${esc(prev.change)}</p></div>`:''}
<div class="wall">${w.rows.map(r=>`<div><b>${r.n}<small> of ${r.t}</small></b><span>${esc(r.h.name)}</span><div class="seg" aria-hidden="true">${Array.from({length:Math.max(r.n,r.t)},(_,i)=>`<i class="${i<r.n?'k':''}"></i>`).join('')}</div></div>`).join('')}</div>
<h2>Check-in</h2>${c.worked||c.blocked||c.change?[['What worked',c.worked],['What got in the way',c.blocked],['What changes next week',c.change]].filter(x=>x[1]).map(x=>`<p style="margin-top:12px"><span class="soft small">${x[0]}</span><br>${esc(x[1])}</p>`).join('')+(c.light?'<p class="soft small" style="margin-top:12px">Next week is set to lighter targets.</p>':''):'<p class="soft">Best done on Sunday. It decides what next week looks like.</p>'}
${wk<=today()?`<button class="btn ${c.worked?'quiet':''}" data-a="checkin" data-v="${wk}">${c.worked||c.change?'Edit check-in':'Start check-in'}</button>`:''}`;
}
function msRow(m){
  const late=!m.done&&m.by&&m.by<today();
  return `<div class="ms ${m.done?'done':''}"><button class="box" data-a="ms" data-id="${esc(m.id)}" aria-pressed="${!!m.done}" aria-label="${esc(m.text)}">${TICK}</button><button data-a="msedit" data-id="${esc(m.id)}"><span class="t">${esc(m.text)}</span>${m.by?`<br><span class="small ${late?'late':'soft'}">${m.done?'Done':late?'Was due '+fmt(m.by,{day:'numeric',month:'short'})+'. Tap to move it':'By '+fmt(m.by,{day:'numeric',month:'long'})}</span>`:''}</button></div>`;
}
function vPlan(){
  const st=startDate();
  const t=today(),ps=phases(),ph=phaseOf(t);
  const bar=ps.map(p=>{const n=diff(p.from,p.to)+1,d=Math.max(0,Math.min(n,diff(p.from,t)+1));return `<i style="flex:${n}"><b style="width:${d/n*100}%"></b></i>`}).join('');
  const ms=all('ms/').sort((a,b)=>(a.by||'9')<(b.by||'9')?-1:1);
  return head('Plan')+`<div class="phases" aria-hidden="true">${bar}</div>
<b>${t<st?'First':'Now'}: ${esc(ph.name)}</b><p class="soft">${fmt(ph.from,{day:'numeric',month:'short'})} to ${fmt(ph.to,{day:'numeric',month:'short'})}. ${esc(ph.focus)}</p>
<details data-d="ph" ${openD.ph?'open':''}><summary>See the whole year</summary>${ps.map(p=>`<p style="padding:8px 0"><b>${esc(p.name)}</b> <span class="soft small">from ${fmt(p.from,{day:'numeric',month:'long'})}</span><br><span class="soft">${esc(p.focus)}</span></p>`).join('')}</details>
${all('pillar/').sort((a,b)=>a.order-b.order).map(p=>`<h2>${esc(p.name)}</h2><p class="soft">${esc(p.aim)}</p><div>${ms.filter(m=>m.pillar===p.id).map(msRow).join('')}<button class="link" data-a="msedit" data-p="${esc(p.id)}">Add a step</button></div>`).join('')}
<h2>Habits</h2><p class="soft">Tap one to change it. Targets change with each stage.</p><div class="card">${habits().map(h=>`<button class="row" data-a="habit" data-id="${esc(h.id)}"><span>${esc(h.name)}</span><span class="soft small">${(h.targets||{})[ph.id]?h.targets[ph.id]+' '+PER[h.period]:'Starts later'}</span></button>`).join('')}<button class="link" data-a="habit">Add a habit</button></div>`;
}
const norm=t=>t.toLowerCase().replace(/[^a-z0-9]/g,'');
const rankOf=i=>IDEAS.order.indexOf(IDEAS.books[i][0])+1;
const unread=()=>{const r=new Set(all('book/').map(b=>norm(b.title)));return IDEAS.books.map((b,i)=>[b,i]).filter(([b,i])=>!r.has(norm(b[0]))&&rankOf(i)&&!get('meta/skip-'+i)).sort((a,b)=>rankOf(a[1])-rankOf(b[1]))};
const bookRow=([b,i])=>`<div class="ms"><button class="box" data-a="readidea" data-i="${i}" aria-label="I finished ${esc(b[0])}"><u>${rankOf(i)}</u>${TICK}</button><div class="with"><div><b>${esc(b[0])}</b><br><span class="soft small">${esc(b[1])}. ${esc(b[3])}</span></div><button class="link" data-a="skipidea" data-i="${i}" aria-label="Skip ${esc(b[0])}">Skip</button></div></div>`;
let iTab='books';
function vIdeas(){
  const tabs='<div class="pills top">'+[['books','Books'],['places','Places'],['eat','Eat'],['english','English']].map(([k,n])=>`<button data-a="itab" data-v="${k}" aria-pressed="${iTab===k}">${n}</button>`).join('')+'</div>';
  const been=i=>get('meta/been-'+i),pl=(iTab==='eat'?IDEAS.eat:IDEAS.places).filter(p=>been(p[0])||!p[4]||today()<=p[4]),row=p=>`<div class="ms ${been(p[0])?'done':''}"><button class="box" data-a="been" data-i="${p[0]}" aria-pressed="${!!been(p[0])}" aria-label="Been to ${esc(p[1])}"><u>${pl.indexOf(p)+1}</u>${TICK}</button><div><b class="t">${esc(p[1])}</b> <span class="soft small">${esc(p[2])}</span><br><span class="soft small">${esc(p[3])}</span></div></div>`;
  const u=unread();
  return head('Discover')+tabs+(iTab==='books'?`<p class="soft small">What is hot now first, then favourites. Buy them at Whitcoulls, Unity on High Street or Time Out in Mt Eden.</p><h2>Next two</h2>${u.slice(0,2).map(bookRow).join('')||'<p class="soft">You have been through the whole list.</p>'}${u.length>2?`<h2>After that</h2>${u.slice(2).map(bookRow).join('')}`:''}`
  :iTab==='places'||iTab==='eat'?`<p class="soft small">${iTab==='eat'?'What Aucklanders voted for and critics picked in 2026.':'All in Auckland. What is on now first, then the classics. Checked December 2026.'}</p>${[...pl.filter(p=>!been(p[0])),...pl.filter(p=>been(p[0]))].map(row).join('')}`
  :`<p class="soft small">Ten minutes each. In order: the most fun first.</p>${IDEAS.engOrder.map((i,n)=>[i,n]).sort((a,b)=>!!get('meta/eng-'+a[0])-!!get('meta/eng-'+b[0])).map(([i,n])=>{const e=IDEAS.english[i],d=!!get('meta/eng-'+i);return `<div class="ms ${d?'done':''}"><button class="box" data-a="eng" data-i="${i}" aria-pressed="${d}" aria-label="Done ${esc(e[0])}"><u>${n+1}</u>${TICK}</button><div><b class="t">${esc(e[0])}</b><br><span class="soft small">${esc(e[1])}</span></div></div>`}).join('')}`);
}
function vBooks(){
  const t=today(),st=startDate(),en=endDate(),bk=all('book/').sort((a,b)=>a.on<b.on?1:-1),goal=get('meta/books')||0;
  const pace=t<st?0:Math.min(goal,Math.floor(goal*(diff(st,t)+1)/(diff(st,en)+1))),behind=pace-bk.length;
  return head('Books',(goal?`${bk.length} of ${goal} read. `:'')+(t<st?'Two a month from January.':behind>0?plural(behind,'book')+' behind pace.':'On pace.'))+
`${goal?`<div class="phases" aria-hidden="true"><i style="flex:1"><b style="width:${Math.min(100,bk.length/goal*100)}%"></b></i></div>`:''}<button class="btn" data-a="book">Add a finished book</button>
${unread().length?`<h2>Read next</h2>${unread().slice(0,2).map(bookRow).join('')}<button class="link" data-a="tab" data-v="ideas">See the full list</button>`:''}
${bk.length?`<h2>Finished</h2>${bk.map(b=>`<button class="row" data-a="book" data-id="${esc(b.id)}"><span><b>${esc(b.title)}</b><br><span class="soft small">${esc(b.genre)}</span></span><span class="soft small">${fmt(b.on,{day:'numeric',month:'short'})}</span></button>`).join('')}`:'<p class="soft" style="margin-top:18px">Books you finish show up here.</p>'}`;
}
function vYear(){
  const y=yearStats(),t=today(),yr=+startDate().slice(0,4);let g='';
  for(let m=0;m<12;m++){g+=`<span>${new Date(yr,m,1).toLocaleDateString('en-NZ',{month:'short'}).slice(0,3)}</span>`;
    for(let d=1;d<=31;d++){const x=new Date(yr,m,d);if(x.getMonth()!==m){g+='<i class="no"></i>';continue}
      const s=iso(x),k=y.by[s]||0;g+=`<i class="${k?(y.comebacks.has(s)?'c':'k'+Math.min(3,k)):s>t?'fut':''}${s===t?' now':''}"></i>`}}
  const next=habits().map(h=>({h,n:count(h.id,startDate(),t<endDate()?t:endDate())}));
  return head('Year')+`<div class="year" role="img" aria-label="${y.days} active days, ${y.comebacks.size} comebacks">${g}</div><div class="key"><span><i class="k1"></i>One done</span><span><i class="k3"></i>Three or more</span><span><i class="c"></i>Comeback</span></div><h2>Totals</h2><div class="wall">${[['Active days',y.days],['Comebacks',y.comebacks.size],['Books finished',all('book/').length]].map(([n,v])=>`<div><b>${v}</b><span>${n}</span></div>`).join('')}${next.map(x=>`<div><b>${x.n}</b><span>${esc(x.h.name)}</span></div>`).join('')}</div>`;
}

/* Sheets */
let closing=null;
function sheet(h){opened++;S.classList.remove('menu');S.innerHTML=h;const t=S.querySelector('h2');if(t){const d=document.createElement('div');d.className='shead';d.innerHTML='<button data-a="sheetback" aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>';t.replaceWith(d);d.append(t)}if(!S.open)S.showModal();S.scrollTop=0;if(document.activeElement&&S.contains(document.activeElement))document.activeElement.blur()}
S.addEventListener('cancel',e=>{if(trail.length){e.preventDefault();sheetBack()}});
const close=()=>S.close();
S.addEventListener('close',()=>{trail=[];cur=null;S.innerHTML='';clearInterval(closing)});
S.addEventListener('click',e=>{if(e.target===S)close()});
const val=n=>{const e=S.querySelector(`[name="${n}"]`);return e?(e.type==='checkbox'?e.checked:e.value.trim()):''};
const CANCEL='';
const err=m=>{let e=S.querySelector('.err');if(!e){e=document.createElement('p');e.className='err';e.setAttribute('role','alert');(S.querySelector('.btn')||S.lastChild).before(e)}e.textContent=m};
let editing=null;

function setTick(id,v){
  const k='log/'+day+'/'+id,had=yearStats().by[day];
  put(k,logged(day,id)===v?null:v);render();
  if(get(k)){const c=yearStats();toast(!had&&c.comebacks.has(day)?'You came back':v===1?'Small version done':'Done')}
}
/* Plan and Discover sit above the tabs, so they need a way back */
const SUB={plan:'Plan',ideas:'Discover'};let prev='today';
const push=o=>{try{history.pushState(o,'')}catch(e){}};
function leave(){tab=SUB[prev]?'today':prev;render();scrollTo(0,0)}
function goBack(){if(history.state&&history.state.sub)history.back();else leave()}
/* Sheets opened from other sheets go back one step, not all the way out */
let trail=[],cur=null,opened=0;
function sheetBack(){clearInterval(closing);const p=trail.pop();if(!p)return close();cur=p;A[p[0]]({dataset:p[1]})}
const A={
  sheetback(){sheetBack()},
  tab(b){const v=b.dataset.v;if(v===tab)return scrollTo({top:0,behavior:'smooth'});if(SUB[v]){if(!SUB[tab])prev=tab;push({sub:1})}tab=v;if(tab==='today')day=today();if(tab==='week')wk=monday(today());render();scrollTo(0,0)},
  day(b){day=b.dataset.v;render()},
  wk(b){wk=add(wk,+b.dataset.v);render()},
  tick(b){const v=logged(day,b.dataset.id);setTick(b.dataset.id,v===1?1:2)},
  small(b){setTick(b.dataset.id,1)},
  close,
  ms(b){const{id,...m}=all('ms/').find(x=>x.id===b.dataset.id);m.done=m.done?null:today();put('ms/'+id,m);render();if(m.done)toast('Step done')},
  msedit(b){const m=all('ms/').find(x=>x.id===b.dataset.id)||{pillar:b.dataset.p,text:'',by:''};editing=m;
    sheet(`<h2>${m.id?'Edit step':'Add a step'}</h2><label>Step<textarea name="text">${esc(m.text)}</textarea></label><label>Finish by<input type="date" name="by" value="${esc(m.by)}"></label><button class="btn" data-a="mssave">Save step</button>${m.id?'<button class="btn quiet warn" data-a="msdel">Delete step</button>':''}${CANCEL}`)},
  mssave(){if(!val('text'))return err('Write what the step is.');const{id,...m}=editing;put('ms/'+(id||newId()),{...m,text:val('text'),by:val('by')});close();render();toast('Step saved')},
  msdel(){put('ms/'+editing.id,null);close();render();toast('Step deleted')},
  book(b){const k=all('book/').find(x=>x.id===b.dataset.id)||{title:b.dataset.title||'',genre:b.dataset.genre||'',on:today()};editing=k;
    sheet(`<h2>${k.id?'Edit book':'Add a finished book'}</h2><label>Title<input name="title" value="${esc(k.title)}"></label><label>Genre<select name="genre">${GENRES.map(g=>`<option ${g===k.genre?'selected':''}>${g}</option>`).join('')}</select></label><label>Finished on<input type="date" name="on" value="${k.on}"></label><label>One thing I took from it <span class="soft">Optional. Writing it in your own words is English practice too.</span><textarea name="note">${esc(k.note)}</textarea></label><button class="btn" data-a="booksave">Save book</button>${k.id?'<button class="btn quiet warn" data-a="bookdel">Delete book</button>':''}${CANCEL}`)},
  booksave(){if(!val('title'))return err('Add the title.');put('book/'+(editing.id||newId()),{title:val('title'),genre:val('genre'),on:val('on')||today(),note:val('note')});close();render();toast('Book saved')},
  bookdel(){put('book/'+editing.id,null);close();render();toast('Book deleted')},
  habit(b){const ph=phaseOf(today()),h=habits().find(x=>x.id===b.dataset.id)||{name:'',small:'',period:'week',targets:{},order:99};editing=h;
    const max={week:7,fortnight:14,month:31}[h.period];
    sheet(`<h2>${h.id?'Edit habit':'Add a habit'}</h2><label>Habit<input name="name" value="${esc(h.name)}"></label><label>Small version <span class="soft">What still counts on a bad day</span><input name="small" value="${esc(h.small)}"></label>
${h.id?'':'<label>Counted<select name="period"><option value="week">Each week</option><option value="month">Each month</option><option value="fortnight">Each fortnight, from payday</option></select></label>'}
${phases().filter(p=>p.to>=today()).map(p=>`<label>${esc(p.name)} <span class="soft">Times ${h.id?PER[h.period]:'each period'}, from ${fmt(p.from,{day:'numeric',month:'long'})}</span></label><div class="step"><button data-a="step" data-v="-1" data-max="${max}" aria-label="Fewer">−</button><output data-t="${esc(p.id)}">${(h.targets||{})[p.id]??(h.id?0:1)}</output><button data-a="step" data-v="1" data-max="${max}" aria-label="More">+</button></div>`).join('')}
<button class="btn" data-a="habitsave">Save habit</button>${h.id?'<button class="btn quiet warn" data-a="habitdel">Remove habit</button>':''}${CANCEL}`)},
  step(b){const o=b.parentNode.querySelector('output');o.value=Math.max(0,Math.min(+b.dataset.max,+o.value+ +b.dataset.v))},
  habitsave(){if(!val('name'))return err('Write the habit.');const{id,...h}=editing,t={...h.targets};S.querySelectorAll('output').forEach(o=>t[o.dataset.t]=+o.value);
    put('habit/'+(id||newId()),{...h,name:val('name'),small:val('small'),period:id?h.period:val('period'),targets:t});close();render();toast('Habit saved')},
  habitdel(){put('habit/'+editing.id,null);close();render();toast('Habit removed')},
  payday(){sheet(`<h2>Next payday</h2><p class="soft">Fortnightly habits repeat every 14 days from this date.</p><label>Date<input type="date" name="p" value="${esc(get('meta/payday')||'')}"></label><button class="btn" data-a="paysave">Save payday</button>${CANCEL}`)},
  paysave(){if(!val('p'))return err('Choose a date.');put('meta/payday',val('p'));close();render();toast('Payday saved')},
  checkin(b){editing=b.dataset.v;const c=get('week/'+editing)||{},w=weekScore(editing),low=w.due&&w.kept/w.due<.5;
    sheet(`<h2>Week check-in</h2><p class="soft">You did ${w.kept} of ${w.due}.</p><label>What worked?<textarea name="worked">${esc(c.worked)}</textarea></label><label>What got in the way?<textarea name="blocked">${esc(c.blocked)}</textarea></label><label>What is one thing you will change next week?<textarea name="change">${esc(c.change)}</textarea></label><label class="check"><input type="checkbox" name="light" ${c.light?'checked':''}><span>Make next week lighter${low?'<br><span class="soft">Worth doing after a hard week. Half done beats all dropped.</span>':'<br><span class="soft">Halves each weekly target for one week.</span>'}</span></label><button class="btn" data-a="checksave">Save check-in</button>${CANCEL}`)},
  checksave(){if(!val('worked')&&!val('blocked')&&!val('change'))return err('Answer at least one question.');put('week/'+editing,{worked:val('worked'),blocked:val('blocked'),change:val('change'),light:val('light')});close();render();toast('Check-in saved')},
  pause(){let n=60;sheet(`<h2>Put the phone down for a minute</h2><p class="soft">Breathe in as it grows and out as it shrinks.</p><div class="breath" aria-hidden="true"></div><p style="text-align:center" id="secs">60 seconds</p><button class="btn quiet" data-a="pause2">Skip to the questions</button>`);
    clearInterval(closing);closing=setInterval(()=>{n--;const e=$('#secs');if(!e)return clearInterval(closing);e.textContent=plural(n,'second');if(n<=0)A.pause2()},1000)},
  pause2(){clearInterval(closing);sheet(`<h2>Before you reply</h2><p class="soft">Nothing you type here is saved.</p><label>What actually happened? <span class="soft">Only what a camera would have seen</span><textarea></textarea></label><label>What am I assuming about it?<textarea></textarea></label><label>What do I need, in one sentence? <span class="soft">Start with “I would like” rather than “You never”</span><textarea></textarea></label><button class="btn" data-a="close">Clear and close</button>`)},
  itab(b){iTab=b.dataset.v;render();scrollTo(0,0)},
  readidea(b){const k=IDEAS.books[+b.dataset.i];A.book({dataset:{title:k[0],genre:k[2]}})},
  skipidea(b){put('meta/skip-'+b.dataset.i,1);render();toast('Skipped')},
  been(b){const k='meta/been-'+b.dataset.i;put(k,get(k)?null:today());render();if(get(k))toast('Been there')},
  eng(b){const k='meta/eng-'+b.dataset.i;put(k,get(k)?null:today());render();if(get(k))toast('Done')},
  add(){Family.fan([['flag','Step','data-a="msedit" data-p="life"','Step in my plan'],['book','Book','data-a="book"','Finished book'],['loop','Habit','data-a="habit"','New habit']],1)},
  settings(){const r=Family.row,pay=get('meta/payday');sheet(`<h2>Menu</h2>${Family.head('Your year')}<div class="mg">${r('Plan','Goals and steps for the year','data-a="mgo" data-v="plan"')}${today()>=startDate()?r('Check in','Look back at your week',`data-a="checkin" data-v="${monday(today()>endDate()?endDate():today())}"`):''}${r('Discover','Books, places and English','data-a="mgo" data-v="ideas"')}${r('Pause','A minute before you reply','data-a="pause"')}</div>${Family.head('App')}<div class="mg">${r('Reminders',Remind.state(),'data-remind')}${r('Payday',pay?'Every 14 days from '+fmt(pay,{day:'numeric',month:'long'}):'Not set yet','data-a="payday"')}${Family.look()}</div>${Family.head('Privacy and data')}<div class="mg">${r('App lock',Lock.state(),'data-lock')}${r('Private sync',Sync.state,'data-a="syncform"')}${r('Export a backup','Save a copy to your files','data-a="backup"')}${r('Load a plan or backup','Bring in a saved file','data-a="pick"')}${r('Erase from this phone','Removes your habits and history','data-a="wipe"')}</div><p class="ver">Version ${window.FTV}</p>`);S.classList.add('menu')},
  mgo(b){close();A.tab(b)},
  pick(){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.id='pickfile';i.hidden=true;i.onchange=async()=>{if(i.files[0])bring(await i.files[0].text());i.remove()};document.body.append(i);i.click()},
  paste(){sheet(`<h2>Paste your plan</h2><label>Plan text<textarea name="txt" style="min-height:180px"></textarea></label><button class="btn" data-a="pastesave">Load plan</button>${CANCEL}`)},
  pastesave(){bring(val('txt'))},
  async backup(){const n='follow-through-backup-'+today()+'.json',f=new File([JSON.stringify({app:'follow-through',data:kv})],n,{type:'application/json'});
    try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)},
  wipe(){sheet(`<h2>Erase from this phone?</h2><p class="soft">This removes your plan, history and sync details from this phone. Loaded and Money keep their data. A synced copy on GitHub stays there.</p><button class="btn quiet warn" data-a="wipeyes">Erase everything</button>${CANCEL}`)},
  wipeyes(){Sync.off();kv={};try{localStorage.removeItem('followthrough.glance');localStorage.removeItem(KEY);}catch(e){}close();render()},
  syncform(){const cfg=Sync.cfg(),c=cfg||{};sheet(`<h2>Private sync</h2><p class="soft">Keeps Habits, Loaded and Money the same on your phones. It saves encrypted copies to a private GitHub repository, which GitHub cannot read without your passphrase.</p>${cfg?`<p style="margin-top:10px">${esc(Sync.state)}</p>`:''}
<label>Repository <span class="soft">For example yourname/follow-through-data</span><input name="repo" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(c.repo||'')}"></label><label>Access token<input name="token" type="password" autocomplete="off" value="${esc(c.token||'')}"></label><label>Passphrase <span class="soft">At least 12 characters. If you lose it, the synced copy cannot be opened.</span><input name="pass" type="password" autocomplete="off" value="${esc(c.pass||'')}"></label><button class="btn" data-a="syncsave">${cfg?'Save and sync now':'Turn on sync'}</button>${cfg?'<button class="btn quiet warn" data-a="syncoff">Turn off sync</button>':''}${CANCEL}`)},
  async syncsave(b){const c={repo:val('repo').replace(/^https:\/\/github\.com\//,'').replace(/(\.git)?\/?$/,''),token:val('token'),pass:val('pass')};
    if(!/^[\w.-]+\/[\w.-]+$/.test(c.repo))return err('Write the repository as yourname/repository.');if(!c.token)return err('Add the access token.');if(c.pass.length<12)return err('Use a passphrase of at least 12 characters.');
    b.disabled=true;b.textContent='Syncing';
    try{await Sync.turnOn(c);close();render();toast('Sync is on')}
    catch(e){err(e instanceof TypeError?'Could not reach GitHub. Check your connection.':e.message);b.disabled=false;b.textContent='Try again'}},
  syncoff(){Sync.off();close();toast('Sync is off')}
};
const time=()=>new Date().toLocaleTimeString('en-NZ',{hour:'numeric',minute:'2-digit'});
function bring(t){
  try{const j=JSON.parse(t);if(j.app!=='follow-through'||typeof j.data!=='object')throw 0;kv=merge(kv,j.data);persist();onChange();pullLinks();if(S.open)close();render();scrollTo(0,0);toast('Plan loaded');if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}
  catch(e){if(S.open&&S.querySelector('[name=txt]'))err('That is not a plan file. Copy the whole file and try again.');else toast('That file is not a Follow Through plan')}
}
onChange=()=>Sync.touch();
Sync.widget=()=>habits().length?JSON.stringify(widgetData()):'{}';
Sync.changed=()=>{pullLinks();if(!S.open)render()};Sync.say=toast;
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||!A[b.dataset.a])return;const n=b.dataset.a,was=S.open,o=opened,from=cur;A[n](b);if(opened>o&&n!=='sheetback'){if(was&&from)trail.push(from);else trail=[];cur=[n,{...b.dataset}]}});
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)return;
  const n=pullLinks();if(today()!==lastToday){lastToday=today();day=today();wk=monday(today());if(!S.open)render()}else if(n&&!S.open)render();
});
$('#famslot').append(Family.bar);Family.on.extra=()=>habits().length?A.tab({dataset:{v:'ideas'}}):A.pick();
Family.page=()=>SUB[tab]&&habits().length?{title:SUB[tab],back:goBack}:null;
addEventListener('popstate',()=>{if(SUB[tab]&&!(history.state&&history.state.sub))leave()});
Family.on.more=()=>{trail=[];cur=['settings',{}];A.settings()};

pullLinks();render();
Sync.attach('plan',{get:()=>kv,set(m){kv=merge(kv,m);persist()},reread(){kv=merge(kv,load(KEY)||{})}});
Draft.on(()=>cur,([n,d])=>{trail=[];cur=[n,d];A[n]({dataset:d})});
if((window.__hash||location.hash)==='#sync'){try{history.replaceState(null,'','./')}catch(e){}trail=[];cur=['syncform',{}];A.syncform()}
if((window.__hash||location.hash)==='#checkin'){try{history.replaceState(null,'','./')}catch(e){}if(today()>=startDate()&&habits().length){trail=[];const v=monday(today()>endDate()?endDate():today());cur=['checkin',{v}];A.checkin({dataset:{v}})}}
if((window.__hash||location.hash)==='#ideas'){try{history.replaceState(null,'','./')}catch(e){}if(habits().length){prev='today';tab='ideas';render()}}
addEventListener('pageshow',e=>{if(e.persisted){kv=merge(kv,load(KEY)||{});pullLinks();if(!S.open)render()}});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
