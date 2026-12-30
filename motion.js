'use strict';
/* Every movement in Habits, Loaded and Money lives here, so the three apps move the same way.
   Nothing here changes data. If the phone is set to reduce motion, all of it switches off. */
window.Motion=(()=>{
  const calm=matchMedia('(prefers-reduced-motion:reduce)'),OUT='cubic-bezier(.2,.8,.2,1)',SPRING='cubic-bezier(.3,1.5,.5,1)';
  const off=()=>calm.matches||!Element.prototype.animate||document.hidden;
  const view=()=>document.querySelector('#view,#app,.view.on');
  const play=(el,frames,o)=>el&&!off()?el.animate(frames,{easing:OUT,fill:'backwards',...o}):null;
  const seen=el=>{const r=el.getBoundingClientRect();return r.height>0&&r.bottom>0&&r.top<innerHeight};
  const flash=el=>{el.setAttribute('aria-hidden','true');el.inert=true;el.dataset.ghost='1';document.body.append(el);return el};

  /* ---- numbers roll, rings draw round, bars fill ---- */
  const last=new Map(),NUM=/^(\D*)(\d[\d,]*)(.*)$/s;
  const pageKey=()=>{const n=document.querySelector('nav [aria-current]'),t=document.querySelector('#fam .ttl');return(n?n.dataset.v||n.dataset.t||'':'')+'|'+(t?t.textContent:'')};
  function roll(el,key,fresh){
    const n=[...el.childNodes].find(x=>x.nodeType===3&&/\d/.test(x.data));if(!n)return;
    const full=n.data,m=NUM.exec(full);if(!m)return;const to=+m[2].replace(/,/g,''),was=last.get(key),from=fresh||was===undefined?0:was;last.set(key,to);
    if(from===to||off()||!seen(el))return;
    const t0=performance.now(),d=fresh?520:360,comma=m[2].includes(',')||to>999;let done=false;
    const put=t=>{if(!n.isConnected||done)return;const p=Math.min(1,(t-t0)/d),v=Math.round(from+(to-from)*(1-Math.pow(1-p,3)));n.data=p<1?m[1]+(comma?v.toLocaleString('en-NZ'):v)+m[3]:full;if(p<1)requestAnimationFrame(put);else done=true};
    put(t0);setTimeout(()=>{if(!done&&n.isConnected){done=true;n.data=full}},d+250);
  }
  function fill(root,fresh){
    const pk=pageKey();
    root.querySelectorAll('.nums b,.whero .wv,.hero .big,.wall b').forEach((e,i)=>roll(e,pk+'n'+i,fresh));
    root.querySelectorAll('svg circle[stroke-dasharray]').forEach((c,i)=>{
      const b=c.closest('[data-id]'),k=pk+'r'+(b?b.dataset.id:i),s=getComputedStyle(c),L=2*Math.PI*(+c.getAttribute('r')||0);
      const a=c.getAttribute('stroke-dasharray').split(/[ ,]+/).map(Number),o=+c.getAttribute('stroke-dashoffset')||0,sweep=a.length===1&&!isNaN(a[0]);
      const now=isNaN(a[0])?L:sweep?a[0]-o:a[0],was=fresh?0:last.get(k);last.set(k,now);
      if(was===undefined||was===now||!seen(c))return;
      if(sweep)play(c,[{strokeDashoffset:a[0]-was+'px'},{strokeDashoffset:o+'px'}],{duration:700});
      else play(c,[{strokeDasharray:Math.max(.01,was)+'px '+L+'px'},{strokeDasharray:now+'px '+L+'px'}],{duration:fresh?700:460});
    });
    root.querySelectorAll('.bar:not(svg) i,.pbar i,.phases b,.wall .seg i.k').forEach((b,i)=>{
      const k=pk+'b'+i,w=b.style.width||'1',was=fresh?null:last.get(k);last.set(k,w);if(was===w||was===undefined||!seen(b))return;
      const f=was?parseFloat(was)/(parseFloat(w)||1):0;b.style.transformOrigin='0 50%';play(b,[{transform:`scaleX(${f})`},{transform:'none'}],{duration:620,delay:fresh?80+Math.min(i,8)*35:0})});
    if(fresh){
      root.querySelectorAll('.year').forEach(y=>play(y,[{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 -8px -8px -8px)'}],{duration:900}));
      root.querySelectorAll('svg.chart').forEach(c=>play(c,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:800,delay:80}));
    }
  }

  /* ---- moving between pages: the old one leaves one way, the new one follows it in ---- */
  let ghost=null,entered=0,running=[];
  function keep(){ /* a picture of the page as it was, taken the moment something is tapped */
    const v=view();if(!v)return;const r=v.getBoundingClientRect(),c=v.cloneNode(true);if(document.documentElement.classList.contains('sub')){const h=c.querySelector('.pagehead h1,.top h1'),o=v.querySelector('.pagehead h1,.top h1');if(h&&o.offsetHeight<2)h.remove();const ph=c.querySelector('.pagehead');if(ph)ph.style.margin='0'}if(under){const f=document.querySelector('#famslot');ghost={c,fc:f&&f.offsetHeight?f.cloneNode(true):null,h:r.height,sc:v.scrollTop,pad:getComputedStyle(v).padding,top:r.top,left:r.left,w:r.width,at:performance.now()};return}const o1=v.firstElementChild;if(o1&&Math.abs(o1.getBoundingClientRect().top-r.top)<1)c.firstElementChild.style.marginTop='0';const f=document.querySelector('#famslot'),q=f&&f.getBoundingClientRect(),fc=q&&q.height?f.cloneNode(true):null;if(fc&&document.documentElement.classList.contains('sub')){const m=fc.querySelector('[data-fam=more]');if(m)m.style.visibility='hidden'}if(fc&&fc.querySelector('#fam'))fc.querySelector('#fam').style.setProperty('display','grid','important');if(fc)fc.style.cssText+=`;display:block!important;position:absolute;margin:0;top:${q.top}px;left:${q.left-r.left}px;width:${q.width}px`;ghost={c,fc,h:r.height,sy:scrollY,sc:v.scrollTop,ft:q?q.top:0,top:r.top,left:r.left,w:r.width,at:performance.now()};
  }
  const parts=v=>{let k=[...v.children];for(let i=0;i<2&&k.length&&k.length<4;i++){const big=k.reduce((a,b)=>b.offsetHeight>a.offsetHeight?b:a);if(big.children.length<2||big.matches('.row,.ms,.p,svg,table'))break;k=k.flatMap(x=>x===big?[...x.children]:[x])}return k.filter(x=>x.offsetHeight&&seen(x)&&getComputedStyle(x).position!=='fixed'&&getComputedStyle(x).position!=='sticky').slice(0,14)};
  /* One rule everywhere: the three buttons, the compass, + and the menu bring things up from the bottom, and closing drops them back down.
     Tabs go sideways. Opening something inside a page goes sideways, and back undoes whichever it was. */
  let lifted=false,trail=[],viaMenu=false;const RISE={duration:340,easing:'cubic-bezier(.2,.85,.25,1)'},FALL={duration:230,easing:'cubic-bezier(.5,0,.9,.6)',fill:'both'};
  document.addEventListener('click',e=>{const b=e.target.closest('button,a,[role=button]');if(!b)return;if(b.closest('nav'))trail=[];const inMenu=!!b.closest('dialog.menu')||!!(b.closest('.sheet.on')&&(document.querySelector('#sTitle')||{}).textContent==='Menu');if(!under)viaMenu=inMenu;lifted=!!b.closest('.acts,dialog,.sheet,[data-fam=extra],.plus')},true);
  /* A page opened from a button sits in a panel two thirds high. The page it came from stays behind it, dimmed; tapping that closes the panel. */
  let under=null;const root=document.documentElement,nav=()=>document.querySelector('nav#nav,nav.tabs,nav#tabs');
  const leave=()=>{viaMenu=false;const p=window.Family&&Family.page&&Family.page();if(p)return p.back();const b=document.querySelector('#app:not([data-ghost] *)>.top.pg button');if(b)b.click()};
  function panel(on){
    if(on){if(under||!ghost)return;const g=document.createElement('div'),d=document.createElement('div');
      g.style.cssText=`position:fixed;z-index:0;top:0;left:${ghost.left}px;width:${ghost.w}px;height:100%;pointer-events:none`;ghost.c.style.cssText+=`;position:absolute;top:${ghost.top}px;left:0;right:0;margin:0`;g.append(ghost.c);if(ghost.fc)g.append(ghost.fc);flash(g);
      d.className='scrim';document.body.append(d);d.addEventListener('click',leave);play(d,[{opacity:0},{opacity:1}],{duration:RISE.duration});
      under={g,d,y:ghost.sy};root.classList.add('panel');const v=view();if(v)v.scrollTop=0;if(nav())nav().inert=true;return}
    if(!under)return;const u=under;under=null;root.classList.remove('panel');if(nav())nav().inert=false;u.g.remove();scrollTo(0,u.y);trail=[];
    const a=play(u.d,[{opacity:1},{opacity:0}],{duration:FALL.duration,fill:'both'});u.d.style.pointerEvents='none';setTimeout(()=>u.d.remove(),a?FALL.duration:0);
  }
  const deep=()=>!!(window.Family&&Family.page&&Family.page())||!!document.querySelector('#app:not([data-ghost] *)>.top.pg');
  const check=()=>{if(under&&(!deep()||document.body.classList.contains('full')))panel(false)};
  function enter(dir=1){
    const v=view(),now=performance.now();if(!v)return;
    if(dir===1){dir=lifted&&!under?'up':1;trail.push(dir)}else if(dir===-1)dir=trail.pop()==='up'?'down':-1;else if(dir==='next'||dir==='prev')dir=dir==='next'?1:-1;
    if(document.body.classList.contains('full')&&dir==='up')dir=1;lifted=false;
    const was=!!under;if(dir==='up'){if(under)dir=1;else panel(true)}if(dir==='down'&&!was)dir=-1;if(dir==='down'){panel(false);if(viaMenu&&was){viaMenu=false;setTimeout(()=>{if(!under&&window.Family&&Family.on.more)Family.on.more()},60)}}else check();
    if(off()||now-entered<60){ghost=null;return}entered=now;intent=null;before=null;
    running.forEach(a=>a.cancel());running=[];
    if(dir==='up'){ghost=null;[v,document.querySelector('#famslot')].forEach(x=>{const a=x&&x.offsetHeight&&play(x,[{transform:`translateY(${innerHeight*.67}px)`},{transform:'none'}],RISE);if(a)running.push(a)});return fill(v,false)}
    if(ghost&&now-ghost.at<700){
      const g=document.createElement('div'),down=dir==='down',c=ghost.c;g.className='ghost';
      if(was&&down){ /* an exact copy of the open panel drops away; .gpanel gives it the same styles */
        g.className='ghost gpanel gsub';g.style.cssText='position:fixed;inset:0;z-index:13;pointer-events:none;transform:translateY(0)';if(ghost.fc)g.append(ghost.fc);g.append(c);flash(g);c.scrollTop=ghost.sc}
      else if(was){ /* moving inside a panel */
        g.className='ghost gsub';g.style.cssText=`position:fixed;z-index:13;pointer-events:none;overflow:hidden;top:${ghost.top}px;left:${ghost.left}px;width:${ghost.w}px;height:${ghost.h}px`;
        c.style.cssText+=`;position:absolute;inset:0;margin:0;height:${ghost.h}px;max-width:none;overflow:hidden;box-sizing:border-box;padding:${ghost.pad};background:var(--page);`+(ghost.fc?'':'border-radius:22px 22px 0 0;');g.append(c);flash(g);c.scrollTop=ghost.sc}
      else{g.style.cssText=`position:fixed;z-index:0;pointer-events:none;overflow:hidden;top:0;left:${ghost.left}px;width:${ghost.w}px;height:100%`;c.style.cssText+=`;position:absolute;top:${ghost.top}px;left:0;right:0;margin:0`;g.append(c);flash(g)}
      const a=down?play(g,[{transform:'none'},{transform:`translateY(${innerHeight*.67+20}px)`}],FALL):play(g,[{opacity:1,transform:'none'},{opacity:0,transform:`translateX(${-dir*16}%)`}],{duration:130,easing:'ease-in',fill:'both'});
      setTimeout(()=>g.remove(),a?(down?235:135):0)}
    ghost=null;
    if(dir!=='down')parts(v).forEach((el,i)=>{const a=play(el,[{opacity:0,transform:`translateX(${dir*56}px)`},{opacity:1,transform:'none'}],{duration:400,delay:85+i*24});if(a)running.push(a)});
    if(dir!=='down')fill(v,true);
  }
  /* part of a page changes (another day, week, month or filter): only that part slides */
  function slide(els,dir){els.filter(seen).slice(0,14).forEach((el,i)=>play(el,[{opacity:0,transform:`translateX(${dir*38}px)`},{opacity:1,transform:'none'}],{duration:320,delay:i*18}))}

  /* ---- what was tapped, and where everything was ---- */
  let intent=null,before=null;const ROWS='.p,.ms,.row,.lcard,.rts>*,.list>*,.hb';
  const label=e=>{const n=e.querySelector('.nm,.t,b');return(e.dataset.id||'')+((n||e).textContent||'').trim().slice(0,40)};
  const rows=v=>{const m=new Map(),out=[];for(const e of v.querySelectorAll(ROWS)){if(out.length>60)break;if(e.parentElement.closest('.p,.ms,.lcard')||!seen(e))continue;const l=label(e),n=m.get(l)||0;m.set(l,n+1);out.push([l+'#'+n,e])}return out};
  document.addEventListener('click',e=>{
    const t=e.target,b=t.closest('button,a,[role=button],.tap'),v=view();if(!b||!v||t.closest('#drop'))return;
    if(b.closest('nav')){bounce=true;keep()}else if(b.closest('#fam,.acts,.top,#app,#view,.view,dialog,.sheet'))keep();
    const main=v.contains(b);intent=null;before=null;
    before={at:performance.now(),y:scrollY,rows:main||b.closest('dialog,.sheet')?new Map(rows(v).map(([k,x])=>[k,x.getBoundingClientRect().top])):new Map()};
    if(main){
      const g=b.closest('.seg,.pills.top'),c=b.closest('.circ'),d=b.dataset;
      if(g&&!b.closest('.wall')){const a=[...g.children],i=a.findIndex(x=>x.getAttribute('aria-pressed')==='true'),j=a.indexOf(b);if(j>=0&&i!==j)intent={at:performance.now(),kind:'after',sel:g.className.split(' ').map(x=>'.'+x).join(''),n:[...v.querySelectorAll('.seg,.pills.top')].indexOf(g),dir:j>i?1:-1}}
      else if(c&&d.a==='day'){const a=[...c.children],i=a.findIndex(x=>x.classList.contains('on')),j=a.indexOf(b);if(i!==j)intent={at:performance.now(),kind:'days',dir:j>i?1:-1}}
      else if(d.a==='wk')intent={at:performance.now(),kind:'week',dir:+d.v>0?1:-1};
      else if(d.a==='mo'||d.a==='fday')intent={at:performance.now(),kind:d.a==='mo'?'month':'food',dir:+d.d<0?-1:1};
      else if(b.id==='fPrev'||b.id==='fNext')intent={at:performance.now(),kind:'budget',dir:b.id==='fNext'?1:-1};
      if(b.matches('.tick,.box')||d.paid!==undefined){const r=b.getBoundingClientRect(),on=b.getAttribute('aria-pressed')==='true'&&!b.matches('.part');if(!on)mark={x:r.left+r.width/2,y:r.top+r.height/2,r:Math.max(13,Math.min(r.width,r.height)/2),at:performance.now(),a:d.a,id:d.id,e:d.e,s:d.s,wave:d.a==='tick'}}
      else if(d.a==='small'){const q=b.closest('.p').querySelector('.tick').getBoundingClientRect();if(b.getAttribute('aria-pressed')!=='true')mark={x:q.left+q.width/2,y:q.top+q.height/2,r:q.width/2,at:performance.now(),a:'tick',id:d.id,wave:true,small:true}}
    }
  },true);
  addEventListener('popstate',()=>{keep()},true);

  /* ---- finishing something: it pops and sends out a ring of dots ---- */
  let mark=null;
  function burst(m){
    const N=m.small?6:10,g=document.createElement('div');g.style.cssText=`position:fixed;z-index:30;left:${m.x}px;top:${m.y}px;width:0;height:0;pointer-events:none`;flash(g);const top=document.querySelector('dialog[open]:not([data-ghost])');if(top)top.append(g);
    for(let i=0;i<N;i++){const d=document.createElement('i'),a=i/N*Math.PI*2-Math.PI/2,s=i%2?5:7,q=m.r+(i%2?14:22);d.style.cssText=`position:absolute;width:${s}px;height:${s}px;margin:${-s/2}px;border-radius:50%;background:var(${i%2?'--grn':'--acc'})`;g.append(d);
      play(d,[{transform:`translate(${Math.cos(a)*m.r*.8}px,${Math.sin(a)*m.r*.8}px) scale(.4)`,opacity:1},{transform:`translate(${Math.cos(a)*q}px,${Math.sin(a)*q}px) scale(1)`,opacity:1,offset:.55},{transform:`translate(${Math.cos(a)*(q+5)}px,${Math.sin(a)*(q+5)}px) scale(0)`,opacity:0}],{duration:560})}
    setTimeout(()=>g.remove(),580);
  }
  const wave=v=>v.querySelectorAll('.circ button').forEach((b,i)=>play(b.querySelector('i'),[{transform:'none'},{transform:'translateY(-11px) scale(1.08)',offset:.4},{transform:'none'}],{duration:520,delay:180+i*55,easing:'ease-in-out',fill:'none'}));

  /* ---- after the page has been redrawn ---- */
  let queued=false;const redrawn=()=>{if(!queued){queued=true;queueMicrotask(()=>{queued=false;settle()})}};
  function settle(){
    check();const v=view(),now=performance.now();if(!v)return;const it=intent,bf=before,mk=mark;intent=before=mark=null;
    if(now-entered<60)return;fill(v,false);if(off())return;
    if(mk&&now-mk.at<700){
      const q=mk.id!==undefined?`[data-id="${CSS.escape(mk.id)}"]`:mk.e!==undefined?`[data-e="${mk.e}"][data-s="${mk.s}"]`:'',b=q&&v.querySelector(`[data-a="${mk.a}"]${q}`);
      if(!q||!b||b.getAttribute('aria-pressed')==='true'){burst(mk);if(b&&seen(b))play(b.querySelector('span')||b,[{transform:'scale(.6)'},{transform:'scale(1.18)',offset:.5},{transform:'none'}],{duration:420,easing:'ease-out'});
        if(mk.wave){const s=v.querySelector('.sect span');if(s&&/^(All done|(\d+) of \2 done)/.test(s.textContent))wave(v);else play(v.querySelector('.circ .on i'),[{transform:'scale(.82)'},{transform:'scale(1.1)',offset:.5},{transform:'none'}],{duration:400,delay:120})}}
    }
    if(it&&now-it.at<700){
      const kids=[...v.children];let els=[];
      if(it.kind==='days')els=kids.slice(kids.findIndex(x=>x.matches('.circ'))+1);
      else if(it.kind==='week')els=kids.slice(1).filter(x=>!x.querySelector('[data-a=wk]'));
      else if(it.kind==='budget')els=kids.slice(1);
      else if(it.kind==='month')els=[...v.querySelectorAll('.cal')];
      else if(it.kind==='food')els=kids.filter(x=>!x.matches('.top')).flatMap(x=>x.children.length>1?[...x.children]:[x]);
      else{const g=[...v.querySelectorAll('.seg,.pills.top')][it.n];if(under&&it.sel.includes('pills'))v.scrollTop=0;if(g)for(let n=g.nextElementSibling;n;n=n.nextElementSibling)els.push(n);const p=g&&[...g.children].find(x=>x.getAttribute('aria-pressed')==='true');if(p)play(p,[{transform:'scale(.9)'},{transform:'none'}],{duration:320,easing:SPRING})}
      return slide(els,it.dir);
    }
    if(!bf||now-bf.at>900||!bf.rows.size)return; /* rows glide to their new place, new ones fade in */
    for(const[k,e]of rows(v)){const t=e.getBoundingClientRect().top,o=bf.rows.get(k);
      if(o===undefined)play(e,[{opacity:0,transform:'scale(.97)'},{opacity:1,transform:'none'}],{duration:320,delay:90});
      else if(Math.abs(o-t)>2&&Math.abs(o-t)<innerHeight)play(e,[{transform:`translateY(${o-t}px)`},{transform:'none'}],{duration:380})}
  }

  /* ---- panels: rise, slide between steps, and drop away when closed ---- */
  let bounce=false;const title=s=>{const h=s.querySelector('h2,#sTitle,#lTitle');return h?h.textContent:''};
  const inner=s=>{let k=[...((s.querySelector('#sBody,.sbody>form,:scope>.in')||s).children)].filter(x=>!x.matches('.shead,.sbar'));if(k.length<3)k=k.flatMap(x=>x.children.length>1&&x.matches('div,form,section')?[...x.children]:[x]);return k.flatMap(x=>x.matches('.mg')?[...x.children]:[x]).slice(0,14)};
  let backing=0;document.addEventListener('click',e=>{if(e.target.closest('[data-a=sheetback],#sBack,[data-a=back]'))backing=performance.now()},true);
  function watch(s){
    let was='',open=false;const isOpen=()=>s.open===true||s.classList.contains('on');
    const look=()=>{const o=isOpen(),t=title(s);if(o&&open&&t!==was&&!s.matches('#cal')){const d=performance.now()-backing<500?-1:1;[s.querySelector('h2,#sTitle'),...inner(s)].forEach((e,i)=>play(e,[{opacity:0,transform:`translateX(${d*44}px)`},{opacity:1,transform:'none'}],{duration:320,delay:i*14}))}
      open=o;was=t};
    new MutationObserver(look).observe(s,{subtree:true,childList:true,attributes:true,attributeFilter:['open','class']});
  }
  const shut=HTMLDialogElement.prototype.close;
  HTMLDialogElement.prototype.close=function(...a){
    if(this.open&&!off()&&!this.dataset.ghost){
      const r=this.getBoundingClientRect(),c=this.cloneNode(true),y=this.scrollTop,from=this.querySelectorAll('input,textarea,select'),to=c.querySelectorAll('input,textarea,select');
      from.forEach((f,i)=>{try{if(f.type!=='file'&&to[i])to[i].value=f.value}catch(e){}});
      c.setAttribute('open','');c.style.cssText+=`;position:fixed;inset:auto;top:${r.top}px;left:${r.left}px;width:${r.width}px;height:${r.height}px;margin:0!important;border-radius:22px 22px 0 0!important;z-index:60;pointer-events:none;animation:none;box-sizing:border-box`;
      const s=document.createElement('div');s.style.cssText='position:fixed;inset:0;z-index:59;background:#0008;pointer-events:none';shut.apply(this,a);flash(s);flash(c);c.scrollTop=y;
      play(s,[{opacity:1},{opacity:0}],{duration:230,fill:'both'});play(c,[{transform:'none'},{transform:'translateY(100%)'}],{duration:230,easing:'cubic-bezier(.5,0,.9,.6)',fill:'both'});setTimeout(()=>{s.remove();c.remove()},235);return}
    return shut.apply(this,a)};

  /* ---- small things: tab icons, the + button, the top bar, folding lists ---- */
  document.addEventListener('click',e=>{const p=e.target.closest('nav .plus,nav .add');if(p)play(p.querySelector('svg'),[{transform:'none'},{transform:'rotate(90deg) scale(1.08)',offset:.6},{transform:'rotate(90deg)'}],{duration:380,fill:'none'});
    const m=e.target.closest('[data-fam=more]');if(m)m.querySelectorAll('svg').forEach(s=>play(s,[{transform:'none'},{transform:'scaleX(.55)',offset:.4},{transform:'none'}],{duration:320,easing:SPRING,fill:'none'}))});
  const tab=()=>{if(!bounce)return;bounce=false;const s=document.querySelector('nav [aria-current=page] svg,nav [aria-current=true] svg');play(s,[{transform:'scale(.72)'},{transform:'scale(1.16)',offset:.5},{transform:'none'}],{duration:400,easing:'ease-out'})};
  document.addEventListener('toggle',e=>{const d=e.target;if(d.tagName==='DETAILS'&&d.open)[...d.children].slice(1,12).forEach((x,i)=>play(x,[{opacity:0,transform:'translateY(-10px)'},{opacity:1,transform:'none'}],{duration:300,delay:i*28}))},true);
  const month=(el,dir)=>play(el,dir?[{opacity:0,transform:`translateX(${dir*46}px)`},{opacity:1,transform:'none'}]:[{opacity:0,transform:'scale(.92)'},{opacity:1,transform:'none'}],{duration:300});

  /* ---- swapping apps: they sit side by side, Habits, Loaded, Money ---- */
  const ORDER={plan:0,loaded:1,money:2},me=ORDER[document.documentElement.dataset.app];let came=null;
  try{const f=sessionStorage.getItem('app-from');sessionStorage.setItem('app-from',me);if(f!==null&&+f!==me)came=me>+f?1:-1}catch(e){}
  if(came)document.documentElement.dataset.came=came>0?'right':'left';let native=false;
  addEventListener('pagereveal',e=>{if(e.viewTransition){native=true;const end=()=>{delete document.documentElement.dataset.came};e.viewTransition.finished.then(end,end);e.viewTransition.ready.catch(()=>{});e.viewTransition.updateCallbackDone.catch(()=>{})}});
  addEventListener('pageswap',e=>{const t=e.viewTransition;if(t)for(const k of['ready','finished','updateCallbackDone'])t[k].catch(()=>{})});
  addEventListener('pageshow',e=>{if(e.persisted)try{const f=+sessionStorage.getItem('app-from');sessionStorage.setItem('app-from',me);if(f!==me)document.documentElement.dataset.came=me>f?'right':'left'}catch(x){}});

  const start=()=>{
    document.querySelectorAll('#view,#app,.view').forEach(v=>new MutationObserver(redrawn).observe(v,{childList:true}));
    document.querySelectorAll('dialog,.sheet').forEach(watch);
    const ms=[...document.querySelectorAll('.sheet')];if(ms.length){const d=document.createElement('div');d.className='scrim ms';ms[0].before(d);d.addEventListener('click',()=>{const s=ms.filter(x=>x.classList.contains('on')).pop();if(s)s.querySelector('#sBack,#lCancel').click()})}
    new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{if(n.nodeName==='DIALOG'&&!n.dataset.ghost)watch(n)}))).observe(document.body,{childList:true});
    const v=view();if(v)requestAnimationFrame(()=>{if(performance.now()-entered<60)return;if(came&&!native)parts(v).forEach((el,i)=>play(el,[{opacity:0,transform:`translateX(${came*56}px)`},{opacity:1,transform:'none'}],{duration:400,delay:i*24}));fill(v,true)});
  };
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
  const done=el=>{if(off()||!el)return;const r=el.getBoundingClientRect();burst({x:r.left+r.width/2,y:r.top+r.height/2,r:r.width/2});play(el,[{transform:'scale(.6)'},{transform:'scale(1.18)',offset:.5},{transform:'none'}],{duration:420,easing:'ease-out'})};
  return{enter,tab,month,done,off};
})();
