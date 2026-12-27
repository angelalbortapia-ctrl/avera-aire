// De dónde viene el aire: viento en movimiento sobre el Valle de México y las estaciones oficiales que miden.
// La forma de pintarlo (partículas que siguen el viento, dejan estela y renacen) es la de webgl-wind, de Mapbox (ISC), hecha aquí en un lienzo normal.
// Viento: pronóstico de Open-Meteo. Estaciones: reporte de cada hora de aire.cdmx.gob.mx. Lugares: catálogo del SIMAT.
window.Viento=(function(){
'use strict';
const EST={AJM:['Ajusco Medio',19.2722,-99.2077],ATI:['Atizapán',19.577,-99.2541],BJU:['Benito Juárez',19.3705,-99.1596],CAM:['Azcapotzalco',19.4684,-99.1698],CCA:['Ciudad Universitaria',19.3261,-99.1761],CUA:['Cuajimalpa',19.3653,-99.2917],CHO:['Chalco',19.2669,-98.8861],CUT:['Cuautitlán',19.7222,-99.1986],FAC:['Naucalpan',19.4825,-99.2435],FAR:['Aragón',19.4737,-99.0462],GAM:['Gustavo A. Madero',19.4827,-99.0945],HGM:['la Cuauhtémoc',19.4116,-99.1522],IZT:['Iztacalco',19.3844,-99.1176],LLA:['Los Laureles, Ecatepec',19.5788,-99.0396],LPR:['La Presa, Tlalnepantla',19.5347,-99.1177],MER:['la Merced',19.4246,-99.1196],MGH:['Miguel Hidalgo',19.4041,-99.2027],NEZ:['Neza',19.3937,-99.0282],PED:['el Pedregal',19.3251,-99.2041],SAC:['Acahualtepec, Iztapalapa',19.3456,-99.0094],SAG:['San Agustín, Ecatepec',19.533,-99.0303],SFE:['Santa Fe',19.3574,-99.2629],TAH:['Tláhuac',19.2465,-99.0106],TLA:['Tlalnepantla',19.5291,-99.2046],TLI:['Tultitlán',19.6025,-99.1772],UAX:['Coapa',19.3044,-99.1036],UIZ:['Iztapalapa',19.3608,-99.0739],VIF:['Coacalco',19.6582,-99.0966],XAL:['Xalostoc, Ecatepec',19.526,-99.0824]};
const COL=['#2fb865','#f2b705','#f58a1f','#e8452c','#8e3fc4'],QUIEN=['bueno','aceptable','malo','muy malo','extremadamente malo'];
const KLA=110.57,KLO=104.9,dist=(a,b,c,d)=>Math.hypot((a-c)*KLA,(b-d)*KLO);
/* cuadrícula de viento: N x N puntos, horas en u y v (km/h) */
function malla(j,la0,lo0,paso,N){const h=j[0].hourly.time.length,u=[],v=[];for(let t=0;t<h;t++){u.push(new Float32Array(N*N));v.push(new Float32Array(N*N));j.forEach((p,i)=>{const s=p.hourly.wind_speed_10m[t]||0,a=(p.hourly.wind_direction_10m[t]||0)*Math.PI/180;u[t][i]=-s*Math.sin(a);v[t][i]=-s*Math.cos(a)})}
 const t0=Date.parse(j[0].hourly.time[0]+':00-06:00');
 return{t0,h,en(la,lo,t){const y=Math.max(0,Math.min(N-1.001,(la-la0)/paso)),x=Math.max(0,Math.min(N-1.001,(lo-lo0)/paso)),i=y|0,k=x|0,fy=y-i,fx=x-k,w=Math.max(0,Math.min(h-1.001,(t-t0)/36e5)),a=w|0,f=w-a,b=(g,q)=>{const m=g[q];return(m[i*N+k]*(1-fx)+m[i*N+k+1]*fx)*(1-fy)+(m[(i+1)*N+k]*(1-fx)+m[(i+1)*N+k+1]*fx)*fy},n=Math.min(h-1,a+1);return[b(u,a)*(1-f)+b(u,n)*f,b(v,a)*(1-f)+b(v,n)*f]}}}
/* camino al revés: por dónde pasó el aire que llega a la zona a la hora t */
function camino(M,la,lo,t,horas=3){const P=[[la,lo,0]];const dt=10/60;for(let k=1;k<=horas*6;k++){const [u,v]=M.en(la,lo,t-k*dt*36e5);la-=v*dt/KLA;lo-=u*dt/KLO;P.push([la,lo,k*dt])}return P}
const RUM=['el norte','el noreste','el este','el sureste','el sur','el suroeste','el oeste','el noroeste'];
/* qué trae ese camino, en una frase */
function lee(M,est,la,lo,t){const [u,v]=M.en(la,lo,t),s=Math.hypot(u,v),de=RUM[Math.round((((Math.atan2(-u,-v)*180/Math.PI)+360)%360)/45)%8],P=camino(M,la,lo,t),L=Object.keys(est||{}).filter(k=>EST[k]&&est[k]!=null).map(k=>{let m=null;for(const p of P){const d=dist(p[0],p[1],EST[k][1],EST[k][2]);if(!m||d<m.d)m={d,h:p[2]}}return{k,n:est[k],d0:dist(la,lo,EST[k][1],EST[k][2]),...m}});
 const mia=L.slice().sort((a,b)=>a.d0-b.d0)[0],aqui=mia&&mia.d0<12?mia:null,paso=L.filter(q=>q.d<6&&q.h>=.33&&(!aqui||q.k!==aqui.k)).sort((a,b)=>b.n-a.n||a.h-b.h)[0];
 return{P,s,de,aqui,paso,quieto:s<3}}
return{EST,COL,QUIEN,malla,camino,lee,dist,
/* partículas sobre el mapa de Leaflet */
capa(map,caja,datos){const c=document.createElement('canvas');c.className='vto';caja.appendChild(c);const g=c.getContext('2d'),Q=matchMedia('(prefers-reduced-motion: reduce)').matches;let W=0,H=0,D=1,P=[],vis=false,id=0,ant=0,fin=false;
 const mide=()=>{W=caja.clientWidth;H=caja.clientHeight;D=Math.min(devicePixelRatio||1,2);c.width=W*D;c.height=H*D;g.setTransform(D,0,0,D,0,0);g.lineCap='round'};
 const nace=p=>{p.x=Math.random()*W;p.y=Math.random()*H;p.v=1.5+Math.random()*4.5;p.c=-1;return p};
 let nw,se;const geo=(x,y)=>[nw.lat+(se.lat-nw.lat)*y/H,nw.lng+(se.lng-nw.lng)*x/W];
 const E=()=>{const e=datos.est()||{};return Object.keys(e).filter(k=>EST[k]&&e[k]>0).map(k=>{const p=map.latLngToContainerPoint([EST[k][1],EST[k][2]]);return[p.x,p.y,e[k]]})};
 let est=[],R=26;
 const paso=dt=>{const M=datos.malla(),t=datos.hora();if(!M)return;g.globalCompositeOperation='destination-in';g.fillStyle=`rgba(0,0,0,${Math.exp(-dt*1.5).toFixed(3)})`;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
  const T=[[],[],[],[],[]];for(const p of P){const [la,lo]=geo(p.x,p.y),[u,v]=M.en(la,lo,t),s=Math.hypot(u,v),k=(6+s*1.7)/(s||1)*dt,x=p.x+u*k,y=p.y-v*k;for(const e of est){const a=e[0]-p.x,b=e[1]-p.y;if(a*a+b*b<R*R&&e[2]>p.c)p.c=e[2]}T[Math.max(0,p.c)].push(p.x,p.y,x,y);p.x=x;p.y=y;p.v-=dt;if(p.v<0||x<-4||y<-4||x>W+4||y>H+4)nace(p)}
  T.forEach((l,i)=>{if(!l.length)return;g.strokeStyle=i?COL[i]:'#3c5a86';g.globalAlpha=i?.95:.62;g.lineWidth=i?2.4:1.5;g.beginPath();for(let q=0;q<l.length;q+=4){g.moveTo(l[q],l[q+1]);g.lineTo(l[q+2],l[q+3])}g.stroke()});g.globalAlpha=1};
 const listo=()=>{if(!caja.clientWidth)return false;mide();const b=map.getBounds();nw=b.getNorthWest();se=b.getSouthEast();est=E();R=Math.abs(map.latLngToContainerPoint([19.4,-99.2]).x-map.latLngToContainerPoint([19.4,-99.2+5/KLO]).x);P=Array.from({length:Math.round(Math.min(520,W*H/230))},()=>nace({}));g.clearRect(0,0,W,H);return true};
 const cuadro=t=>{if(!vis)return id=0;id=requestAnimationFrame(cuadro);if(t-ant<30)return;const dt=Math.min(.06,(t-ant)/1000);ant=t;paso(dt)};
 const ve=()=>{const v=!fin&&!document.hidden&&vio;if(v===vis)return;vis=v;if(v&&!id){ant=performance.now();if(Q){vis=false;for(let i=0;i<34;i++)paso(.05)}else id=requestAnimationFrame(cuadro)}};let vio=false;
 new IntersectionObserver(e=>{vio=e[e.length-1].isIntersecting;ve()}).observe(caja);document.addEventListener('visibilitychange',ve);
 return{renueva(){if(listo()&&Q)for(let i=0;i<34;i++)paso(.05)},anda:()=>vis}}};
})();
