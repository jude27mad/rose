'use strict';

// Measurements from assets/music.mp3. Playback position is the only clock,
// so muted playback, scrubbing and software graphics follow the same cues.
const scoreAt=(()=>{
  // Local spectral flux peaks (seconds, strength), including the offbeats.
  const hits=[
    .045,.49, 1.05,.29, 1.39,.40, 1.79,.20, 2.12,.19, 2.46,.24,
    2.81,.67, 3.86,.28, 4.19,.39, 4.54,.16, 5.25,.31,
    5.57,1, 6.27,.77, 6.65,.49, 6.96,.39, 7.35,.62, 7.67,.81,
    8.02,.29, 8.19,.28, 8.35,1, 8.87,.23, 9.06,.79, 9.45,.50,
    10.09,.47, 10.44,.66, 10.80,.33, 11.12,.76, 12.40,.23,
    12.89,.35, 13.58,.26, 13.89,.57, 14.61,.57, 15.29,.81,
    15.99,.65, 16.35,.37, 16.67,.80, 17.39,.68, 17.75,.36,
    18.05,.95, 18.80,.22, 19.19,.26, 19.52,.36, 20.12,.26
  ];
  // Energy by register, smoothed at 70ms (sparkle) and 270ms (body).
  // Quantized at 10Hz and cubic interpolated at the display's native rate.
  const treble=[
   13,46,63,56,47,42,38,37,36,37,44,59,60,53,64,73,70,70,65,56,50,51,53,49,45,
   47,47,45,59,73,64,49,42,41,41,41,39,35,38,47,51,54,68,71,63,61,62,56,51,51,
   50,47,46,49,50,50,63,72,73,70,63,56,64,81,64,50,57,68,67,70,78,75,62,53,47,
   45,60,79,59,42,49,59,56,64,81,78,72,70,68,71,82,90,73,59,50,52,67,69,61,62,
   66,70,67,67,79,85,65,54,62,61,51,60,78,76,62,54,52,52,51,49,46,39,36,42,53,
   59,56,50,49,69,77,66,58,59,63,64,64,59,55,63,74,71,60,57,56,58,70,71,64,59,
   56,46,42,64,85,83,69,57,54,65,81,73,57,54,58,59,63,73,79,73,66,67,66,69,84,
   79,67,64,65,64,62,74,90,86,70,62,61,58,50,44,43,43,52,57,66,90,97,83,69,55,
   53,60,65,60,55,52,45,39,38,34,30,25,17,12,10,8,7,5,3,2,1,0,0
  ];
  const body=[
   36,46,55,61,63,63,61,58,56,53,52,50,49,49,48,47,46,46,45,44,42,41,40,39,39,
   41,43,47,52,57,60,61,61,60,58,56,54,52,51,49,49,48,47,46,44,43,41,39,38,38,
   39,41,46,53,62,72,81,89,93,95,95,93,91,88,86,84,83,82,80,78,76,73,71,69,68,
   67,65,63,62,63,67,72,79,86,92,96,97,95,91,87,82,77,74,72,70,68,66,64,63,62,
   63,64,65,65,64,62,60,58,58,60,63,66,69,71,72,72,70,68,66,64,63,61,60,58,56,
   54,51,49,47,46,46,46,46,46,46,47,48,51,55,60,65,69,71,73,73,73,72,72,73,74,
   75,77,80,82,83,82,81,78,75,72,70,68,68,68,70,72,76,79,82,83,82,80,77,74,71,
   69,69,70,73,78,84,90,95,98,99,98,96,94,91,88,85,83,81,79,77,74,70,66,61,58,
   55,52,50,48,46,43,40,37,34,30,27,23,19,16,12,9,7,5,3,2,1,1,0
  ];
  function read(values,t){
    const i=Math.floor(t),u=t-i;
    const a=values[i-1]??values[i],b=values[i],c=values[i+1]??b,d=values[i+2]??c;
    return Math.max(0,Math.min(1,(b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a))))/99));
  }
  function pulse(x,width){return Math.exp(-x*x/(width*width))}
  return function scoreAt(seconds){
    const t=Math.max(0,seconds);
    if(t>22.2){
      // The coda repeats a muted double bass accent on each quarter.
      // Leave a faint pulse in the picture after the last note decays.
      const x=t-22.2, phase=x%.69375;
      const energy=Math.max(0,Math.min(1,(10-x)/2.2));
      const rise=1-Math.exp(-x*6);
      const distance=phase>.431875?phase-.77875:phase-.085;
      const beat=(.31+.69*energy)*Math.max(pulse(distance,.072),.49*pulse(phase-.264,.078))*rise;
      const swell=rise*(.24+energy*(.39+.21*Math.cos((x-.48)*2*Math.PI/2.775)));
      return {beat,light:.44*beat+.57*swell,swell};
    }
    let beat=0;
    for(let j=0;j<hits.length;j+=2){
      const age=t-hits[j];
      if(age<-.18)break;
      if(age<.56)beat=Math.max(beat,hits[j+1]*pulse(age,age<0?.052:.16));
    }
    return {beat,light:read(treble,t*10),swell:read(body,t*10)};
  };
})();

// The ending is scheduled on the audio thread, independent of animation
// frame rate. Only a deliberate sound-on gesture should call scoreUnlock.
const {scoreUnlock,scoreFinale,scoreStop}=(()=>{
  let ctx,active;
  function scoreUnlock(){
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      if(!ctx||ctx.state==='closed')ctx=new Audio();
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch{/* The regular soundtrack still works without Web Audio. */}
  }
  function scoreStop(){
    if(!active)return;
    const {bus,voices}=active;
    active=null;
    const time=ctx.currentTime;
    bus.gain.cancelScheduledValues(time);
    bus.gain.setTargetAtTime(0,time,.012);
    for(const voice of voices)voice.stop(time+.08);
  }
  function scoreFinale(){
    if(!ctx||ctx.state!=='running')return;
    scoreStop();
    const bus=ctx.createGain(),voices=new Set(),start=ctx.currentTime+.012,quarter=.69375;
    bus.connect(ctx.destination);
    active={bus,voices};
    // Two quiet, filtered reflections make space around the upper melody.
    const keys=ctx.createGain();
    keys.connect(bus);
    for(const [time,level,side] of [[.75,.215,-.58],[1.5,.10,.58]]){
      const echo=ctx.createDelay(2),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
      echo.delayTime.value=time*quarter;gain.gain.value=level;filter.frequency.value=1250;
      keys.connect(echo).connect(filter).connect(gain);
      if(ctx.createStereoPanner){
        const pan=ctx.createStereoPanner();pan.pan.value=side;gain.connect(pan).connect(bus);
      }else gain.connect(bus);
    }
    const wave=ctx.createPeriodicWave(new Float32Array(5),new Float32Array([0,1,.155,.055,.018]));
    function tone(note,when,amp,attack,span,destination,detune=0,drop=0){
      const v=ctx.createOscillator(),env=ctx.createGain(),at=start+when;
      const freq=440*Math.pow(2,(note-69+detune/100)/12);
      v.frequency.setValueAtTime(freq+drop,at);
      if(drop)v.frequency.exponentialRampToValueAtTime(freq,at+.086);
      else if(destination===keys)v.setPeriodicWave(wave);
      env.gain.setValueAtTime(0,at);
      env.gain.linearRampToValueAtTime(amp,at+attack);
      env.gain.exponentialRampToValueAtTime(amp*.32,at+attack+(span-attack)*(attack>.2?.44:.3));
      env.gain.exponentialRampToValueAtTime(.00001,at+span);
      v.connect(env).connect(destination);
      voices.add(v);
      v.onended=()=>{
        voices.delete(v);
        if(!voices.size){
          // Leave any delay tails connected until their natural end.
          if(active?.bus===bus)active=null;
        }
      };
      v.start(at);v.stop(at+span+.01);
    }
    // E-flat major ninth, A-flat major ninth, B-flat suspended, E-flat 6/9.
    for(const [q,chord] of [[0,[39,46,55,62,65]],[4,[44,51,55,60,70]],
                            [6,[46,53,60,63,68]],[8,[39,46,55,60,65]]]){
      chord.forEach((note,i)=>{
        const at=q*quarter+.042*i,level=[.113,.089,.077,.064,.05][i];
        const length=q===8?4.53:q===0?4.08:2.43;
        tone(note,at,level,.31,length,bus);
        if(i>1)tone(note,at+.025,level*.47,.38,length,bus,i%2?4:-4);
      });
    }
    // A bell-like reprise of the main melody, with two high glints.
    for(const [q,n,amp] of [[0,67,.078],[1.5,70,.081],[2,75,.092],[3,77,.055],
                           [4,79,.103],[4.04,87,.027],[5.5,75,.068],[6,72,.082],
                           [7,70,.065],[8,75,.118],[8.04,82,.037],[10,67,.063],[12,75,.037]]){
      tone(n,q*quarter,amp,.046,q>=10?1.52:2.83,keys);
    }
    for(let q=0;q<12;q++){
      const note=q<4?39:q<6?44:q<8?46:39;
      const amp=(q%4?.072:.105)*Math.min(1,(12-q)/3);
      tone(note,q*quarter+.023,amp,.028,.32,bus,0,38);
      tone(note+12,q*quarter+.207,amp*.42,.032,.25,bus,0,17);
    }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)scoreStop()});
  return {scoreUnlock,scoreFinale,scoreStop};
})();
