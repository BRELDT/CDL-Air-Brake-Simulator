import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Simulator} from '../js/engine.mjs';
import {score,guide} from '../js/training.mjs';
const tap=s=>{s.pedal(true);s.pedal(false)};
function throughLeak(type){
  const s=new Simulator(type);s.chock();
  for(let n=0;n<5;n++)tap(s);
  s.ignition('START');s.gas=true;s.advance(4);s.gas=false;
  s.ignition('OFF');s.ignition('ON');s.valve('yellow');
  if(type==='A')s.valve('red');
  s.pedal(true);s.advance(1.3);s.startTimer();s.advance(60);s.pedal(false);
  return s;
}
for(const type of ['A','B']){
  test(type+' complete exam needs all physical events and spoken results',()=>{
    const s=throughLeak(type);
    while(s.psi>20)tap(s);
    assert.equal(score(s).pass,false);
    s.answers={1:0,2:0,3:0,4:0};assert.equal(score(s).pass,true);
    const pops=s.events.filter(e=>e.name==='pop').map(e=>e.psi);
    assert.deepEqual(pops,type==='A'?[35,30]:[30]);
    s.answers[2]=2;assert.equal(score(s).pass,false);
  });
  test(type+' verbal answers alone cannot pass',()=>{
    const s=new Simulator(type);s.answers={1:0,2:0,3:0,4:0};
    assert.ok(score(s).parts.every(r=>!r.pass));
  });
  test(type+' warning requires power and clears on recovery',()=>{
    const s=new Simulator(type,3);while(s.psi>60)tap(s);
    assert.equal(s.warning,true);assert.equal(s.facts.warning,60);
    s.ignition('OFF');assert.equal(s.warning,false);s.ignition('ON');assert.equal(s.warning,true);
    s.ignition('START');s.advance(30);assert.equal(s.warning,false);
  });
  test(type+' valves cannot stay released at insufficient pressure',()=>{
    const s=new Simulator(type,4);while(s.psi>25)tap(s);
    s.valve('yellow');assert.equal(s.yellow,false);s.valve('red');assert.equal(s.red,false);
  });
  test(type+' engine-off fan requires deliberate releases',()=>{
    const s=new Simulator(type);s.chock();s.pedal(true);s.pedal(true);s.advance(1);
    assert.equal(s.psi,120);s.pedal(false);tap(s);assert.equal(s.psi,115);
  });
}
test('reset presets restrict assessment to selected part',()=>{
  for(let p=1;p<=4;p++){
    const s=new Simulator('B',p);assert.deepEqual(score(s).parts.map(x=>x.p),[p]);assert.deepEqual(s.answers,{});
    assert.equal(s.section,p);assert.equal(s.engine,p===2);assert.equal(s.brake,false);
  }
});
test('learn points to controls as actions are completed',()=>{
  const s=new Simulator();assert.equal(guide(s)[0],'chock');s.chock();assert.equal(guide(s)[0],'brake');
  for(let n=0;n<5;n++)tap(s);assert.equal(guide(s)[0],'start');
});
test('readings do not depend on frame cadence',()=>{
  const a=new Simulator('A',2),b=new Simulator('A',2);
  for(const s of [a,b]){
    s.ignition('OFF');s.ignition('ON');s.valve('yellow');s.valve('red');
    s.pedal(true);s.advance(1.3);s.startTimer();
  }
  a.advance(75);for(let i=0;i<750;i++)b.advance(.1);
  assert.ok(Math.abs(a.psi-b.psi)<1e-8);assert.ok(Math.abs(a.measure.end[1]-b.measure.end[1])<1e-8);
});
test('interruption has priority over unseen time',()=>{
  const s=throughLeak('A');s.pedal(true);s.advance(2);s.startTimer();s.advance(59.99);
  s.interrupt();s.advance(100);assert.equal(s.timer,null);assert.ok(s.errors.some(e=>e.message.includes('interrupted')));
});
