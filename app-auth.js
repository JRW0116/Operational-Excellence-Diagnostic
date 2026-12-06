import {logout,getUser} from '@netlify/identity';
const $=id=>document.getElementById(id);
const msg=t=>$('auth-message').textContent=t;
const form=document.getElementById('form')||document.getElementById('diagnosticForm');
async function api(opts={}){const r=await fetch('/.netlify/functions/records',{...opts,headers:{'Content-Type':'application/json'},cache:'no-store'});if(!r.ok)throw Error('Request failed');return r.json()}
function read(){return Object.fromEntries(new FormData(form).entries())}
function load(data){form.reset();for(const e of form.elements){if(!e.name||!Object.hasOwn(data,e.name))continue;if(e.type==='radio'||e.type==='checkbox')e.checked=e.value===data[e.name];else e.value=data[e.name]}form.dispatchEvent(new Event('change',{bubbles:true}));$('companyName')?.dispatchEvent(new Event('input',{bubbles:true}));}
async function records(){const {records,admin}=await api(),root=$('records');root.replaceChildren();if(!records.length)root.textContent='No assessments saved yet.';for(const row of records){const b=document.createElement('button');b.type='button';b.textContent=new Date(row.created_at).toLocaleString()+(admin?' — '+row.owner_email:'');b.onclick=()=>load(row.answers);root.append(b)}}
async function show(){const u=await getUser();if(!u){location.replace('/');return;}if(u){$('signed-in').textContent='Signed in as '+u.email;try{await records()}catch{$('save-status').textContent='Unable to load saved assessments.'}}}
$('save-record').onclick=async()=>{try{await api({method:'POST',body:JSON.stringify(read())});await records();$('save-status').textContent='Assessment saved.'}catch{$('save-status').textContent='Could not save assessment.'}};
$('logout').onclick=async()=>{await logout();location.replace('/')};
await show();
