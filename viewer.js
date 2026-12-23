(async()=>{
 let data;
 if(route==='sample')data={name:'小橘子',sender:'柿子小狗',photos:['./图片素材/7-2.png','./图片素材/6-1.png'],message:'新的一岁\n愿你有热爱可追\n有美梦可期\n每天都有小惊喜'};
 else if(route==='local'&&window.parent!==window)data=parent.readPreview();
 else if(route==='view')data=(await rpc('view')).data;
 if(!data)throw Error('请用完整的观看链接打开。');
 playCard({...data,message:data.message.split('\n')});
})().catch(err=>{
 document.body.replaceChildren();
 document.body.style='display:grid;place-content:center;min-height:100dvh;padding:24px;color:#89421c';
 document.body.textContent=err.message;
});

function playCard(birthday){
'use strict';
const $ = s => document.querySelector(s);
const card = $('#card'), sound = $('#sound'), letter = $('#letter');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.title = birthday.name + '，生日快乐！';
document.querySelectorAll('[data-name]').forEach(el => el.textContent = birthday.name);
const greeting = birthday.greeting || greetingLabel;
if (greeting?.name === birthday.name) {
  const title = $('h1');
  const art = new Image();
  art.alt = title.textContent;
  art.onload = () => title.replaceChildren(art);
  art.src = greeting.src;
}
$('#message').textContent = birthday.message.join('\n');
if (birthday.sender) {
  const signature=document.createElement('p');
  signature.textContent='—— '+birthday.sender;
  signature.className='signature';
  $('.note').append(signature);
}
birthday.photos.forEach((src, i) => {
  if (!src) return;
  const photo = $('#photo' + (i + 1));
  photo.src = src;
  photo.classList.add('custom');
});

// A quiet music-box arrangement, started directly by a touch, without network requests.
const music = (() => {
  let ctx, mix, next, step = 0, timer;
  const tune = [
    [60,.75],[60,.25],[62,1,48],[60,1],[65,1],[64,2,43],
    [60,.75],[60,.25],[62,1,43],[60,1],[67,1],[65,2,41],
    [60,.75],[60,.25],[72,1,41],[69,1],[65,1],[64,1,45],[62,1],
    [70,.75],[70,.25],[69,1,46],[65,1],[67,1,43],[65,3,41],[0,1]
  ];
  function bell(key, at, volume, sustain) {
    const osc = ctx.createOscillator(), env = ctx.createGain();
    osc.frequency.value = 440*Math.pow(2,(key-69)/12);
    env.gain.setValueAtTime(.00001, at);
    env.gain.exponentialRampToValueAtTime(volume,at+.018);
    env.gain.exponentialRampToValueAtTime(.00001,at+sustain);
    osc.connect(env).connect(mix);
    osc.start(at);
    osc.stop(at+sustain+.01);
  }
  function schedule() {
    while (next < ctx.currentTime+.35) {
      let [key, beats, bass] = tune[step];
      if (key) {
        bell(key+12,next,.12,2.1);
        bell(key+24,next,.023,.7);
        if (bass) {
          bell(bass,next,.068,2.8);
          bell(bass+7,next+.27,.037,2.2);
        }
      }
      next += beats*.59;
      step = (step+1)%tune.length;
    }
  }
  function stop() {
    clearInterval(timer);
    sound.classList.remove('playing');
    if (mix) {
      const old = mix;
      old.gain.setTargetAtTime(0,ctx.currentTime,.04);
      setTimeout(()=>old.disconnect(),300);
      mix = null;
    }
  }
  function start(reset=false) {
    stop();
    if (reset) step = 0;
    if (sound.getAttribute('aria-pressed') !== 'true' || document.hidden) return;
    try {
      ctx ||= new (window.AudioContext || window.webkitAudioContext)();
      const current = mix = ctx.createGain();
      mix.connect(ctx.destination);
      ctx.resume().then(()=>{
        if (current !== mix) return;
        next = ctx.currentTime+.02;
        schedule();
        timer = setInterval(schedule,150);
        sound.classList.add('playing');
      }).catch(()=>sound.setAttribute('aria-pressed','false'));
    } catch { sound.setAttribute('aria-pressed','false'); }
  }
  return {start,stop};
})();
sound.onclick = () => {
  const enabled = sound.getAttribute('aria-pressed') === 'true';
  sound.setAttribute('aria-pressed',String(!enabled));
  if (enabled) music.stop();
  else music.start();
};

const canvas = $('#confetti'), paint = canvas.getContext('2d');
let particles = [], frame;
function burst(size) {
  if (reduced) return;
  cancelAnimationFrame(frame);
  const w=card.clientWidth, h=card.clientHeight, dpr=Math.min(devicePixelRatio,2);
  canvas.width=w*dpr;
  canvas.height=h*dpr;
  paint.scale(dpr,dpr);
  const colors=['#f5a225','#ee7ca9','#80baf3','#b7c04b','#fa8241'];
  const rand = Math.random;
  particles = Array.from({length:size},(_,i)=>({
    x:w*(i%2 ? .04 : .96), y:h*(.56+.28*rand()), speed:w*(.15+rand()*.89)*(i%2 ? 1 : -1),
    rise:h*(.38+rand()*.99),r:rand()*5,spin:rand()*10-5, color:colors[i%5], s:3+rand()*4
  }));
  const start=performance.now();
  function draw(now) {
    const t=(now-start)/1000;
    paint.clearRect(0,0,w,h);
    if (t>2.7) return;
    for(const p of particles) {
      paint.save();
      paint.translate(p.x+p.speed*(1-Math.exp(-t))+Math.sin(6*t+p.r)*12,p.y-p.rise*t+h*.65*t*t);
      paint.rotate(p.r+p.spin*t);
      paint.globalAlpha=Math.min(1,(2.7-t)*2);
      paint.fillStyle=p.color;
      paint.fillRect(-p.s/2,-p.s,p.s*Math.cos(t*7+p.r),p.s*2);
      paint.restore();
    }
    frame=requestAnimationFrame(draw);
  }
  frame=requestAnimationFrame(draw);
}

function state(name) {
  card.dataset.state = name;
  document.querySelectorAll('.scene').forEach(el=>{
    const active = el.classList.contains(name==='greeting' ? 'cover' : name);
    el.setAttribute('aria-hidden',String(!active));
    el.inert = !active;
  });
}
// Render and sample the same hand-lettered labels on every device.
const labels = new Map(Object.entries(heartLabels).map(([word, src])=>{
  const image = new Image();
  image.alt = '';
  image.src = src;
  return [word,image];
}));
let particleFrame;
function gatherText(node, duration, first, number, label) {
  const box=node.parentElement;
  const size=box.clientWidth;
  const layer=document.createElement('canvas');
  const ctx=layer.getContext('2d',{willReadFrequently:true});
  if (!ctx || !size) return;
  layer.width=layer.height=size;
  const color=getComputedStyle(node).color;
  const {width,height}=label.getBoundingClientRect();
  ctx.drawImage(label,(size-width)/2,(size-height)/2,width,height);
  const pixels=ctx.getImageData(0,0,size,size).data;
  const dots=[];
  const step=size/(number ? 184 : 164);
  const random=Math.random;
  for (let row=0;row<size;row+=step) {
    for (let col=0;col<size;col+=step) {
      if (pixels[4*(Math.floor(row)*size+Math.floor(col))+3]<100) continue;
      const angle=random()*2*Math.PI;
      const distance=size*(.14+.25*random());
      dots.push({
        x:col, y:row, dx:size/2+distance*Math.cos(angle)-col,
        dy:size/2+.71*distance*Math.sin(angle)-row,
        bend:(random()-.5)*.67, delay:random()*.22, travel:.54+random()*.27,
        radius:step*(.36+random()*.24), color:random()<.7 ? color : '#ffac32'
      });
    }
  }
  if (!dots.length) return;
  const dpr=Math.min(devicePixelRatio,2);
  layer.width=layer.height=Math.round(size*dpr);
  ctx.scale(dpr,dpr);
  node.style.opacity=0;
  box.append(layer);
  const clamp=v=>Math.max(0,Math.min(1,v));
  function draw(now) {
    // Use the same clock as the countdown, including when the tab resumes.
    const elapsed=duration-(document.hidden ? remaining : deadline-now);
    const t=clamp((elapsed-(first ? 320 : 0))/(number ? 510 : 790));
    if (t>=1) {
      node.style.removeProperty('opacity');
      layer.remove();
      return;
    }
    ctx.clearRect(0,0,size,size);
    const ink=clamp((t-.81)/.19);
    node.style.opacity=ink;
    for (const dot of dots) {
      const p=clamp((t-dot.delay)/dot.travel);
      if (!p) continue;
      const u=1-(1-p)**3*(1+3*p), arc=4*u*(1-u)*dot.bend;
      const x=dot.x+dot.dx*(1-u)-dot.dy*arc;
      const y=dot.y+dot.dy*(1-u)+dot.dx*arc;
      ctx.globalAlpha=Math.min(1,p*5)*(1-ink);
      ctx.fillStyle=p>.72 ? color : dot.color;
      ctx.beginPath();
      ctx.arc(x,y,dot.radius*(.83+.25*u),0,2*Math.PI);
      ctx.fill();
    }
    particleFrame=requestAnimationFrame(draw);
  }
  particleFrame=requestAnimationFrame(draw);
}
function say(word, duration, first) {
  cancelAnimationFrame(particleFrame);
  const node=document.createElement('span');
  const number = word.length===1;
  node.style.setProperty('--exit', (duration-140)+'ms');
  node.textContent=word;
  $('#words').classList.toggle('number',number);
  $('#words').replaceChildren(node);
  $('.sr').textContent=word;
  const label=labels.get(word);
  if (label?.naturalWidth) {
    node.classList.add('lettering');
    node.append(label);
    if (!reduced) gatherText(node,duration,first,number,label);
  }
}
const beats = [['祝你',1700],['生日快乐',1800],['3',1000],['2',1000],['1',1000]];
const steps = [
  ...beats.map(([word,duration],i)=>[i===0 ? 1500 : beats[i-1][1],()=>{
    if (i===0) state('heart');
    say(word,duration,i===0);
  }]),
  [beats[beats.length-1][1],()=>{
    state('cake');
    burst(115);
    $('.sr').textContent='生日快乐！还有一份惊喜送给你';
  }]
];
let index=0, remaining=0, deadline=0, timeout;
function advance(delay) {
  remaining=delay;
  deadline=performance.now()+delay;
  timeout=setTimeout(()=>{
    steps[index][1]();
    index++;
    if (index<steps.length) advance(steps[index][0]);
  },delay);
}
function begin() {
  clearTimeout(timeout);
  letter.hidden=true;
  $('#opening').hidden=false;
  state('greeting');
  music.start(true);
  index=0;
  advance(steps[0][0]);
}
$('#start').onclick=begin;
const reveals = [...document.querySelectorAll('.reveal')];
const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries=>{
  for (const entry of entries) if (entry.isIntersecting) {
    entry.target.classList.add('visible');
    observer.unobserve(entry.target);
  }
},{root:letter,threshold:.06}) : null;
$('#unwrap').onclick=()=>{
  state('letter');
  $('#opening').hidden=true;
  letter.hidden=false;
  letter.scrollTop=0;
  letter.focus({preventScroll:true});
  for (const item of reveals) {
    item.classList.toggle('visible',!observer || reduced);
    if (observer && !reduced) observer.observe(item);
  }
  burst(60);
};
$('#replay').onclick=()=>{
  observer?.disconnect();
  begin();
};
document.addEventListener('visibilitychange',()=>{
  $('.heart').classList.toggle('paused',document.hidden);
  const running=['greeting','heart'].includes(card.dataset.state);
  if (document.hidden) {
    if (running) {
      clearTimeout(timeout);
      remaining=Math.max(0,deadline-performance.now());
    }
    music.stop();
  } else {
    if (running) advance(remaining);
    if (card.dataset.state!=='cover') music.start();
  }
});
state('cover');

}