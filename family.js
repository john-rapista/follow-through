'use strict';
window.FTV=49;
const SIZE=[[.88,'Small'],[.94,'Medium'],[1,'Large']];
/* Inside the real iPhone app, the floating bars are made of Apple's own glass. Everywhere else they keep the drawn version. */
if(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.janus&&window.CSS&&CSS.supports('-apple-visual-effect','-apple-system-glass-material'))document.documentElement.classList.add('glass');
/* Shared by all three apps: the top bar, the three numbers and the tab bubble. */
window.Family=(()=>{
  const LS=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
  const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const app=document.documentElement.dataset.app;
  const NAMES={plan:'Habits',loaded:'Loaded',money:'Money'},URLS={plan:'./',loaded:'loaded.html',money:'money.html'};
  const I={plan:'<path d="M13.500 2.800L4.500 13.800h6.700l-.9 7.400 9.200-11.200h-6.900z"/>',loaded:'<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>',money:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.5h18M7 15h3"/>'};
  const svg=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
  const FI={book:'<path d="M12 7c-2-1.6-5-2-8-1.6v12c3-.4 6 0 8 1.6 2-1.6 5-2 8-1.6v-12c-3-.4-6 0-8 1.6zM12 7v12"/>',flag:'<path d="M6 21V4M6 5h11l-2.5 4L17 13H6"/>',loop:I.plan,bar:I.loaded,food:'<path d="M7 3v7a2 2 0 004 0V3M9 12v9M16 3c-2 2-2 7 0 9v9"/>',list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',pen:'<path d="M4 20l1-5L16 4l4 4L9 19z"/>',cart:'<path d="M4 5h2l2 10h9l2-7H7M9.5 19h.01M16 19h.01"/>',down:'<path d="M12 4v13M6 11l6 6 6-6M5 20h14"/>',card:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.5h18"/>'};
  /* Janus, god of doorways: the white door panel is the day behind, the mint one the day ahead. An identity, so its tile and colours never change with light or dark. */
  const janus='<span class="mk jn" aria-hidden="true"><svg viewBox="0 0 100 100"><rect width="100" height="100" rx="22.5" fill="#0b1f44"/><g transform="translate(14 14) scale(.72)"><path fill="#fff" d="M46 8V80H22V32A24 24 0 0 1 46 8Z"/><path fill="#62d3a7" d="M54 20H78V68A24 24 0 0 1 54 92Z"/></g></svg></span>';
  const bar=document.createElement('div');bar.id='fam';
  bar.innerHTML=`<button data-fam="extra" aria-label="Discover">${janus}</button><button class="ttl" data-fam="menu" aria-haspopup="true" aria-expanded="false"></button><button data-fam="more" aria-label="${app==='money'?'Menu':'Settings'}">${svg('<path d="M4 7h16M4 12h16M4 17h16"/>')}</button>`;
  const left=bar.querySelector('[data-fam=extra]'),home=left.innerHTML,ttl=bar.querySelector('.ttl'),chev=svg('<path d="M5 9l7 7 7-7"/>');
  const mark='<span class="mk" aria-hidden="true">'+svg(I[app])+'</span>';
  /* The name pulls down a curtain with the three apps as circles, like the day circles */
  const GK='followthrough.glance',day=()=>new Date().toDateString();
  const glances=()=>{try{return JSON.parse(LS(GK))||{}}catch(e){return{}}};
  const drop=document.createElement('div');drop.id='drop';drop.hidden=true;document.body.append(drop);let shut;
  /* Opening the name carries the Janus symbol from the corner to beside its name, and closing carries it back. A copy makes the trip while both real ones hide, and turning back midway starts from where it is. */
  let fly=null;const land=()=>{if(fly){fly.remove();fly=null}bar.classList.remove('away');drop.classList.remove('away')};
  const CK='followthrough.carry';
  const carry=(v,at)=>{const a=left.querySelector('.jn svg'),b=drop.querySelector('.jn svg');if(!a||!(b||at)||!a.animate||matchMedia('(prefers-reduced-motion:reduce)').matches)return land();
    const from=at||(fly||(v?a:b)).getBoundingClientRect(),to=(v?b:a).getBoundingClientRect();if(!from.width||!to.width)return land();land();
    const f=fly=document.createElement('div');f.className='jfly';f.setAttribute('aria-hidden','true');f.style.cssText=`left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px`;f.innerHTML=a.outerHTML;document.body.append(f);bar.classList.add('away');drop.classList.add('away');
    f.animate([{transform:`translate(${from.left-to.left}px,${from.top-to.top}px) scale(${from.width/to.width})`},{transform:'none'}],{duration:v?420:360,easing:'cubic-bezier(.4,0,.1,1)',fill:'both'}).finished.then(()=>{if(fly===f)land()},()=>{})};
  /* after choosing another app, the trip back is finished on the new page */
  document.addEventListener('DOMContentLoaded',()=>{let q=null;try{q=JSON.parse(sessionStorage.getItem(CK));sessionStorage.removeItem(CK)}catch(e){}if(q&&!document.hidden)carry(false,q)});
  const show=v=>{clearTimeout(shut);ttl.setAttribute('aria-expanded',v);
    if(v){drop.className='';drop.innerHTML=`<div class="tray"><button type="button" class="cur" data-fam="menu" aria-label="Close">${janus}<b>Janus</b>${chev}</button><div class="trio">${Object.keys(NAMES).map(k=>k===app?`<button type="button" data-fam="menu" aria-current="true"><i>${svg(I[k])}</i>${NAMES[k]}</button>`:`<a href="${URLS[k]}"><i>${svg(I[k])}</i>${NAMES[k]}</a>`).join('')}</div></div>`;drop.hidden=false;carry(true)}
    else if(!drop.hidden){carry(false);drop.classList.add('bye');shut=setTimeout(()=>drop.hidden=true,235)}};
  drop.addEventListener('click',e=>{const a=e.target.closest('a');if(a){e.preventDefault();a.classList.add('go');const h=a.getAttribute('href');try{const q=(fly||drop.querySelector('.jn svg')).getBoundingClientRect();sessionStorage.setItem(CK,JSON.stringify({left:q.left,top:q.top,width:q.width}))}catch(x){}return setTimeout(()=>F.visit(h),110)}if(e.target===drop)show(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!drop.hidden)show(false)});addEventListener('pageshow',e=>{if(e.persisted)land();drop.hidden=true;ttl.setAttribute('aria-expanded','false')});
  /* second-level pages: the bar turns into a back button and the page's name */
  let sub=null;const syncBar=()=>{const p=F.page?F.page():null,n=p?p.title:'';if(n===sub)return;sub=n;document.documentElement.classList.toggle('sub',!!p);left.dataset.fam=p?'back':'extra';left.setAttribute('aria-label',p?'Back':'Discover');left.innerHTML=p?svg('<path d="M15 5l-7 7 7 7"/>'):home;ttl.innerHTML=p?esc(n):mark+NAMES[app]+chev;ttl.disabled=!!p;p?ttl.removeAttribute('aria-label'):ttl.setAttribute('aria-label',NAMES[app]+'. Switch app')};
  const F={bar,on:{},
    glance(t){try{const g=glances();g[app]=[t,day()];localStorage.setItem(GK,JSON.stringify(g))}catch(e){}},
    /* a heading with one number beside it, used instead of a row of figures */
    line:(name,n)=>`<div class="sect"><h2>${esc(name)}</h2><span>${esc(n)}</span></div>`,
    /* the dark mode switch in every menu */
    look(){const v=LS('followthrough.look')||'';return`<div class="mrow lk"><span class="mt"><b>Dark mode</b></span><span class="sg" role="group" aria-label="Dark mode">${[['','Auto'],['light','Off'],['dark','On']].map(([k,n])=>`<button type="button" data-look="${k}" aria-pressed="${v===k}">${n}</button>`).join('')}</span></div>${window.setSize?`<div class="mrow lk"><span class="mt"><b>Text size</b></span><span class="sg" role="group" aria-label="Text size">${SIZE.map(([k,n])=>`<button type="button" data-size="${k}" aria-pressed="${(LS('followthrough.size')||.94)==k}">${n}</button>`).join('')}</span></div>`:''}`},
    /* one row of a menu, the same in every app */
    head:n=>`<h3 class="mh">${n}</h3>`,
    row:(name,desc,attrs)=>`<button type="button" class="mrow" ${attrs}><span class="mt"><b>${esc(name)}</b><small>${esc(desc)}</small></span></button>`,
    /* the + button: its choices rise in a row above it. Each is [icon, name, attributes or what to do, full name]; pick is the blue one. */
    fan(list,pick=0){if(document.getElementById('fan'))return;const n=nav(),p=n&&n.querySelector('.plus,.add');if(!p)return;const r=p.getBoundingClientRect(),E=document.createElement('div'),x=r.left+r.width/2,y=r.top+r.height/2;E.id='fan';E.setAttribute('role','dialog');E.setAttribute('aria-modal','true');E.setAttribute('aria-label','Add');
      E.innerHTML=`<div class="row1" style="bottom:${innerHeight-y+52}px">${list.map(([i,t,a,full],k)=>`<button type="button" class="fo ${k===pick?'first':''}" data-f="${k}" ${typeof a==='string'?a:''} aria-label="${esc(full||t)}" style="--k:${Math.abs(k-(list.length-1)/2)}"><i>${svg(FI[i])}</i>${esc(t)}</button>`).join('')}</div><button type="button" class="fx" aria-label="Close" style="left:${x}px;top:${y}px">${svg('<path d="M12 5v14M5 12h14"/>')}</button>`;
      let gone=false;const bye=()=>{if(gone)return;gone=true;E.classList.add('bye');removeEventListener('popstate',bye);document.removeEventListener('keydown',esc_,true);E.style.pointerEvents='none';setTimeout(()=>E.remove(),200)},esc_=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();bye()}else if(e.key==='Tab'){const f=[...E.querySelectorAll('button')],i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}};
      E.addEventListener('click',e=>{const b=e.target.closest(".fo");bye();if(b){const a=list[+b.dataset.f][2];if(typeof a==='function'){e.stopPropagation();a()}}});
      document.body.append(E);addEventListener('popstate',bye);document.addEventListener('keydown',esc_,true)},
    /* one circle a day: [label, number, state, extra attributes] */
    week:d=>`<div class="circ">${d.map(([l,n,s,x])=>`<button class="${s}" ${x||''}><i>${esc(n)}</i>${esc(l)}</button>`).join('')}</div>`};
  /* taps you can feel, only in the iPhone app: firmer for a tick, lighter for tabs and switches */
  const TAP=window.webkit?.messageHandlers?.janusRemind&&webkit.messageHandlers.janus;
  if(TAP)document.addEventListener('click',e=>{const b=e.target.closest('button,a,[role=switch]');if(!b||b.disabled)return;const k=b.matches('[data-a=tick],[data-a=small],[data-a=done],[data-a=been],[data-a=ms]')?'done':b.matches('nav button,.ttl,#drop a,.sw,.sg button,.seg button,#fam button,input[type=checkbox]')?'pick':'';if(k)TAP.postMessage({tap:k})},true);
  /* the iPhone app scales the whole page, so nothing falls out of line */
  document.addEventListener('click',e=>{const b=e.target.closest('button[data-size]');if(!b)return;e.stopPropagation();try{localStorage.setItem('followthrough.size',b.dataset.size)}catch(x){}if(window.setSize)setSize(+b.dataset.size);document.querySelectorAll('button[data-size]').forEach(x=>x.setAttribute('aria-pressed',x===b))},true);
  document.addEventListener('click',e=>{const b=e.target.closest('button[data-look]');if(!b)return;e.stopPropagation();setLook(b.dataset.look);document.querySelectorAll('button[data-look]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.look===b.dataset.look))},true);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-fam]');if(!b)return;
    if(b.dataset.fam==='back'){const p=F.page&&F.page();if(p)p.back();return}
    if(b.dataset.fam==='menu')return show(drop.hidden||drop.classList.contains('bye'));
    const f=F.on[b.dataset.fam];if(f)f()});
  /* no pinch, double-tap or trackpad zoom */
  for(const t of['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(t,e=>e.preventDefault(),{passive:false});
  document.addEventListener('touchmove',e=>{if(e.touches.length>1||(e.scale&&e.scale!==1))e.preventDefault()},{passive:false});
  addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false});
  /* our own date picker, used for every date field in every app */
  const p2=n=>String(n).padStart(2,'0'),key=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
  const parse=v=>{const m=/^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?/.exec(v||'');return m?new Date(+m[1],m[2]-1,+m[3],+(m[4]||0),+(m[5]||0)):null};
  const LONG={weekday:'short',day:'numeric',month:'short',year:'numeric'};
  let cal,pick;
  function drawCal(){
    const{y,m,mode,sel,time,clear}=pick,now=key(new Date()),nm=new Date(y,m,1).toLocaleDateString('en-NZ',{month:'long',year:'numeric'});let g='';
    if(mode==='months'){g='<div class="cm">'+Array.from({length:12},(_,i)=>`<button type="button" data-cal="m${i}" ${i===m?'aria-pressed="true"':''}>${new Date(y,i,1).toLocaleDateString('en-NZ',{month:'short'})}</button>`).join('')+'</div>'}
    else{const off=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate();g='<div class="cd">'+['M','T','W','T','F','S','S'].map(d=>`<span>${d}</span>`).join('')+'<span></span>'.repeat(off)+Array.from({length:days},(_,i)=>{const k=y+'-'+p2(m+1)+'-'+p2(i+1);return`<button type="button" data-cal="${k}" class="${k===now?'now':''}" ${sel&&key(sel)===k?'aria-pressed="true"':''} aria-label="${new Date(y,m,i+1).toLocaleDateString('en-NZ',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}">${i+1}</button>`}).join('')+'</div>'}
    const h=sel||new Date();
    cal.innerHTML=`<div class="shead"><button type="button" data-cal="close" aria-label="Back">${svg('<path d="M15 5l-7 7 7 7"/>')}</button><h2>${esc(pick.label)}</h2></div><div class="ch"><button type="button" data-cal="prev" aria-label="Previous ${mode==='months'?'year':'month'}">${svg('<path d="M15 5l-7 7 7 7"/>')}</button><button type="button" class="cn" data-cal="mode">${mode==='months'?y:nm}</button><button type="button" data-cal="next" aria-label="Next ${mode==='months'?'year':'month'}">${svg('<path d="M9 5l7 7-7 7"/>')}</button></div>${g}${time?`<div class="ct"><span>Time</span><button type="button" data-cal="h-" aria-label="Hour earlier">−</button><b>${h.toLocaleTimeString('en-NZ',{hour:'numeric',minute:'2-digit'})}</b><button type="button" data-cal="h+" aria-label="Hour later">+</button><button type="button" data-cal="n+" class="mini5">+5 min</button></div>`:''}<div class="cf"><button type="button" data-cal="today">Today</button>${clear?'<button type="button" data-cal="clear">Clear</button>':''}${time?'<button type="button" data-cal="close">Done</button>':''}</div>`;
  }
  function setDate(v){const i=pick.input;i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}
  const out=d=>key(d)+(pick.time?'T'+p2(d.getHours())+':'+p2(d.getMinutes()):'');
  const flip=(sel,d)=>Motion.month(cal.querySelector(sel),d);
  function onCal(c){
    if(c==='close')return cal.close();if(c==='mode'){pick.mode=pick.mode==='months'?'':'months';drawCal();return flip('.cd,.cm',0)}
    if(c==='prev'||c==='next'){const k=c==='next'?1:-1;if(pick.mode==='months')pick.y+=k;else{const d=new Date(pick.y,pick.m+k,1);pick.y=d.getFullYear();pick.m=d.getMonth()}drawCal();return flip('.cd,.cm',k)}
    if(/^m\d/.test(c)){pick.m=+c.slice(1);pick.mode='';drawCal();return flip('.cd',0)}
    if(c==='clear'){setDate('');return cal.close()}
    const base=pick.sel||new Date();
    if(c==='h-'||c==='h+'||c==='n+'){const d=new Date(base);c==='n+'?d.setMinutes(Math.floor(d.getMinutes()/5)*5+5):d.setHours(d.getHours()+(c==='h+'?1:-1));pick.sel=d;pick.y=d.getFullYear();pick.m=d.getMonth();setDate(out(d));return drawCal()}
    const d=c==='today'?new Date():parse(c);if(pick.time)d.setHours(base.getHours(),base.getMinutes(),0,0);pick.sel=d;pick.y=d.getFullYear();pick.m=d.getMonth();setDate(out(d));pick.time?drawCal():cal.close();
  }
  function openCal(input,label){
    if(!cal){cal=document.createElement('dialog');cal.id='cal';document.body.append(cal);cal.addEventListener('click',e=>{e.stopPropagation();if(e.target===cal)return cal.close();const b=e.target.closest('[data-cal]');if(b)onCal(b.dataset.cal)});cal.addEventListener('close',e=>e.stopPropagation())}
    const v=parse(input.value),d=v||new Date();pick={input,label,sel:v,y:d.getFullYear(),m:d.getMonth(),mode:'',time:input.type==='datetime-local',clear:input.matches('[name=by],[data-f=date]')&&!!v};drawCal();cal.showModal();
  }
  const VAL=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
  function dress(i){
    if(i.dataset.dressed)return;i.dataset.dressed=1;const b=document.createElement('button');b.type='button';b.className='datebtn';
    const lab=i.closest('label')||(i.id&&document.querySelector(`label[for="${i.id}"]`))||i.previousElementSibling,name=(lab?(lab.firstChild&&lab.firstChild.textContent||lab.textContent):'Date').trim().split('(')[0].trim()||'Date';
    const paint=()=>{const d=parse(VAL.get.call(i));b.innerHTML=`<span>${d?d.toLocaleDateString('en-NZ',i.type==='datetime-local'?{day:'numeric',month:'short'}:LONG)+(i.type==='datetime-local'?', '+d.toLocaleTimeString('en-NZ',{hour:'numeric',minute:'2-digit'}):''):'Choose a date'}</span>${svg('<rect x="4" y="6" width="16" height="14" rx="3"/><path d="M4 10.5h16M8.5 3.5V7M15.5 3.5V7"/>')}`;b.classList.toggle('empty',!d);b.setAttribute('aria-label',name+', '+b.textContent)};
    Object.defineProperty(i,'value',{configurable:true,get(){return VAL.get.call(i)},set(v){VAL.set.call(i,v);paint()}});
    i.style.display='none';i.after(b);b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();openCal(i,name)});paint();
  }
  const dressAll=()=>document.querySelectorAll('input[type=date]:not([data-dressed]),input[type=datetime-local]:not([data-dressed])').forEach(dress);
  new MutationObserver(dressAll).observe(document.documentElement,{subtree:true,childList:true});dressAll();
  /* slide the bubble to the chosen tab */
  const nav=()=>document.querySelector('nav#nav,nav.tabs,nav#tabs');
  const track=()=>{const n=nav();if(!n)return;const b=[...n.querySelectorAll('button')];if(!b.length)return;const i=b.findIndex(x=>x.matches('[aria-current=page],[aria-current=true]'));
    if(i>=0)n.style.setProperty('--i',i);n.style.setProperty('--on',i>=0?1:0);
    syncBar();
    const deep=!!(F.page&&F.page()),now=i+(deep?F.page().title:'');if(at!==null&&at!==now){Motion.enter(deep!==wasDeep?(deep?'up':'down'):i<wasI?'prev':'next');Motion.tab()}at=now;wasI=i;wasDeep=deep};
  /* every page change, in every app, is handed to motion.js with the direction of travel */
  let at=null,wasI=0,wasDeep=false;
  F.enter=Motion.enter;F.sync=()=>track();
  F.visit=h=>{const a=document.createElement('a');a.href=h;a.hidden=true;document.body.append(a);a.click();a.remove()};
  /* Discover belongs to the app that is open. Habits has its own page; Loaded and Money use this one. */
  if(app!=='plan'){let dt=0,D;const TK='followthrough.tried',tried=()=>{try{return JSON.parse(LS(TK))||{}}catch(e){return{}}};
    const TICK=svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),draw=()=>{const all=window.DISCOVER[app],[,note,rows]=all[dt],t=tried();
      D.innerHTML=`<div class="shead"><button type="button" data-d="close" aria-label="Back">${svg('<path d="M15 5l-7 7 7 7"/>')}</button><h2>Discover</h2></div><div class="dtabs" role="group" aria-label="Topic">${all.map((x,i)=>`<button type="button" data-d="t${i}" aria-pressed="${i===dt}">${x[0]}</button>`).join('')}</div><div class="dl2"><p>${esc(note)}</p>${rows.map((r,i)=>[r,i]).sort((a,b)=>!!t[a[0][0]]-!!t[b[0][0]]).map(([[n,w,k],i])=>{const on=!!t[n],in_=`<span><b>${esc(n)}</b><small>${esc(w)}</small></span>`;return`<div class="dr ${on?'on':''}"><button type="button" class="dk" data-d="k${i}" aria-pressed="${on}" aria-label="Tick ${esc(n)}"><i><u>${i+1}</u>${TICK}</i></button><button type="button" class="dm" data-d="${k==='go'?'g':'k'}${i}" ${k==='go'?'':'tabindex="-1"'}>${in_}${k==='go'?`<em>${svg('<path d="M9 5l7 7-7 7"/>')}</em>`:''}</button></div>`}).join('')}</div>`};
    F.on.extra=()=>{if(!D){D=document.createElement('dialog');D.id='disc';document.body.append(D);D.addEventListener('click',e=>{if(e.target===D)return D.close();const b=e.target.closest('[data-d]');if(!b)return;const c=b.dataset.d,i=+c.slice(1);if(c==='close')return D.close();
        if(c[0]==='t'){const d=i>dt?1:-1;if(i===dt)return;dt=i;draw();return Motion.month(D.querySelector('.dl2'),d)}
        const n=window.DISCOVER[app][dt][2][i][0];if(c[0]==='g'){D.close();return F.open&&F.open(n)}
        const t=tried();t[n]?delete t[n]:t[n]=1;try{localStorage.setItem(TK,JSON.stringify(t))}catch(x){}const r=b.closest('.dr');r.classList.toggle('on',!!t[n]);r.querySelector('.dk').setAttribute('aria-pressed',!!t[n]);if(t[n])Motion.done(r.querySelector('i'))})}
      draw();if(!D.open)D.showModal();D.scrollTop=0;if(document.activeElement&&D.contains(document.activeElement))document.activeElement.blur()}}
  /* Bends what is behind the bar at its edges, as real glass does. Only Chrome-based browsers can do this; Safari keeps the frosted version. */
  function lens(){
    const n=nav();if(!n||!n.offsetWidth||!(navigator.userAgentData&&navigator.userAgentData.brands.some(b=>b.brand==='Chromium')))return;
    const w=n.offsetWidth,h=n.offsetHeight,r=h/2,edge=17,c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d'),d=g.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const cx=Math.max(r,Math.min(w-r,x+.5)),dx=x+.5-cx,dy=y+.5-r,l=Math.hypot(dx,dy)||1,k=Math.max(0,1-(r-l)/edge),m=l>r?0:k*k,i=(y*w+x)*4;d.data[i]=128-dx/l*m*127;d.data[i+1]=128-dy/l*m*127;d.data[i+2]=128;d.data[i+3]=255}
    g.putImageData(d,0,0);let s=document.getElementById('lenssvg');if(!s){s=document.createElement('div');s.id='lenssvg';s.style.cssText='position:absolute;width:0;height:0;overflow:hidden';document.body.append(s)}
    s.innerHTML=`<svg width="0" height="0" aria-hidden="true"><filter id="lens" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="46" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
    document.documentElement.classList.add('lens');
  }
  const start=()=>{const n=nav();if(!n)return;track();new MutationObserver(track).observe(n,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-current']});lens();let t;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(lens,200)});if(!n.offsetWidth)new ResizeObserver((_,o)=>{if(n.offsetWidth){o.disconnect();lens()}}).observe(n)};
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
  return F;
})();

/* When a newer version arrives just after opening, show it straight away instead of next time */
try{if('serviceWorker'in navigator&&navigator.serviceWorker.controller){const t0=Date.now();let done=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(done||Date.now()-t0>20000||document.body.classList.contains('full')||document.querySelector('dialog[open],.sheet.on')||/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||''))return;done=true;location.reload()})}}catch(e){}
