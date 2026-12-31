/* Fills in the widgets of the iPhone app, and picks up circles ticked on them. Does nothing in a browser.
   Everything stays on the phone: the app keeps a small copy that its widgets can read. */
(()=>{
  const W=window.webkit?.messageHandlers?.janusWidget;if(!W)return;
  const home=document.documentElement.dataset.app==='plan',KEY='followthrough.data',RAW=[KEY,'loaded.data','mlt-state','followthrough.remind','followthrough.bills'];
  const SHORT=[[/gym/i,'Gym'],[/^read/i,'Read'],[/spent|spending/i,'Log spending'],[/savings/i,'Move savings'],[/english/i,'English'],[/study/i,'Study'],[/someone who matters/i,'Quality time'],[/somewhere new/i,'Something new']];
  const short=n=>(SHORT.find(x=>x[0].test(n))||[,n])[1];
  function snap(){const C=window.Core,t=C.today(),S=C.startDate(),E=C.endDate(),hs=C.habits(),days=[];
    for(let i=0;i<8;i++){const d=C.add(t,i),msg=!hs.length?'Open Janus to make your plan':d<S?'Your plan starts '+C.fmt(S,{weekday:'long',day:'numeric',month:'long'}):d>E?'That was your year':'';
      if(msg){days.push({d,msg});continue}
      const top=C.dayPlan(d).top.map(x=>({id:x.h.id,name:x.h.name,short:short(x.h.name),n:x.done,g:x.w.target,on:!!C.logged(d,x.h.id)})),mon=C.monday(d),k=C.weekScore(mon),g=hs.find(h=>h.link==='loaded'),s=g&&C.span(g,d);
      days.push({d,...(top.length?{top}:{msg:'All done for this week'}),mon,week:[0,1,2,3,4,5,6].map(j=>hs.some(h=>C.logged(C.add(mon,j),h.id))),kept:k.kept,due:k.due,...(s&&s.target?{gn:C.count(g.id,s.a,s.b),gg:s.target}:{})})}
    return JSON.stringify({days,next:Remind.upcoming()})}
  async function ticks(){const T=await W.postMessage({ticks:1});if(!T||!Object.keys(T).length)return;
    if(home)for(const k in T)put('log/'+k,T[k]||null);
    else{const kv=JSON.parse(localStorage.getItem(KEY)||'{}');for(const k in T){const q='log/'+k;kv[q]=[T[k]||null,Math.max(Date.now(),(kv[q]?kv[q][1]:0)+1)]}localStorage.setItem(KEY,JSON.stringify(kv))}
    await W.postMessage({ack:T});if(home)render()}
  let was='',busy=false,tm;
  async function run(){if(busy||!window.Core)return;busy=true;
    try{await ticks();const now=Core.today()+RAW.map(k=>localStorage.getItem(k)||'').join('|');if(now!==was){if(!home){Core.fresh();Core.pullLinks(true)}await W.postMessage({snap:snap()});was=now}}catch(e){console.warn('widgets',e)}busy=false}
  const soon=()=>{clearTimeout(tm);tm=setTimeout(run,900)};
  addEventListener('load',soon);document.addEventListener('click',soon);document.addEventListener('visibilitychange',()=>{if(document.hidden)run();else soon()});addEventListener('pagehide',run);
})();
