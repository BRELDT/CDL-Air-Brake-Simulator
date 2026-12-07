// Original synthesized motor, exhaust and warning sounds. Audio is unlocked by a user gesture.
export class CabAudio {
  unlock(){
    try{
      if(!this.ctx){
        this.ctx=new (window.AudioContext||window.webkitAudioContext)();
        this.motor=this.voice('sawtooth',32);this.buzzer=this.voice('triangle',390);
        this.noise=this.ctx.createBuffer(1,this.ctx.sampleRate,this.ctx.sampleRate);
        const samples=this.noise.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      }
      if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
    }catch{/* Instrument indications also work without audio support. */}
  }
  voice(type,hz){
    const oscillator=this.ctx.createOscillator(),gain=this.ctx.createGain();
    oscillator.type=type;oscillator.frequency.value=hz;gain.gain.value=0;
    oscillator.connect(gain).connect(this.ctx.destination);oscillator.start();
    return {oscillator,gain};
  }
  state(running,fast,warning){
    if(!this.motor)return;
    const t=this.ctx.currentTime;
    this.motor.oscillator.frequency.setTargetAtTime(fast?53:31,t,.09);
    this.motor.gain.gain.setTargetAtTime(running?.034:0,t,.025);
    if(warning!==this.warningActive){
      this.warningActive=warning;
      const gain=this.buzzer.gain.gain;
      gain.cancelScheduledValues(t);
      gain.setTargetAtTime(warning ? .018 : 0,t,.012);
      if(warning)gain.setTargetAtTime(0,t+.35,.025);
    }
  }
  effect(name){
    if(!this.noise)return;
    const sounds={air:[.14,1700],cutout:[.55,2900],valve:[.09,820],pop:[.21,1100],start:[.49,145]};
    if(!sounds[name])return;
    const [duration,hz]=sounds[name],ctx=this.ctx,t=ctx.currentTime;
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    source.buffer=this.noise;filter.type='bandpass';filter.frequency.setValueAtTime(hz,t);
    filter.frequency.exponentialRampToValueAtTime(hz*.42,t+duration);
    gain.gain.setValueAtTime(.26,t);gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    source.connect(filter).connect(gain).connect(ctx.destination);source.start(t);source.stop(t+duration);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect()};
  }
}
