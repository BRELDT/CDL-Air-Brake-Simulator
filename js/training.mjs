import {vehicle as v,limits} from './config.mjs';
export const titles=['','Governor cutoff','Applied leakage','Low air warning','Emergency activation'];
export function standard(s,p){
  return ['', 'Watch both gauges build to cutoff. The usual range is '+limits.cutout.join('–')+' PSI, subject to manufacturer specifications.',
    'With engine off, key on and parking controls released, measure one full minute of stabilized full application. Maximum loss for this vehicle class is '+limits.leak[s.type]+' PSI.',
    'Fan the brakes with key power and engine off. The warning must activate before pressure falls below '+limits.warning+' PSI.',
    'Automatic application normally occurs at '+limits.emergency.join('–')+' PSI, or the manufacturer setting.'+(s.type==='A'?' Trailer protection must activate before or with the tractor.':'')+' A remaining charged circuit provides backup. On non-pop-out designs listen for the application exhaust.'][p];
}
export function statements(s,p){
  const a=s.type==='A', leak=v.leak[s.type],max=limits.leak[s.type];
  return [[],[
    'Both gauges rose to '+v.full+' PSI and stopped. Normal cutoff is about '+limits.cutout.join('–')+' PSI, or the manufacturer setting.',
    'Both gauges read '+v.full+' PSI before startup, so that initial reading verifies governor cutoff.',
    'The compressor stopped at '+v.cutIn+' PSI. This is the normal governor cutoff range.'
  ],[
    'After stabilization, both tanks lost '+leak+' PSI in one minute. This vehicle can lose at most '+max+' PSI during that minute.',
    'I include the initial pedal application drop in my one-minute loss. The maximum is '+max+' PSI.',
    'My stabilized loss was '+max+' PSI per tank. The maximum allowed loss is '+leak+' PSI.'
  ],[
    'The warning came on at '+v.warning+' PSI while I fanned the brake. It must come on before pressure falls below '+limits.warning+' PSI.',
    'The warning came on at '+limits.warning+' PSI. It can wait until the parking brake applies.',
    'The warning came on at '+v.warning+' PSI. Testing with the ignition off confirms the electrical warning works.'
  ],[
    (a?'Trailer supply tripped at '+v.trailerPop+' PSI before the tractor at '+v.parkingPop+' PSI. The trailer must trip first or together.':'The single-unit parking control tripped at '+v.parkingPop+' PSI.')+' The range is '+limits.emergency.join('–')+' PSI or manufacturer specification. A charged backup circuit can keep the valves in.',
    (a?'The tractor tripped first at '+v.trailerPop+' PSI and the trailer followed.':'The parking control tripped at '+v.warning+' PSI.')+' That sequence verifies emergency application.',
    'Automatic application occurred at '+v.parkingPop+' PSI. Losing either one of the two circuits must immediately trip every valve.'
  ]][p];
}
export function criteria(s){
  const f=s.facts;
  return [[],[
    ['Install wheel chocks (scenario)',f.chocked],
    ['Pump down with engine off to cut-in (instructor)',f.pumped],
    ['Build both tanks to governor cutoff',f.cutout]],
    [['Shut engine off after buildup',f.shutdown],['Return ignition to ON',f.power],
    ['Release yellow parking control',f.yellow],...(s.type==='A'?[['Release red trailer supply',f.red]]:[]),
    ['Time a stabilized application continuously for one minute',s.measure]],
    [['Fan the brake with electrical power and observe warning onset',f.warning]],
    [...(s.type==='A'?[['Fan down to automatic trailer protection',f.redPop]]:[]),
    ['Continue to automatic parking brake application',f.yellowPop]]];
}
export function score(s){
  const rows=criteria(s);
  const parts=(s.section?[s.section]:[1,2,3,4]).map(p=>{
    const errors=s.errors.filter(e=>e.part===p);
    const answer=s.answers[p];
    const pass=rows[p].every(([,done])=>!!done) && answer===0 && !errors.length;
    return {p,checks:rows[p],errors,answer,pass};
  });
  return {parts,pass:parts.every(x=>x.pass)};
}
export function guide(s){
  const f=s.facts, part=s.section;
  if(!part||part===1){
    if(!s.chocks)return ['chock','Install the wheel chocks to secure the vehicle.'];
    if(!f.pumped)return [s.engine?'off':'brake','With the engine off, tap and release the brake until both tanks reach '+v.cutIn+' PSI. This lets you demonstrate a fresh charge cycle.'];
    if(!f.cutout)return s.engine?['gas','Watch both gauges rise. Hold the accelerator for faster buildup and observe the cutoff.']:['start','Start the engine to drive the compressor.'];
    if(s.answers[1]!==0)return ['explain','Explain your measured cutoff and its acceptable range.'];
  }
  if(!part||part===2){
    if(!s.measure){
      if(s.engine)return ['off','Shut off the engine so the compressor cannot mask escaping air.'];
      if(s.key==='OFF')return ['on','Turn the ignition ON for electrical power. Leave the engine stopped.'];
      if(!s.yellow)return ['yellow','Push in the yellow valve to release the parking brake.'];
      if(s.type==='A'&&!s.red)return ['red','Push in the red valve to supply the trailer.'];
      if(!s.brake)return ['brake','Fully apply and hold the service brake. Watch the initial pressure drop settle.'];
      if(!s.settled)return ['brake','Keep holding through the initial application drop.'];
      if(!s.timer)return ['timer','Keep holding the pedal and start the timer with another finger. Keyboard: hold Space on the pedal and press T.'];
      return ['brake','Keep the pedal held for the entire minute. Compare both readings at the end.'];
    }
    if(s.answers[2]!==0)return ['explain','Release the pedal. Explain the stabilized one-minute loss and the maximum for this class.'];
  }
  if(!part||part===3){
    if(!f.warning)return ['brake','With the engine off and ignition ON, fan the pedal. Observe the gauge reading when the low-air lamp first illuminates.'];
    if(s.answers[3]!==0)return ['explain','Explain the warning activation pressure and the required warning threshold.'];
  }
  if(!part||part===4){
    if(!f.yellowPop)return ['brake','Continue fanning. Watch the valve controls move outward and note their activation pressures.'];
    if(s.answers[4]!==0)return ['explain','Explain automatic application, the vehicle readings and dual-circuit backup.'];
  }
  return ['finish','Select Finish Test to review your demonstration.'];
}
export function observation(s,p){
  const f=s.facts,m=s.measure;
  if(p===1 && f.cutout)return 'Both gauges reached '+f.cutout+' PSI at cutoff.';
  if(p===2 && m)return ['Primary','Secondary'].map((name,i)=>name+' '+m.start[i].toFixed(1)+' → '+m.end[i].toFixed(1)+' PSI ('+(m.start[i]-m.end[i]).toFixed(1)+' PSI/min)').join(' · ');
  if(p===3 && f.warning)return 'Warning onset at '+f.warning+' PSI.';
  if(p===4 && (f.redPop||f.yellowPop))return [f.redPop&&'Trailer '+f.redPop+' PSI',f.yellowPop&&'Parking '+f.yellowPop+' PSI'].filter(Boolean).join(' · ');
  return 'No qualifying measurement recorded.';
}
