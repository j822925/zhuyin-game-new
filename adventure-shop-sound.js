let context;
// A short, soft stomach rumble. Reuse the game effects context on tablets.
export function bellySound(){
 try{
  context??=new (window.AudioContext||window.webkitAudioContext)();
  void context.resume().catch(()=>{});
  const output=context.createGain();output.connect(context.destination);
  const t=context.currentTime;
  for(const [start,duration,peak] of [[0,.23,195],[.13,.34,145],[.34,.25,171]]){
   const osc=context.createOscillator(),amp=context.createGain(),at=t+start;
   osc.type='triangle';
   osc.frequency.setValueAtTime(peak*.72,at);
   osc.frequency.linearRampToValueAtTime(peak,at+.06);
   osc.frequency.exponentialRampToValueAtTime(peak*.45,at+duration);
   amp.gain.setValueAtTime(0,at);
   amp.gain.linearRampToValueAtTime(.105,at+.05);
   amp.gain.exponentialRampToValueAtTime(.0001,at+duration);
   osc.connect(amp).connect(output);osc.start(at);osc.stop(at+duration);
  }
  return ()=>output.disconnect();
 }catch{return null;}
}
export function checkoutSound(success=true){
 try{context??=new (window.AudioContext||window.webkitAudioContext)();void context.resume();const now=context.currentTime;
  (success?[1046.5,1568,2093]:[260,196]).forEach((f,i)=>{const o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.value=f;const t=now+i*(success?.045:.12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+(success?.55:.24));o.connect(g).connect(context.destination);o.start(t);o.stop(t+.6);});
 }catch{/* A text receipt remains available when audio is unavailable. */}
}
