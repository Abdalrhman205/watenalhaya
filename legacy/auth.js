(function(){
const K='wl-session-v1',HOME={manager:'manager.html',merch:'stock-visit.html',sales:'pharmacy-visits.html'};
const get=()=>{try{return JSON.parse(localStorage.getItem(K)||'null')}catch(e){return null}};
async function api(action,body){const s=get()||{};const r=await fetch(WLSync.cfg.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({action:action,token:s.token||''},body||{}))});return r.json()}
async function login(u,p){const j=await api('login',{username:u,password:p});if(j.ok)localStorage.setItem(K,JSON.stringify({token:j.token,user:j.user,role:j.role,name:j.name,exp:j.exp}));return j}
function logout(){localStorage.removeItem(K);location.replace('login.html')}
function require(roles){const s=get();if(!s||roles.indexOf(s.role)<0||(s.exp&&Date.now()>s.exp)){location.replace('login.html?next='+encodeURIComponent(location.pathname.split('/').pop()||'index.html'));return null}return s}
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mount(){const run=()=>{const s=get();if(!s)return;const h=document.querySelector('.bar,.top');if(h){const d=document.createElement('div');d.style.cssText='display:flex;gap:8px;align-items:center;font-size:12px;color:#587585';d.innerHTML='<span>👤 '+E(s.name||s.user)+'</span><button type="button" style="border:1px solid #dfebef;background:#fff;border-radius:8px;padding:5px 10px;cursor:pointer">خروج</button>';d.querySelector('button').onclick=logout;h.appendChild(d)}
 addEventListener('wl-auth',()=>{if(document.getElementById('wl-ban'))return;const b=document.createElement('div');b.id='wl-ban';b.style.cssText='position:fixed;top:0;left:0;right:0;z-index:99;background:#b9473c;color:#fff;padding:10px;text-align:center;font-size:13px';b.innerHTML='انتهت الجلسة، بياناتك محفوظة على الجهاز. <a style="color:#fff;font-weight:700" href="login.html?relogin=1&next='+encodeURIComponent(location.pathname.split('/').pop())+'">سجّل الدخول من جديد</a>';document.body.prepend(b)})};
 document.readyState==='loading'?addEventListener('DOMContentLoaded',run):run()}
window.WLAuth={get:get,api:api,login:login,logout:logout,require:require,mount:mount,HOME:HOME};
})();
