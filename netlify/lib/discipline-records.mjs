// Deployed only in the OpEx project, which owns the shared database.
const ISSUER='https://qip-opex-to-disciplined-execution.netlify.app/.netlify/identity';
const practices=['standard','solving','audits','visual','cadence','escalation','kpi','rhythm','language','coaches','replicate','succession','workflow','sop','tracking','variation'];
const digital=new Set(practices.slice(12));
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
export function validState(s){
 if(!object(s)||s.version!==3||s.target!==3)return false;
 if(typeof s.organization!=='string'||s.organization.length>120||typeof s.scope!=='string'||s.scope.length>160)return false;
 for(const key of ['answers','evidence','owners','dates']){
  if(!object(s[key])||Object.keys(s[key]).some(k=>!practices.includes(k)))return false;
  for(const [id,value]of Object.entries(s[key])){
   if(key==='answers'){if(!Number.isInteger(value)||value<0||value>(digital.has(id)?5:4))return false;}
   else if(typeof value!=='string'||value.length>500)return false;
   else if(key==='dates'&&value&&(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value))return false;
  }
 }
 return true;
}
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export const createHandler=({database,fetchIdentity=fetch})=>async request=>{
 const authorization=request.headers.get('authorization');
 if(!authorization||!/^Bearer [^\s]+$/.test(authorization))return json({error:'Please sign in.'},401);
 let user;
 try{
  const response=await fetchIdentity(ISSUER+'/user',{headers:{Authorization:authorization},signal:AbortSignal.timeout(10000),redirect:'error'});
  if(!response.ok)return json({error:'Please sign in again.'},401);
  user=await response.json();
 }catch{return json({error:'Account verification is temporarily unavailable.'},503);}
 if(!user?.id||!user.email||!user.confirmed_at)return json({error:'A confirmed account is required.'},401);
 const admin=user.email.toLowerCase()==='info@qualityinpractice.solutions'&&user.app_metadata?.roles?.includes('admin')===true;
 const url=new URL(request.url),id=url.searchParams.get('id');
 if(request.method!=='GET'&&request.method!=='POST')return json({error:'Method not allowed.'},405);
 if(id&&!uuid.test(id))return json({error:'Invalid assessment ID.'},400);
 try{
  const pool=database().pool;
  if(request.method==='GET'){
   const owner=admin?'':' AND identity_issuer=$1 AND owner_id=$2',params=admin?[]:[ISSUER,user.id];
   if(id){
    params.push(id);
    const result=await pool.query('SELECT * FROM operational_discipline_assessments WHERE id=$'+params.length+owner,params);
    const a=result.rows[0];if(!a)return json({error:'Assessment not found.'},404);
    const ratings=await pool.query('SELECT * FROM operational_discipline_ratings WHERE assessment_id=$1',[id]);
    const state={version:3,target:a.target_level,organization:a.organization,scope:a.scope,answers:{},evidence:{},owners:{},dates:{}};
    for(const r of ratings.rows){if(r.rating!==null)state.answers[r.practice_id]=r.rating;state.evidence[r.practice_id]=r.evidence;state.owners[r.practice_id]=r.action_owner;state.dates[r.practice_id]=r.review_date?new Date(r.review_date).toISOString().slice(0,10):'';}
    return json({record:{id:a.id,owner_email:a.owner_email,created_at:a.created_at,state},admin});
   }
   const page=Number(url.searchParams.get('page')||0);if(!Number.isInteger(page)||page<0||page>100000)return json({error:'Invalid page.'},400);
   params.push(page*50);
   const rows=await pool.query('SELECT id,owner_email,organization,created_at FROM operational_discipline_assessments WHERE 1=1'+owner+' ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET $'+params.length,params);
   return json({records:rows.rows.slice(0,50),hasMore:rows.rows.length>50,admin});
  }
  const raw=await request.text();if(raw.length>100000)return json({error:'Assessment is too large.'},413);
  let state;try{state=JSON.parse(raw);}catch{return json({error:'Invalid JSON.'},400);}
  if(!validState(state))return json({error:'Invalid assessment data.'},400);
  const client=await pool.connect();const newId=crypto.randomUUID();
  try{
   await client.query('BEGIN');
   await client.query('INSERT INTO operational_discipline_assessments(id,identity_issuer,owner_id,owner_email,organization,scope) VALUES($1,$2,$3,$4,$5,$6)',[newId,ISSUER,user.id,user.email,state.organization,state.scope]);
   for(const p of practices)await client.query('INSERT INTO operational_discipline_ratings(assessment_id,practice_id,rating,evidence,action_owner,review_date) VALUES($1,$2,$3,$4,$5,$6)',[newId,p,state.answers[p]??null,state.evidence[p]||'',state.owners[p]||'',state.dates[p]||null]);
   await client.query('COMMIT');
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  return json({saved:true,id:newId},201);
 }catch{ return json({error:'Saved assessments are temporarily unavailable. Your browser draft is preserved.'},503); }
};
