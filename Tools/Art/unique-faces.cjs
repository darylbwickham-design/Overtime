module.exports=function uniqueFaces({v,n,tri}){
 const pos=v.map(p=>p.map(a=>Math.round(a*100)).join(','));
 const seen=new Map();
 return tri.filter(([i,j,k])=>{
  const key=[pos[i],pos[j],pos[k]].sort().join(';');
  const prev=seen.get(key);
  if(prev!==undefined && n[i].reduce((t,a,r)=>t+a*n[prev][r],0)>.9)return false;
  seen.set(key,i);
  return true;
 });
};
