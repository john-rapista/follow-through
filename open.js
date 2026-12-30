/* The opening: a fine line draws the two door panels as they travel, white from above and mint from below. They meet, colour fills them, then the symbol glides up to its place at the top left.
   Plays when the app is opened fresh, or after half an hour away. Not between the three apps, not during a workout, not when the phone asks for less motion.
   It never blocks a tap: touching the screen finishes it at once. */
(()=>{
  const root=document.documentElement,KEY='followthrough.hello';let seen=1,live=null;
  try{seen=sessionStorage.getItem(KEY);sessionStorage.setItem(KEY,'1');live=localStorage.getItem('loaded.live')}catch(e){}
  /* a fresh start goes straight back to a workout in progress, or to the app with something half typed */
  if(!seen&&root.dataset.app==='plan'&&!location.hash){let to=live?'loaded':'';try{const d=JSON.parse(localStorage.getItem('followthrough.draft'));if(d&&Date.now()-d.at<432e5&&d.app!=='plan')to=d.app}catch(e){}if(to==='loaded'||to==='money'){root.style.visibility='hidden';return location.replace(to+'.html')}}
  if(!Element.prototype.animate)return;
  const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,now=!(seen||live||document.hidden||calm());
  const hello=()=>{
  const css=document.createElement('style');
  css.textContent=`#hello,#hello *{visibility:visible!important}#hello{position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden}#hello .v{position:absolute;inset:0;background:#0b1f44}
#hello svg{position:absolute;left:50%;top:50%;width:200px;height:200px;margin:-100px 0 0 -100px;transform-origin:50% 50%;overflow:visible;fill:none;stroke:none}#hello path{stroke-width:1.1;fill-opacity:0;stroke-dasharray:1;stroke-dashoffset:1}
html.hello #fam [data-fam=extra] .jn{opacity:0}`;
  const box=document.createElement('div');box.id='hello';box.setAttribute('aria-hidden','true');
  box.innerHTML='<div class="v"></div><svg viewBox="0 0 100 100"><rect width="100" height="100" rx="22.5" fill="#0b1f44"/><g transform="translate(14 14) scale(.72)"><path pathLength="1" fill="#fff" stroke="#fff" d="M46 8V80H22V32A24 24 0 0 1 46 8Z"/><path pathLength="1" fill="#62d3a7" stroke="#62d3a7" d="M54 20H78V68A24 24 0 0 1 54 92Z"/></g></svg>';
  const veil=box.firstChild,sym=box.lastChild,run=[],wait=ms=>new Promise(r=>setTimeout(r,ms));let over=false;
  const strip=()=>document.querySelectorAll('meta[name=theme-color]').forEach(m=>m.content='#0b1f44');
  const back=()=>{if(window.dimTop)dimTop()};
  const end=()=>{if(over)return;over=true;run.forEach(a=>{try{a.cancel()}catch(e){}});box.remove();css.remove();root.classList.remove('hello');back();removeEventListener('pointerdown',end,true);removeEventListener('keydown',end,true)};
  const go=(el,f,o)=>{const a=el.animate(f,{fill:'both',...o});run.push(a);return a.finished.catch(()=>{})};
  const ready=new Promise(r=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',r,{once:true}):r());
  async function play(drawn){
    root.classList.add('hello');document.head.append(css);root.append(box);strip();ready.then(()=>{if(!over)strip()});
    addEventListener('pointerdown',end,true);addEventListener('keydown',end,true);setTimeout(end,5000);
    const p=[...sym.querySelectorAll('path')];
    if(drawn){p.forEach(x=>{x.style.fillOpacity=1;x.style.strokeWidth=0});await wait(120)}
    else{p.forEach((x,i)=>{go(x,[{transform:`translateY(${i?44:-44}px)`},{transform:'translateY(0px)'}],{duration:820,easing:'cubic-bezier(.3,0,.1,1)'});go(x,[{strokeDashoffset:1},{strokeDashoffset:0}],{duration:680,easing:'cubic-bezier(.5,0,.3,1)'});go(x,[{fillOpacity:0},{fillOpacity:1}],{duration:360,delay:660,easing:'ease-in-out'});go(x,[{strokeWidth:1.1},{strokeWidth:0}],{duration:300,delay:760})});await wait(1140)}
    await ready;if(over)return;
    const t=document.querySelector('#fam [data-fam=extra] .jn svg'),r=t&&t.getBoundingClientRect(),D=720,E='cubic-bezier(.65,0,.15,1)';
    go(veil,[{opacity:1},{opacity:0}],{duration:D*.82,delay:40,easing:'ease-in-out'});setTimeout(back,D*.45);
    if(r&&r.width)await go(sym,[{transform:'none'},{transform:`translate(${r.left+r.width/2-innerWidth/2}px,${r.top+r.height/2-innerHeight/2}px) scale(${r.width/200})`}],{duration:D,easing:E});
    else await go(sym,[{opacity:1},{opacity:0}],{duration:D*.7});
    end()}
  /* locked: the keypad comes first, then the door opens */
  if(root.dataset.locked===undefined)play();else{const o=new MutationObserver(()=>{if(root.dataset.locked===undefined){o.disconnect();play(true)}});o.observe(root,{attributes:true,attributeFilter:['data-locked']})}
  };
  if(now)hello();
  /* and again when you come back after half an hour or more, unless you were in the middle of something */
  let left=0;document.addEventListener('visibilitychange',()=>{if(document.hidden){left=Date.now();return}const away=left&&Date.now()-left;left=0;let busy=null;try{busy=localStorage.getItem('loaded.live')||localStorage.getItem('followthrough.draft')}catch(e){}
    if(away>=18e5&&!busy&&!calm()&&!document.querySelector('dialog[open]:not(#ftlock),.sheet.on,#hello'))hello()});
})();
