/* Dark mode: follows the phone unless you choose. Runs before anything is drawn, so the wrong colours never flash. */
window.setLook=v=>{const h=document.documentElement;try{v?localStorage.setItem('followthrough.look',v):localStorage.removeItem('followthrough.look')}catch(e){}
 v?h.dataset.look=v:delete h.dataset.look;
 document.querySelectorAll('meta[name=theme-color]').forEach((m,i)=>m.content=(v||(i?'dark':'light'))==='dark'?'#0d1116':'#ffffff');window.dimTop&&dimTop()};
{let v='';try{v=localStorage.getItem('followthrough.look')||''}catch(e){}if(v==='dark'||v==='light')setLook(v)}
/* the strip behind the clock dims with the page when a panel is open */
addEventListener('DOMContentLoaded',()=>{let was;const dim=()=>{const d=!!document.querySelector('dialog[open]:not(#ftlock),.sheet.on')||document.documentElement.classList.contains('panel');if(d===was)return;was=d;
 const v=document.documentElement.dataset.look;document.querySelectorAll('meta[name=theme-color]').forEach((m,i)=>{const k=(v||(i?'dark':'light'))==='dark';m.content=d?(k?'#06080a':'#777777'):(k?'#0d1116':'#ffffff')})};window.dimTop=()=>{was=undefined;dim()};
 new MutationObserver(dim).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['open','class']});dim()});
addEventListener('storage',e=>{if(e.key==='followthrough.look')setLook(e.newValue||'')});
/* Text size, only in the iPhone app: the page is laid out a little wider and drawn a little smaller, so everything stays in line. */
if(window.webkit?.messageHandlers?.janusRemind){
  window.setSize=z=>{const w=Math.min(screen.width,screen.height),m=document.querySelector('meta[name=viewport]');if(m)m.content=`width=${Math.round(w/z)},initial-scale=${z},minimum-scale=${z},maximum-scale=${z},user-scalable=no,viewport-fit=cover`};
  let z=.94;try{z=+localStorage.getItem('followthrough.size')||.94}catch(e){}setSize(z)}
