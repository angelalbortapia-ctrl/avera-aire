// El depa en 3D: un solo piso, visto desde arriba. Solo dibuja; las lecturas y los controles viven en index.html.
// Uso: const d=Depa3D(lienzo,{etiquetas,alTocar,area}); d.pon(estado); d.ve('casa'|'av'|'dy'); d.vivo(true|false)
window.Depa3D=function(cv,op){
'use strict';
const T=THREE,QUIETO=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
/* plano: x hacia la derecha, z hacia quien mira */
const X0=-3.3,X1=3.3,Z0=-4.5,Z1=4.5,ALTO=1.7,BAJO=.98,G=.11;
const CUARTOS={rec1:[X0,.1,Z0,-1.1],rec2:[.1,X1,Z0,-1.1],bano:[1.1,X1,-1.1,.5],sala:[X0,1.9,-1.1,Z1],cocina:[1.9,X1,.5,Z1]};
const LUGAR={sala:[[-1.17,-.83,0],[-.45,-.62]],rec1:[[-.55,-2.0],[-2.96,-4.12,.75,.46]],rec2:[[.85,-2.5],[1.55,-1.85]],cocina:[[2.45,1.5],[2.6,2.2]]};
const ROTULO={sala:[-1.1,-1.15,4.7],rec1:[-.25,1.95,-4.5],rec2:[1.9,1.95,-4.5],cocina:[2.5,0,4.75]};
const R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'low-power'});
R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.2;
const E=new T.Scene(),C=new T.PerspectiveCamera(22,1,5,140);
const memo={},mat=(c,o)=>{if(o)return new T.MeshStandardMaterial({color:c,roughness:.82,metalness:0,...o});return memo[c]||(memo[c]=new T.MeshStandardMaterial({color:c,roughness:.82,metalness:0}))};
const pon=(g,geo,m,x,y,z,o={})=>{const k=new T.Mesh(geo,m);k.position.set(x,y,z);if(o.ry)k.rotation.y=o.ry;if(o.rx)k.rotation.x=o.rx;if(o.rz)k.rotation.z=o.rz;k.castShadow=o.s!==0;k.receiveShadow=true;g.add(k);return k};
const caja=(w,h,d,r=.06)=>{r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const s=new T.Shape(),a=w/2-r,b=d/2-r;
  s.moveTo(-w/2,-b);s.lineTo(-w/2,b);s.quadraticCurveTo(-w/2,d/2,-a,d/2);s.lineTo(a,d/2);s.quadraticCurveTo(w/2,d/2,w/2,b);s.lineTo(w/2,-b);s.quadraticCurveTo(w/2,-d/2,a,-d/2);s.lineTo(-a,-d/2);s.quadraticCurveTo(-w/2,-d/2,-w/2,-b);
  const bv=Math.min(r*.55,h*.3),g=new T.ExtrudeGeometry(s,{depth:h-bv*2,bevelEnabled:true,bevelThickness:bv,bevelSize:bv,bevelOffset:-bv,bevelSegments:2,curveSegments:5});g.rotateX(-Math.PI/2);g.translate(0,-h/2+bv,0);return g};
const caj=(w,h,d)=>new T.BoxGeometry(w,h,d),cil=(a,b,h,n=26)=>new T.CylinderGeometry(a,b,h,n);
const lienzo=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
const madera=(a,b,rx,rz)=>{const t=lienzo(512,512,(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);for(let i=0;i<8;i++){for(let j=0;j<4;j++){const x=j*w/4+(i%2)*w/8,y=i*h/8;g.fillStyle=b;g.globalAlpha=.08+((i*7+j*13)%5)*.06;g.fillRect(x,y,w/4,h/8);g.globalAlpha=.13;g.fillStyle='#5a3a1e';g.fillRect(x,y,2,h/8)}g.globalAlpha=.13;g.fillRect(0,i*h/8,w,2)}});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,rz);return t};
const loseta=(a,b,rx,rz)=>{const t=lienzo(128,128,g=>{g.fillStyle=a;g.fillRect(0,0,128,128);g.fillStyle=b;g.fillRect(0,0,128,3);g.fillRect(0,0,3,128)});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,rz);return t};
const cuadros=(a,b,rx,rz)=>{const t=lienzo(128,128,g=>{g.fillStyle=a;g.fillRect(0,0,128,128);g.fillStyle=b;g.fillRect(0,0,64,64);g.fillRect(64,64,64,64)});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,rz);return t};
const mancha=lienzo(128,128,g=>{const r=g.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(40,24,10,.4)');r.addColorStop(1,'rgba(40,24,10,0)');g.fillStyle=r;g.fillRect(0,0,128,128)}),mManc=new T.MeshBasicMaterial({map:mancha,transparent:true,depthWrite:false});
const sombra=(g,x,z,w,d,y=.05)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),mManc);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.renderOrder=1;g.add(m)};
/* luz */
const cielo=new T.HemisphereLight(0xffffff,0xe8d6bd,1.5),sol=new T.DirectionalLight(0xfff1d6,2.6);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);Object.assign(sol.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.5,far:34});sol.shadow.bias=-.0004;sol.shadow.normalBias=.03;sol.shadow.radius=4;E.add(cielo,sol,sol.target);
const casa=new T.Group();E.add(casa);
/* el edificio de abajo, que se desvanece: es un depa */
{const cara=(w,luz)=>{const t=lienzo(Math.round(w*64),192,(g,W,H)=>{if(luz){const n=Math.round(w/1.55),p=W/n;for(let i=0;i<n;i++){if((i*5+luz)%4===0)continue;g.fillStyle=i%2?'#ffd68a':'#ffe6b0';g.fillRect(p*i+p*.2,50,p*.6,88);g.fillStyle='#fffaf0';g.fillRect(p*i+p*.5-2,50,4,88)}g.globalCompositeOperation='destination-in';const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'rgba(0,0,0,1)');q.addColorStop(.45,'rgba(0,0,0,.8)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,W,H);return}g.fillStyle='#efe4d3';g.fillRect(0,0,W,H);g.fillStyle='#fffaf0';g.fillRect(0,0,W,12);const n=Math.round(w/1.55),p=W/n;for(let i=0;i<n;i++){const x=p*i+p*.2;g.fillStyle='#fffaf0';g.fillRect(x-5,45,p*.6+10,98);g.fillStyle='#a9c6da';g.fillRect(x,50,p*.6,88);g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(x,138);g.lineTo(x,100);g.lineTo(x+p*.4,50);g.lineTo(x+p*.6,50);g.closePath();g.fill();g.fillStyle='#fffaf0';g.fillRect(x+p*.3-2,50,4,88)}
    g.globalCompositeOperation='destination-in';const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'rgba(0,0,0,1)');q.addColorStop(.45,'rgba(0,0,0,.75)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,W,H)});return new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false})};
  const w=X1-X0+G*2,d=Z1-Z0+G*2,h=1.7;const a=new T.Mesh(new T.PlaneGeometry(w,h),cara(w));a.position.set(0,-.3-h/2,Z1+G);const b=new T.Mesh(new T.PlaneGeometry(d,h),cara(d));b.rotation.y=Math.PI/2;b.position.set(X1+G,-.3-h/2,0);casa.add(a,b);
  casa.userData.cara=[a.material,b.material];const a2=a.clone(),b2=b.clone();a2.material=cara(w,1);b2.material=cara(d,2);a2.position.z+=.012;b2.position.x+=.012;a2.renderOrder=b2.renderOrder=1;casa.add(a2,b2);casa.userData.luz=[a2,b2];
  pon(casa,caj(w+.16,.3,d+.16),mat('#fffaf1'),0,-.15,0)}
/* pisos */
const piso=(q,m)=>{const [a,b,c,d]=CUARTOS[q];const k=pon(casa,caj(b-a,.04,d-c),m,(a+b)/2,q==='bano'?.024:.02,(c+d)/2,{s:0});k.userData.q=q;return k};
piso('sala',new T.MeshStandardMaterial({map:loseta('#e9e6e0','#b3afa7',7,9),roughness:.45}));piso('rec1',new T.MeshStandardMaterial({map:loseta('#ddd2bf','#b9ab94',5,5),roughness:.7}));piso('rec2',new T.MeshStandardMaterial({map:loseta('#ddd2bf','#b9ab94',5,5),roughness:.7}));
piso('cocina',new T.MeshStandardMaterial({map:cuadros('#eceae4','#8b8b88',2.5,7),roughness:.5}));piso('bano',new T.MeshStandardMaterial({map:loseta('#dcecec','#b8d2d3',6,4.4),roughness:.45}));
/* muros. Los de atrás altos y con ventana; los de en medio cortados para ver adentro */
const blanco=mat('#fffdf8'),tapa=mat('#fffaf1'),vidrios=[];
const muro=(x0,x1,z0,z1,h,m)=>{const w=Math.max(x1-x0,G),d=Math.max(z1-z0,G),cx=(x0+x1)/2,cz=(z0+z1)/2;pon(casa,caj(w,h,d),m,cx,h/2,cz);pon(casa,caj(w+.02,.035,d+.02),tapa,cx,h+.017,cz)};
const ventana=(eje,p,c,w,y,h)=>{const g=new T.Group();casa.add(g);if(eje==='z')g.position.set(c,y,p);else{g.position.set(p,y,c);g.rotation.y=Math.PI/2}
  const v=new T.MeshBasicMaterial({color:'#bfe3f7'});vidrios.push(v);pon(g,new T.PlaneGeometry(w,h),v,0,0,.062,{s:0}).receiveShadow=false;
  [[w+.12,.06,0,h/2],[w+.12,.06,0,-h/2],[.06,h,-w/2,0],[.06,h,w/2,0],[.04,h,0,0]].forEach(a=>pon(g,caj(a[0],a[1],.05),blanco,a[2],a[3],.075));pon(g,caj(w+.2,.045,.16),blanco,0,-h/2-.05,.1)};
const mSala=mat('#f4f1eb'),mRec=mat('#ebe6dc'),mRec2=mat('#e6e3dc'),mBan=mat('#cfe5e4');
muro(X0-G,.1,Z0-G,Z0,ALTO,mRec);muro(.1,X1+G,Z0-G,Z0,ALTO,mRec2);muro(X0-G,X0,Z0,-1.1,ALTO,mRec);muro(X0-G,X0,-1.1,Z1+G,ALTO,mSala);
muro(.05,.15,Z0,-1.1,BAJO,mRec2);muro(X0,-.82,-1.15,-1.05,BAJO,mSala);muro(-.1,.2,-1.15,-1.05,BAJO,mSala);muro(.98,1.2,-1.15,-1.05,BAJO,mBan);muro(1.75,X1,-1.15,-1.05,BAJO,mBan);
/* marcos grises y la puerta de junto, cerrada */
{const gm=mat('#7d868e');[-.82,-.1,.2,.98].forEach(x=>pon(casa,caj(.06,BAJO+.02,.16),gm,x,BAJO/2,-1.1));pon(casa,caj(.76,BAJO-.04,.05),mat('#98a3ad',{roughness:.5}),.59,BAJO/2-.02,-1.1);pon(casa,caj(.03,.03,.06),mat('#e8ecef'),.86,.46,-1.05)}
muro(1.05,1.15,-1.05,.5,BAJO,mSala);muro(1.05,X1,.45,.55,BAJO,mSala);
/* cocina cerrada: barra de granito hacia el comedor, columna y puerta */
muro(1.86,1.94,.55,2.35,.6,mSala);muro(1.84,1.96,2.35,2.75,BAJO,mSala);muro(1.84,1.96,3.6,Z1,BAJO,mSala);pon(casa,caja(.42,.06,1.84,.02),mat('#6f6d6b',{roughness:.25}),1.86,.655,1.44);
muro(X1,X1+G,Z0,Z1+G,.16,tapa);muro(X0-G,X1+G,Z1,Z1+G,.16,tapa);
ventana('z',Z0,1.85,1.2,1.0,.82);ventana('x',X0,2.45,3.3,1.02,.94);[-.62,.62].forEach(d=>pon(casa,caj(.05,.94,.05),blanco,X0+.075,1.02,2.45+d));ventana('x',X0,-.38,1.05,1.05,.8);pon(casa,caj(.34,ALTO,.3),mSala,X0+.17,ALTO/2,.55);pon(casa,caj(.36,.035,.32),tapa,X0+.17,ALTO+.017,.55);ventana('x',X0,-3.05,1.6,1.14,.76);
const S=(...a)=>pon(casa,...a);
const verdeA=mat('#4f9a5b'),verdeB=mat('#6bb36e'),hojaG=new T.SphereGeometry(.13,10,10);
const pantM=new T.MeshStandardMaterial({color:'#fff3d6',emissive:'#ffb64a',emissiveIntensity:0,roughness:.9});
/* sala: escritorio junto a la ventana, estante, Avera y puertas en el muro; sillón de espaldas a ellos, viendo a la tele */
{const gris=mat('#8d9196',{roughness:.95}),gris2=mat('#9b9fa4',{roughness:.95}),negro=mat('#23262b',{roughness:.5}),nogal=mat('#a5673c'),roble=mat('#c08a55'),claro=mat('#e2c08c'),acero=mat('#c5cacf',{roughness:.28,metalness:.35});
const tapete=lienzo(256,256,(g,w,h)=>{g.fillStyle='#c9c4ba';g.fillRect(0,0,w,h);let z=7;const al=()=>(z=(z*16807)%2147483647)/2147483647;for(let i=0;i<900;i++){g.fillStyle=['#aeb6c2','#dcd8cf','#b8b2a7','#93a0b2'][i%4];g.globalAlpha=.25+al()*.35;g.fillRect(al()*w,al()*h,4+al()*18,1.5+al()*3)}});
S(caja(3.0,.03,2.75,.05),mat('#bdb8ae',{roughness:1}),-1.3,.052,2.45);{const t=new T.Mesh(new T.PlaneGeometry(2.92,2.67),new T.MeshStandardMaterial({map:tapete,roughness:1}));t.rotation.x=-Math.PI/2;t.position.set(-1.3,.069,2.45);t.receiveShadow=true;casa.add(t)}
// sillón en L
sombra(casa,-1.45,1.6,3.0,1.6,.075);S(caj(2.62,.1,.98),nogal,-1.42,.15,1.52);S(caj(.92,.1,1.3),nogal,-2.27,.15,2.6);
S(caja(2.66,.26,1.0,.08),gris,-1.42,.32,1.52);S(caja(.95,.26,1.5,.08),gris,-2.27,.32,2.55);S(caja(2.66,.6,.24,.09),gris,-1.42,.48,1.1);S(caja(.24,.44,1.0,.08),gris,-.2,.42,1.52);S(caja(.22,.5,2.25,.08),gris,-2.7,.44,2.17);
[-2.2,-1.45,-.72].forEach((x,i)=>{S(caja(.72,.15,.74,.07),gris2,x,.5,1.6);S(caja(.7,.44,.2,.09),gris2,x,.72,1.27,{rx:-.2})});[2.33,2.93].forEach(z=>{S(caja(.74,.15,.62,.07),gris2,-2.2,.5,z);S(caja(.2,.42,.58,.09),gris2,-2.52,.7,z,{rz:-.2})});
// mesa de centro
sombra(casa,-1.0,2.8,.9,1.4,.075);S(caja(.6,.07,1.1,.02),roble,-1.0,.44,2.8);[[-.26,-.5],[.26,-.5],[-.26,.5],[.26,.5]].forEach(a=>S(caj(.035,.38,.035),negro,-1.0+a[0],.23,2.8+a[1]));S(caj(.5,.02,.95),negro,-1.0,.16,2.8);
// tele enfrente del Avera
const crema=mat('#ece6d8'),tapaM=mat('#6d6a66',{roughness:.5});sombra(casa,-1.05,4.15,2.4,.8);S(caja(2.1,.5,.4,.02),crema,-1.05,.3,4.22);S(caja(2.2,.05,.46,.02),tapaM,-1.05,.57,4.21);S(caj(1.0,.34,.01),mat('#1f2227',{roughness:.25}),-1.05,.3,4.015);const lum=new T.MeshBasicMaterial({color:'#ff9a4a'});S(caj(.84,.07,.006),lum,-1.05,.19,4.008,{s:0});[-1.78,-.32].forEach(x=>{S(caj(.36,.36,.012),mat('#4a4d50',{roughness:.3}),x,.31,4.014);S(caj(.02,.12,.02),negro,x+(x<-1?.14:-.14),.31,4.0)});
[-1.86,-1.05,-.24].forEach(x=>S(caj(.62,.3,.012),mat('#e2dbcb'),x,.3,4.426));S(caja(1.55,.86,.05,.02),negro,-1.05,1.08,4.2);S(caj(1.48,.78,.008),mat('#3b5f9a',{roughness:.2}),-1.05,1.08,4.17,{s:0});[-1.6,-.5].forEach(x=>S(caj(.04,.09,.24),negro,x,.63,4.2));
// guitarra y lámpara de arco, entre la tele y el ventanal
{const g=new T.Group();g.position.set(-2.72,.06,3.62);g.rotation.set(-.18,.95,0);casa.add(g);const am=mat('#e8a42e',{roughness:.35}),ca=mat('#7a3b16',{roughness:.4});[[.17,.18,0],[.135,.4,0]].forEach(a=>{pon(g,cil(a[0]+.012,a[0]+.012,.075,30),ca,0,a[1],0,{rx:Math.PI/2});pon(g,cil(a[0],a[0],.085,30),am,0,a[1],0,{rx:Math.PI/2})});pon(g,cil(.045,.045,.09,20),negro,0,.34,.001,{rx:Math.PI/2});pon(g,caj(.045,.46,.03),mat('#c9a06a'),0,.72,.03);pon(g,caj(.075,.12,.025),ca,0,.99,.03)}
{const c=mat('#cfd4d9',{roughness:.22,metalness:.5});sombra(casa,-2.88,4.12,.7,.6);S(cil(.17,.18,.05,28),mat('#f3f1ec'),-2.88,.065,4.12);[[.95,1.78,-.35],[.6,1.95,-.05],[.35,1.55,-.55],[1.25,1.5,-.12]].forEach(([dx,y,dz])=>{const q=new T.CatmullRomCurve3([new T.Vector3(-2.88,.08,4.12),new T.Vector3(-2.93,y*.62,4.12),new T.Vector3(-2.88+dx*.45,y,4.12+dz*.45),new T.Vector3(-2.88+dx,y-.13,4.12+dz)]);pon(casa,new T.TubeGeometry(q,22,.012,6),c,0,0,0);const d=pon(casa,new T.SphereGeometry(.12,22,10,0,6.3,0,Math.PI/2),c,-2.88+dx,y-.23,4.12+dz);d.material.side=T.DoubleSide;pon(casa,new T.SphereGeometry(.05,12,10),pantM,-2.88+dx,y-.2,4.12+dz,{s:0})})}
/* nochebuena, solo en temporada */
{const f=new Date(),m=f.getMonth();if(m===11||(m===0&&f.getDate()<7)){const g=new T.Group();g.position.set(-2.2,.075,3.75);casa.add(g);sombra(g,0,0,.5,.5,.004);pon(g,cil(.09,.065,.15,18),negro,0,.08,0);const ro=mat('#d3283b'),ve=mat('#2f7a45');for(let i=0;i<16;i++){const a=i*2.4,k=i<6,h=new T.Mesh(hojaG,k?ve:ro);h.scale.set(.32,.12,.8);const d=k?.13:.05+(i%5)*.026;h.position.set(Math.cos(a)*d,.24+(k?0:.07+((i*7)%4)*.018),Math.sin(a)*d);h.rotation.set(.25,Math.PI/2-a,0);h.castShadow=true;g.add(h)}}}
// comedor
const mx=.72,mz=1.62;sombra(casa,mx,mz,1.5,1.9);S(caja(.84,.06,1.42,.03),claro,mx,.7,mz);[[-.3,-.52,.12],[.3,-.52,-.12],[-.3,.52,.12],[.3,.52,-.12]].forEach(a=>S(caj(.045,.66,.045),negro,mx+a[0],.35,mz+a[1],{rz:a[2]}));S(cil(.055,.05,.1,16),negro,mx-.16,.78,mz+.35);S(cil(.1,.07,.025,20),mat('#d5e4e6',{roughness:.2}),mx+.1,.745,mz-.12);
[[-.66,-.34,Math.PI/2],[-.66,.36,Math.PI/2],[.62,-.34,-Math.PI/2],[.62,.36,-Math.PI/2]].forEach(([x,z,ry])=>{const g=new T.Group();g.position.set(mx+x,0,mz+z);g.rotation.y=ry;casa.add(g);pon(g,caja(.46,.1,.44,.08),gris2,0,.42,0);const c=new T.Mesh(new T.CylinderGeometry(.25,.23,.34,24,1,true,Math.PI*.55,Math.PI*.9),mat('#85898e',{roughness:.95,side:T.DoubleSide}));c.position.set(0,.62,.02);c.castShadow=true;g.add(c);[[-.16,-.15],[.16,-.15],[-.16,.15],[.16,.15]].forEach(p=>pon(g,cil(.017,.013,.4,8),negro,p[0],.2,p[1]))});
sombra(casa,1.6,2.3,.7,1.1);S(caja(.42,.4,.85,.04),mat('#33343a',{roughness:.9}),1.6,.24,2.33);
// escritorio de vidrio y silla
sombra(casa,-2.72,-.1,1.2,1.0);const vid=new T.MeshStandardMaterial({color:'#bcd3d6',roughness:.1,transparent:true,opacity:.62});S(caja(.98,.03,.56,.02),vid,-2.68,.58,.06);[[-.42,-.2],[.42,-.2],[-.42,.2],[.42,.2]].forEach(a=>S(cil(.018,.018,.56,8),acero,-2.68+a[0],.29,.06+a[1]));S(caj(.8,.02,.03),acero,-2.68,.2,.06);
{const g=new T.Group();g.position.set(-2.66,.04,-.52);casa.add(g);pon(g,cil(.03,.03,.3,10),negro,0,.2,0);for(let i=0;i<5;i++){const a=i*1.257;pon(g,caj(.24,.03,.04),negro,Math.cos(a)*.12,.05,Math.sin(a)*.12,{ry:-a})}pon(g,caja(.46,.08,.44,.06),negro,0,.38,.02);pon(g,caja(.42,.5,.05,.05),mat('#3d434b'),0,.7,-.2,{rx:-.08});pon(g,caja(.27,.15,.07,.05),negro,0,1.05,-.22);[-.25,.25].forEach(x=>pon(g,caj(.04,.03,.24),negro,x,.56,.02))}
S(caja(.3,.52,.24,.02),mat('#b5382c'),-2.32,.3,-.93);S(caj(.24,.44,.01),negro,-2.32,.3,-.805);
// estante negro con madera
{const g=new T.Group();g.position.set(-1.79,.04,-.9);casa.add(g);sombra(g,0,.05,1.1,.6,.012);[[-.36,-.12],[.36,-.12],[-.36,.13],[.36,.13]].forEach(p=>pon(g,cil(.016,.016,1.4,8),negro,p[0],.7,p[1]));
pon(g,caj(.74,.03,.3),negro,0,.72,0);pon(g,caj(.74,.025,.28),roble,0,.08,0);pon(g,caj(.74,.025,.28),roble,0,.38,0);pon(g,caj(.74,.02,.28),roble,0,.58,0);[-.12,.13].forEach(x=>pon(g,caj(.02,.62,.27),roble,x,.4,0));pon(g,caj(.22,.12,.02),mat('#d09a62'),-.24,.65,.14);
pon(g,caj(.3,.02,.24),roble,-.22,1.08,0);pon(g,caj(.3,.02,.24),roble,.22,1.08,0);pon(g,caj(.74,.02,.24),roble,0,1.32,0);pon(g,caj(.3,.2,.02),roble,.03,1.2,-.1);
// cafetera, tazas, frascos, libros
pon(g,caja(.24,.05,.2,.01),acero,-.03,.77,0);pon(g,caja(.24,.2,.11,.02),acero,-.03,.88,-.05);pon(g,caja(.25,.06,.2,.02),acero,-.03,.98,0);pon(g,cil(.045,.035,.07,14),negro,-.08,1.04,-.02);pon(g,cil(.02,.02,.06,8),negro,-.03,.92,.06);
pon(g,cil(.035,.035,.13,12),mat('#f4f4f2'),.24,.81,.03);pon(g,cil(.03,.03,.16,12),acero,.31,.82,-.03);pon(g,cil(.05,.05,.12,14),mat('#d23a2a'),.27,1.16,0);pon(g,cil(.05,.05,.1,14),mat('#8a7f76'),-.28,1.15,0);pon(g,cil(.04,.04,.09,14),mat('#cfe0e2',{roughness:.2}),-.17,1.14,.03);[0,.08,.16].forEach((x,i)=>pon(g,cil(.028,.025,.055,12),mat(['#2b3038','#e9e2d3','#c7b48a'][i]),x-.03,1.05,.08));
['#2f5f8f','#e8e4da','#c94f3d','#2f7f74','#23262b','#d9b45b','#4a7fb0'].forEach((c,i)=>pon(g,caj(.026,.17+(i%3)*.02,.17),mat(c),.17+i*.029,.18+(i%3)*.01,.02));['#2f7f74','#e8e4da','#2f5f8f'].forEach((c,i)=>pon(g,caj(.2,.03,.16),mat(c),0,.11+i*.032,.02));pon(g,caj(.18,.02,.15),mat('#dfe3e6'),0,.41,.02);pon(g,cil(.04,.05,.12,12),mat('#a98a4a'),.24,.45,.02);pon(g,caja(.07,.13,.06,.02),mat('#e3cf3e'),-.25,.46,.03);
// figura naranja
const f=mat('#c9793f');pon(g,caja(.16,.06,.12,.03),f,-.24,1.37,0);pon(g,caja(.1,.15,.09,.04),f,-.25,1.45,-.01);const q=pon(g,new T.SphereGeometry(.045,14,12),f,-.225,1.555,.015);q.scale.set(1,1.1,1);pon(g,caja(.05,.11,.06,.02),f,-.18,1.44,.03,{rz:-.25})}}
/* plantas */
const planta=(x,z,k)=>{const p=new T.Group();p.position.set(x,.04,z);p.scale.setScalar(k);casa.add(p);sombra(p,0,0,.7,.7,.01);pon(p,cil(.17,.13,.26,20),mat('#fffaf0'),0,.14,0);for(let i=0;i<9;i++){const a=i*2.4,h=new T.Mesh(hojaG,i%2?verdeA:verdeB);h.scale.set(.42,1.9,.95);h.position.set(Math.cos(a)*.14,.5+((i*37)%10)*.022,Math.sin(a)*.14);h.rotation.set(Math.sin(a)*.6,-a,-Math.cos(a)*.6);h.castShadow=true;p.add(h)}};
planta(2.95,-4.15,.95);

/* cocina */
{const b=mat('#f4f3ef',{roughness:.5}),gr=mat('#6f6d6b',{roughness:.25}),ac=mat('#b4babf',{roughness:.3,metalness:.4}),ne=mat('#2b3038',{roughness:.3});
sombra(casa,2.95,2.85,.9,1.9);S(caja(.56,.62,1.5,.02),b,3.0,.35,2.62);S(caja(.6,.05,1.54,.02),gr,3.0,.685,2.62);[2.15,2.62,3.1].forEach(z=>[.2,.38,.55].forEach(y=>S(caj(.01,.012,.4),mat('#d5d2ca'),2.715,y,z)));S(caja(.42,.02,.46,.02),ne,3.0,.72,2.75);[[-.1,-.1],[.1,-.1],[-.1,.12],[.1,.12]].forEach(a=>S(cil(.05,.05,.014,16),mat('#59616b'),3.0+a[0],.735,2.75+a[1]));S(cil(.07,.07,.12,16),ac,2.9,.79,2.65);S(caja(.34,.03,.36,.05),ac,3.02,.705,2.12);S(cil(.012,.012,.2,8),ac,3.17,.8,2.12);
S(caja(.62,1.3,.66,.03),ac,2.97,.69,3.78);S(caj(.012,.012,.62),mat('#7f858b'),2.655,.62,3.78);S(caj(.03,.4,.02),ne,2.645,.88,3.55);S(caj(.012,.14,.12),ne,2.655,.86,3.95);
// carrito y garrafón
sombra(casa,2.25,3.98,.8,.7);S(caja(.5,.04,.4,.02),mat('#8a5a33'),2.27,.62,4.12);S(caja(.48,.02,.38,.01),ne,2.27,.24,4.12);[[-.22,-.17],[.22,-.17],[-.22,.17],[.22,.17]].forEach(a=>S(caj(.025,.56,.025),ne,2.27+a[0],.34,4.12+a[1]));S(caja(.26,.22,.22,.06),mat('#eceff1',{roughness:.3}),2.25,.75,4.12);const ag=new T.MeshStandardMaterial({color:'#5f9fd0',roughness:.15,transparent:true,opacity:.75});S(cil(.13,.13,.32,22),ag,2.2,.21,3.7);S(cil(.04,.12,.09,20),ag,2.2,.41,3.7);S(cil(.035,.035,.09,12),ne,2.2,.5,3.7);
// sobre la barra
S(cil(.11,.11,.09,22),mat('#4a3fa8',{roughness:.35}),1.86,.73,2.0);S(cil(.05,.05,.24,16),mat('#f7f6f2'),1.9,.8,1.72);S(cil(.13,.12,.1,22),b,1.85,.735,1.2);S(caja(.06,.3,.3,.01),mat('#d2a56a'),1.86,.83,.76)}
/* tu recámara */
{const rayas=lienzo(256,256,(g,w,h)=>{g.fillStyle='#f1eee8';g.fillRect(0,0,w,h);g.fillStyle='#4d5058';for(let y=6;y<h;y+=17)g.fillRect(0,y,w,(y/17|0)%3?2:4)});const mr=new T.MeshStandardMaterial({map:rayas,roughness:.95}),osc=mat('#33363d',{roughness:.9}),az=mat('#6f7f98',{roughness:.95}),bl=mat('#f3f0ea');
S(caja(2.5,.025,2.2,.04),mat('#4b4a4c',{roughness:1}),-1.35,.052,-2.6);for(let i=0;i<8;i++)S(caj(2.42,.003,.035),mat(i%2?'#66656a':'#38383c'),-1.35,.066,-3.55+i*.27,{s:0});
sombra(casa,-2.1,-2.95,2.6,2.1);S(caja(2.0,.22,1.6,.05),osc,-2.2,.2,-2.95);S(caja(.1,.82,1.62,.04),osc,-3.2,.5,-2.95);S(caja(1.94,.22,1.54,.09),blanco,-2.2,.4,-2.95);S(caja(1.42,.13,1.7,.06),bl,-1.92,.5,-2.95);{const t=new T.Mesh(new T.PlaneGeometry(1.36,1.62),mr);t.rotation.x=-Math.PI/2;t.position.set(-1.92,.567,-2.95);t.receiveShadow=true;casa.add(t)}S(caja(.26,.14,1.6,.06),az,-2.68,.52,-2.95);[-3.33,-2.57].forEach(z=>S(caja(.38,.17,.6,.08),az,-2.95,.58,z));S(caja(.14,.3,.5,.06),bl,-2.76,.68,-2.72,{rz:.45});
sombra(casa,-2.96,-4.12,.7,.65);S(caja(.46,.4,.46,.03),mat('#efeae1'),-2.96,.24,-4.12);S(caj(.01,.12,.36),mat('#d5cebf'),-2.727,.3,-4.12)}
/* la otra recámara: arreglada, sin usar */
{const t=mat('#cfc6b6',{roughness:.95});sombra(casa,2.4,-3.55,1.9,1.7);S(caja(1.7,.2,1.05,.05),mat('#c3a883'),2.4,.19,-3.8);S(caja(1.64,.2,1.0,.09),mat('#f4f1ea'),2.4,.37,-3.8);S(caja(.42,.1,.94,.05),t,1.86,.5,-3.8);S(caja(.38,.16,.6,.08),mat('#ffffff'),3.0,.54,-3.8);
sombra(casa,2.75,-1.5,1.2,.7);S(caja(1.1,.8,.32,.03),mat('#d8c3a2'),2.6,.44,-1.4);[['#a9b8b0',.2],['#c9b48f',.16],['#b7a7b5',.22]].forEach((a,i)=>S(caja(.2,a[1],.2,.02),mat(a[0]),2.3+i*.28,.84+a[1]/2,-1.4));S(caja(.4,.32,.34,.02),mat('#d9b98c'),.55,.2,-3.95);S(caja(.32,.24,.28,.02),mat('#cfa873'),.58,.48,-3.95,{ry:.3})}
/* baño */
S(caja(1.2,.36,.62,.14),mat('#ffffff',{roughness:.3}),2.62,.22,-.72);S(caja(1.0,.05,.42,.12),mat('#bfe0ea',{roughness:.2}),2.62,.385,-.72);S(caja(.34,.3,.4,.1),mat('#ffffff',{roughness:.3}),2.85,.19,.12);S(caja(.36,.34,.16,.04),mat('#ffffff',{roughness:.3}),2.85,.42,.34);S(caja(.5,.5,.32,.04),mat('#c98f58'),1.75,.3,.24);S(caja(.42,.05,.28,.05),mat('#ffffff',{roughness:.3}),1.75,.57,.24);
/* Avera (ilustración) */
const av=new T.Group();av.scale.setScalar(1.12);casa.add(av);sombra(av,0,0,.8,.65,.012);let led;
{pon(av,caja(.48,.84,.32,.075),mat('#fbfbfa',{roughness:.35}),0,.44,0);pon(av,caja(.4,.03,.24,.05),mat('#24272c',{roughness:.5}),0,.86,0);for(let i=0;i<5;i++)pon(av,caj(.32,.008,.014),mat('#4b5159'),0,.88,-.08+i*.04,{s:0});
const puntos=lienzo(256,320,(g,w,h)=>{g.fillStyle='#f7f7f6';g.fillRect(0,0,w,h);g.fillStyle='#b9bec4';for(let y=8;y<h;y+=14)for(let x=8;x<w;x+=14){g.beginPath();g.arc(x,y,3.6,0,7);g.fill()}});pon(av,new T.PlaneGeometry(.37,.48),new T.MeshStandardMaterial({map:puntos,roughness:.5}),0,.34,.1625,{s:0});
pon(av,caj(.4,.006,.004),mat('#cfd3d7'),0,.61,.161,{s:0});led=new T.MeshBasicMaterial({color:'#2fb865'});pon(av,caja(.13,.02,.01,.004),led,0,.7,.163,{s:0})}
/* Dyson (ilustración genérica de torre con aro) */
const dy=new T.Group();dy.rotation.y=.44;dy.scale.setScalar(1.2);casa.add(dy);sombra(dy,0,0,.7,.7,.012);
{const gris=mat('#f4f6f7',{roughness:.3}),azul=mat('#aeb6bf',{roughness:.3,metalness:.3});pon(dy,cil(.155,.17,.34,32),gris,0,.2,0);pon(dy,cil(.157,.157,.05,32),azul,0,.39,0);pon(dy,cil(.05,.05,.02,22),mat('#2b3038'),0,.24,.155,{rx:Math.PI/2});
const ov=(p,w,h,r)=>{p.moveTo(-w+r,-h);p.lineTo(w-r,-h);p.quadraticCurveTo(w,-h,w,-h+r);p.lineTo(w,h-r);p.quadraticCurveTo(w,h,w-r,h);p.lineTo(-w+r,h);p.quadraticCurveTo(-w,h,-w,h-r);p.lineTo(-w,-h+r);p.quadraticCurveTo(-w,-h,-w+r,-h)};
const aro=new T.Shape();ov(aro,.165,.33,.15);const hu=new T.Path();ov(hu,.115,.28,.105);aro.holes.push(hu);const a1=new T.ExtrudeGeometry(aro,{depth:.13,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:3,curveSegments:14});a1.translate(0,.73,-.065);pon(dy,a1,gris,0,0,0);
const h2=new T.Shape();ov(h2,.118,.283,.107);const h3=new T.Path();ov(h3,.108,.273,.098);h2.holes.push(h3);const a2=new T.ExtrudeGeometry(h2,{depth:.15,bevelEnabled:false,curveSegments:14});a2.translate(0,.73,-.075);pon(dy,a2,azul,0,0,0)}
const luces=[[-2.1,1.55,3.6,15],[-2.6,1.3,-1.7,9]].map(a=>{const l=new T.PointLight(0xffb866,0,6.5,1.6);l.position.set(a[0],a[1],a[2]);l.userData.f=a[3];casa.add(l);return l});
/* el aire: motas y neblina, una por aparato */
const punto=lienzo(64,64,g=>{const r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.45,'rgba(255,255,255,.75)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const N=320,aire={};for(const k of ['av','dy']){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));const p=new T.Points(geo,new T.PointsMaterial({size:.12,map:punto,transparent:true,depthWrite:false,color:'#2fb865',opacity:.85}));p.renderOrder=5;p.frustumCulled=false;casa.add(p);
  const nb=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:'#f58a1f',transparent:true,opacity:0,depthWrite:false,side:T.BackSide}));nb.renderOrder=4;casa.add(nb);aire[k]={p,nb,fase:Float32Array.from({length:N},()=>Math.random()*6.28),q:null,pm:0,on:false,vel:0,viejo:false}}
/* humo que se mueve de verdad (aire.js). Si el teléfono no puede, se quedan las motas */
let AI=null;try{AI=window.AireDepa?window.AireDepa(T,R,casa,{X0,X1,Z0,Z1,muros:[[.05,.15,Z0,-1.1],[X0,-.82,-1.15,-1.05],[-.1,1.2,-1.15,-1.05],[1.75,X1,-1.15,-1.05],[1.05,1.15,-1.05,.5],[1.05,X1,.45,.55],[1.84,1.96,2.35,2.75],[1.84,1.96,3.6,Z1]]}):null}catch(e){console.warn('aire',e)}
let CAL=0;const calidad=q=>{CAL=q;if(q>2&&AI){AI.ver(false);AI=null;est&&pinta(est)}else if(AI)AI.calidad(q);R.setPixelRatio(Math.min(devicePixelRatio||1,[2,1.6,1.3,1.3][q]));w=0;mide()};
const soplo=(padre,y,n)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));const p=new T.Points(geo,new T.PointsMaterial({size:.24,map:punto,transparent:true,depthWrite:false,color:'#4db0f2',opacity:.95}));p.renderOrder=6;p.frustumCulled=false;p.visible=false;padre.add(p);
  /* ondas de aire limpio en el piso */
  const o=[0,1,2].map(()=>{const m=new T.Mesh(ondaG,new T.MeshBasicMaterial({color:'#5fbaf5',transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.035;m.renderOrder=2;m.visible=false;padre.add(m);return m});return{p,n,y,o}};
const ondaG=new T.RingGeometry(.8,1,56);
const sopA=soplo(av,.86,72),sopD=soplo(dy,.62,56);
/* el lazo entre los dos aparatos cuando trabajan juntos */
const LZ=34,lazoP=(n,z,c,op)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));const p=new T.Points(geo,new T.PointsMaterial({size:z,map:punto,transparent:true,depthWrite:false,depthTest:false,color:c,opacity:op}));p.renderOrder=8;p.frustumCulled=false;p.visible=false;casa.add(p);return p},lz2=lazoP(3,.95,'#1f6fe5',1),lz1=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:'#1f6fe5',transparent:true,opacity:.42,depthTest:false,depthWrite:false}));lz1.renderOrder=7;lz1.visible=false;casa.add(lz1);
let lzK='';
const tubo=()=>{const k=[dy.position.x,dy.position.z,av.position.x,av.position.z].join();if(k===lzK)return;lzK=k;const v=[],at={array:v};for(let i=0;i<=LZ;i++)curva(i/LZ,at,i);const P=[];for(let i=0;i<=LZ;i++)P.push(new T.Vector3(v[i*3],v[i*3+1],v[i*3+2]));lz1.geometry.dispose();lz1.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(P),48,.045,6)};
const curva=(f,at,i)=>{const a=dy.position,b=av.position,h=1.15;at.array[i*3]=lerp(a.x,b.x,f);at.array[i*3+1]=lerp(a.y+1.1,b.y+.95,f)+Math.sin(f*Math.PI)*h;at.array[i*3+2]=lerp(a.z,b.z,f)};
const nace=(A,at,i,lejos)=>{const [a,b,c,d]=CUARTOS[A.q];let x,z,n=0;do{x=lerp(a+.2,b-.2,Math.random());z=lerp(c+.2,d-.2,Math.random());if(A.q==='sala'&&x>1&&z<.6)z+=2}while(lejos&&n++<4&&Math.hypot(x-lejos.x,z-lejos.z)<1.1);at.array[i*3]=x;at.array[i*3+1]=.2+Math.random()*1.45;at.array[i*3+2]=z};
const reparte=(k,q)=>{const A=aire[k];if(A.q===q)return;A.q=q;const [a,b,c,d]=CUARTOS[q],at=A.p.geometry.attributes.position;for(let i=0;i<N;i++){at.array[i*3]=lerp(a+.2,b-.2,Math.random());at.array[i*3+1]=.2+Math.random()*1.45;at.array[i*3+2]=lerp(c+.2,d-.2,Math.random())}at.needsUpdate=true;const pl=q==='sala'?[[a,c],[1.05,c],[1.05,.55],[b,.55],[b,d],[a,d]]:[[a,c],[b,c],[b,d],[a,d]],sh=new T.Shape(pl.map(v=>new T.Vector2(v[0],v[1])));A.nb.geometry.dispose();A.nb.geometry=new T.ExtrudeGeometry(sh,{depth:1.2,bevelEnabled:false});A.nb.geometry.rotateX(Math.PI/2);A.nb.position.set(0,1.28,0);A.area=(b-a)*(d-c);if(q==='sala')for(let i=0;i<N;i++)if(at.array[i*3]>1&&at.array[i*3+2]<.6)at.array[i*3+2]+=2};
/* Moncho: se baja después de que el depa ya se ve; en teléfonos lentos no sale */
let MO=null;const traeMoncho=()=>{if(MO||CAL>1||!window.MonchoDepa)return;MO=window.MonchoDepa(T,casa,{mancha:mManc,punto,quieto:QUIETO});MO.trae(op.moncho).then(()=>{mueve=performance.now()}).catch(e=>console.warn('moncho',e));est&&MO.pon(monE(est))};
const monE=s=>{const l=['av','dy'].map(k=>s[k]).filter(o=>o&&o.pm!=null&&!o.viejo).map(o=>o.pm);return{pm:l.length?Math.max(...l):null,noche:s.min>=1350||s.min<420,limpia:!!(s.av&&s.av.on)}};
/* estado */
const PAL=[[0,'#aab6e6','#f0e4ec',.35],[330,'#b3bdea','#f3e6ea',.4],[400,'#ffb99a','#ffe9d2',.8],[480,'#8fcdf3','#eaf6fd',1],[960,'#86c5ef','#f0f7fb',1],[1065,'#f7a983','#ffe6c9',.8],[1120,'#c3b3e2','#ffe0d2',.5],[1200,'#aab6e6','#f4e4e6',.35],[1440,'#aab6e6','#f0e4ec',.35]];
const mez=(a,b,t)=>{const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),p=h(a),q=h(b);return'#'+p.map((v,i)=>Math.round(lerp(v,q[i],t)).toString(16).padStart(2,'0')).join('')};
let tocado=-1e9,antA=false,lenS=0,lenN=0,nace0=0,est=null,ang=0,angT=0,vis=false,w=0,h=0,ant=0,modo='casa',off=0,offT=0,SR=427,SS=1085,mueve=0,entra=0;
const der=m=>{m=clamp(m,0,1439);return m<SR?m/SR*420:m<SS?420+(m-SR)/(SS-SR)*660:1080+(m-SS)/(1440-SS)*360},BASE=.31;
const cam={x:0,y:.1,z:0,d:60,e:.86},camT={...cam};
function pinta(s){est=s;const m=der(s.min);let i=0;while(PAL[i+1][0]<=m)i++;const a=PAL[i],b=PAL[i+1],t=(m-a[0])/(b[0]-a[0]),l=lerp(a[3],b[3],t),c1=mez(a[1],b[1],t),c2=mez(a[2],b[2],t),noche=1-l;
  const f=clamp((m-405)/690,0,1),dora=1-clamp(Math.min(m-405,1095-m)/150,0,1),esN=m<405||m>1095;
  sol.intensity=esN?.55:lerp(2.2,3.2,l);cielo.intensity=lerp(.78,1.3,l);cielo.color.set(esN?'#c9d2ff':mez(c2,'#ffffff',.6));sol.color.set(esN?'#aebcff':mez('#fff4e2','#ffb673',dora));
  if(esN)sol.position.set(4,9,3);else sol.position.set(lerp(8.5,-3.5,f),lerp(3.6,10,Math.sin(f*3.14)),lerp(3,8.5,f));casa.userData.luz.forEach(x=>{x.material.opacity=clamp((noche-.3)*2.2,0,1);x.visible=noche>.3});
  luces.forEach(x=>x.intensity=noche>.35?noche*x.userData.f*1.5:0);pantM.emissiveIntensity=noche>.35?noche*1.6:0;vidrios.forEach(v=>v.color.set(noche>.35?mez('#4d5fa3',c1,1-noche):mez(c1,'#ffffff',.12)));casa.userData.cara.forEach(x=>x.color.set(noche>.35?mez('#cfcbe6','#ffffff',1-noche):'#ffffff'));
  for(const k of ['av','dy']){const o=s[k],A=aire[k],g=k==='av'?av:dy;g.visible=!!o;A.p.visible=!!o&&o.pm!=null&&!AI;A.nb.visible=A.p.visible;if(!o)continue;const otro=k==='dy'&&s.av&&s.av.q===o.q?1:0,L=(LUGAR[o.q]||LUGAR.sala)[k==='dy'&&o.q==='rec1'?1:otro];g.position.set(L[0],L[3]??.04,L[1]);g.rotation.y=L[2]??.44;reparte(k,LUGAR[o.q]?o.q:'sala');A.pm=o.pm??0;A.on=!!o.on;A.vel=o.vel||1;A.viejo=!!o.viejo;A.color=o.color||'#2fb865';A.p.material.color.set(A.color);A.nb.material.color.set(A.color)}
  if(s.av)led.color.set(s.av.on?(s.av.pm!=null?s.av.color:'#4db0f2'):'#c3cad2');sopD.p.material.color.set(s.dy&&s.dy.calor?'#ff9a5c':'#4db0f2');
  if(MO)MO.pon(monE(s));
  if(AI){const pm={},color={};for(const k of ['av','dy']){const o=s[k];if(o&&o.pm!=null&&!(pm[o.q]>o.pm)){pm[o.q]=o.pm;color[o.q]=o.color}}
    const f=(k,o,g)=>o&&o.on?{x:g.position.x,z:g.position.z,f:clamp(.45+(o.vel||1)*.28,.6,1.35),g:g.rotation.y,calor:o.calor}:null;AI.pon({pm,color,av:f('av',s.av,av),dy:f('dy',s.dy,dy),rapido:s.esc,luz:lerp(.82,1,l)});if(QUIETO&&vis)for(let i=0;i<70;i++)AI.paso(.05,i*.05)}
  destino();R.shadowMap.needsUpdate=true}
/* cámara: el depa llena el ancho libre entre el título y la hoja */
function destino(){if(!w||!h)return;const A=op.area(),alto=Math.max(120,h-A.arr-A.aba),tg=Math.tan(C.fov*Math.PI/360),asp=w/h;offT=(A.aba-A.arr)/2;
  if(modo==='casa'){camT.x=0;camT.y=.05;camT.z=0;camT.e=clamp(.9+(alto/w-1.02)*.4,.84,1.1);camT.d=Math.max(4.42/(tg*asp),4.95/(tg*alto/h))}
  else{const g=modo==='av'?av:dy;camT.x=g.position.x;camT.y=.6+g.position.y;camT.z=g.position.z;camT.e=.5;camT.d=Math.max(1.75/(tg*asp),1.02/(tg*alto/h))}}
function mide(){const a=cv.clientWidth,b=cv.clientHeight;if(!a||!b)return;if(a!==w||b!==h){w=a;h=b;R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix()}destino()}
const vt=new T.Vector3();
function cuadro(t){if(!vis)return;requestAnimationFrame(cuadro);const act=t-mueve<1500||t-tocado<4500||MO&&MO.mueve()||(est&&(est.av&&est.av.on||est.dy&&est.dy.on||est.lazo));if(t-ant<(act?30:62)||!est||!w)return;const dt=Math.min(.1,(t-ant)/1000);
  /* si no alcanza a pintar a tiempo, baja el detalle: menos capas, menos puntos y al final sin humo */
  if(act&&ant&&antA&&t-ant<400&&t-nace0>4000&&!window.CALF){lenS+=t-ant;if(++lenN>=45){const m=lenS/lenN;lenS=lenN=0;if(m>46&&CAL<3){calidad(CAL+1);nace0=t;op.calidad&&op.calidad(CAL)}}}else lenS=lenN=0;antA=act;ant=t;
  if(cuadro.salta&&!cuadro.ya&&!QUIETO)entra=t;const lento=entra&&t-entra<2600,k=QUIETO||cuadro.salta?1:1-Math.exp(-dt*(lento?2:5));for(const x in cam)cam[x]=lerp(cam[x],camT[x],k);off=lerp(off,offT,k);if(cuadro.salta&&lento){cam.d*=1.2;ang=.42}cuadro.salta=false;ang=lerp(ang,angT,QUIETO?1:1-Math.exp(-dt*(lento?2:9)));if(Math.abs(cam.d-camT.d)+Math.abs(cam.x-camT.x)+Math.abs(ang-angT)>.01)mueve=t;
  const a=BASE+ang,ce=Math.cos(cam.e),se=Math.sin(cam.e);C.position.set(cam.x+Math.sin(a)*ce*cam.d,cam.y+se*cam.d,cam.z+Math.cos(a)*ce*cam.d);C.lookAt(cam.x,cam.y,cam.z);C.setViewOffset(w,h,0,off,w,h);
  for(const q of ['av','dy']){const A=aire[q];if(!A.p.visible)continue;const n=Math.round(clamp(A.pm*A.area*.2,10,N)),at=A.p.geometry.attributes.position;A.p.geometry.setDrawRange(0,A.pm>0?n:0);A.p.material.opacity=A.viejo?.45:.9;A.p.material.size=(A.pm>35?.27:.2);
    if(!QUIETO){const v=A.on?A.vel:0,g=(q==='av'?av:dy).position;for(let i=0;i<n;i++){A.fase[i]+=dt*(.5+v*.5);at.array[i*3]+=Math.sin(A.fase[i])*dt*.09;at.array[i*3+1]+=Math.cos(A.fase[i]*.8)*dt*.07;at.array[i*3+2]+=Math.cos(A.fase[i]*1.1)*dt*.09;
      /* prendido, el aparato las jala dando vuelta y desaparecen al llegar */
      if(v){const x=g.x-at.array[i*3],z=g.z-at.array[i*3+2],r=Math.hypot(x,z);if(r<.24)nace(A,at,i,g);else{const f=dt*(.12+v*.1)*(.6+1.1/(r+.35)),w=f*.75;at.array[i*3]+=(x*f-z*w)/r;at.array[i*3+2]+=(z*f+x*w)/r;at.array[i*3+1]+=(g.y+.45-at.array[i*3+1])*f*.5/(r+.2)}}}at.needsUpdate=true}
    A.nb.material.opacity=lerp(A.nb.material.opacity,clamp((A.pm-9)/190,0,.2),QUIETO?1:.12);A.nb.visible=A.nb.material.opacity>.004}
  if(AI&&!QUIETO)AI.paso(dt,t/1000);
  if(MO)MO.paso(dt);
  const sale=(s,o,ancho)=>{const on=!!(o&&o.on);s.p.visible=on;s.o.forEach(m=>m.visible=on&&!AI);if(!on)return;const v=o.vel||1,at=s.p.geometry.attributes.position,T_=QUIETO?1.3:t/1000;for(let i=0;i<s.n;i++){const f=((i/s.n)+T_*(.12+v*.07))%1,g=i*2.4;
      if(ancho){const r=.07+Math.pow(f,1.35)*(1.0+v*.18);at.array[i*3]=Math.sin(g)*r;at.array[i*3+1]=s.y+Math.sin(Math.min(1,f*1.05)*Math.PI*.8)*(.34+v*.12)-f*.12;at.array[i*3+2]=Math.cos(g)*r}else{const e=.09+f*.42;at.array[i*3]=Math.sin(g)*e;at.array[i*3+1]=s.y+Math.cos(g)*(.24+f*.1);at.array[i*3+2]=.1+f*(1.05+v*.16)}}at.needsUpdate=true;
    s.o.forEach((m,k)=>{const f=(T_*(.16+v*.06)+k/3)%1,r=.25+f*(1.25+v*.2);m.scale.set(r,r,1);m.material.opacity=Math.sin(Math.min(1,f*1.02)*Math.PI)*.42*(1-f*.4);if(!ancho)m.material.color.set(o.calor?'#ffb27d':'#5fbaf5')})};
  sale(sopA,est.av,1);sale(sopD,est.dy,0);
  {const l=est.lazo&&est.av&&est.dy;lz1.visible=!!l;lz2.visible=!!l;if(l){tubo();const b=lz2.geometry.attributes.position;for(let i=0;i<3;i++){const f=((QUIETO?.3:t/2600)+i/3)%1;curva(est.lazo>0?f:1-f,b,i)}b.needsUpdate=true}}
  R.render(E,C);
  for(const q of ['av','dy']){const el=op.etiquetas[q],o=est[q];if(!el||!o)continue;const r=ROTULO[o.q]||ROTULO.sala,junto=q==='dy'&&est.av&&est.av.q===o.q;vt.set(r[0],r[1],r[2]).project(C);const mw=el.offsetWidth/2+10,X=clamp((vt.x*.5+.5)*w,mw,w-mw),F=op.etiquetas.out;let Y=(-vt.y*.5+.5)*h+(junto?((-vt.y*.5+.5)*h+90>h-op.area().aba?-60:58):0);if(F&&!F.hidden&&F.offsetWidth&&X+mw>F.offsetLeft&&Math.abs(Y-F.offsetTop-F.offsetHeight/2)<56)Y=F.offsetTop-34;/* nunca detrás de la hoja del día */Y=Math.min(Y,h-op.area().aba-el.offsetHeight/2);el.style.transform=`translate(-50%,-50%) translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`}
  if(!cuadro.ya){cuadro.ya=true;op.listo&&op.listo();op.moncho&&setTimeout(traeMoncho,900)}}
/* dedo */
{const rc=new T.Raycaster(),pl=new T.Plane(new T.Vector3(0,1,0),-.6),pu=new T.Vector3(),v2=new T.Vector2();let px=null;const aire=e=>{if(!AI)return;const r=cv.getBoundingClientRect();rc.setFromCamera(v2.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),C);if(!rc.ray.intersectPlane(pl,pu))return px=null;const n=performance.now();if(px&&n-px[2]<120&&Math.abs(pu.x)<X1&&Math.abs(pu.z)<Z1){const k=9;AI.toca(pu.x,pu.z,clamp((pu.x-px[0])*k,-2,2),clamp((pu.z-px[1])*k,-2,2));tocado=n}px=[pu.x,pu.z,n]};let x0=0,g0=0,mov=0;cv.addEventListener('pointerdown',e=>{px=null;aire(e);x0=e.clientX;g0=angT;mov=0;try{cv.setPointerCapture(e.pointerId)}catch(x){}});cv.addEventListener('pointermove',e=>{if(!cv.hasPointerCapture(e.pointerId))return;aire(e);mov=Math.max(mov,Math.abs(e.clientX-x0));angT=clamp(g0-(e.clientX-x0)*.006,-.4,.62)});
 cv.addEventListener('pointerup',e=>{if(mov>7)return;const r=cv.getBoundingClientRect(),q=new T.Raycaster();q.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),C);const o=q.intersectObject(casa,true).find(i=>i.object.isMesh&&!/MeshBasic|RawShader/.test(i.object.material.type));if(!o)return op.alTocar(null);
  let n=o.object;while(n){if(MO&&n===MO.g){MO.toca();return op.alTocar('moncho',1)}if(n===av)return op.alTocar('av',1);if(n===dy)return op.alTocar('dy',1);n=n.parent}const p=o.point;for(const c in CUARTOS){const [a,b,d,f]=CUARTOS[c];if(p.x>=a&&p.x<=b&&p.z>=d&&p.z<=f)return op.alTocar(c)}op.alTocar(null)})}
if(op.cal>0)calidad(op.cal);
return{pon:pinta,mide,moncho:()=>MO,aire:()=>AI,cal:()=>CAL,ve:m=>{modo=m==='eq'?'casa':m;angT=0;mueve=performance.now();destino()},salta:()=>{cuadro.salta=true},vivo:v=>{if(v===vis)return;vis=v;if(v){ant=0;nace0=performance.now();lenS=lenN=0;mide();requestAnimationFrame(cuadro)}},color:m=>{let i=0;m=der(m);while(PAL[i+1][0]<=m)i++;const a=PAL[i],b=PAL[i+1],t=(m-a[0])/(b[0]-a[0]);return[mez(a[1],b[1],t),mez(a[2],b[2],t)]},sol:(a,b)=>{if(a>240&&b>a+300&&b<1300){SR=a;SS=b}},n:()=>R.info.render};
};
