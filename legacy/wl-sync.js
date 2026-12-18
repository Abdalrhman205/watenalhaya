(function(){
const CFG={endpoint:'https://script.google.com/macros/s/AKfycbzllLkWWRB9DKlZ9LaDc-uKSF9EruFiGCw_XVNpxI5Y1qIPb7qdvuobZje1WenoMpc/exec',manager:'218935471850',key:'wl-outbox-v1'};
function load(){try{return JSON.parse(localStorage.getItem(CFG.key)||'[]')}catch(e){return[]}}
function store(q){try{localStorage.setItem(CFG.key,JSON.stringify(q))}catch(e){}}
let busy=false;
async function flush(){if(busy||!CFG.endpoint||!navigator.onLine)return;busy=true;try{let q=load();for(const m of q.slice()){try{await fetch(CFG.endpoint,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify(m)});q=q.filter(x=>x.id!==m.id);store(q)}catch(e){break}}}finally{busy=false}}
function ref(p){return p+'-'+new Date().toISOString().slice(2,10).replace(/-/g,'')+'-'+Math.random().toString(36).slice(2,6).toUpperCase()}
function send(type,data){const m={id:(data&&data.ref)||ref('X'),type:type,at:new Date().toISOString(),data:data};const q=load();q.push(m);store(q);flush();return m.id}
window.WLSync={cfg:CFG,send:send,flush:flush,ref:ref,pending:()=>load().length};
addEventListener('online',flush);addEventListener('load',flush);
})();
