const project={"url":"https://swlrmrnkjfacxpkxchdg.supabase.co","key":"sb_publishable_2B7JyOfrOoWpYYZ7Y73Ylg_itjZYXcr"};
const ticketPattern=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const [route,ticket]=location.hash.slice(1).split('/');
addEventListener('hashchange',()=>location.reload());
async function rpc(op,rev=null,payload=null,signal){
 if(!project)throw Error('测试数据库还未连接，请稍后重试。');
 if(!ticketPattern.test(ticket))throw Error('请检查链接是否完整。');
 let response;
 try{
   response=await fetch(project.url+'/rest/v1/rpc/birthday_card',{method:'POST',cache:'no-store',signal,
    headers:{apikey:project.key,'Content-Type':'application/json'},body:JSON.stringify({op,ticket,rev,payload})});
 }catch{throw Object.assign(Error('连接测试数据库失败，请检查网络后重试。'),{retryable:true})}
 if(!response.ok)throw Object.assign(Error('数据库暂时不可用（'+response.status+'），请联系测试发起人。'),{retryable:response.status>=500});
 const result=await response.json().catch(()=>{throw Object.assign(Error('加载不完整，请重试。'),{retryable:true})});
 if(result.error)throw Error(result.error);
 return result;
}
