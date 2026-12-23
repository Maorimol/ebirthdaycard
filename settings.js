const project={"url":"https://swlrmrnkjfacxpkxchdg.supabase.co","key":"sb_publishable_2B7JyOfrOoWpYYZ7Y73Ylg_itjZYXcr"};
const ticketPattern=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const [route,ticket]=location.hash.slice(1).split('/');
addEventListener('hashchange',()=>location.reload());
async function rpc(op,rev=null,payload=null){
 if(!project)throw Error('测试数据库还未连接，请稍后重试。');
 if(!ticketPattern.test(ticket))throw Error('请检查链接是否完整。');
 let response;
 try{
   response=await fetch(project.url+'/rest/v1/rpc/birthday_card',{method:'POST',cache:'no-store',
    headers:{apikey:project.key,'Content-Type':'application/json'},body:JSON.stringify({op,ticket,rev,payload})});
 }catch{throw Error('连接测试数据库失败，请检查网络后重试。')}
 if(!response.ok)throw Error('数据库暂时不可用（'+response.status+'），请联系测试发起人。');
 const result=await response.json();
 if(result.error)throw Error(result.error);
 return result;
}
