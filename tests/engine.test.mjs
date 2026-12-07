import test from 'node:test';
import assert from 'node:assert/strict';
import {Simulator} from '../js/engine.mjs';
export function charge(s){
  s.chock();
  for(let i=0;i<5;i++){s.pedal(true);s.pedal(false)}
  s.ignition('START');s.advance(10);
}
export function prepare(s){
  s.ignition('OFF');s.ignition('ON');s.valve('yellow');
  if(s.type==='A')s.valve('red');
  s.pedal(true);s.advance(1.3);
}
for(const type of ['A','B']){
  test(type+' initial conditions and charge cycle',()=>{
    const s=new Simulator(type);
    assert.deepEqual(s.tanks,[125,125]);
    for(const key of ['engine','chocks','brake','gas','yellow','red','warning'])assert.equal(s[key],false);
    assert.equal(s.key,'OFF');assert.equal(s.timer,null);
    s.valve('red');assert.equal(s.red,type==='A');
    charge(s);assert.equal(s.psi,125);assert.equal(s.loaded,false);
    s.advance(90);assert.equal(s.psi,125);
  });
  test(type+' leakage excludes initial application, holds exactly one minute',()=>{
    const s=new Simulator(type,2);prepare(s);
    const before=s.psi;s.startTimer();s.advance(59.99);
    assert.equal(s.measure,null);s.advance(.02);
    const loss=s.measure.start[0]-s.measure.end[0];
    assert.ok(Math.abs(loss-(type==='A'?2:1))<1e-8);
    assert.equal(s.measure.start[0],before);assert.equal(s.measure.seconds,60);
    assert.deepEqual(s.tanks,[s.psi,s.psi]);
  });
}
test('accelerator, key power, cut-in and engine off',()=>{
  const s=new Simulator();s.chock();s.pedal(true);s.pedal(false);s.ignition('START');s.advance(4);
  assert.equal(s.psi,120);
  for(let i=0;i<4;i++){s.pedal(true);s.pedal(false)}
  s.advance(1);assert.equal(s.psi,103);s.gas=true;s.advance(1);assert.equal(s.psi,111);
  s.ignition('OFF');s.advance(50);assert.equal(s.psi,111);
});
test('early and interrupted attempts are recorded',()=>{
  const s=new Simulator('A',2);s.startTimer();assert.equal(s.errors.length,1);
  prepare(s);s.startTimer();s.advance(30);s.pedal(false);assert.equal(s.timer,null);
  s.pedal(true);s.advance(2);s.startTimer();s.interrupt();s.advance(100);assert.equal(s.measure,null);
});
