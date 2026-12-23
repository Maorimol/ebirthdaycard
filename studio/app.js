'use strict';
const $=s=>document.querySelector(s), app=$('#app'), sheet=$('#sheet'), tip=$('#tip');
const paths={
 gift:'M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C4 9 3 3 7 3c3 0 5 6 5 6Zm0 0c8 0 9-6 5-6-3 0-5 6-5 6Z',
 heart:'M12 21 3 12C-3 5 7-1 12 6c5-7 15-1 9 6Z',
 back:'M15 3l-9 9 9 9',right:'M9 5l7 7-7 7',plus:'M5 12h14M12 5v14',close:'M6 6l12 12M18 6 6 18',
 eye:'M2 12Q12-4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 history:'M4 5v6h6M4 11a8.5 8.5 0 1 1 1.8 7M12 8v5l3 2',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17h.01',
 edit:'M12 20h9M4 15 16 3l4 4L8 19l-5 1Zm10-10 4 4',
 copy:'M8 8h12v13H8zM4 16V3h11',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
 rotate:'M3 12a9 9 0 1 0 3-7L3 8M3 3v5h5',swap:'M3 8h18l-4-4M21 16H3l4 4',
 download:'M12 3v12M7 10l5 5 5-5M3 16v5h18v-5',logout:'M11 4H4v16h7M9 12h12l-4-4M21 12l-4 4'
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const button=(id,text,cls='link',i='')=>`<button type="button" id="${id}" class="${cls}">${i?icon(i):''}${text}</button>`;
const dog='/图片素材/7-4.png';
let info, record, all=[], filter='全部', busy=false, toastTimer;
const staff=location.pathname.startsWith('/staff/');
const isAdmin=location.pathname==='/admin';
const field=s=>$('#'+s);
const click=(id,fn)=>{field(id).onclick=fn};
function notify(msg){
  clearTimeout(toastTimer);
  if(sheet.open){$('.modal-error').textContent=msg;return}
  tip.textContent=msg;toastTimer=setTimeout(()=>tip.textContent='',2700);
}
async function api(path,data){
  const res=await fetch('/api/'+path,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const json=await res.json();
  if(!res.ok)throw Error(json.error||'请求失败，请刷新后重试');
  return json;
}
function closeSheet(){
  sheet.close();sheet.replaceChildren();
}
function modal(title,html,preview=false){
  sheet.className=preview?'preview-box':'';
  sheet.innerHTML=`<div class="modal"><div class="between"><h2>${esc(title)}</h2><button id="close" aria-label="关闭" class="close">${icon('close')}</button></div>${html}<div class="modal-error" role="status"></div></div>`;
  click('close',closeSheet);
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;
}
sheet.oncancel=e=>{e.preventDefault();closeSheet()};
sheet.onclick=e=>{if(e.target===sheet)closeSheet()};
async function run(fn){
  if(busy)return;
  busy=true;
  try{await fn()}catch(err){notify(err.message||'操作失败，请稍后再试')}finally{busy=false}
}
function hero(title,desc,nav,extra=''){
  document.title=title+' · 柿子小狗';
  return `<header class="hero"><div class="nav">${nav}</div><div class="hero-art" aria-hidden="true"><img src="${dog}" alt=""><div class="envelope">${icon('heart')}</div></div>
    <div class="hero-copy">${extra?'<div class="eyebrow">'+extra+'</div>':''}<h1>${title}</h1><p>${desc}</p></div></header>`;
}
const brand=`<div class="brand">${icon('gift')}柿子小狗</div>`;
const sample=()=>preview('/sample',false,'查看样卡');
function preview(src,publish=false,title='贺卡预览'){
  modal(title,`<iframe title="生日贺卡" src="${src}" allow="autoplay"></iframe><div class="links">${button('return',publish?'返回修改':'关闭预览','secondary')}${publish?button('publish',record.view?'更新贺卡':'生成贺卡','primary','gift'):''}</div>`,true);
  click('return',closeSheet);
  if(publish)click('publish',()=>run(async()=>{
    field('publish').disabled=true;
    try{
      await save(true);closeSheet();success();
    }finally{if(field('publish'))field('publish').disabled=false}
  }));
}
function linkFor(mode,key){return info.public+'/'+mode+'/'+key}
function shareHTML(mode,key){
  const edit=mode==='edit';
  return `<div class="qr"><img src="/qr/${mode}/${key}" alt="扫码打开${edit?'制作页面':'生日贺卡'}"><a class="link" href="/qr/${mode}/${key}" download="${edit?'制作':'贺卡'}二维码.png">${icon('download')}保存二维码</a></div>
    <p class="hint">${edit?'发给下单客户填写，仅限这笔订单。':'发给收礼人即可观看，不能修改贺卡。'}${info.trial?'这是临时测试链接，服务关闭后将失效，请勿用于正式交付。':'目前需连接同一局域网。'}</p>
    <input class="line" id="url" aria-label="${edit?'制作':'分享'}链接" readonly value="${linkFor(mode,key)}">
    <div class="links"><a class="secondary" href="/${mode}/${key}" target="_blank" rel="noopener">打开${edit?'制作页':'贺卡'}</a>${button('copy','复制链接','primary','copy')}</div>`;
}
function bindCopy(){
  field('url').onclick=e=>e.target.select();
  click('copy',async()=>{
    const el=field('url');
    try{await navigator.clipboard.writeText(el.value)}
    catch{
      el.select();el.setSelectionRange(0,el.value.length);
      if(!document.execCommand('copy')){notify('长按链接即可复制');return}
    }
    field('copy').textContent='已复制';
  });
}
function share(mode,key){
  modal(mode==='edit'?'客户制作链接':'分享生日贺卡',shareHTML(mode,key));bindCopy();
}
function historyList(){
  try{return JSON.parse(localStorage.getItem('cards')||'[]')}catch{return []}
}
function remember(){
  if(staff)return;
  try{
    const {edit,number,updated,locked}=record;
    const list=[{edit,number,updated,locked,name:record.data?.name},...historyList().filter(x=>x.edit!==edit)];
    localStorage.setItem('cards',JSON.stringify(list.slice(0,30)));
  }catch{}
}
function showHistory(){
  const list=historyList().filter(o=>/^[A-Za-z0-9_-]{24}$/.test(o.edit));
  modal('本机制作记录',list.map(o=>`<a class="choice" href="/edit/${o.edit}"><span>${esc(o.name||o.number)}<br><small>${esc(o.updated)}</small></span><b>${o.locked?'查看贺卡':'继续制作'} ›</b></a>`).join('')||'<p>保存草稿或生成贺卡后，可以在这里找到它。</p>');
}
function success(){
  app.className='';
  app.innerHTML=hero('贺卡已生成','把这份惊喜送给 TA 吧',brand)+`<div class="content"><section class="panel success"><h2>分享生日贺卡</h2>${shareHTML('view',record.view)}</section>
    ${staff?button('backAdmin','返回商家后台','secondary'):record.kind==='客户自助'?button('another','再做一张','secondary'):''}</div>`;
  bindCopy();
  if(staff)click('backAdmin',()=>location.href='/admin');
  else if(field('another'))click('another',()=>location.href='/make');
  window.scrollTo(0,0);
}
const messages=[
  ['朋友','新的一岁，愿你有说走就走的勇气，也有随时可以回去的地方。\n下次见面，我们再一起拍好多照片。生日快乐！'],
  ['恋人','又陪你吹灭了一年的蜡烛。\n愿以后的每个生日，我都能坐在你身边，偷偷多分你一颗草莓。'],
  ['家人','谢谢你总把好吃的留给我。\n今天轮到我把第一块蛋糕留给你。愿你吃得香，睡得好，天天都有好心情。'],
  ['通用','新的一岁\n愿你被温柔环绕\n被幸福偏爱\n有热爱可追\n有美梦可期\n有数不尽的小欢喜\n不必时刻闪闪发光\n只管自由自在地做自己\n愿你岁岁平安，年年欢喜']
];
function suggestions(){
  modal('挑一句生日祝福',messages.map(([title,text],i)=>`<button class="choice" data-msg="${i}"><b>${title}</b><span>${text}</span>${icon('right')}</button>`).join(''));
  sheet.querySelectorAll('[data-msg]').forEach(el=>el.onclick=()=>{
    field('message').value=messages[el.dataset.msg][1];updateCount();closeSheet();
  });
}
let photos=['',''],originals=[null,null];
function drawPhotos(){
  field('count').textContent=photos.filter(Boolean).length;
  field('photos').innerHTML=photos.map((src,i)=>`<div class="slot">
    <button class="upload ${src?'filled':''}" data-pic="${i}">${src?`<img src="${src}" alt="照片 ${i+1}"><em>调整照片</em>`:`<span class="plus">${icon('plus')}</span>上传照片 ${i+1}`}</button>
    ${src?`<button class="clear-photo" aria-label="移除照片 ${i+1}" data-clear="${i}">${icon('close')}</button>`:''}</div>`).join('');
  field('photos').querySelectorAll('[data-pic]').forEach((el,i)=>el.onclick=()=>{
    if(!photos[i])return pick(i);
    modal('照片 '+(i+1),button('trim','调整裁剪','choice','edit')+button('change','更换照片','choice','swap')+
      (photos.every(Boolean)?button('swap','交换两张照片','choice','swap'):''));
    click('trim',()=>run(()=>crop(i,originals[i]||photos[i])));
    click('change',()=>{closeSheet();pick(i)});
    if(field('swap'))click('swap',()=>{photos.reverse();originals.reverse();closeSheet();drawPhotos()});
  });
  field('photos').querySelectorAll('[data-clear]').forEach(el=>el.onclick=()=>{
    const i=Number(el.dataset.clear);photos[i]='';originals[i]=null;drawPhotos();
  });
}
function pick(i){
  const input=field('file');input.value='';
  input.onchange=()=>{
    const file=input.files[0];if(!file)return;
    if(file.size>25*1024*1024){notify('请选择 25 MB 以内的图片');return}
    run(()=>crop(i,file));
  };input.click();
}
async function crop(i,source){
  const image=new Image(),url=typeof source==='string'?source:URL.createObjectURL(source);
  image.src=url;
  try{await image.decode()}catch{throw Error('无法读取这张照片，请尝试 JPG 或 PNG 格式')}
  finally{if(url.startsWith('blob:'))URL.revokeObjectURL(url)}
  modal('裁剪照片',`<canvas class="crop" width="1080" height="630"></canvas><p>拖动照片调整位置，滑动下方滑块缩放。</p>
    <div class="zoom">−<input aria-label="缩放" type="range" id="zoom" min="1" max="3" step=".01" value="1">＋</div>
    <div class="links">${button('rotate','旋转','secondary','rotate')}${button('use','使用照片','primary')}</div>`);
  const c=$('.crop'),g=c.getContext('2d');
  let x=0,y=0,angle=0,last=null;
  function draw(){
    const w=angle%2?image.height:image.width,h=angle%2?image.width:image.height;
    const scale=Math.max(1080/w,630/h)*Number(field('zoom').value);
    const dx=Math.max(0,(w*scale-1080)/2),dy=Math.max(0,(h*scale-630)/2);
    x=Math.min(dx,Math.max(-dx,x));y=Math.min(dy,Math.max(-dy,y));
    g.save();g.fillStyle='white';g.fillRect(0,0,1080,630);g.translate(540+x,315+y);
    g.rotate(angle*Math.PI/2);g.scale(scale,scale);
    g.drawImage(image,-image.width/2,-image.height/2);g.restore();
  }
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);last=e};
  c.onpointermove=e=>{
    if(!last)return;
    x+=(e.clientX-last.clientX)*1080/c.clientWidth;y+=(e.clientY-last.clientY)*630/c.clientHeight;last=e;draw();
  };
  c.onpointerup=c.onpointercancel=()=>{last=null};
  field('zoom').oninput=draw;click('rotate',()=>{angle++;x=y=0;draw()});
  click('use',()=>{photos[i]=c.toDataURL('image/jpeg',.9);originals[i]=source;drawPhotos();closeSheet()});
  draw();
}
function updateCount(){field('chars').textContent=field('message').value.length}
function editor(){
  const data=record.data;
  photos=data.photos.slice();originals=[null,null];
  const nav=staff?button('back','商家后台','','back'):button('history','制作记录','','history');
  app.innerHTML=hero(staff?'代做生日贺卡':'制作生日贺卡',staff?'订单号 '+esc(record.number):'给 TA 一份专属的生日惊喜',nav+button('help','制作帮助','','help'),'柿子小狗')+`
  <div class="content">
    ${info.trial?'<aside class="trial">公网测试 · 请使用非敏感图片和虚构昵称。内容通过 Cloudflare 传输并暂存于测试电脑，持有分享链接的人可以查看。</aside>':''}
    <section class="panel basic">
      <div class="between"><h2>基本信息</h2>${button('sample','查看样卡'+icon('right'),'pill')}</div>
      <label class="row"><span>收礼人昵称<i class="req">*</i></span><input id="name" autocomplete="off" maxlength="12" value="${esc(data.name)}" placeholder="请输入姓名或昵称"></label>
      <label class="row"><span>你的署名</span><input id="sender" autocomplete="off" maxlength="16" value="${esc(data.sender)}" placeholder="选填，显示在信末"></label>
    </section>
    <section class="panel"><div class="between"><h2>生日照片<i class="req">*</i></h2><span class="count"><strong id="count">0</strong> / 2</span></div>
      <p class="hint">上传两张照片，可裁剪并调整顺序</p>
      <div id="photos" class="photos"></div><input type="file" id="file" hidden accept="image/*">
    </section>
    <section class="panel"><div class="between"><h2>生日寄语<i class="req">*</i></h2>${button('suggest','推荐寄语','link','book')}</div>
      <div class="textbox"><textarea id="message" maxlength="180" placeholder="写下你想对 TA 说的话吧…">${esc(data.message)}</textarea><span class="count"><span id="chars"></span> / 180</span></div>
    </section>
    <p class="hint">照片和寄语会出现在贺卡中，请仅使用有权分享的内容。</p>
  </div>
  <div class="dock">${button('draft','存草稿','secondary')}${button('preview','预览贺卡','primary','eye')}</div>`;
  if(field('back'))click('back',()=>location.href='/admin');
  if(field('history'))click('history',showHistory);
  click('help',()=>modal('制作帮助','<h3>1. 填写基本信息</h3><p>收礼人昵称会出现在开场和生日信中，署名可以不填。</p><h3>2. 选择照片和寄语</h3><p>选取两张照片，调整裁剪范围。点击照片可以更换或交换顺序。寄语最多 180 字。</p><h3>3. 预览并生成</h3><p>预览会保存草稿。确认生成后，复制分享链接或保存二维码发给收礼人。需要再次修改时，请联系商家。</p>'));
  click('sample',sample);click('suggest',suggestions);
  field('message').oninput=updateCount;updateCount();drawPhotos();
  click('draft',()=>run(async()=>{await save(false);notify('草稿已保存，可通过当前链接继续制作')}));
  click('preview',()=>run(async()=>{
    if(!field('name').value.trim()){field('name').focus();throw Error('请填写收礼人昵称')}
    if(!photos.every(Boolean)){field('photos').scrollIntoView({block:'center'});throw Error('请上传两张照片')}
    if(!field('message').value.trim()){field('message').focus();throw Error('请填写生日寄语')}
    await save(false);preview('/'+(staff?'check':'preview')+'/'+record.edit,true);
  }));
}
async function save(publish){
  const data={name:field('name').value.trim(),sender:field('sender').value.trim(),photos,message:field('message').value.trim()};
  const next=await api('save',{staff,publish,edit:record.edit,rev:record.rev,data});
  record={...next,data};remember();
  if(!staff)history.replaceState(null,'','/edit/'+record.edit);
}
function login(){
  app.className='';
  app.innerHTML=hero('商家登录','登录后管理订单与贺卡',brand)+`<div class="content"><form class="panel login"><h2>商家登录码</h2>
    <input autocomplete="current-password" type="password" class="line" id="code" required placeholder="请输入商家登录码">
    <p class="hint">登录码保存在商家电脑的 data 文件夹内。</p><button class="primary">登录后台</button></form></div>`;
  $('form').onsubmit=e=>{e.preventDefault();run(async()=>{await api('login',{code:field('code').value});location.reload()})};
}
function status(o){
  if(o.disabled)return '已停用';
  if(o.published&&o.locked)return '已生成';
  return o.rev===1&&!o.recipient?'待填写':'草稿';
}
function create(kind){
  const self=kind==='self';
  modal(self?'创建自助制作链接':'新建代做订单',`<p>${self?'将专属链接发给客户，由客户自行填写。':'为客户填写资料，预览并生成生日贺卡。'}</p>
    <h3>订单号</h3><input id="number" type="text" placeholder="不填则自动生成" maxlength="32">
    <div class="links">${button('create',self?'创建制作链接':'开始制作','primary')}</div>`);
  click('create',()=>run(async()=>{
    const o=await api('create',{kind,number:field('number').value});
    if(self){share('edit',o.edit);await refresh()}
    else location.href='/staff/'+o.edit;
  }));
}
async function refresh(){
  all=(await api('orders')).orders;list();
}
function list(){
  const keys=['全部','待填写','草稿','已生成','已停用'];
  field('metrics').innerHTML=keys.slice(0,4).map((s,i)=>`<button data-type="${s}" class="${s===filter?'selected':''}"><strong>${i?all.filter(o=>status(o)===s).length:all.length}</strong>${i?s:'全部订单'}</button>`).join('');
  field('tabs').innerHTML=keys.map(s=>`<button data-type="${s}" class="${s===filter?'active':''}">${s}</button>`).join('');
  app.querySelectorAll('[data-type]').forEach(el=>el.onclick=()=>{filter=el.dataset.type;list()});
  const q=field('search').value.trim().toLowerCase();
  const shown=all.filter(o=>(filter==='全部'||status(o)===filter)&&[o.recipient,o.number].some(v=>v.toLowerCase().includes(q)));
  field('rows').innerHTML=shown.map(o=>`
    <div class="order" data-id="${o.id}"><div class="avatar"><img src="${dog}" alt=""></div>
    <div><h3>${esc(o.recipient||'待填写昵称')}</h3><p>${esc(o.number)} · ${o.kind}</p><p>${o.updated}${o.published&&!o.locked?' · 上一版仍可查看':''}</p></div>
    <span class="status" data-state="${status(o)}">${status(o)}</span>
    <div class="links">
      <button data-action="more">更多</button>
      ${o.disabled?'<button data-action="enable" class="secondary mini">重新启用</button>':
      `${o.published?'<button data-action="watch">查看</button>':''}
      ${!o.locked?'<button data-action="invite">制作链接</button>':''}
      <button data-action="edit" class="${o.published?'':'secondary mini'}">编辑</button>
      ${o.published?'<button data-action="share" class="primary mini">分享</button>':''}`}
    </div></div>`).join('')||`<div class="empty"><img src="${dog}" alt=""><h3>${all.length?'没有符合条件的订单':'还没有订单'}</h3>
      <p class="hint">${all.length?'试试其他关键词或订单状态':'新建一笔代做订单，或邀请客户自己制作'}</p>
      ${all.length?button('reset','显示全部订单'):button('sample','先看看贺卡效果'+icon('right'))}</div>`;
  if(field('sample'))click('sample',sample);
  if(field('reset'))click('reset',()=>{field('search').value='';filter='全部';list()});
  field('rows').querySelectorAll('[data-action]').forEach(el=>el.onclick=()=>{
    const item=all.find(o=>o.id===Number(el.closest('.order').dataset.id));act(el.dataset.action,item);
  });
}
function act(action,o){
  if(action==='edit'){location.href='/staff/'+o.edit;return}
  if(action==='invite')return share('edit',o.edit);
  if(action==='watch')return preview('/view/'+o.view);
  if(action==='share')return share('view',o.view);
  const actions={enable:['重新启用','恢复这张贺卡原有的链接。'],disable:['停用贺卡','制作和观看链接将暂停访问，之后可以重新启用。'],
    unlock:['允许客户修改','原制作链接将恢复编辑权限。收礼人仍可查看已发布的版本，直到重新生成。'],
    delete:['删除订单','订单资料和照片将从系统中删除，原链接会失效。此操作无法撤销。']};
  if(action==='more'){
    modal(o.number,[...(o.disabled?['enable']:[...(o.locked?['unlock']:[]),'disable']),'delete'].map(k=>button(k,actions[k][0]+icon('right'),'choice '+(k==='delete'?'danger':''))).join(''));
    sheet.querySelectorAll('.choice').forEach(el=>el.onclick=()=>act(el.id,o));return;
  }
  const [title,text]=actions[action];modal(title,`<p>${esc(o.number)}</p><p>${text}</p><div class="links">${button('cancel','取消','secondary')}${button('ok','确认'+title,'primary')}</div>`);
  click('cancel',closeSheet);click('ok',()=>run(async()=>{
    await api('manage',{edit:o.edit,action});closeSheet();await refresh();notify('操作成功');
  }));
}
async function admin(){
  app.className='admin';
  app.innerHTML=hero('贺卡管理','管理生日贺卡和客户订单',brand+button('logout','退出登录','','logout'),'商家工作台')+`
    <div class="content"><div id="metrics" class="panel metrics"></div>
    <div class="toolbar">${button('invite','自助制作链接','secondary','link')}${button('new','新建代做订单','primary','plus')}</div>
    <section class="panel orders"><div class="bar"><h2>订单管理</h2>${button('refresh','刷新','link','rotate')}</div>
    <label class="search">${icon('search')}<input type="search" id="search" placeholder="搜索订单号或收礼人昵称"></label>
    <div id="tabs" class="tabs"></div><div id="rows"></div></section></div>`;
  click('logout',()=>run(async()=>{await api('logout',{});location.reload()}));
  click('invite',()=>create('self'));click('new',()=>create('staff'));
  click('refresh',()=>run(async()=>{await refresh();notify('订单已刷新')}));
  field('search').oninput=list;
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!sheet.open)run(refresh)});
  window.addEventListener('pageshow',e=>{if(e.persisted)run(refresh)});
  await refresh();
}
async function init(){
  info=await api('info');
  if((isAdmin||staff)&&!info.admin)return login();
  if(isAdmin)return admin();
  const key=location.pathname.split('/')[2];
  record=key?await api(location.pathname.slice(1)):{data:{name:'',sender:'',message:'',photos:['','']}};
  if(record.disabled)throw Error('贺卡已停用，请在商家后台重新启用。');
  if(record.locked&&!staff)return success();
  editor();
}
init().catch(e=>{app.innerHTML=hero('暂时无法打开','请核对链接或联系商家',brand)+'<div class="content"><div class="panel">'+esc(e.message)+'</div></div>'});
