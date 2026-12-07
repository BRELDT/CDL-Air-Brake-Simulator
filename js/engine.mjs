import {vehicle as v} from './config.mjs';

// Time is measured in seconds. Public actions are applied after advance()
// brings the model up to the input timestamp.
export class Simulator {
  constructor(type='A', section=0) {
    this.type=type;
    this.section=section;
    this.time=0;
    this.tanks=[v.full,v.full];
    this.key='OFF';
    this.engine=false;
    this.loaded=false;
    this.chocks=false;
    this.yellow=false; // true means valve pushed in
    this.red=false;
    this.brake=false;
    this.gas=false;
    this.heldSince=0;
    this.timer=null;
    this.measure=null;
    this.facts={};
    this.errors=[];
    this.events=[];
    this.answers={};
    if(section>=2) this.chocks=true;
    if(section===2) { this.engine=true; this.key='ON'; }
    if(section>=3) {
      this.key='ON';
      this.red=type==='A';
      this.yellow=true;
      this.tanks.fill(section===3?v.practiceWarningStart:v.practiceEmergencyStart);
    }
  }
  get psi(){return Math.min(...this.tanks)}
  get warning(){return this.key!=='OFF' && this.psi<=v.warning}
  get settled(){return this.brake && this.time-this.heldSince>=v.settle-1e-9}
  get released(){return this.yellow && (this.type==='B'||this.red)}
  get leakageReady(){return this.chocks && !this.engine && this.key==='ON' && this.released}
  error(part,message){
    this.events.push({name:'error',message});
    if(!this.errors.some(e=>e.part===part && e.message===message)) this.errors.push({part,message});
  }
  cancelTimer(message){
    if(this.timer){this.timer=null;this.error(2,message)}
  }
  interrupt(){
    this.cancelTimer('The timed hold was interrupted. Repeat it with the simulator in focus.');
    this.pedal(false); this.gas=false;
  }
  ignition(position){
    if(position==='START'){
      if(this.engine)return;
      if(!this.facts.pumped && this.section<=1)this.error(1,'Start after chocking and pumping to governor cut-in in this training scenario.');
      this.engine=true;this.key='ON';this.events.push({name:'start'});
    }else{
      this.key=position;
      if(position==='OFF'){
        if(this.engine && (this.facts.cutout || this.section===2))this.facts.shutdown=true;
        this.engine=false;
      }else if(this.facts.shutdown && !this.engine)this.facts.power=true;
    }
    if(!this.leakageReady)this.cancelTimer('The engine or ignition changed during measurement. Restore the leakage setup.');
  }
  chock(){
    this.chocks=!this.chocks;
    if(this.chocks)this.facts.chocked=true;
    else this.cancelTimer('Wheel chocks were removed during the hold. Secure the vehicle and repeat.');
  }
  valve(which){
    if(which==='red' && this.type==='B')return;
    const minimum=which==='red'?v.trailerPop:v.parkingPop;
    if(!this[which] && this.psi<=minimum){this.error(4,'Insufficient pressure to release this brake. Rebuild pressure first.');return}
    if(!this[which] && !this.chocks)this.error(2,'Secure the vehicle with chocks before releasing a parking control.');
    this[which]=!this[which];
    if(this[which] && this.facts.power)this.facts[which]=true;
    this.events.push({name:'valve'});
    if(!this.released)this.cancelTimer('A parking control changed during the hold. Release both applicable controls and repeat.');
  }
  pressure(delta,source){
    const before=this.psi;
    this.tanks=this.tanks.map(p=>Math.max(0,Math.min(v.full,p+delta)));
    if(this.psi<=v.cutIn)this.loaded=true;
    const fan=source==='pedal' && !this.engine && this.key==='ON';
    if(before>v.warning && this.warning){
      this.events.push({name:'warning',psi:v.warning});
      if(fan && (this.measure || this.section===3))this.facts.warning=v.warning;
    }
    for(const [name,level] of [['red',v.trailerPop],['yellow',v.parkingPop]]){
      if(this[name] && this.psi<=level){
        this[name]=false;this.events.push({name:'pop',valve:name,psi:level});
        if(fan && (this.facts.warning || this.section===4))this.facts[name+'Pop']=level;
        this.cancelTimer('Automatic application interrupted the measurement. Rebuild pressure and reset the controls.');
      }
    }
  }
  pedal(down){
    if(this.brake===down)return;
    this.brake=down;
    if(!down){this.cancelTimer('The pedal was released before 60 seconds. Hold it continuously.');return}
    this.heldSince=this.time;
    this.pressure(-v.application,'pedal');
    this.events.push({name:'air'});
    if(this.chocks && !this.engine && this.key==='OFF' && this.psi<=v.cutIn)this.facts.pumped=true;
    if(!this.chocks && !this.engine && this.section<=1)this.error(1,'Install the chocks before the preliminary pump-down.');
    this.validApplication=this.leakageReady && !!this.facts.power && !!this.facts.yellow && (this.type==='B'||!!this.facts.red);
  }
  startTimer(){
    if(this.timer)return;
    if(!this.settled || !this.leakageReady || !this.validApplication){
      this.error(2,'Start timing after shutdown, key ON, valve release and a stabilized full brake application.');
      return;
    }
    this.timer={start:this.time, tanks:[...this.tanks]};
    this.facts.timed=true;
  }
  advance(seconds){
    if(!(seconds>0 && Number.isFinite(seconds)))return;
    const end=this.time+seconds;
    while(this.time<end){
      const stableAt=this.heldSince+v.settle;
      const deadline=this.timer?this.timer.start+v.minute:Infinity;
      let stop=Math.min(end,deadline);
      if(this.brake && stableAt>this.time)stop=Math.min(stop,stableAt);
      const leak=this.brake && this.time>=stableAt?v.leak[this.type]/v.minute:0;
      const fill=this.engine && this.loaded?(this.gas?v.fastFill:v.idleFill):0;
      const rate=fill-leak;
      if(rate>0)stop=Math.min(stop,this.time+(v.full-this.psi)/rate);
      if(rate<0 && this.engine && !this.loaded)stop=Math.min(stop,this.time+(v.cutIn-this.psi)/rate);
      const elapsed=Math.max(0,stop-this.time);
      this.pressure(rate*elapsed,'flow');
      this.time=stop;
      if(fill && this.psi>=v.full-1e-8){
        this.tanks.fill(v.full);this.loaded=false;this.facts.cutout=v.full;this.events.push({name:'cutout'});
      }
      if(rate<0 && this.psi<=v.cutIn+1e-8)this.loaded=true;
      if(this.timer && this.time>=deadline){
        this.measure={start:this.timer.tanks,end:[...this.tanks],seconds:v.minute};
        this.timer=null;
      }
    }
  }
}
