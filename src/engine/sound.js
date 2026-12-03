// ---------- sonidos sintetizados (todos originales) ----------
const sinw=x=>Math.sin(TAU*x), sqw=x=>(x-Math.floor(x))<.5?1:-1, triw=x=>{const f=x-Math.floor(x);return f<.5?4*f-1:3-4*f;}, saww=x=>2*(x-Math.floor(x+.5));
const env=(t,a,d)=>t<0?0:Math.min(1,t/a)*Math.exp(-t*d);
const vox=(t,f,w,d,a=.003)=>t<0?0:w(f*t)*env(t,a,d);
const seqv=(t,notes,w,d)=>{let s=0;for(const [o,f,g=1] of notes) s+=g*vox(t-o,f,w,d);return s;};
const bellp=(t,f,dec)=> t<0?0 : [1,2,2.76,5.4,8.9].reduce((s,m,j)=>s+Math.sin(TAU*f*m*t)*[1,.55,.4,.22,.1][j]*Math.exp(-t*dec*(1+j*.6)),0)*Math.min(1,t/.003);
const smooth=(t,a,b)=>t<a||t>b?0:Math.min(1,(t-a)/.005,(b-t)/.012);
// SND[nombre] = [duración s, fábrica(rnd) → función(t) → muestra, etiqueta en la interfaz]
const SND = {
  moneda:[.45, r=>t=>(Math.sin(TAU*2600*t)*.6+Math.sin(TAU*3900*t)*.35+Math.sin(TAU*5200*t)*.15)*env(t,.002,14)*.8+(t>.06?Math.sin(TAU*3100*(t-.06))*env(t-.06,.002,16)*.35:0), 'Moneda (tintineo, v4.9.1)'],
  vc_hit:[1.1,null,'Golpe synthwave (Vice City)'], vc_chime:[1.7,null,'Campanita neón (Vice City)'],
  oc_melody:[1.5,null,'Melodía de flauta (Ocarina)'], oc_chime:[1.9,null,'Campanita mágica (Ocarina)'],
  cs_click:[.9, r=>{let ph=0; return t=>{ ph+=TAU*200*Math.pow(6,Math.min(1,t/.35))/SR; return Math.sin(ph)*env(t,.01,4)*.7 + r()*env(t,.001,300)*.4 + Math.sin(TAU*2400*t)*env(t-.3,.005,6)*.3; };}, 'Encendido verde (Verde Consola)'],
  cs_bell:[1.8, ()=>t=>[659.25,987.77,1318.5,1661.2].reduce((s,f,j)=>s+(Math.sin(TAU*f*t)+.5*Math.sin(TAU*f*1.003*t))*env(t-j*.03,.06,2.2),0), 'Acorde de energía (Verde Consola)'],
  bl_click:[.4, r=>{let ph=0,y=0; return t=>{ ph+=TAU*(60+120*Math.exp(-t*30))/SR; let v=Math.sin(ph)*env(t,.002,22); for(const o of [0,.045,.09]){ if(t>=o&&t<o+.05){ y+=.3*(r()-y); v+=y*env(t-o,.001,45)*1.4; } } return v; };}, 'Bloque roto (Bloques)'],
  bl_bell:[.6, ()=>t=>(t<.09?sqw(880*t)*Math.min(1,t/.002):sqw(1318.5*t)*Math.exp(-(t-.09)*5))*.5, 'Ding 8 bits (Bloques)'],
  te_click:[1.8, r=>{let ph=0,y=0,y2=0; return t=>{ ph+=TAU*(35+50*Math.exp(-t*6))/SR; const n=r(); y+=.02*(n-y); y2+=.5*(n-y2); return Math.sin(ph)*env(t,.005,2.2)*.9 + y*env(t,.01,2)*3 + (n-y2)*env(t-.06,.05,3)*.25*(1+Math.sin(TAU*7*t)); };}, 'Golpe sordo (Terror)'],
  te_bell:[2.4, ()=>t=>bellp(t,440*(1+.004*Math.sin(TAU*5*t)),1.1)+.7*bellp(t,622.25,1.3)+.4*bellp(t-.4,311.1,1.5), 'Campana desafinada (Terror)'],
  es_click:[1.0, r=>{let ph=0,y=0; return t=>{ let v=0; if(t<.55){ ph+=150*Math.pow(6,t/.5)/SR; y+=(.05+.3*t)*(saww(ph)-y); v=y*Math.min(1,t/.05)*.8*smooth(t,0,.55); } return v + Math.sin(TAU*1760*t)*env(t-.55,.003,7)*.6 + r()*env(t-.55,.001,60)*.3; };}, 'Escudo recargado (Espartano)'],
  es_bell:[.8, ()=>t=>Math.sin(TAU*1568*t)*smooth(t,0,.1)*.7 + Math.sin(TAU*2093*t)*smooth(t,.14,.27)*.7, 'Bip doble (Espartano)'],
  ra_click:[.8, r=>{let y=0; return t=>{ y+=.08*(r()-y); return sqw(55*t)*env(t,.002,12)*.5 + y*env(t,.001,18)*2.2 + bellp(t,320,9)*.25; };}, 'Golpe metálico (Raiders)'],
  ra_bell:[1.6, ()=>t=>[0,.25,.5].reduce((s,o,j)=>s+Math.sin(TAU*1200*(t-o))*env(t-o,.002,4)*[1,.45,.2][j],0), 'Ping de radar (Raiders)'],
  ar_click:[.45, ()=>t=>seqv(t,[[0,1046.5],[.05,1568],[.1,2093]],x=>.7*triw(x)+.3*sqw(x),14)*.6, 'Arpegio chiptune (Arcade)'],
  ar_bell:[.8, ()=>{let ph=0; return t=>{ const f=t<.15?660*Math.pow(2,t/.15):1320*(1+.01*Math.sin(TAU*9*t)); ph+=f/SR; return sqw(ph)*env(t,.003,4)*.45; };}, 'Subida 8 bits (Arcade)'],
  ma_click:[.5, ()=>{let ph=0; return t=>{ ph+=520*(1+.35*Math.sin(TAU*16*t)*Math.exp(-t*7))/SR; return Math.sin(TAU*ph)*env(t,.004,7); };}, 'Boing (La Manada)'],
  ma_bell:[1.3, ()=>t=>bellp(t,987.77,3)+bellp(t-.12,1479.98,3), 'Campanita doble (La Manada)'],
  na_click:[1.0, r=>t=>{ let v=0; for(const o of [0,.05,.11,.17,.25,.34]){ const u=t-o; if(u<0||u>.2) continue;
      v+=[5200,6900,8300,10100].reduce((s,f,j)=>s+Math.sin(TAU*f*(1+o*.07)*u)*[1,.7,.5,.3][j],0)*env(u,.001,24)*.35 + r()*env(u,.001,45)*.25; } return v; }, 'Cascabeles (Navidad)'],
  na_bell:[1.7, ()=>{ const N=[[0,1568],[.08,1975.5],[.16,2349.3],[.24,3136]], cel=t=>seqv(t,N,x=>Math.sin(TAU*x)+.3*Math.sin(TAU*2*x),4); return t=>cel(t)+.35*cel(t-.2); }, 'Celesta (Navidad)'],
  an_click:[1.3, r=>{let ph=0,y=0; return t=>{ let v=0; if(t<.06){ ph+=TAU*(300+900*Math.min(t/.04,1))/SR; v=Math.sin(ph)*env(t,.001,30); } const n=r(); y+=.6*(n-y); v+=(n-y)*env(t-.03,.04,2.4)*.3*(r()>.97?3:1); return v; };}, 'Corcho y burbujas (Año Nuevo)'],
  an_bell:[2.0, r=>{let ph=0,y=0; return t=>{ let v=0; if(t<.38){ ph+=TAU*(800+1600*t/.38)/SR; v=Math.sin(ph)*.25*Math.min(1,t/.05)*smooth(t,0,.38); } const u=t-.4;
      if(u>0){ y+=.04*(r()-y); v+=Math.sin(TAU*55*u)*env(u,.003,5)*.8+y*env(u,.002,4)*4; if(u>.15&&r()>.985) v+=(r()-.5)*1.2*Math.exp(-u*1.5); } return v; };}, 'Fuego artificial (Año Nuevo)'],
  re_click:[1.1, ()=>{ const N=[587.33,659.25,739.99,880,987.77,1174.66,1318.5,1479.98].map((f,j)=>[j*.035,f]); return t=>seqv(t,N,x=>Math.sin(TAU*x)+.4*Math.sin(TAU*2*x)+.15*Math.sin(TAU*3*x),5)*.5; }, 'Arpa (Reyes)'],
  re_bell:[1.9, ()=>t=>bellp(t,523.25,1.6)+bellp(t,659.25,1.6)*.8+bellp(t,783.99,1.6)*.7, 'Campanas reales (Reyes)'],
  sv_click:[.9, ()=>t=>[0,.17].reduce((s,o)=>s+Math.sin(TAU*62*(t-o))*env(t-o,.004,16),0)+Math.sin(TAU*2637*t)*env(t-.32,.003,6)*.35, 'Latido (San Valentín)'],
  sv_bell:[1.6, ()=>t=>seqv(t,[[0,1760],[.15,2217.5],[.3,2637]],x=>Math.sin(TAU*x)+.25*Math.sin(TAU*3*x),3), 'Caja de música (San Valentín)'],
  ca_click:[1.0, ()=>t=>{ const gate=t<.6?(.5+.5*Math.tanh(6*Math.sin(TAU*18*t)))*smooth(t,0,.6):0; return Math.sin(TAU*2600*(1+.02*Math.sin(TAU*6*t))*t)*gate*env(t,.01,2.5)*.5+Math.sin(TAU*90*t)*env(t,.002,12)*.8; }, 'Silbato y tambor (Carnaval)'],
  ca_bell:[1.0, ()=>{ const cow=(t,f)=>t<0?0:(Math.sin(TAU*f*t)*.6+Math.sin(TAU*f*1.48*t)*.4+.15*sqw(f*t))*env(t,.001,14); return t=>(cow(t,800)+cow(t-.15,540)+cow(t-.3,800)+cow(t-.38,800))*.35; }, 'Agogó (Carnaval)'],
  pa_click:[.7, ()=>{ const pop=(t,f)=>t<0||t>.12?0:Math.sin(TAU*f*t*(1+t*12))*env(t,.002,30); return t=>[[0,400],[.08,500],[.16,620],[.24,800]].reduce((s,[o,f])=>s+pop(t-o,f),0); }, 'Burbujas (Pascua)'],
  pa_bell:[1.1, ()=>{ const ch=t=>t<0||t>.08?0:Math.sin(TAU*(2500*t+9000*t*t))*Math.sin(Math.PI*t/.08); return t=>ch(t)+ch(t-.12)+ch(t-.24)+[.4,.45,.5,.55,.6].reduce((s,o)=>s+.5*ch(t-o),0); }, 'Pajaritos (Pascua)'],
  ga_click:[.8, r=>{let ph=0,y=0; return t=>{ let v=r()*env(t,.0005,250)*.5; const u=t-.04; if(u>0){ ph+=(400*Math.pow(4,Math.min(1,u/.3)))/SR; y+=.25*(sqw(ph)-y); v+=y*env(u,.005,3.5)*.5; } return v; };}, 'Botón y subida (Día del Gamer)'],
  ga_bell:[1.3, ()=>t=>seqv(t,[[0,1046.5],[.06,1318.5],[.12,1568],[.18,2093,1.2]],x=>Math.sin(TAU*x)+.2*saww(x),3)*.5, 'Logro desbloqueado (Día del Gamer)'],
  ha_click:[1.5, ()=>{let ph=0; return t=>{ ph+=(900-400*Math.min(1,t/1.2))*(1+.03*Math.sin(TAU*6*t))/SR; return Math.sin(TAU*ph)*env(t,.08,1.6); };}, 'Theremín (Halloween)'],
  ha_bell:[2.2, r=>{let y=0; return t=>{ let v=bellp(t,220,1.1)*.9; if(t<.6){ y+=.1*(r()-y); v+=saww(38*t+Math.sin(TAU*3*t)*2)*(.3+.3*Math.sin(TAU*11*t))*Math.sin(Math.PI*t/.6)*.35; } return v; };}, 'Campana y crujido (Halloween)'],
  mu_click:[1.0, ()=>t=>seqv(t,[[0,523.25],[.07,659.25],[.14,783.99],[.21,1046.5]],x=>Math.sin(TAU*x)+.3*Math.sin(TAU*4*x),9)*.6, 'Marimba (Día de Muertos)'],
  mu_bell:[1.8, ()=>{ const C=[[.1,3520],[.23,4186],[.31,2960],[.47,3951],[.6,3322]]; return t=>bellp(t,880,2.4)*.8+C.reduce((s,[o,f])=>s+Math.sin(TAU*f*(t-o))*env(t-o,.002,7)*.25,0); }, 'Campanitas de viento (Día de Muertos)'],
  hi_click:[1.2, ()=>{ let y=0; const ch=(t,fs)=>fs.reduce((s,f)=>s+saww(f*t)+saww(f*1.005*t),0)/fs.length;
      return t=>{ const x=t<.14?ch(t,[261.63,329.63,392,523.25])*env(t,.02,8):ch(t,[392,493.88,587.33,783.99])*env(t-.14,.03,2.2); y+=.12*(x-y); return y*1.4; }; }, 'Fanfarria (Hito del canal)'],
  hi_bell:[2.0, r=>t=>{ let v=0; if(r()>.9) v+=(r()-.5)*Math.sin(Math.PI*Math.min(1,t/2))*1.2; return v + Math.sin(TAU*1568*t)*env(t,.003,3)*.6; }, 'Aplausos (Hito del canal)']
};
function synth(name){
  let seed = 12345; const rnd = ()=>{ seed = (seed*1103515245+12345)&0x7fffffff; return seed/0x3fffffff-1; };
  const D = {click:.12,mouse:.2,tick:.08,pop:.2,bell:1.8,ding:1.3,chime:1.5,whoosh:.5,swoosh:.28}[name] || (SND[name]&&SND[name][0]) || .2;
  const n = Math.floor(D*SR), a = new Float32Array(n); let ph=0, y=0, y2=0;
  const gen = SND[name] && SND[name][1] ? SND[name][1](rnd) : null;
  const clk = (t)=> t<0?0 : rnd()*Math.exp(-t*320)*.55 + Math.sin(2*Math.PI*1900*t)*Math.exp(-t*140)*.45;
  const ring = (t,f,dec)=> bellp(t,f,dec);
  const neonV = (t,f)=> t<0?0 : (Math.sin(TAU*f*t)+.6*Math.sin(TAU*f*1.004*t)+.3*Math.sin(TAU*2*f*t)+.12*saww(f*t))*Math.exp(-t*4.5)*Math.min(1,t/.002);
  const neonArp = t=> [[0,1318.5],[.07,1975.5],[.14,2637],[.21,1661.2]].reduce((s,[d,f])=>s+neonV(t-d,f),0);
  const flute = (t,f,dur,last)=>{ if(t<0) return 0; const att=Math.min(1,t/.035), rel=last?Math.exp(-Math.max(0,t-dur*.3)*3.2):(t>dur?Math.exp(-(t-dur)*40):1);
    const vib=last?.006*Math.min(1,t/.25)*f/5.5*Math.sin(TAU*5.5*t):0, p=TAU*f*t+vib; return (Math.sin(p)+.22*Math.sin(2*p)+.07*Math.sin(3*p))*att*rel; };
  const MEL = [[0,587.33,.17],[.17,783.99,.17],[.34,880,.17],[.51,1318.5,.6]]; // Re–Sol–La–Mi: melodía propia
  const sparkB = (t,f)=> t<0?0 : (Math.sin(TAU*f*t)+.3*Math.sin(TAU*f*2.01*t))*Math.exp(-t*6)*Math.min(1,t/.002);
  for(let i=0;i<n;i++){ const t=i/SR; let v=0;
    if(gen) v=gen(t);
    else if(name==='click') v=clk(t);
    else if(name==='mouse') v=clk(t)+clk(t-.075)*.6;
    else if(name==='tick') v=Math.sin(2*Math.PI*3200*t)*Math.exp(-t*190);
    else if(name==='pop'){ const f=280+950*Math.min(t/.05,1); ph+=2*Math.PI*f/SR; v=Math.sin(ph)*Math.exp(-t*30)*Math.min(1,t/.002); }
    else if(name==='bell') v=ring(t,1046,2.2);
    else if(name==='ding') v=(Math.sin(2*Math.PI*1568*t)+.4*Math.sin(2*Math.PI*3136*t))*Math.exp(-t*3.5)*Math.min(1,t/.002);
    else if(name==='chime') v=ring(t,1318,3)+ring(t-.13,1760,3);
    else if(name==='vc_hit'){ // golpe synthwave: acorde de sierras desafinadas con filtro que se cierra + bombo + ruido con "gated reverb"
      let ch=0; [220,261.63,329.63,440].forEach((f,j)=>{ ch+=saww(f*t)+saww(f*1.007*t+j*.3)+saww(f*.993*t+j*.6); });
      const cut=.03+.5*Math.exp(-t*9); y+=cut*(ch/12-y); const e2=Math.min(1,t/.004)*Math.exp(-t*3.2);
      ph+=TAU*(45+120*Math.exp(-t*25))/SR; const kick=Math.sin(ph)*Math.exp(-t*9);
      const nz=rnd(); y2+=.35*(nz-y2); const sn=(nz-y2)*(.6*Math.exp(-t*16)+.22*(t<.32?1:Math.exp(-(t-.32)*45)));
      const sw=t>.05?Math.sin(Math.PI*Math.min(1,(t-.05)/.9))**2*rnd()*.12:0;
      v=y*e2*1.6+kick*.9+sn+sw; }
    else if(name==='vc_chime') v=neonArp(t)+.38*neonArp(t-.19)+.16*neonArp(t-.38);
    else if(name==='oc_melody'){ v=MEL.reduce((s,[d,f,du],j)=>s+flute(t-d,f,du,j===MEL.length-1),0); y2+=.08*(rnd()-y2); v+=y2*.25*Math.exp(-t*1.2); }
    else if(name==='oc_chime'){ [2093,2349.3,2637,3136,3520,4186].forEach((f,j)=>{ v+=sparkB(t-j*.045,f)*(1-j*.08)+.3*sparkB(t-j*.045-.22,f); });
      const pad=Math.min(1,t/.12)*Math.exp(-t*1.6); v+=(Math.sin(TAU*659.25*t)+Math.sin(TAU*987.77*t)+.5*Math.sin(TAU*1318.5*t))*pad*.35; }
    else { const e2=Math.sin(Math.PI*t/D)**2; y+=(.015+.3*e2)*(rnd()-y); v=y*e2*3; }
    a[i]=v; }
  let pk=0; for(const v of a) pk=Math.max(pk,Math.abs(v)); const g=pk?.8/pk:1; for(let i=0;i<n;i++) a[i]*=g;
  return a;
}

