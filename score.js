'use strict';

// Measurements from assets/music.mp3. Playback position is the only clock,
// so muted playback, scrubbing and software graphics follow the same cues.
const scoreAt=(()=>{
  // Plaisir d’amour. Align the opening, full bloom and closest frame
  // with the piano attacks at 4.50, 8.35 and 12.55 seconds.
  const hits=[
    0.058,0.51, 0.455,0.71, 0.78,0.23, 1.136,0.16, 1.477,0.64, 1.797,0.15,
    2.121,0.14, 2.478,0.77, 2.816,0.21, 3.14,0.26, 3.512,0.25, 3.798,0.2,
    3.919,0.16, 4.151,0.54, 4.5,0.81, 4.815,0.26, 5.002,0.2, 5.181,0.18,
    5.548,0.73, 5.859,0.23, 6.054,0.55, 6.217,0.66, 6.566,0.72, 6.88,0.26,
    7.173,0.2, 7.483,0.27, 7.813,0.17, 8.015,0.58, 8.35,0.91, 8.5,0.27,
    8.7,0.3, 9.034,0.24, 9.415,0.73, 9.749,0.27, 10.095,0.24, 10.45,0.78,
    10.802,0.69, 11.142,0.76, 11.49,0.65, 11.86,0.79, 12.195,0.85, 12.55,1,
    13.968,0.76, 14.365,0.23, 14.733,0.18, 15.45,0.82, 15.855,0.25, 16.176,0.19,
    16.624,0.2, 17.07,0.28, 17.494,0.3, 18.12,0.56, 18.219,0.18, 18.93,0.26,
    19.88,0.33
  ];
  // RMS energy of the finished mix in two bands, sampled every 100 ms.
  // Smooth high notes over 38 ms and sustained voices over 110 ms.
  const treble=[
    18,42,41,37,34,48,48,42,35,31,27,25,23,20,19,32,33,31,27,23,21,20,23,23,
    26,50,45,39,35,37,36,37,41,43,42,41,46,46,43,44,47,46,48,44,41,56,56,50,
    50,51,50,52,53,51,50,52,59,51,49,46,52,57,57,58,57,53,54,55,54,53,52,51,
    50,54,54,50,56,58,57,58,61,67,65,65,81,78,73,75,79,82,81,90,89,84,79,76,
    69,65,68,69,68,72,77,78,66,69,70,72,69,69,71,73,72,74,73,72,70,66,66,70,
    75,80,84,77,80,81,93,85,80,79,74,80,85,89,81,94,99,92,87,89,82,77,77,69,
    71,69,76,76,76,79,72,74,76,75,72,70,63,62,57,55,55,57,58,63,64,65,69,67,
    69,68,67,64,67,64,62,66,62,56,56,51,47,47,47,40,35,33,29,27,24,23,23,20,
    17,15,13,11,10,9,9,23,28,22,15,14,12,10,9,8,7,6,5,5,4,3,3,2,
    1,1,1,0,0,0,0
  ];
  const body=[
    43,52,53,51,57,66,68,64,58,53,48,43,40,39,46,54,56,51,44,37,33,31,32,37,
    50,63,69,66,60,55,53,52,51,49,47,47,48,46,43,42,42,46,50,54,62,72,78,76,
    70,66,64,64,66,68,70,73,76,75,70,65,63,65,69,72,73,75,76,74,66,59,55,54,
    52,51,50,52,53,53,54,59,67,73,76,82,92,97,95,90,84,79,76,75,75,76,81,85,
    85,82,79,77,75,72,69,70,76,81,81,79,79,80,79,80,82,81,80,82,83,82,80,79,
    78,79,80,81,82,88,95,99,98,94,92,90,89,88,86,86,86,87,87,86,84,82,76,71,
    66,62,60,60,62,64,64,63,62,64,73,81,82,78,73,68,64,60,57,54,52,51,51,52,
    52,50,50,50,49,51,53,55,56,55,54,51,51,54,58,58,54,48,42,37,34,34,35,35,
    33,30,28,25,23,23,29,36,39,36,29,24,20,17,14,12,11,9,8,7,6,5,4,3,
    2,1,1,1,0,0,0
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
  let ctx,active,cue=0;
  function scoreUnlock(){
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      if(!ctx||ctx.state==='closed')ctx=new Audio();
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch{/* The regular soundtrack still works without Web Audio. */}
  }
  function scoreStop(){
    cue++;
    if(!active)return;
    const {bus,voices}=active;
    active=null;
    const time=ctx.currentTime;
    bus.gain.cancelScheduledValues(time);
    bus.gain.setTargetAtTime(0,time,.012);
    for(const voice of voices)voice.stop(time+.08);
  }
  function scoreFinale(){
    if(!ctx)return;
    if(ctx.state!=='running'){
      // iPhones suspend Web Audio when the screen locks or the tab is hidden.
      // Resume it, but skip music that would start behind the picture.
      const turn=++cue,asked=performance.now();
      ctx.resume().then(()=>{
        if(turn===cue&&ctx.state==='running'&&performance.now()-asked<500)scoreFinale();
      }).catch(()=>{});
      return;
    }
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
    // Keep the heart reveal in G, in the same register as the recording.
    for(const [q,chord] of [[0,[43,50,59,62,69]],[4,[36,43,52,59,64]],
                            [6,[38,45,54,60,69]],[8,[43,50,59,62,69]]]){
      chord.forEach((note,i)=>{
        const at=q*quarter+.042*i,level=[.113,.089,.077,.064,.05][i];
        const length=q===8?4.53:q===0?4.08:2.43;
        tone(note,at,level,.31,length,bus);
        if(i>1)tone(note,at+.025,level*.47,.38,length,bus,i%2?4:-4);
      });
    }
    // A bell-like reprise of the main melody, with two high glints.
    for(const [q,n,amp] of [[0,62,.068],[.5,67,.086],[2,69,.087],[3.5,71,.094],
                           [4.5,72,.10],[4.54,84,.023],[5.5,71,.061],[6,69,.074],
                           [7,74,.062],[8,67,.105],[8.04,83,.031],[10,74,.06],[12,79,.036]]){
      tone(n,q*quarter,amp,.046,q>=10?1.52:2.83,keys);
    }
    for(let q=0;q<12;q++){
      const note=q<4?43:q<6?36:q<8?38:43;
      const amp=(q%4?.072:.105)*Math.min(1,(12-q)/3);
      tone(note,q*quarter+.023,amp,.028,.32,bus,0,38);
      tone(note+12,q*quarter+.207,amp*.42,.032,.25,bus,0,17);
    }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)scoreStop()});
  return {scoreUnlock,scoreFinale,scoreStop};
})();
