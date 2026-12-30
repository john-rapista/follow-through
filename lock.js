/* One lock for all three apps: a PIN, and Face ID or a fingerprint if the device has it.
   Runs before anything is drawn, so nothing shows while it is locked. The PIN is never stored, only a scrambled check of it.
   The app never sees a face or a fingerprint: the device only answers yes or no. */
window.Lock=(()=>{
  const K='followthrough.lock',FK='followthrough.lockfails',OLD='mlt-pin',SEEN='ft-open',WIPE='ft-wipe',root=document.documentElement;
  const rd=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},wr=(k,v)=>{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))};
  const ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);v===null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch(e){return null}};
  /* Forgot PIN: clears this app before anything loads. Only its own records, never those of another app on the same address. */
  if(ss(WIPE)){ss(WIPE,null);try{Object.keys(localStorage).filter(k=>/^(followthrough\.|loaded\.|mlt-)/.test(k)).forEach(k=>localStorage.removeItem(k))}catch(e){}}

  const css=document.createElement('style');css.textContent=`html:is([data-locked],[data-cover]) body>:not(#ftlock),html:is([data-locked],[data-cover]) body>:not(#ftlock) *{visibility:hidden!important}
dialog#ftlock:not(#x){position:fixed;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;padding:env(safe-area-inset-top,0px) 24px calc(env(safe-area-inset-bottom,0px) + 12px)!important;border:0!important;border-radius:0!important;box-sizing:border-box;background:var(--page,Canvas)!important;color:var(--text1,CanvasText);animation:none!important;overflow:hidden!important;overscroll-behavior:none;text-align:center;touch-action:manipulation}
dialog#ftlock[open]:not(#x){display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px}#ftlock::backdrop{background:var(--page,Canvas)!important;animation:none!important}
#ftlock h2:not(#x){margin:0!important;font:750 25px/1.2 var(--ff,system-ui)!important;letter-spacing:-.02em;min-height:30px}#ftlock p{margin:0;max-width:320px;min-height:22px;font:400 16px/1.4 var(--ff,system-ui);color:var(--text2,GrayText)}
#ftlock .pd{display:flex;gap:20px;margin:14px 0 6px}#ftlock .pd i{width:14px;height:14px;border-radius:50%;box-sizing:border-box;border:2px solid var(--text2,GrayText)}#ftlock .pd i.f{background:var(--acc,#1d5fd6);border-color:var(--acc,#1d5fd6)}
#ftlock .pk{display:grid;grid-template-columns:repeat(3,1fr);width:min(100%,318px)}#ftlock button:not(#x){border:0;background:none;box-shadow:none;color:var(--text1,CanvasText);font:600 18px/1.2 var(--ff,system-ui);min-height:50px;padding:0 14px;border-radius:14px;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
#ftlock .pk button:not(#x){font-size:32px;font-weight:500;height:min(76px,11dvh);min-height:52px}#ftlock .pk button:active:not(#x){background:var(--panel,#8883)}#ftlock .pk svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;vertical-align:middle}
#ftlock .bio:not(#x){color:var(--acc,#1d5fd6)}#ftlock .fgt:not(#x){font-weight:500;font-size:16px;color:var(--text2,GrayText)}#ftlock .go:not(#x){width:100%;max-width:340px;background:var(--acc,#1d5fd6);color:var(--onacc,#fff);font-weight:700}#ftlock .no:not(#x){width:100%;max-width:340px;background:none;box-shadow:inset 0 0 0 1.5px var(--rule,#8886)}`;
  document.head.append(css);

  /* ---- PIN ---- */
  const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''),rnd=n=>crypto.getRandomValues(new Uint8Array(n)),enc=s=>new TextEncoder().encode(s);
  async function hash(p,salt){const k=await crypto.subtle.importKey('raw',enc(p),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc(salt),iterations:150000},k,256))}
  const on=()=>!!rd(K),old=()=>rd(OLD);

  /* ---- Face ID, Touch ID or fingerprint, through the device's own screen lock ---- */
  const ua=navigator.userAgent,DEV=/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'iPad':/Android/.test(ua)?'Android':/Mac/.test(ua)?'Mac':'this device';
  const BIO={iPhone:'Face ID',iPad:'Face ID or Touch ID',Android:'fingerprint or face',Mac:'Touch ID'}[DEV]||'device unlock';
  let S,note='',work=false,able=false,ctl=null;const PK=window.PublicKeyCredential;
  /* the real iPhone app asks for Face ID itself and only answers yes or no */
  const NF=window.webkit?.messageHandlers?.janusFace;
  if(NF)NF.postMessage('can').then(v=>{able=v===true;draw();if(S)draws();auto()},()=>{});
  else if(PK&&PK.isUserVerifyingPlatformAuthenticatorAvailable)PK.isUserVerifyingPlatformAuthenticatorAvailable().then(v=>{able=v;draw();if(S)draws()},()=>{});
  const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  async function bioAdd(){if(NF){if(await NF.postMessage('ask')!==true)throw Error('no');const r=rd(K);r.bio='app';return wr(K,r)}const c=await navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:'Janus'},user:{id:rnd(16),name:'Janus lock ('+DEV+')',displayName:'Janus lock ('+DEV+')'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'discouraged',userVerification:'required'},timeout:60000}});
    const r=rd(K);r.bio=b64(c.rawId);wr(K,r)}
  async function bioAsk(){const r=rd(K);if(!r||!r.bio)return false;if(NF){try{return await NF.postMessage('ask')===true}catch(e){return false}}if(ctl)ctl.abort();const me=ctl=new AbortController(),ch=rnd(32);
    try{const c=await navigator.credentials.get({signal:me.signal,publicKey:{challenge:ch,allowCredentials:[{type:'public-key',id:un(r.bio),transports:['internal']}],userVerification:'required',timeout:60000}});
      const d=JSON.parse(new TextDecoder().decode(c.response.clientDataJSON)),f=new Uint8Array(c.response.authenticatorData)[32];
      return b64(c.rawId)===r.bio&&d.type==='webauthn.get'&&d.challenge.replace(/-/g,'+').replace(/_/g,'/')===b64(ch).replace(/=+$/,'')&&!!(f&4)}
    catch(e){return false}finally{if(ctl===me)ctl=null}}

  /* ---- the keypad ---- */
  let D,locked=false,mode='',buf='',first='',busy=false,tried=false,say='',done=null,tick;
  const sm=window.HTMLDialogElement&&HTMLDialogElement.prototype.showModal;
  if(sm)HTMLDialogElement.prototype.showModal=function(){sm.call(this);const a=document.activeElement;if(a&&a!==this&&this.contains(a)&&!a.matches("input,textarea,select")){this.tabIndex=-1;this.focus({preventScroll:true})}if(locked&&D&&this!==D)raise()};
  function make(){if(D||!document.body)return;D=document.createElement('dialog');D.id='ftlock';D.dataset.ghost=1;D.setAttribute('aria-label','App lock');document.body.append(D);
    D.addEventListener('cancel',e=>{e.preventDefault();if(!locked)quit()});D.addEventListener('close',e=>{e.stopPropagation();if(locked&&!D.open)raise()});
    D.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-l]');if(b&&!busy)act(b.dataset.l)})}
  function raise(){make();if(!D)return;if(D.open)D.close();sm.call(D);const a=document.activeElement;if(a&&D.contains(a))a.blur()}
  const wait=()=>{const f=rd(FK);return f&&f.until>Date.now()?Math.min(600,Math.ceil((f.until-Date.now())/1000)):0};
  const T={unlock:'Enter your PIN',check:'Enter your PIN',adopt:'Enter your Money PIN',set1:'Choose a 4-digit PIN',set2:'Enter it again'};
  function draw(){if(!D||!D.open)return;const r=rd(K)||{},w=wait();clearTimeout(tick);
    if(mode==='forgot'){D.innerHTML=`<h2>Forgot your PIN?</h2><p>${r.bio?'Go back and use '+BIO+', then change your PIN in the menu under App lock.':'The PIN cannot be recovered.'}</p><p>The only other way in is to erase Habits, Loaded and Money from this device. You can bring them back from Private sync or your backup files. Without either, they are gone.</p><button type="button" class="go" data-l="back">Go back</button><button type="button" class="no" data-l="erase">Erase from this device</button>`;return}
    if(mode==='sure'){D.innerHTML=`<h2>Erase all three apps?</h2><p>This removes your habits, workouts, meals and money records from this device. It cannot be undone.</p><button type="button" class="go" data-l="back">Keep my data</button><button type="button" class="no" data-l="wipe">Yes, erase everything</button>`;return}
    const bio=r.bio&&able&&(mode==='unlock'||mode==='check'),msg=w?'Too many tries. Wait '+(w>90?Math.ceil(w/60)+' minutes':w+' seconds')+'.':say;
    D.innerHTML=`<h2>${T[mode]}</h2><div class="pd" role="img" aria-label="${buf.length} of 4 digits entered">${[0,1,2,3].map(i=>`<i class="${i<buf.length?'f':''}"></i>`).join('')}</div><p role="status">${msg}</p><div class="pk">${[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button" data-l="${n}">${n}</button>`).join('')}<span></span><button type="button" data-l="0">0</button><button type="button" data-l="del" aria-label="Delete"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9l-6-7zM12 9.500l5 5M17 9.500l-5 5"/></svg></button></div>${bio?`<button type="button" class="bio" data-l="bio">Use ${BIO}</button>`:''}<button type="button" class="fgt" data-l="${locked?'forgot':'quit'}">${locked?'Forgot PIN?':'Cancel'}</button>`;
    if(w)tick=setTimeout(draw,1000)}
  const open=(m,text='')=>{mode=m;buf='';say=text;if(!D||!D.open)raise();draw()};
  const hide=()=>{clearTimeout(tick);mode='';buf='';first='';say='';if(D&&D.open)D.close()},quit=()=>{const f=done;done=null;hide();if(f)f(false)};
  const fine=()=>{wr(FK,null);if(locked){locked=false;delete root.dataset.locked;done=null;hide();seen();draws()}else{const f=done;done=null;hide();if(f)f(true)}};
  function act(k){
    if(k==='quit')return quit();if(k==='forgot'){mode='forgot';return draw()}if(k==='back')return open('unlock');if(k==='erase'){mode='sure';return draw()}
    if(k==='wipe'){busy=true;const go=()=>{ss(SEEN,null);ss(WIPE,'1');location.reload()};let gone=false;const once=()=>{if(!gone){gone=true;go()}};setTimeout(once,1500);
      if('serviceWorker'in navigator)navigator.serviceWorker.getRegistration().then(r=>r&&r.pushManager&&r.pushManager.getSubscription()).then(s=>s&&s.unsubscribe()).then(once,once);else once();return}
    if(k==='bio')return bio(true);key(k)}
  async function bio(tap){tried=true;say='';const ok=await bioAsk();if(!mode||(mode!=='unlock'&&mode!=='check'))return;if(ok)return fine();if(tap){say='That did not work. Enter your PIN.';draw()}}
  async function key(k){if(busy||!T[mode])return;if(k==='del'){buf=buf.slice(0,-1);return draw()}if(wait())return draw();if(buf.length>3)return;say='';buf+=k;draw();if(buf.length<4)return;
    const p=buf;busy=true;try{
      if(mode==='set1'){first=p;await new Promise(r=>setTimeout(r,140));busy=false;return open('set2')}
      if(mode==='set2'){if(p!==first){busy=false;return open('set1','Those did not match. Try again.')}const salt=hex(rnd(16)),h=await hash(p,salt);wr(K,{after:5,...rd(K),salt,h});return fine()}
      const r=mode==='adopt'?old():rd(K);if(mode==='adopt'&&!r){busy=false;return open('set1')}
      if(!r||await hash(p,r.salt)===r.h){if(mode==='adopt'&&r){wr(K,{after:5,salt:r.salt,h:r.h});wr(OLD,null)}return fine()}
      const f=rd(FK)||{n:0};f.n++;if(f.n>=5)f.until=Date.now()+Math.min(600,30*2**(f.n-5))*1000;wr(FK,f);buf='';say='Wrong PIN. Try again.';draw()
    }catch(e){buf='';say='Something went wrong. Try again.';draw()}finally{busy=false}}
  /* the keyboard on a Mac works too; nothing typed reaches the page behind */
  addEventListener('keydown',e=>{if(!D||!D.open||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='Tab'||e.key==='Enter'||e.key===' '){e.stopImmediatePropagation();return}e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(/^\d$/.test(e.key))key(e.key);else if(e.key==='Backspace')key('del');else if(e.key==='Escape'&&!locked)quit()},true);

  /* ---- when to ask ---- */
  const seen=()=>{if(!locked)ss(SEEN,String(Date.now()))};
  const fresh=()=>{const r=rd(K),t=+ss(SEEN),d=Date.now()-t;return!!t&&d>=0&&d<Math.max((r.after??5)*6e4,4000)};
  const auto=()=>{const r=rd(K);if(!locked||tried||mode!=='unlock'||!r||!r.bio||document.hidden)return;tried=true;setTimeout(()=>{if(locked&&!document.hidden)bio(false)},350)};
  function lock(){if(done){const f=done;done=null;f(false)}locked=true;tried=false;root.dataset.locked='';ss(SEEN,null);if(document.body){open('unlock');auto()}else document.addEventListener('DOMContentLoaded',()=>{if(locked){open('unlock');auto()}},{once:true})}
  function look(){delete root.dataset.cover;if(!on()||locked)return auto();fresh()?seen():lock()}
  if(on())fresh()?seen():lock();
  document.addEventListener('visibilitychange',()=>{if(!on())return;if(document.hidden){seen();root.dataset.cover='';if(!ctl)tried=false}else look()});
  addEventListener('pageshow',e=>{if(e.persisted)look()});setInterval(()=>{if(on()&&!document.hidden)seen()},15000);

  /* ---- the settings screen, the same as Reminders ---- */
  const ask=m=>new Promise(r=>{done=r;open(m)});
  /* proving it is you: Face ID first, so a forgotten PIN can be changed */
  const prove=async()=>{const r=rd(K);if(r.bio&&able&&await bioAsk())return true;return ask('check')};
  const state=()=>{const r=rd(K);return r?(r.bio?BIO[0].toUpperCase()+BIO.slice(1)+' and PIN':'PIN'):'Off'};
  const fresh2=()=>document.querySelectorAll('[data-lock] small').forEach(x=>x.textContent=state());
  function draws(){fresh2();if(!S||!S.open)return;const r=rd(K),y=S.scrollTop,cap=BIO[0].toUpperCase()+BIO.slice(1);
    S.innerHTML=`<div class="shead"><button type="button" data-s="close" aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><h2>App lock</h2></div>`+(note?`<p role="status"><b>${note}</b></p>`:'')+(!r?
      `<p>One lock for Habits, Loaded and Money on this device. You choose a PIN first${able?', then you can add '+BIO:''}.</p>${old()?'<p>You already have a PIN in Money. It becomes the PIN for all three.</p>':''}<button type="button" class="go2" data-s="on">Turn on</button>`:
      `<div class="mg">${able||r.bio?`<div class="rr"><span class="mrow"><span class="mt"><b>${cap}</b><small>${r.bio?'Asks as soon as you open the app':'Quicker than the PIN'}</small></span></span><button type="button" class="sw" role="switch" data-s="bio" aria-checked="${!!r.bio}" aria-label="${cap}" ${work?'disabled':''}></button></div>`:''}</div><h3>Ask again after I leave the app</h3><div class="nn">${[[0,'Straight away'],[1,'1 minute'],[5,'5 minutes'],[15,'15 minutes']].map(([v,n])=>`<button type="button" data-s="a${v}" aria-pressed="${(r.after??5)===v}">${n}</button>`).join('')}</div><h3>PIN</h3><div class="two2"><button type="button" class="go2 q" data-s="change">Change PIN</button><button type="button" class="go2 q" data-s="now">Lock now</button></div><button type="button" class="go2 q" data-s="off">Turn off the lock</button>`)+
      `<p class="end">This keeps out someone who picks up your phone while it is unlocked. Your phone’s own passcode is still your main protection. The app never sees your face or fingerprint. Set this up once on each device.</p>`;
    S.scrollTop=y}
  async function press(c){note='';
    if(c==='close'){const off=matchMedia('(prefers-reduced-motion:reduce)').matches||!S.animate,end=()=>{S.dataset.ghost=1;S.close();delete S.dataset.ghost;fresh2()};if(off)return end();S.animate([{transform:'none'},{transform:'translateX(100%)'}],{duration:220,easing:'cubic-bezier(.5,0,.9,.6)'}).onfinish=end;return}
    if(c==='on'){if(await ask(old()?'adopt':'set1')){seen();note=able?'The lock is on. Now add '+BIO+' below.':'The lock is on.'}return draws()}
    if(!on())return draws();
    if(c==='bio'){const r=rd(K);if(r.bio){r.bio=null;wr(K,r);note=(DEV==='iPhone'||DEV==='iPad'||DEV==='Mac')?'Off. You can also delete the saved passkey in the Passwords app.':'Off.'}else{work=true;draws();try{await bioAdd();note='Done. It will ask next time you open the app.'}catch(e){note='It was not added. Try again, or keep using your PIN.'}work=false}return draws()}
    if(c[0]==='a'){const r=rd(K);r.after=+c.slice(1);wr(K,r);return draws()}
    if(c==='now'){S.dataset.ghost=1;S.close();delete S.dataset.ghost;return lock()}
    if(c==='change'){if(await prove()&&await ask('set1'))note='Your PIN has changed.';return draws()}
    if(c==='off'){if(await prove()){wr(K,null);wr(FK,null);note='The lock is off.'}return draws()}}
  function settings(){if(!S){S=document.createElement('dialog');S.id='lks';document.body.append(S);S.addEventListener('click',e=>{e.stopPropagation();if(e.target===S)return press('close');const b=e.target.closest('[data-s]');if(b&&!b.disabled)press(b.dataset.s)});S.addEventListener('close',e=>e.stopPropagation());S.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();press('close')})}
    note='';S.showModal();draws();S.scrollTop=0;if(document.activeElement&&S.contains(document.activeElement))document.activeElement.blur()}
  document.addEventListener('click',e=>{if(e.target.closest('[data-lock]')){e.preventDefault();e.stopPropagation();settings()}},true);
  return{on,state,lock};
})();
