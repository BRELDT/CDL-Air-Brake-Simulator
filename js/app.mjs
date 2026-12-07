import {Simulator} from './engine.mjs';
import {gauge} from './gauge.mjs';
import {vehicle as v} from './config.mjs';
import {titles,standard,statements,score,guide,observation} from './training.mjs';
import {CabAudio} from './audio.mjs';
const audio=new CabAudio();
const $=id=>document.getElementById(id);
const d=$('dialog'),content=$('content');
const gauges=[gauge($('primary'),'Primary'),gauge($('secondary'),'Secondary')];
let mode='Learn',s=new Simulator(),last=performance.now(),active=false,finished=false;
let message='',highlight='',eventReading='',sound=true;
const owners=new Map();
function sync(){
  const now=performance.now();
  if(!finished&&!document.hidden)s.advance(Math.max(0,now-last)/1000);
  last=now;
}
function setText(node,text){if(node.textContent!==text)node.textContent=text}
function render(){
  while(s.events.length){
    const e=s.events.shift();
    if(e.name==='error' && mode!=='Exam')message=e.message;
    if(e.name==='cutout')eventReading='Cutoff '+v.full+' PSI';
    if(e.name==='warning')eventReading='Warning '+e.psi+' PSI';
    if(e.name==='pop')eventReading=(e.valve==='red'?'Trailer':'Parking')+' '+e.psi+' PSI';
    audioEvent(e.name);
  }
  gauges.forEach((write,i)=>write(s.tanks[i]));
  setText($('rpm'),(s.engine?(s.gas?v.fastRPM:v.idleRPM)+' RPM':'Engine off'));
  setText($('vehicle'),'Class '+s.type+' ⇄');
  $('vehicle').setAttribute('aria-label','Switch vehicle, current Class '+s.type);
  setText($('sound'),sound?'Sound on':'Sound off');
  $('sound').setAttribute('aria-pressed',sound);
  $('warning').classList.toggle('lit',s.warning);
  $('warning').setAttribute('aria-label',s.warning?'Low air warning active':'Low air warning inactive');
  let elapsed=s.timer?Math.min(v.minute,Math.floor(s.time-s.timer.start)):s.measure?v.minute:0;
  setText($('clock'),elapsed>=60?'01:00':'00:'+String(elapsed).padStart(2,'0'));
  setText($('timer'),s.timer?'Timing…':'Start timer');
  for(const id of ['yellow','red','chock','brake','gas']){
    const value=id==='chock'?s.chocks:s[id];
    $(id).setAttribute('aria-pressed',value);
    const b=$(id).querySelector('b');
    if(b)setText(b,id==='chock'?(value?'Installed':'Removed'):value?'In · released':'Out · applied');
  }
  $('red').hidden=s.type==='B';
  $('off').setAttribute('aria-pressed',s.key==='OFF');
  $('on').setAttribute('aria-pressed',s.key==='ON');
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',mode===b.dataset.mode));
  $('practice').hidden=mode!=='Practice';
  const [target,hint]=mode==='Learn'?guide(s):['',''];
  if(target!==highlight){if(highlight)$(highlight).classList.remove('target');if(target)$(target).classList.add('target');highlight=target}
  $('coach').classList.toggle('guided',mode==='Learn');
  setText($('coach'),mode==='Exam'?'':message||hint);
  setText($('eventReading'),eventReading);
  soundState();
}
const instrumentNote=document.createElement('span');
instrumentNote.id='eventReading';$('warning').after(instrumentNote);
function act(fn){sync();active=true;message='';fn();render()}
function reset(type=s.type,section=0){
  $('close').hidden=false;owners.clear();s=new Simulator(type,section);active=false;finished=false;last=performance.now();message='';eventReading='';$('practice').value=section;render();
}
function confirmReset(){return !active||finished||confirm('Reset this session and discard its current measurements?')}
function show(title){
  $('dialogTitle').textContent=title;content.replaceChildren();if(!d.open)d.showModal();
}
function add(tag,text,parent=content){
  const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
}
function button(text,fn,parent=content){const b=add('button',text,parent);b.className='item';b.onclick=fn;return b}
function explainPart(p){
  show(titles[p]);add('p','Choose the statement you would give the examiner.');
  const choices=statements(s,p);
  for(const i of [[1,0,2],[2,1,0],[0,2,1],[1,2,0]][p-1]){
    const b=button(choices[i],()=>{
      s.answers[p]=i;active=true;d.close();
      if(mode!=='Exam')message=i===0?'Explanation accepted.':standard(s,p);
      render();
    });
    if(s.answers[p]===i)b.classList.add('selected');
  }
}
$('explain').onclick=()=>{
  show('Explain to Examiner');
  (s.section?[s.section]:[1,2,3,4]).forEach(p=>button(titles[p],()=>explainPart(p)));
};
function results(){
  sync();s.interrupt();finished=true;render();const result=score(s);
  $('close').hidden=true;
  show((s.section?'Section practice':'Training test')+' · '+(result.pass?'PASS':'FAIL'));
  add('p','Virginia requires all four parts to be performed and explained. This independent result also evaluates the instructor’s full-tank pump-down and timer procedure.');
  for(const part of result.parts){
    const {p}=part,a=add('article','');add('h3',titles[p]+' · '+(part.pass?'Pass':'Review'),a);
    const ul=add('ul','',a);
    for(const [label,done] of part.checks)add('li',(done?'Completed · ':'Missing · ')+label,ul);
    for(const e of part.errors)add('li','Incorrect action · '+e.message,ul);
    add('p',part.answer===undefined?'Missing verbal explanation.':(part.answer===0?'Correct explanation · ':'Incorrect explanation · ')+statements(s,p)[part.answer],a);
    add('p',observation(s,p),a);add('p','Manual, p. 11-3 · '+standard(s,p),a);
    if(!part.pass){add('p','Review the missing or incorrect items above, then repeat the section.',a);button('Practice '+titles[p],()=>{mode='Practice';d.close();reset(s.type,p)},a)}
  }
  button('Restart complete test',()=>{d.close();reset()});
}
$('finish').onclick=results;
$('close').onclick=()=>d.close();
d.addEventListener('cancel',e=>{if(finished)e.preventDefault()});
$('restart').onclick=()=>{if(confirmReset())reset(s.type,s.section)};
$('vehicle').onclick=()=>{if(confirmReset())reset(s.type==='A'?'B':'A',s.section)};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
  if(b.dataset.mode!==mode&&confirmReset()){mode=b.dataset.mode;reset()}
});
$('practice').onchange=e=>{
  const section=Number(e.target.value);if(confirmReset())reset(s.type,section);else e.target.value=s.section;
};
for(const [id,fn] of Object.entries({
  off:()=>s.ignition('OFF'),on:()=>s.ignition('ON'),start:()=>s.ignition('START'),
  yellow:()=>s.valve('yellow'),red:()=>s.valve('red'),chock:()=>s.chock(),timer:()=>s.startTimer()
}))$(id).onclick=()=>act(fn);
$('help').onclick=()=>{
  show('Simulator guide');
  add('p','Tap the service brake to fan air. Hold it for a continuous application. Tap the valves to push or pull them. On a keyboard, focus a pedal and hold Space or Enter. Press T while holding to start the timer.');
  add('h3','Install on iPhone');add('p','Open the published site in Safari. Tap Share, then Add to Home Screen and Add. Load it online once before using it offline.');
  add('p','Independent educational simulator. Actual manufacturer specifications and official examination requirements govern real-world testing.');
  const link=add('a','Virginia DMV · modernized manual, page 11-3');link.href='https://www.dmv.virginia.gov/sites/default/files/forms/dmv60a.pdf#page=140';link.target='_blank';link.rel='noopener';
};
function audioEvent(name){if(sound&&!document.hidden)audio.effect(name)}
function soundState(){const enabled=sound&&!document.hidden&&!finished;audio.state(enabled&&s.engine,s.gas,enabled&&s.warning)}
function unlock(){if(sound)audio.unlock()}
document.addEventListener('pointerdown',unlock,{capture:true});
document.addEventListener('keydown',unlock,{capture:true});
$('sound').onclick=()=>{sound=!sound;render()};
function pedal(id,down){if(id==='brake')s.pedal(down);else s.gas=down}
for(const id of ['brake','gas']){
  const control=$(id);
  control.onpointerdown=e=>{
    e.preventDefault();
    if(owners.has(id))return;
    control.setPointerCapture(e.pointerId);
    owners.set(id,e.pointerId);
    act(()=>pedal(id,true));
  };
}
window.addEventListener('pointerup',e=>{
  for(const [id,owner] of owners){
    if(owner===e.pointerId){
      owners.delete(id);
      act(()=>pedal(id,false));
    }
  }
},true);
function interrupted(){
  // Discard any unseen interval before evaluating a pending deadline.
  last=performance.now();
  owners.clear();s.interrupt();render();
}
for(const id of ['brake','gas']){
  const control=$(id);
  control.oncontextmenu=e=>e.preventDefault();
  for(const event of ['lostpointercapture','pointercancel'])control.addEventListener(event,e=>{
    if(owners.get(id)===e.pointerId)interrupted();
  });
  control.onkeydown=e=>{
    if(![' ','Enter'].includes(e.key))return;
    e.preventDefault();
    if(!owners.has(id)){owners.set(id,'keyboard');act(()=>pedal(id,true))}
  };
}
document.addEventListener('keyup',e=>{
  if(![' ','Enter'].includes(e.key))return;
  for(const [id,owner] of owners)if(owner==='keyboard'){owners.delete(id);act(()=>pedal(id,false))}
});
document.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()==='t'&&!e.repeat&&!d.open)act(()=>s.startTimer());
});
window.addEventListener('blur',interrupted);
window.addEventListener('pagehide',interrupted);
window.addEventListener('orientationchange',interrupted);
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupted();else last=performance.now()});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
// A secondary finger does not reliably synthesize a click on mobile browsers.
$('timer').onpointerdown=e=>{e.preventDefault();act(()=>s.startTimer())};
$('timer').onclick=e=>{if(e.detail===0)act(()=>s.startTimer())};
let previous=0;
function frame(now){if(now-previous>=45){sync();render();previous=now}requestAnimationFrame(frame)}
render();requestAnimationFrame(frame);
