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
const dog='./图片素材/7-4.png';
let info, record, all=[], filter='全部', busy=false, toastTimer;
const staff=false;
const isAdmin=location.pathname==='/admin';
const field=s=>$('#'+s);
const click=(id,fn)=>{field(id).onclick=fn};
function notify(msg){
  clearTimeout(toastTimer);
  if(sheet.open){$('.modal-error').textContent=msg;return}
  tip.textContent=msg;toastTimer=setTimeout(()=>tip.textContent='',2700);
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
function deadline(ts){
  return new Date((ts+8*3600)*1000).toISOString().slice(0,19).replace('T',' ');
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
  click('use',()=>{photos[i]=compress(c);originals[i]=source;drawPhotos();closeSheet()});
  draw();
}
function updateCount(){field('chars').textContent=field('message').value.length}
function editor(){
  const data=record.data;
  photos=data.photos.slice();originals=[null,null];
  const nav=staff?button('back','商家后台','','back'):info.shop?brand:button('history','制作记录','','history');
  app.innerHTML=hero(staff?'代做生日贺卡':'制作生日贺卡',staff?'订单号 '+esc(record.number):'给 TA 一份专属的生日惊喜',nav+button('help','制作帮助','','help'),info.shop&&!staff?'技术演示':'柿子小狗')+`
  <div class="content">
    ${info.trial?'<aside class="trial">公网测试 · 请使用非敏感图片和虚构昵称。内容通过 Cloudflare 传输并暂存于测试电脑，持有分享链接的人可以查看。</aside>':''}
    ${(info.shop||info.cloud)?`<aside class="trial">${info.demo?'同一 Wi-Fi 演练 · 仅用测试图片<br>':''}${record.expires_at?'贺卡有效至 '+deadline(record.expires_at)+'（北京时间），修改不会延期。':'仅用非敏感测试图片，首次生成后有效 30 天。<br>草稿自最后一次保存起保留 7 天。'}<span id="draftTime">${record.draft_until?'当前草稿保留至 '+deadline(record.draft_until)+'（北京时间）':''}</span></aside>`:''}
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
    <p class="hint">${info.cloud?'存草稿或预览时，昵称、署名、裁剪后的照片和寄语会保存到云端。请保管好制作链接，拿到它的人能查看和修改草稿。生成后无法修改，持有分享链接的人都能观看。到期后链接失效，内容将自动清理。请只上传有权分享的内容。':'照片和寄语会出现在贺卡中，请仅使用有权分享的内容。'}</p>
    ${info.shop?`<div class="panel"><h3>使用与隐私说明</h3><p class="hint">保存或预览会将昵称、署名、照片和寄语提交到境外 Supabase 测试项目，用于制作和展示贺卡。请保管好制作链接，任何拿到分享链接的人都能查看贺卡。到期后链接失效，系统清理上述内容，项目暂停时清理可能延后。需要提前删除请联系测试发起人。<br>${esc(info.contact)}</p><label class="accept"><input id="accept" type="checkbox">我已阅读并确认有权上传和分享这些内容</label></div>`:''}
  </div>
  <div class="dock">${button('draft','存草稿','secondary')}${button('preview','预览贺卡','primary','eye')}</div>`;
  if(field('back'))click('back',()=>location.href='/admin');
  if(field('history'))click('history',showHistory);
  click('help',()=>modal('制作帮助','<h3>1. 填写基本信息</h3><p>收礼人昵称会出现在开场和生日信中，署名可以不填。</p><h3>2. 选择照片和寄语</h3><p>选取两张照片，调整裁剪范围。点击照片可以更换或交换顺序。寄语最多 180 字。</p><h3>3. 预览并生成</h3><p>预览会保存草稿。确认生成后，复制分享链接或保存二维码发给收礼人。'+(info.cloud?'生成后无法修改，请先核对照片和寄语。':'需要再次修改时，请联系商家。')+'</p>'));
  click('sample',sample);click('suggest',suggestions);
  field('message').oninput=updateCount;updateCount();drawPhotos();
  if(!record.edit)field('draft').remove();else click('draft',()=>run(async()=>{await save(false);notify(record.draft_until?'草稿已保存至 '+deadline(record.draft_until)+'（北京时间）':'草稿已保存，可通过当前链接继续制作')}));
  click('preview',()=>run(async()=>{
    if(!field('name').value.trim()){field('name').focus();throw Error('请填写收礼人昵称')}
    if(!photos.every(Boolean)){field('photos').scrollIntoView({block:'center'});throw Error('请上传两张照片')}
    if(!field('message').value.trim()){field('message').focus();throw Error('请填写生日寄语')}
    if(record.edit) await save(false);preview('draft',!!record.edit);
  }));
}

function compress(canvas){
 for(const q of [.84,.74,.6,.45]){const uri=canvas.toDataURL('image/jpeg',q);if(uri.length<=600000)return uri}
 throw Error('照片过大，请换一张。');
}
function readPreview(){
 return {name:field('name').value.trim(),sender:field('sender').value.trim(),message:field('message').value.trim(),photos:[...photos]};
}
function sample(){preview('sample',false)}
function preview(mode,publish){
 const src='./card.html#'+(mode==='sample'?'sample':'local');
 modal('贺卡预览','<iframe title="生日贺卡" src="'+src+'" allow="autoplay"></iframe><div class="links">'+button('return','返回','secondary')+(publish?button('publish','生成贺卡','primary','gift'):'')+'</div>',true);
 click('return',closeSheet);
 if(publish)click('publish',()=>run(async()=>{await save(true);closeSheet();await success()}));
}
async function save(publish){
 if(!field('accept').checked){field('accept').focus();throw Error('请先勾选使用与隐私说明')}
 const result=await rpc(publish?'publish':'save',record.rev,readPreview());
 record={...result,edit:ticket};
 if(result.draft_until)field('draftTime').textContent='草稿保留至 '+deadline(result.draft_until)+'（北京时间）';
}
async function success(){
 if(!ticketPattern.test(record.view))throw Error('观看链接无效');
 const link=new URL('./card.html#view/'+record.view,location.href).href;
 const image=await QRCode.toDataURL(link,{width:430,margin:4,color:{dark:'#3b2410'}});
 app.innerHTML=hero('贺卡已生成','把这份惊喜送给 TA 吧',brand)+'<div class="content"><section class="panel success"><h2>分享生日贺卡</h2><div class="qr"><img src="'+image+'" alt="贺卡二维码"><a href="'+image+'" download="生日贺卡.png" class="link">保存二维码</a></div><p class="trial">有效至 '+deadline(record.expires_at)+'（北京时间）<br>持有观看链接的人可以查看，请勿公开转发。</p><input id="url" class="line" readonly value="'+esc(link)+'"><div class="links"><a href="'+esc(link)+'" class="secondary" target="_blank" rel="noopener">打开贺卡</a>'+button('copy','复制链接','primary','copy')+'</div></section></div>';
 bindCopy();window.scrollTo(0,0);
}
function home(){
 app.innerHTML=hero('生日贺卡','把一份小惊喜送给喜欢的人',brand,'小狗的生日派对')+'<div class="content"><section class="panel start-demo"><h2>一份会动的祝福</h2><p class="hint">陪小狗吹蜡烛、看照片，再读一封生日信。</p><a class="primary" href="./card.html#sample">打开生日样卡</a><a class="secondary" href="#try">试做一张贺卡</a><p class="hint">非商业技术演示 · 试做仅在本机预览，刷新后清空。云端生成和分享请使用单独发放的测试链接。</p></section></div>';
}
async function init(){
 info={shop:true,cloud:false,contact:'非商业技术演示 · 仅使用非敏感测试图片'};
 if(!route)return home();
 if(route!=='try'&&route!=='edit')throw Error('请核对链接');
 record=route==='edit'?{...await rpc('edit'),edit:ticket}:{};
 if(record.locked)return success();
 record.data??={name:'',sender:'',message:'',photos:['','']};
 editor();
 if(!record.edit){
  $('aside.trial').textContent='本机试做 · 仅在本页预览，照片和寄语不会上传。云端分享需专属测试链接。';
  $('.accept').closest('div').remove();field('preview').style.gridColumn='1/-1';
  click('help',()=>modal('试做说明','<p>请填写昵称、上传两张图片和寄语，然后预览。关闭网页后内容不保留。</p>'));
 }
}
init().catch(e=>{app.innerHTML=hero('暂时无法打开','请检查测试链接',brand)+'<div class="content"><section class="panel">'+esc(e.message)+'</section></div>'});
