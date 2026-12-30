/* Forms that behave like a phone app: Save sits at the top right, and anything half typed is kept if the app is closed,
   then put back when it opens again. A draft stays on this device, is never synced, and goes away once you save or go back. */
window.Draft=(()=>{
  const app=document.documentElement.dataset.app,K='followthrough.draft',MAX=12*36e5,rd=()=>{try{return JSON.parse(localStorage.getItem(K))}catch(e){return null}},wr=v=>{try{v?localStorage.setItem(K,JSON.stringify(v)):localStorage.removeItem(K)}catch(e){}};
  const money=app==='money',box=()=>money?[...document.querySelectorAll('.sheet.on')].pop():document.getElementById('sheet'),isOpen=b=>!!b&&(money?b.classList.contains('on'):b.open);
  const NO=/^(Private sync|Load|Paste|Bank|App lock|Menu)/i,title=b=>(b.querySelector('#sTitle,#lTitle,.shead h2,h2')||{}).textContent||'';
  const fields=b=>[...b.querySelectorAll('input,select,textarea,output')].filter(e=>!e.matches('[type=password],[type=file],[type=search],[type=button],[type=submit]'));
  const name=e=>e.id||e.name||e.dataset.f||e.dataset.t||'',val=e=>/^(checkbox|radio)$/.test(e.type)?e.checked:e.value;
  const MAIN='.btn[data-a$=save]:not([data-a=pastesave],[data-a=syncsave]),.b.p:is([data-a=saveex],[data-a=savemeas],[data-a=finish2],[data-a=fsave],[data-a=eadd],[data-a=mealsave2],[data-a=tgsave],[data-a=keysave])';
  let ask=null,back=null,dirty=false,quiet=false,t=0;

  /* ---- keeping what is typed ---- */
  function keep(){clearTimeout(t);const b=box();if(!dirty||quiet||!isOpen(b)||NO.test(title(b))||!ask)return;const re=ask(b),f=fields(b);if(!re||!f.length)return;wr({app,re,title:title(b),at:Date.now(),v:f.map((e,i)=>[name(e)||'#'+i,val(e)])})}
  const drop=()=>{dirty=false;clearTimeout(t);const d=rd();if(d&&d.app===app)wr(null)};
  const typed=e=>{const b=box();if(quiet||!isOpen(b)||!b.contains(e.target)||!e.target.matches('input,select,textarea'))return;dirty=true;clearTimeout(t);t=setTimeout(keep,250);bar()};
  addEventListener('input',typed,true);addEventListener('change',typed,true);
  addEventListener('click',e=>{const b=box();if(dirty&&isOpen(b)&&b.contains(e.target)){clearTimeout(t);t=setTimeout(keep,250)}},true);
  document.addEventListener('submit',()=>setTimeout(()=>{drop();bar()},150));
  addEventListener('pagehide',keep);document.addEventListener('visibilitychange',()=>{if(document.hidden)keep()});

  /* ---- putting it back ---- */
  function fill(b,v){const f=fields(b),m=new Map(v);const put=()=>fields(b).forEach((e,i)=>{const k=name(e)||'#'+i;if(!m.has(k))return;const x=m.get(k);if(val(e)===x)return;if(typeof x==='boolean')e.checked=x;else e.value=x;if(e.tagName!=='OUTPUT'){e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}});put();put()}
  function resume(){const d=rd();if(!d)return;if(Date.now()-d.at>MAX)return wr(null);if(d.app!==app||!back||isOpen(box()))return;
    quiet=true;try{back(d.re)}catch(e){quiet=false;return wr(null)}
    setTimeout(()=>{const b=box();if(isOpen(b)&&title(b)===d.title){fill(b,d.v);dirty=true}else wr(null);quiet=false;if(dirty){keep();bar();try{toast('Picked up where you left off')}catch(e){}}},money?340:60)}

  /* ---- Save at the top ---- */
  function bar(){const b=box();if(!isOpen(b)||b.id==='logSheet')return;
    if(money){const s=b.querySelector('.sbar'),f=[...b.querySelectorAll('form')].filter(x=>x.querySelector('[type=submit]')),u=s.querySelector('.undoBtn');let x=s.querySelector('.ts');const show=dirty&&f.length===1;
      if(show&&!x){x=document.createElement('button');x.className='ts';x.type='button';x.textContent='Save';x.onclick=()=>b.querySelector('form').requestSubmit();s.append(x)}if(!show&&x)x.remove();if(u)u.style.display=show?'none':'';return}
    const h=b.querySelector('.shead'),m=b.querySelector(MAIN);if(!h||!m||h.querySelector('.ts'))return;const x=document.createElement('button');x.className='ts';x.type='button';x.textContent=/^(Add|Save|Switch)\b/.exec(m.textContent.trim())?.[1]||'Save';x.onclick=e=>{e.stopPropagation();m.click()};h.append(x);h.classList.add('has');
    m.style.setProperty('display','none','important');b.querySelectorAll('[data-a=close]').forEach(c=>{if(c.textContent.trim()==='Cancel')c.style.setProperty('display','none','important')})}
  const css=document.createElement('style');css.textContent='.shead.has:not(#x){grid-template-columns:64px 1fr 64px!important}.shead .ts:not(#x),.sbar .ts:not(#x){width:auto!important;min-width:60px;min-height:44px!important;padding:0 10px 0 6px!important;border:0;background:none!important;box-shadow:none!important;color:var(--acc)!important;font:700 17.5px var(--ff)!important;justify-self:end;text-align:right!important;place-items:center end!important}';document.head.append(css);

  function start(){
    if(money){const o=new MutationObserver(()=>{const open=isOpen(box());if(!open&&!quiet)drop();bar()});document.querySelectorAll('.sheet').forEach(s=>o.observe(s,{attributes:true,attributeFilter:['class']}));
      new MutationObserver(()=>{const d=rd(),b=box();if(!quiet&&dirty&&d&&isOpen(b)&&title(b)!==d.title)drop();bar()}).observe(document.getElementById('sBody'),{childList:true})}
    else{const b=box();b.addEventListener('close',()=>{if(!quiet)drop()});new MutationObserver(()=>{if(quiet)return bar();const d=rd();if(dirty&&d&&d.title!==title(b))drop();bar()}).observe(b,{childList:true,subtree:true})}
    resume()}
  return{on(a,r){ask=a;back=r;setTimeout(start,0)}}
})();
