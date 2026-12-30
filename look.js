/* Dark mode: follows the phone unless you choose. Runs before anything is drawn, so the wrong colours never flash. */
window.setLook=v=>{const h=document.documentElement;try{v?localStorage.setItem('followthrough.look',v):localStorage.removeItem('followthrough.look')}catch(e){}
 v?h.dataset.look=v:delete h.dataset.look;
 document.querySelectorAll('meta[name=theme-color]').forEach((m,i)=>m.content=(v||(i?'dark':'light'))==='dark'?'#0d1116':'#ffffff')};
{let v='';try{v=localStorage.getItem('followthrough.look')||''}catch(e){}if(v==='dark'||v==='light')setLook(v)}
addEventListener('storage',e=>{if(e.key==='followthrough.look')setLook(e.newValue||'')});
