
// ---------- SONIDOS DEL CONTADOR: las recetas de "Contador animado" (Web Audio) pasadas a muestras ----------
// cOsc = OscillatorNode (tipo, frecuencia con rampa exponencial f→f2, vibrato) con ganancia exponencial 0,0001→vol (ataque) →0,0001 (dur).
// cNoise = ruido blanco → BiquadFilter (pasa-bajos / pasa-altos / pasa-banda, frecuencia con rampa) → ganancia vol→0,0001.
function cOsc(type,f,dur,vol,f2,att=.004,vib=0,vibF=0){ const lr=f2?Math.log(f2/f):0;
  const wave=type==='sine'?p=>Math.sin(TAU*p):type==='square'?p=>(p-Math.floor(p))<.5?1:-1:type==='sawtooth'?p=>2*(p-Math.floor(p+.5)):p=>{ const q=p-Math.floor(p); return q<.25?4*q:q<.75?2-4*q:4*q-4; };
  return t=>{ if(t<0||t>dur+.05) return 0; const tt=Math.min(t,dur); let p=f2?(Math.abs(lr)<1e-9?f*tt:f*dur/lr*(Math.exp(lr*tt/dur)-1)):f*tt; if(f2&&t>dur) p+=f2*(t-dur);
    if(vib) p+=vib/(TAU*vibF)*(1-Math.cos(TAU*vibF*t));
    const g=t<att?0.0001*Math.pow(vol/0.0001,t/att):t<dur?vol*Math.pow(0.0001/vol,(t-att)/Math.max(1e-4,dur-att)):0.0001; return wave(p)*g; }; }
function cNoise(rnd,dur,vol,ft='bandpass',fq=1000,q=1,fq2){ let x1=0,x2=0,y1=0,y2=0; const Q=ft==='bandpass'?q:Math.pow(10,q/20);   // en Web Audio la Q de pasa-bajos/altos va en dB
  return t=>{ if(t<0||t>dur+.05) return 0; const f=fq2?fq*Math.pow(fq2/fq,Math.min(1,t/dur)):fq, w=TAU*Math.min(f,SR*0.45)/SR, cs=Math.cos(w), al=Math.sin(w)/(2*Q);
    let b0,b1,b2; if(ft==='lowpass'){ b0=(1-cs)/2; b1=1-cs; b2=(1-cs)/2; } else if(ft==='highpass'){ b0=(1+cs)/2; b1=-(1+cs); b2=(1+cs)/2; } else { b0=al; b1=0; b2=-al; }
    const a0=1+al, a1=-2*cs, a2=1-al, x=rnd(), y=(b0*x+b1*x1+b2*x2-a1*y1-a2*y2)/a0; x2=x1; x1=x; y2=y1; y1=y;
    return y*(t<dur?vol*Math.pow(0.0001/vol,t/dur):0.0001); }; }
// suma de piezas [inicio, fn(t)] y "notes" de la referencia (varias notas seguidas)
const cMix = parts=>t=>parts.reduce((s,[o,fn])=>s+fn(t-o),0);
const cNotes = (type,list,step,len,vol)=>list.map((f,i)=>[i*step,cOsc(type,f,len,vol)]);
Object.assign(SND, {
  cnt_click:[.1, ()=>cOsc('square',2200,.025,.25), 'Clic (Contador)'],
  cnt_beep:[.15, ()=>cOsc('sine',880,.09,.4), 'Pitido (Contador)'],
  cnt_tictac:[.1, r=>cMix([[0,cOsc('square',1300,.03,.22)],[0,cNoise(r,.02,.25,'highpass',4000)]]), 'Tic de reloj (Contador)'],
  cnt_tictac2:[.1, r=>cMix([[0,cOsc('square',850,.03,.22)],[0,cNoise(r,.02,.25,'highpass',4000)]]), 'Tac de reloj (Contador)'],
  cnt_wood:[.12, r=>cMix([[0,cOsc('triangle',950,.07,.6,620)],[0,cNoise(r,.02,.2,'bandpass',2500,3)]]), 'Bloque de madera (Contador)'],
  cnt_drop:[.16, ()=>cOsc('sine',1500,.1,.45,420), 'Gota (Contador)'],
  cnt_bubble:[.12, ()=>cOsc('sine',380,.07,.45,1600), 'Burbuja / pop (Contador)'],
  cnt_coin:[.34, ()=>cMix([[0,cOsc('square',988,.07,.14)],[.07,cOsc('square',1319,.22,.14)]]), 'Moneda (Contador)'],
  cnt_blip:[.1, ()=>cOsc('square',1760,.045,.12), 'Blip 8-bit (Contador)'],
  cnt_laser:[.2, ()=>cOsc('sawtooth',1800,.13,.15,180), 'Láser (Contador)'],
  cnt_type:[.08, r=>cMix([[0,cNoise(r,.035,.45,'highpass',2500)],[0,cOsc('square',1500,.012,.12)]]), 'Máquina de escribir (Contador)'],
  cnt_heart:[.46, ()=>cMix([[0,cOsc('sine',70,.16,.9,40,.01)],[.19,cOsc('sine',62,.2,.7,38,.01)]]), 'Latido (Contador)'],
  cnt_boom:[1.7, r=>cMix([[0,cOsc('sine',130,1.6,1,32,.005)],[0,cOsc('triangle',65,1.2,.6,30,.005)],[0,cNoise(r,.5,.7,'lowpass',600,1,60)]]), 'Boom (Contador)'],
  cnt_airhorn:[1.65, ()=>cMix([0,.17,.34,.62].flatMap((o,i)=>{ const L=i===3?.95:.13; return [440,554,659].map(f=>[o,cOsc('sawtooth',f,L,.13,f*.97,.01)]); })), 'Air horn (Contador)'],
  cnt_bell:[1.9, ()=>cMix([[0,cOsc('sine',660,1.8,.5)],[0,cOsc('sine',1320,1.2,.25)],[0,cOsc('sine',1980,.7,.1)]]), 'Campana (Contador)'],
  cnt_ring:[1.75, ()=>cMix([0,.3,.6].flatMap(o=>[[o,cOsc('sine',1480,1.1,.35)],[o,cOsc('sine',2330,.8,.18)],[o,cOsc('sine',3410,.5,.08)]])), 'Ding ding de boxeo (Contador)'],
  cnt_alarm:[.85, ()=>cMix([0,1,2,3].map(i=>[i*.22,cOsc('square',1000,.14,.3)])), 'Alarma (Contador)'],
  cnt_horn:[1.15, ()=>cMix([220,277,330].map(f=>[0,cOsc('sawtooth',f,1.1,.22)])), 'Bocina (Contador)'],
  cnt_whistle:[1.05, ()=>cMix([[0,cOsc('sine',2800,.22,.35,0,.01,140,28)],[.3,cOsc('sine',2800,.7,.35,0,.01,140,28)]]), 'Silbato de árbitro (Contador)'],
  cnt_tada:[1.55, ()=>cMix([...cNotes('square',[523,659,784],.09,.12,.12),...[523,659,784,1047].map(f=>[.3,cOsc('sawtooth',f,1.2,.08,0,.02)])]), 'Ta-da (Contador)'],
  cnt_victory:[.85, ()=>cMix(cNotes('square',[392,523,659,784,659,784,1047],.11,.13,.13)), 'Victoria 8-bit (Contador)'],
  cnt_powerup:[.62, ()=>cMix(cNotes('square',[523,587,659,698,784,880,988,1047,1175,1319,1397,1568],.045,.06,.11)), 'Subir de nivel (Contador)'],
  cnt_fail:[2.5, ()=>cMix([...[[392,370],[370,349],[349,330]].map(([a,b],i)=>[i*.45,cOsc('sawtooth',a,.42,.18,b,.02)]),[1.35,cOsc('sawtooth',330,1.1,.18,300,.02,8,6)]]), 'Trombón triste (Contador)'],
  cnt_explosion:[1.65, r=>cMix([[0,cNoise(r,1.6,1,'lowpass',2000,1,80)],[0,cOsc('sine',90,1.2,.8,28,.005)]]), 'Explosión (Contador)'],
  cnt_whoosh:[.75, r=>cNoise(r,.7,.6,'bandpass',300,2,3500), 'Whoosh (Contador)'],
  // NUEVO: el "¡TIN!" del final estilo MrBeast: campana brillante + golpe + bajo
  cnt_tin:[2.2, r=>cMix([[0,t=>bellp(t,1975.5,2.6)+bellp(t,2959.96,3.4)*.55+bellp(t,3951,4.5)*.3],[0,cOsc('sine',120,.45,.9,45,.004)],[0,cNoise(r,.06,.6,'highpass',3000)],[.02,t=>bellp(t,987.77,2)*.35]]), '¡TIN! final (Contador)']
});
