
// ---------- TEMAS DE VLOG (originales, dibujados en código): Lago y Montaña, Cueva, Playa, Nieve, Ciudad ----------
// Paisajes de fondo (FX_BACK), formas de partícula (SHAPES) y sonidos (SND) nuevos. Los temas antiguos no cambian.
THEME_GROUPS.push(['vlog','Vlog']);
const vSpan = G=>{ const {x,cardW,cardH}=G; return [x-cardH*0.9, x+cardW+cardH*0.9]; };
Object.assign(FX_BACK, {
  // dos capas de montañas que suben detrás de la tarjeta (la lejana con nieve en las cumbres)
  mountains(ctx,T,G,e){
    const {y,cardH,op}=G, [left,right]=vSpan(G), cols=T.fx.mountains, r=clamp(e);
    if(r<=0) return;
    const base=y+cardH*.6;
    for(let i=0;i<2;i++){
      const count=i?5:4, height=cardH*(i?1.18:1.75);
      const progress=clamp((r-i*.12)/(1-i*.12));
      const up=(1-easeOutBack(progress))*cardH*.85;
      const points=[];
      // Ambos extremos nacen en la base. Cada cima tiene dos laderas completas.
      for(let j=0;j<=2*count;j++){
        const edge=j===0||j===2*count;
        const offset=edge?0:(hr(j,73+i)-.5)*.38;
        const x=lerp(left,right,(j+offset)/(2*count));
        const h=edge?0:height*(j%2 ? .72+.28*hr(j+i*17,71):.25+.14*hr(j,72));
        points.push([x,base+up-h]);
      }
      ctx.beginPath();
      for(const point of points) ctx.lineTo(...point);
      ctx.closePath();
      const g=ctx.createLinearGradient(0,base-height+up,0,base+up);
      g.addColorStop(0,cols[i]); g.addColorStop(.75,rgba(cols[i],.95)); g.addColorStop(1,rgba(cols[i],0));
      ctx.globalAlpha=op*progress;
      ctx.fillStyle=g;
      ctx.fill();
      if(i) continue;
      ctx.fillStyle=rgba(cols[2],.95);
      for(let j=1;j<points.length;j+=2){
        const [x,y]=points[j];
        const snow=(side,depth)=>points[j+side].map((v,k)=>lerp(points[j][k],v,depth));
        const a=snow(-1,.3), b=snow(1,.32);
        ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(...b);
        ctx.lineTo(lerp(x,b[0],.28),lerp(y,b[1],.74));
        ctx.lineTo(lerp(x,a[0],.25),lerp(y,a[1],1.12));
        ctx.lineTo(...a); ctx.closePath(); ctx.fill();
      }
    }
  },
  // fila de pinos que brotan uno tras otro (con nieve en las puntas)
  pines(ctx,T,G,e){ const {y,cardH,op,t,tl}=G, [x0,x1]=vSpan(G), cols=T.fx.pines, n=Math.max(6,Math.round((x1-x0)/(cardH*0.42))), base=y+cardH*0.55; if(e<=0) return;
    for(let j=0;j<n;j++){ const a=easeOutBack(clamp((t-tl.click-0.04*Math.abs(j-n/2))/0.5)); if(a<=0) continue;
      const px=lerp(x0,x1,(j+0.5)/n), h=cardH*(0.85+0.65*hr(j,81))*a, w=h*0.42; ctx.globalAlpha=op*clamp(e);
      ctx.fillStyle=cols[j%2]; for(let s=0;s<3;s++){ const ty=base-h+s*h*0.26, bw=w*(0.55+s*0.25); ctx.beginPath(); ctx.moveTo(px,ty); ctx.lineTo(px+bw,ty+h*0.42); ctx.lineTo(px-bw,ty+h*0.42); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle=rgba(cols[2],0.85); ctx.beginPath(); ctx.moveTo(px,base-h); ctx.lineTo(px+w*0.2,base-h+h*0.12); ctx.lineTo(px-w*0.2,base-h+h*0.12); ctx.closePath(); ctx.fill(); } },
  // olas que se mueven por debajo de la tarjeta + espuma
  waves(ctx,T,G,e){ const {y,cardH,op,t}=G, [x0,x1]=vSpan(G), cols=T.fx.waves, r=clamp(e); if(r<=0) return;
    for(let i=0;i<3;i++){ const yb=y+cardH*(0.62+i*0.2)+(1-r)*cardH*0.6, A=cardH*0.07, L=cardH*1.6;
      ctx.beginPath(); ctx.moveTo(x0,yb+cardH*0.6); for(let k2=0;k2<=40;k2++){ const px=lerp(x0,x1,k2/40); ctx.lineTo(px,yb+Math.sin(px/L*TAU+t*(1.6-i*0.3)+i*1.7)*A); } ctx.lineTo(x1,yb+cardH*0.6); ctx.closePath();
      const g=ctx.createLinearGradient(0,yb-A,0,yb+cardH*0.6); g.addColorStop(0,rgba(cols[i%2],0.95)); g.addColorStop(1,rgba(cols[i%2],0));
      ctx.globalAlpha=op*r*(0.95-i*0.2); ctx.fillStyle=g; ctx.fill();
      ctx.beginPath(); for(let k2=0;k2<=40;k2++){ const px=lerp(x0,x1,k2/40), py=yb+Math.sin(px/L*TAU+t*(1.6-i*0.3)+i*1.7)*A; k2?ctx.lineTo(px,py):ctx.moveTo(px,py); }
      ctx.strokeStyle=rgba(cols[2],0.8); ctx.lineWidth=3*G.k; ctx.stroke(); } },
  // cueva: estalactitas arriba, estalagmitas abajo y dos antorchas que parpadean
  cave(ctx,T,G,e){ const {x,y,cardW,cardH,k,op,t}=G, [x0,x1]=vSpan(G), cols=T.fx.cave, r=clamp(e); if(r<=0) return; const n=Math.round((x1-x0)/(cardH*0.28));
    ctx.globalAlpha=op*r;
    for(const side of [0,1]){ const by=side?y+cardH*1.45:y-cardH*0.95, dir=side?-1:1;
      for(let j=0;j<n;j++){ const px=lerp(x0,x1,(j+0.5)/n), w=cardH*(0.12+0.1*hr(j,91+side)), L=cardH*(0.25+0.5*hr(j,93+side))*(side?0.7:1)*r;
        const ef=clamp(Math.min(px-x0,x1-px)/(cardH*0.9)); ctx.globalAlpha=op*r*ef; ctx.beginPath(); ctx.moveTo(px-w,by); ctx.lineTo(px+w*0.2,by+dir*L); ctx.lineTo(px+w,by); ctx.closePath(); ctx.fillStyle=j%3?cols[0]:cols[1]; ctx.fill(); }
      const hg=ctx.createLinearGradient(x0,0,x1,0), fe=cardH*0.9/(x1-x0); hg.addColorStop(0,rgba(cols[0],0)); hg.addColorStop(fe,rgba(cols[0],1)); hg.addColorStop(1-fe,rgba(cols[0],1)); hg.addColorStop(1,rgba(cols[0],0));
      ctx.globalAlpha=op*r; ctx.fillStyle=hg; ctx.fillRect(x0,side?by:by-cardH*0.4,x1-x0,cardH*0.4); }
    [x-cardH*0.55, x+cardW+cardH*0.55].forEach((tx,i)=>{ const ty=y+cardH*0.2, fl=0.75+0.15*Math.sin(t*17+i*2)+0.1*Math.sin(t*29+i);
      const g=ctx.createRadialGradient(tx,ty-cardH*0.25,0,tx,ty-cardH*0.25,cardH*1.3*fl); g.addColorStop(0,rgba(cols[2],0.55*r)); g.addColorStop(1,rgba(cols[2],0));
      ctx.globalAlpha=op; ctx.fillStyle=g; ctx.fillRect(tx-cardH*1.4,ty-cardH*1.6,cardH*2.8,cardH*2.8);
      ctx.globalAlpha=op*r; ctx.fillStyle='#4A3424'; ctx.fillRect(tx-4*k,ty-cardH*0.12,8*k,cardH*0.5);
      ctx.save(); ctx.translate(tx,ty-cardH*0.12); ctx.scale(1,fl); ctx.fillStyle='#FF8A2B'; ctx.beginPath(); ctx.moveTo(0,-cardH*0.32); ctx.quadraticCurveTo(cardH*0.13,-cardH*0.05,0,0); ctx.quadraticCurveTo(-cardH*0.13,-cardH*0.05,0,-cardH*0.32); ctx.fill();
      ctx.fillStyle='#FFE08A'; ctx.beginPath(); ctx.moveTo(0,-cardH*0.18); ctx.quadraticCurveTo(cardH*0.06,-cardH*0.03,0,0); ctx.quadraticCurveTo(-cardH*0.06,-cardH*0.03,0,-cardH*0.18); ctx.fill(); ctx.restore(); }); },
  // ciudad de noche: edificios con ventanas que se encienden
  city(ctx,T,G,e){ const {y,cardH,k,op,t}=G, [x0,x1]=vSpan(G), cols=T.fx.city, r=clamp(e); if(r<=0) return; const base=y+cardH*0.6; let px=x0, j=0;
    while(px<x1){ const w=cardH*(0.35+0.4*hr(j,101)), h=cardH*(0.7+1.1*hr(j,102))*easeOutBack(clamp(r*1.2-hr(j,103)*0.2)), top=base-h;
      ctx.globalAlpha=op*r; ctx.fillStyle=cols[0]; ctx.fillRect(px,top,w-3*k,h);
      const s=cardH*0.09; for(let wy=top+s*0.8; wy<base-s; wy+=s*1.6) for(let wx=px+s*0.6; wx<px+w-s*1.2; wx+=s*1.4){ const lit=hr(Math.floor(wx/s)+j*13,Math.floor(wy/s)+Math.floor(t*0.8+hr(j,104)*3)%3);
          if(lit>0.45){ ctx.fillStyle=lit>0.85?cols[2]:cols[1]; ctx.globalAlpha=op*r*(0.5+0.5*lit); ctx.fillRect(wx,wy,s*0.7,s*0.9); } }
      px+=w; j++; } }
});
Object.assign(SHAPES, {
  bird(ctx,s,col,p){ const f=Math.sin(p.age*15+p.u(9)*6); ctx.strokeStyle=col; ctx.lineWidth=2.4*s; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath();
    ctx.moveTo(-11*s,-4*s*f); ctx.quadraticCurveTo(-5*s,-6*s*f-2*s,0,1*s); ctx.quadraticCurveTo(5*s,-6*s*f-2*s,11*s,-4*s*f); ctx.stroke(); },
  leaf(ctx,s,col){ ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(0,0,8*s,3.6*s,0,0,TAU); ctx.fill(); ctx.strokeStyle=mix(col,'#000000',.3); ctx.lineWidth=0.9*s; ctx.beginPath(); ctx.moveTo(-8*s,0); ctx.lineTo(8*s,0); ctx.stroke(); },
  drip(ctx,s,col){ ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(0,-9*s); ctx.bezierCurveTo(5*s,-1*s,6*s,6*s,0,6*s); ctx.bezierCurveTo(-6*s,6*s,-5*s,-1*s,0,-9*s); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(-1.8*s,1.5*s,1.1*s,2*s,0.3,0,TAU); ctx.fill(); },
  shell(ctx,s,col){ ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(0,8*s); ctx.arc(0,8*s,15*s,-Math.PI*0.86,-Math.PI*0.14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle=mix(col,'#8A5A44',.45); ctx.lineWidth=1.1*s; ctx.beginPath(); for(let i=1;i<7;i++){ const a=-Math.PI*0.86+i*Math.PI*0.72/7; ctx.moveTo(0,8*s); ctx.lineTo(Math.cos(a)*14*s,8*s+Math.sin(a)*14*s); } ctx.stroke();
    ctx.fillStyle=mix(col,'#8A5A44',.3); ctx.fillRect(-3*s,6.5*s,6*s,3*s); },
  bokeh(ctx,s,col){ const R=13*s, g=ctx.createRadialGradient(0,0,0,0,0,R); g.addColorStop(0,rgba(col,.5)); g.addColorStop(.75,rgba(col,.32)); g.addColorStop(.9,rgba(col,.5)); g.addColorStop(1,rgba(col,0)); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,R,0,TAU); ctx.fill(); }
});
Object.assign(THEMES, {
  lago:{label:'Lago y Montaña', group:'vlog', swatch:['#0B3D5C','#2E86AB','#A9D6E5','#F1F5F2'],
    card0:'#07131B', grad:[[0,'#1F6F8B'],[1,'#0B3D5C']], grad2:[[0,'#7FC8E8'],[0.5,'#2E86AB'],[1,'#0B3D5C']], gradDir:'v', sweep:0.8,
    ink:'#FFFFFF', mute:'#D6EEF7', flash:'#E8F7FF', done:'#F1F5F2', doneTxt:'#0B3D5C',
    outline:['#A9D6E5','#FFFFFF','#A9D6E5'], neon:false, glow:['#BDE6F5','#2E86AB'], back:['mountains','glow'], fx:{mountains:['#4C7E9C','#22506B','#FFFFFF']},
    particles:[{shape:'bird',motion:'burst',count:6,bellCount:4,life:2.2,size:1.1,stagger:0.05,colors:['#14232E','#1E3442']},
      {shape:'leaf',motion:'fall',count:14,spin:2,life:2.6,colors:['#6BAF6E','#A7D49B','#E8B04B']}],
    sounds:{in:'swoosh',click:'lm_click',bell:'lm_bell'}, font:'Montserrat'},
  cueva:{label:'Cueva', group:'vlog', swatch:['#141110','#3A302A','#FF8A2B','#FFD27A'],
    card0:'#0B0908', grad:[[0,'#3A302A'],[1,'#141110']], grad2:[[0,'#5A3A1E'],[0.5,'#2E2420'],[1,'#0B0908']],
    ink:'#FFF1DC', mute:'#D9C2A3', flash:'#FFB347', done:'#FF8A2B', doneTxt:'#1A1009',
    outline:['#5A4A3E','#FF8A2B','#5A4A3E'], neon:false, glow:['#FF9A3C','#7A2E0A'], back:['cave','glow'], deco:['flicker'], fx:{cave:['#221D1A','#3E352F','#FF9A3C']},
    particles:[{shape:'dot',motion:'rise',count:16,life:2.4,size:.5,colors:['#D9C2A3','#8C7B6B']},
      {shape:'drip',motion:'fall',count:8,life:1.6,colors:['#9FD3E6','#CFEFFF']}],
    sounds:{in:'swoosh',click:'cu_click',bell:'cu_bell'}},
  playa:{label:'Playa', group:'vlog', swatch:['#F4D9A6','#2EC4B6','#0081A7','#FFFFFF'],
    card0:'#061418', grad:[[0,'#2EC4B6'],[1,'#0081A7']], grad2:[[0,'#F4D9A6'],[0.35,'#2EC4B6'],[1,'#00607D']], gradDir:'v',
    ink:'#FFFFFF', mute:'#E6FBF8', flash:'#FFF6D6', done:'#F4D9A6', doneTxt:'#00607D',
    outline:['#F4D9A6','#FFFFFF','#2EC4B6'], neon:false, glow:['#FFF6D6','#2EC4B6'], sun:['#FFF3B0','#FFC857','#FF8C61'], back:['sun','waves','glow'], fx:{waves:['#2EC4B6','#0081A7','#E6FBF8']},
    particles:[{shape:'shell',motion:'pop',count:3,bellCount:2,life:Infinity,stagger:0.08,colors:['#FFD6C2','#F4D9A6','#FFFFFF']},
      {shape:'bubble',motion:'rise',count:12,life:2,colors:['#FFFFFF','#BFF3EE']}],
    sounds:{in:'swoosh',click:'pl_click',bell:'pl_bell'}, font:'Poppins'},
  nieve:{label:'Nieve', group:'vlog', swatch:['#0E2A3A','#E8F4FA','#2F5D50','#FFFFFF'],
    card0:'#08131A', grad:[[0,'#2B4F66'],[1,'#0E2A3A']], grad2:[[0,'#E8F4FA'],[0.45,'#7FA7BF'],[1,'#0E2A3A']], gradDir:'v',
    ink:'#FFFFFF', mute:'#E2F0F7', flash:'#FFFFFF', done:'#FFFFFF', doneTxt:'#0E2A3A',
    outline:['#FFFFFF','#BFE3F2','#FFFFFF'], neon:false, glow:['#FFFFFF','#7FA7BF'], back:['pines','glow'], fx:{pines:['#1F3F36','#2F5D50','#FFFFFF']},
    particles:[{shape:'snow',motion:'fall',count:30,life:2.8,colors:['#FFFFFF','#E3F2FD']},
      {shape:'spark',motion:'burst',count:10,life:1.2,size:.7,colors:['#FFFFFF','#BFE3F2']}],
    sounds:{in:'swoosh',click:'ni_click',bell:'ni_bell'}},
  ciudad:{label:'Ciudad', group:'vlog', swatch:['#0B0F2A','#FF3CAC','#2B86C5','#FFD166'],
    card0:'#05060F', grad:[[0,'#1B1F4A'],[1,'#0B0F2A']], grad2:[[0,'#784BA0'],[0.5,'#2B3A8C'],[1,'#0B0F2A']],
    ink:'#FFFFFF', mute:'#D9DCFF', flash:'#FFD166', done:'#FFD166', doneTxt:'#0B0F2A',
    outline:['#FF3CAC','#784BA0','#2B86C5'], neon:true, glow:['#FF3CAC','#2B86C5'], back:['city','glow'], fx:{city:['#0E1233','#FFD166','#7FDBFF']},
    particles:[{shape:'bokeh',motion:'rise',count:14,life:2.6,size:1.4,colors:['#FFD166','#FF3CAC','#7FDBFF','#FFFFFF']},
      {shape:'spark',motion:'burst',count:10,life:1,size:.7,colors:['#FFFFFF','#FFD166']}],
    sounds:{in:'swoosh',click:'ci_click',bell:'ci_bell'}}
});
const chirp=(u,f0,k,len)=>u<0||u>len?0:Math.sin(TAU*(f0*u+k*u*u))*Math.sin(Math.PI*u/len);
const steel=(u,f)=>u<0?0:(Math.sin(TAU*f*u)+.5*Math.sin(TAU*2.01*f*u)+.3*Math.sin(TAU*3.98*f*u))*env(u,.002,6);
Object.assign(SND, {
  lm_click:[.6, ()=>t=>chirp(t,2400,9000,.09)+chirp(t-.12,2600,9000,.08)*.8+chirp(t-.3,2300,12000,.1)*.6, 'Pajarito (Lago y Montaña)'],
  lm_bell:[2.0, ()=>t=>[[0,1318.5],[.11,1568],[.23,1760],[.4,2093]].reduce((s,[o,f])=>s+bellp(t-o,f,2.2)*.5,0), 'Campanitas de viento (Lago y Montaña)'],
  cu_click:[1.0, ()=>{ const dr=u=>u<0||u>.12?0:Math.sin(TAU*(1600*u-5000*u*u))*Math.exp(-u*40); return t=>dr(t)+.45*dr(t-.21)+.22*dr(t-.42)+.1*dr(t-.63); }, 'Gota con eco (Cueva)'],
  cu_bell:[2.4, ()=>t=>bellp(t,196,1.4)+.5*bellp(t-.25,196,1.6)+.25*bellp(t-.5,196,1.8)+.12*bellp(t-.75,196,2), 'Campana con eco (Cueva)'],
  pl_click:[1.0, r=>{ let y=0; return t=>{ y+=.04*(r()-y); return y*Math.sin(Math.PI*Math.min(1,t/.7))*5 + Math.sin(TAU*3100*t)*env(t-.7,.002,25)*.4; }; }, 'Ola y concha (Playa)'],
  pl_bell:[1.4, ()=>t=>[[0,523.25],[.1,659.25],[.2,783.99],[.32,1046.5]].reduce((s,[o,f])=>s+steel(t-o,f),0)*.35, 'Tambor de acero (Playa)'],
  ni_click:[.5, r=>{ let y=0; return t=>{ let v=0; for(const o of [0,.1]){ if(t>o&&t<o+.09){ y+=.5*(r()-y); v+=(r()-y)*env(t-o,.002,30); } } return v; }; }, 'Pisada en la nieve (Nieve)'],
  ni_bell:[1.6, r=>t=>bellp(t,2637,4)+bellp(t-.06,3136,4)*.8+bellp(t-.12,3951,4)*.6+(t<.5?r()*env(t,.01,6)*.15:0), 'Destello helado (Nieve)'],
  ci_click:[.6, ()=>{ let y=0; return t=>{ const x=saww(880*t)+saww(1320*t)+.5*Math.sin(TAU*440*t); y+=.15*(x-y); return y*env(t,.003,8); }; }, 'Ping de sintetizador (Ciudad)'],
  ci_bell:[1.2, ()=>t=>seqv(t,[[0,659.25],[.07,987.77],[.14,1318.5],[.21,1975.5]],x=>saww(x)*.5+Math.sin(TAU*x),5)*.5, 'Arpegio nocturno (Ciudad)']
});
