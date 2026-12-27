// El aire del depa en movimiento: humo que sigue corrientes, rodea muros y lo jalan los aparatos.
// Es un dibujo guiado por las lecturas de cada cuarto, no una medición de cada rincón.
// El método (advección, remolinos, divergencia, presión) viene de WebGL-Fluid-Simulation, de Pavel Dobryakov (MIT, lib/FLUIDO-LICENSE).
// Uso: const A=AireDepa(THREE,render,escena,{X0,X1,Z0,Z1,muros}); A.pon({...}); A.paso(dt,t); A.toca(x,z,vx,vz)
window.AireDepa=function(T,R,padre,op){
'use strict';
const {X0,X1,Z0,Z1}=op,W=X1-X0,D=Z1-Z0,NX=66,NZ=90,gl=R.getContext();
if(!R.capabilities.isWebGL2||!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')))return null;
const lienzo=(w,h)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,wrapS:T.ClampToEdgeWrapping,wrapT:T.ClampToEdgeWrapping,depthBuffer:false,stencilBuffer:false,generateMipmaps:false});
const doble=(w,h)=>({a:lienzo(w,h),b:lienzo(w,h),cambia(){const x=this.a;this.a=this.b;this.b=x}});
const V=doble(NX,NZ),P=doble(NX,NZ),H=doble(NX*2,NZ*2),DV=lienzo(NX,NZ),CU=lienzo(NX,NZ);
/* si el teléfono no puede pintar en estos lienzos, se queda el dibujo de antes */
{const a=R.getRenderTarget();R.setRenderTarget(H.a);const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;R.setRenderTarget(a);if(!ok)return null}
/* muros: blanco pasa el aire, negro no */
const mk=document.createElement('canvas');mk.width=NX*4;mk.height=NZ*4;{const g=mk.getContext('2d'),u=x=>(x-X0)/W*mk.width,v=z=>(z-Z0)/D*mk.height;g.fillStyle='#fff';g.fillRect(0,0,mk.width,mk.height);g.fillStyle='#000';g.fillRect(0,0,mk.width,4);g.fillRect(0,mk.height-4,mk.width,4);g.fillRect(0,0,4,mk.height);g.fillRect(mk.width-4,0,4,mk.height);
  for(const m of op.muros){const cx=(m[0]+m[1])/2,cz=(m[2]+m[3])/2,w=Math.max(m[1]-m[0],.2),d=Math.max(m[3]-m[2],.2);g.fillRect(u(cx-w/2),v(cz-d/2),w/W*mk.width,d/D*mk.height)}}
const tM=new T.CanvasTexture(mk);tM.flipY=false;tM.generateMipmaps=false;tM.minFilter=T.LinearFilter;
/* ruido suave que se repite */
const nz=(()=>{const n=64,b=new Uint8Array(n*n*4),c=[8,16,32].map(k=>({k,v:Float32Array.from({length:k*k},()=>Math.random())})),s=t=>t*t*(3-2*t);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let r=0,a=.55;for(const {k,v} of c){const fx=x/n*k,fy=y/n*k,i=fx|0,j=fy|0,q=(p,o)=>v[(o%k)*k+p%k],u=s(fx-i),w=s(fy-j);r+=a*((q(i,j)*(1-u)+q(i+1,j)*u)*(1-w)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*w);a*=.5}const e=(y*n+x)*4;b[e]=b[e+1]=b[e+2]=Math.min(255,r*265);b[e+3]=255}const t=new T.DataTexture(b,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t})();
/* pasos en la tarjeta gráfica */
const vs='precision highp float;attribute vec3 position;varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const cab=`precision highp float;precision highp sampler2D;varying vec2 u;uniform float dt,t;uniform vec2 px;const vec2 S=vec2(${W.toFixed(3)},${D.toFixed(3)});vec4 cua(vec2 w){float n=step(w.y,-1.1),i=step(w.x,.1),s=step(-1.1,w.y),k=step(1.9,w.x)*step(.5,w.y),b=step(1.1,w.x)*step(w.y,.5);return vec4(s*(1.-k)*(1.-b),n*i,n*(1.-i),k);}vec2 mun(vec2 c){return c*S+vec2(${X0.toFixed(3)},${Z0.toFixed(3)});}`;
const mat=(fs,un)=>new T.RawShaderMaterial({vertexShader:vs,fragmentShader:cab+fs,uniforms:{dt:{value:.033},t:{value:0},px:{value:new T.Vector2(1/NX,1/NZ)},...un},depthTest:false,depthWrite:false});
const u2=()=>new T.Vector4(0,0,0,0),AP={av:{value:u2()},dy:{value:u2()},dd:{value:new T.Vector4(0,1,0,0)}},DE={d1:{value:u2()},d2:{value:u2()}};
/* av, dy: x, z, fuerza. dd: hacia dónde sopla el Dyson, y si calienta. d1: dedo x, z, vx, vz */
const mCurl=mat('uniform sampler2D v;void main(){float a=texture2D(v,u-vec2(px.x,0.)).y,b=texture2D(v,u+vec2(px.x,0.)).y,c=texture2D(v,u+vec2(0.,px.y)).x,d=texture2D(v,u-vec2(0.,px.y)).x;gl_FragColor=vec4(.5*(b-a-c+d),0.,0.,1.);}',{v:{value:null}});
const mVel=mat(`uniform sampler2D v,c,m,n;uniform vec4 dy,dd,d1;uniform float amb;
void main(){vec2 q=u-dt*texture2D(v,u).xy/S;vec2 e=texture2D(v,q).xy*exp(-dt*.55);
 float L=abs(texture2D(c,u-vec2(px.x,0.)).x),r=abs(texture2D(c,u+vec2(px.x,0.)).x),A=abs(texture2D(c,u+vec2(0.,px.y)).x),B=abs(texture2D(c,u-vec2(0.,px.y)).x),C=texture2D(c,u).x;vec2 f=vec2(A-B,r-L);f/=length(f)+1e-4;f*=C*vec2(1.,-1.);e+=clamp(f*1.6*dt,-.02,.02);
 vec2 w=mun(u);vec2 k1=w*.075+vec2(t*.0045,-t*.003),k2=w*.17+vec2(-t*.009,t*.007);const float o=.012;vec2 g1=vec2(texture2D(n,k1+vec2(0.,o)).x-texture2D(n,k1-vec2(0.,o)).x,texture2D(n,k1-vec2(o,0.)).x-texture2D(n,k1+vec2(o,0.)).x),g2=vec2(texture2D(n,k2+vec2(0.,o)).x-texture2D(n,k2-vec2(0.,o)).x,texture2D(n,k2-vec2(o,0.)).x-texture2D(n,k2+vec2(o,0.)).x);e+=(g1*1.0+g2*.8)*amb*dt;
 vec2 k=w-dy.xy;float lo=dot(k,dd.xy),la=dot(k,vec2(-dd.y,dd.x));e+=dd.xy*dy.z*dt*3.2*exp(-la*la/(.05+.06*max(lo,0.)))*smoothstep(-.05,.15,lo)*exp(-max(lo,0.)*1.1);
 vec2 h=w-d1.xy;e+=d1.zw*exp(-dot(h,h)/.07);
 float l=length(e);e*=min(1.,2.6/max(l,1e-4));gl_FragColor=vec4(e*step(.5,texture2D(m,u).x),0.,1.);}`,{v:{value:null},c:{value:CU.texture},m:{value:tM},n:{value:nz},amb:{value:6.5},...AP,d1:DE.d1});
const mDiv=mat(`uniform sampler2D v,m;uniform vec4 av,dy;float su(vec4 a,vec2 w){vec2 d=w-a.xy;return a.z*exp(-dot(d,d)/.05);}
void main(){float l=texture2D(v,u-vec2(px.x,0.)).x,r=texture2D(v,u+vec2(px.x,0.)).x,a=texture2D(v,u+vec2(0.,px.y)).y,b=texture2D(v,u-vec2(0.,px.y)).y;vec2 w=mun(u);
 vec4 ar=vec4(.049,.122,.13,.18);float g=.5*(r-l+a-b)*10.;g+=2.*(9.*(su(av,w)+su(dy,w))-av.z*dot(cua(w)*cua(av.xy),ar)-dy.z*dot(cua(w)*cua(dy.xy),ar));gl_FragColor=vec4(g*.1,0.,0.,1.);}`,{v:{value:null},m:{value:tM},...AP});
const mPre=mat(`uniform sampler2D p,d,m;float q(vec2 o,float c){vec2 k=u+o;return mix(c,texture2D(p,k).x,step(.5,texture2D(m,k).x));}
void main(){float c=texture2D(p,u).x;gl_FragColor=vec4((q(vec2(px.x,0.),c)+q(vec2(-px.x,0.),c)+q(vec2(0.,px.y),c)+q(vec2(0.,-px.y),c)-texture2D(d,u).x)*.25,0.,0.,1.);}`,{p:{value:null},d:{value:DV.texture},m:{value:tM}});
const mGra=mat(`uniform sampler2D p,v,m;float q(vec2 o,float c){vec2 k=u+o;return mix(c,texture2D(p,k).x,step(.5,texture2D(m,k).x));}
void main(){float c=texture2D(p,u).x;vec2 e=texture2D(v,u).xy-.5*vec2(q(vec2(px.x,0.),c)-q(vec2(-px.x,0.),c),q(vec2(0.,px.y),c)-q(vec2(0.,-px.y),c));gl_FragColor=vec4(e*step(.5,texture2D(m,u).x),0.,1.);}`,{p:{value:null},v:{value:null},m:{value:tM}});
/* humo: r es polvo, g aire que sale limpio o que mueve el dedo, b aire caliente */
const mHum=mat(`uniform sampler2D h,v,m,n;uniform vec4 av,dy,dd,d1;uniform vec4 pol;uniform float ap;
float bo(vec2 w,vec2 c,float r){vec2 d=w-c;return exp(-dot(d,d)/r);}
void main(){vec2 q=u-dt*texture2D(v,u).xy/S;vec4 o=texture2D(h,q);vec2 w=mun(u);vec4 cu=cua(w);float mide=dot(cu,step(vec4(0.),pol));vec4 pl=max(pol,0.);
 float s1=sin(t*.23),s2=cos(t*.19),s3=sin(t*.31);
 float fs=bo(w,vec2(.95+s1*.45,2.9+s2*.8),.34)+bo(w,vec2(-1.9+s2*.6,3.1+s3*.6),.30)+bo(w,vec2(-.2+s3*.5,.55+s1*.3),.22);fs+=cu.w*bo(w,vec2(2.5+s1*.2,1.6+s2*.4),.3);float fr=bo(w,vec2(-.7+s1*.3,-3.4+s3*.5),.26)+bo(w,vec2(-2.3+s2*.4,-1.9+s1*.3),.22)+bo(w,vec2(1.5+s1*.4,-2.4+s2*.5),.3);
 float g=.45+1.1*texture2D(n,w*.16+vec2(t*.021,-t*.017)).x;
 o.r+=dt*ap*g*dot(cu,pl)*(.05+(fs+fr)*.62);
 o.r*=exp(-dt*(ap*.17+(1.-mide)*.6));
 o.r*=exp(-dt*(av.z*3.4*bo(w,av.xy,.30)+dy.z*3.4*bo(w,dy.xy,.22)));
 vec2 k=w-dy.xy;float lo=dot(k,dd.xy),la=dot(k,vec2(-dd.y,dd.x)),j=exp(-la*la/.02)*smoothstep(.02,.12,lo)*(1.-smoothstep(.25,.6,lo))*dy.z*dt*6.;o.g+=j*(1.-dd.z);o.b+=j*dd.z;
 vec2 e=w-d1.xy;float vd=length(d1.zw);o.g+=min(vd*.6,.24)*exp(-dot(e,e)/.022);
 o.g*=exp(-dt*.6);o.b*=exp(-dt*.7);gl_FragColor=min(o,vec4(1.6))*step(.4,texture2D(m,u).x);gl_FragColor.a=1.;}`,{h:{value:null},v:{value:null},m:{value:tM},n:{value:nz},pol:{value:new T.Vector4(-1,-1,-1,-1)},ap:{value:1},...AP,d1:DE.d1});
mHum.uniforms.px.value=new T.Vector2(1/(NX*2),1/(NZ*2));
const tri=new T.BufferGeometry();tri.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const malla=new T.Mesh(tri,mCurl);malla.frustumCulled=false;const es=new T.Scene();es.add(malla);const ca=new T.OrthographicCamera(-1,1,1,-1,0,1);
const pasa=(m,a)=>{malla.material=m;R.setRenderTarget(a);R.render(es,ca)};
/* cómo se ve: varias capas de humo, del piso hacia arriba */
let NC=6;const capas=n=>{const p=[],y=[],ix=[];for(let i=0;i<n;i++){const h=.14+i/(n-1)*1.02,b=p.length/3;for(const [a,c] of [[X0,Z0],[X1,Z0],[X1,Z1],[X0,Z1]]){p.push(a,h,c);y.push(i/(n-1))}ix.push(b,b+2,b+1,b,b+3,b+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('k',new T.Float32BufferAttribute(y,1));g.setIndex(ix);return g};
const mVer=new T.RawShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:null},n:{value:nz},m:{value:tM},t:{value:0},nc:{value:6},cc:{value:[0,1,2,3].map(()=>new T.Color('#b5bcc6'))},luz:{value:1}},
 vertexShader:`precision highp float;attribute vec3 position;attribute float k;uniform mat4 modelViewMatrix,projectionMatrix;varying vec2 w;varying float y;void main(){w=position.xz;y=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`precision highp float;precision highp sampler2D;varying vec2 w;varying float y;uniform sampler2D h,n,m;uniform float t,nc,luz;uniform vec3 cc[4];
vec4 cua(vec2 w){float n=step(w.y,-1.1),i=step(w.x,.1),s=step(-1.1,w.y),k=step(1.9,w.x)*step(.5,w.y),b=step(1.1,w.x)*step(w.y,.5);return vec4(s*(1.-k)*(1.-b),n*i,n*(1.-i),k);}
void main(){vec2 S=vec2(${W.toFixed(3)},${D.toFixed(3)}),u=(w-vec2(${X0.toFixed(3)},${Z0.toFixed(3)}))/S;float a=texture2D(n,w*.13+vec2(y*.37+t*.011,-t*.013)).x,b=texture2D(n,w*.31+vec2(-t*.017,y*.61+t*.009)).x;vec2 q=u+(vec2(a,b)-.5)*(.012+.034*y);
 vec4 o=texture2D(h,q);float c1=texture2D(n,w*.62+vec2(t*.023,-t*.019)+(vec2(a,b)-.5)*.35+y*.23).x,x=.42*a+.33*b+.25*c1;
 vec2 lz=vec2(.012,-.010);float so=o.r-texture2D(h,q+lz).r;
 float d=max(o.r-.03,0.)*(.35+1.9*o.r)*smoothstep(.10+.22*y,.62+.12*y,x+.30*o.r)*(1.3-.8*y)*1.55;float c=o.g*(1.-.45*abs(y-.45)*2.)*(.5+.9*x)*1.5,f=o.b*(1.-.4*abs(y-.5)*2.)*(.5+.9*x)*1.7;
 float s=6./nc,ad=1.-exp(-d*.50*s),ac=1.-exp(-c*.62*s),af=1.-exp(-f*.5*s);vec4 cu=cua(w);cu.x+=1.-dot(cu,vec4(1.));vec3 po=cc[0]*cu.x+cc[1]*cu.y+cc[2]*cu.z+cc[3]*cu.w;po=mix(po,vec3(.78,.74,.70),.34)*(.84+.26*y+clamp(so*1.5,-.2,.22));vec3 col=po*ad;float al=ad;col=col*(1.-ac)+vec3(.60,.83,1.)*ac;al=al*(1.-ac)+ac;col=col*(1.-af)+vec3(1.,.66,.36)*af;al=al*(1.-af)+af;
 float bo=smoothstep(0.,.018,u.x)*smoothstep(0.,.014,u.y)*smoothstep(0.,.018,1.-u.x)*smoothstep(0.,.014,1.-u.y);al*=bo;col*=bo;if(al<.004)discard;gl_FragColor=vec4(col/max(al,1e-4)*luz,al);}`});
const humo=new T.Mesh(capas(NC),mVer);humo.renderOrder=4;humo.frustumCulled=false;padre.add(humo);
/* estado */
const CUA=['sala','rec1','rec2','cocina'],pol=new T.Vector4(-1,-1,-1,-1),polM=mHum.uniforms.pol.value;let ap=1,it=14,ded=0;const D1=DE.d1.value;
const den=pm=>pm==null?-1:Math.min(1.15,Math.pow(Math.max(0,pm-8)/100,.6));
return{pon(e){pol.set(...CUA.map(q=>den(e.pm[q])));CUA.forEach((q,i)=>mVer.uniforms.cc.value[i].set(e.color[q]||'#b5bcc6').convertLinearToSRGB());ap=e.rapido?3:1;AP.av.value.set(e.av?e.av.x:0,e.av?e.av.z:0,e.av?e.av.f:0,0);AP.dy.value.set(e.dy?e.dy.x:0,e.dy?e.dy.z:0,e.dy?e.dy.f:0,0);if(e.dy)AP.dd.value.set(Math.sin(e.dy.g),Math.cos(e.dy.g),e.dy.calor?1:0,0);mVer.uniforms.luz.value=e.luz||1},
 toca(x,z,vx,vz){D1.set(x,z,D1.z+vx,D1.w+vz);ded=1},
 paso(dt,t){dt=Math.min(dt,.06);polM.lerp(pol,1-Math.exp(-dt*(ap>1?6:1.6)));const a=R.getRenderTarget(),ac=R.autoClear;R.autoClear=false;for(const m of [mVel,mHum]){m.uniforms.dt.value=dt;m.uniforms.t.value=t%4000}mHum.uniforms.ap.value=ap;
  mCurl.uniforms.v.value=V.a.texture;pasa(mCurl,CU);mVel.uniforms.v.value=V.a.texture;pasa(mVel,V.b);V.cambia();mDiv.uniforms.v.value=V.a.texture;pasa(mDiv,DV);
  for(let i=0;i<it;i++){mPre.uniforms.p.value=P.a.texture;pasa(mPre,P.b);P.cambia()}
  mGra.uniforms.p.value=P.a.texture;mGra.uniforms.v.value=V.a.texture;pasa(mGra,V.b);V.cambia();mHum.uniforms.h.value=H.a.texture;mHum.uniforms.v.value=V.a.texture;pasa(mHum,H.b);H.cambia();
  R.setRenderTarget(a);R.autoClear=ac;mVer.uniforms.h.value=H.a.texture;mVer.uniforms.t.value=t%4000;if(ded){D1.z=D1.w=0;ded=0}},
 calidad(q){NC=[6,4,3][q]||3;it=[14,10,8][q]||8;humo.geometry.dispose();humo.geometry=capas(NC);mVer.uniforms.nc.value=NC},
 ver(v){humo.visible=v},foto(cual){const q=cual==='v'?V.a:H.a,b=new Uint16Array(q.width*q.height*4);R.readRenderTargetPixels(q,0,0,q.width,q.height,b);return{w:q.width,h:q.height,d:[...b].map(T.DataUtils.fromHalfFloat)}},lee(x,z){const b=new Uint16Array(4),i=Math.floor((x-X0)/W*NX*2),j=Math.floor((z-Z0)/D*NZ*2);R.readRenderTargetPixels(H.a,i,j,1,1,b);return[...b].map(T.DataUtils.fromHalfFloat)}}};
