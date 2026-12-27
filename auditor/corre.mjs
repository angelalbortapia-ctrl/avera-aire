// Una vuelta completa: node corre.mjs <app> <carpeta del repositorio> <motivo>
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';
import {APPS} from './apps.mjs';import {revisaCodigo} from './codigo.mjs';import {revisaPantallas} from './pantallas.mjs';import {recorrido} from './recorridos.mjs';
const [,,id,raiz,motivo='a mano']=process.argv,app=APPS[id],inicio=new Date().toISOString(),FN='https://amloxigjxnyhikfyoqae.supabase.co/functions/v1/auditor',espera=ms=>new Promise(r=>setTimeout(r,ms));
/* GitHub firma quién es este trabajo; el servidor comprueba esa firma. No hay ninguna llave guardada en el repositorio. */
async function pase(){const u=process.env.ACTIONS_ID_TOKEN_REQUEST_URL;if(!u)return null;const r=await fetch(u+'&audience=auditor-albor',{headers:{authorization:'Bearer '+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}});return (await r.json()).value}
async function habla(cuerpo){for(let i=0;i<3;i++){try{const t=await pase();if(!t)return null;const r=await fetch(FN,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+t},body:JSON.stringify(cuerpo),signal:AbortSignal.timeout(40000)});const j=await r.json().catch(()=>({}));if(r.ok&&j.ok)return j;console.log('La base contestó',r.status,j.error||'')}catch(e){console.log('Sin respuesta de la base:',e.message)}await espera(4000*(i+1))}return null}
const version=(fs.readFileSync(path.join(raiz,app.version.en),'utf8').match(app.version.re)||[])[1]||null,sha=execFileSync('git',['rev-parse','--short','HEAD'],{cwd:raiz}).toString().trim();
const mem=await habla({que:'memoria',app:id});
/* al publicar, GitHub tarda en poner la versión nueva: se espera hasta 12 minutos */
let viva=null;for(let i=0;i<(motivo==='al publicar'?36:3);i++){try{viva=((await (await fetch(app.url+app.viva.en+'?a='+Date.now(),{cache:'no-store'})).text()).match(app.viva.re)||[])[1]||null}catch{}if(+viva>=+version)break;await espera(motivo==='al publicar'?20000:3000)}
const hallazgos=[],cubierto=[],datos={version_viva:viva,abre_ms:null};
const c=await revisaCodigo(app,raiz);hallazgos.push(...c.hallazgos);cubierto.push(...c.cubierto);datos.codigo=c.datos;cubierto.push('publicada');
/* si el sitio ya va más adelante, otra publicación llegó mientras tanto y esa trae su propia vuelta */
if(!(+viva>=+version))hallazgos.push({tipo:'datos',regla:'version-atorada',gravedad:'grave',clave:'publicada',titulo:'La versión nueva no se publicó',que:`En el código va la v${version} y el sitio sigue dando la v${viva??'?'}.`,quien:'A todos: siguen viendo lo de antes',donde:app.url,arreglo:'Volver a correr la publicación de GitHub Pages.',cobertura:'publicada',evidencia:{}});
const pw=await import('playwright'),motor=process.env.MOTOR||'webkit',nav=await pw[motor].launch();
try{const n=(mem?.vueltas||0)+(+process.env.VUELTA||0),cfg=recorrido(id,n),solo=(process.env.SOLO||'').split('|').map(x=>x.trim()).filter(Boolean);/* revisar nada más unas pantallas, por ejemplo después de un arreglo */if(solo.length){const todas=cfg.pantallas;cfg.pantallas=async(...a)=>(await todas(...a)).filter(x=>solo.some(s=>x.n.startsWith(s)));datos.solo=solo}const P=await revisaPantallas(app,cfg,{navegador:nav,base:app.url,limite:+(process.env.LIMITE||(id==='cabina'?600:420)),cobertura:mem?.cobertura||{},chromium:pw.chromium});hallazgos.push(...P.hallazgos);cubierto.push(...P.cubierto);Object.assign(datos,P.datos)}
catch(e){datos.pantallas_error=String(e.message).slice(0,200)}finally{await nav.close().catch(()=>{})}
/* lo que ya se explicó desde el código no se repite */{const ya=new Set(c.hallazgos.flatMap(x=>x.regla==='falta-archivo'?[x.clave.split('>')[1]]:x.evidencia?.pide||[]));for(let i=hallazgos.length;i--;)if(hallazgos[i].regla==='no-llega'&&ya.has(hallazgos[i].clave.replace(/ \(\d+\)$/,'')))hallazgos.splice(i,1)}
cubierto.push('recorrido');if(!datos.pantallas||(datos.fallidas||[]).length>datos.pantallas)hallazgos.push({tipo:'datos',regla:'recorrido-roto',gravedad:'media',clave:'recorrido',titulo:'El auditor no pudo recorrer la app',que:'La app cambió de forma o no abrió, y casi ninguna pantalla se pudo revisar en esta vuelta.',quien:'A ti: puede haber fallas sin ver',donde:'auditor/recorridos.mjs',arreglo:'Actualizar el recorrido del auditor con las pantallas nuevas.',cobertura:'recorrido',evidencia:{fallidas:(datos.fallidas||[]).slice(0,20)}});
datos.segundos=Math.round((Date.now()-Date.parse(inicio))/1000);
const r=await habla({que:'guarda',app:id,version,sha,motivo,inicio,hallazgos:hallazgos.slice(0,400),cubierto,datos});
/* este registro lo puede leer cualquiera: solo números, nunca el detalle */
const nu=(g)=>hallazgos.filter(x=>x.gravedad===g).length;const linea=`${app.nombre} v${version}: ${nu('grave')} graves, ${nu('media')} medias, ${nu('leve')} leves. ${datos.pantallas||0} pantallas, ${datos.toques||0} botones tocados, ${datos.segundos} s. ${r?'Guardado.':'NO se guardó.'}`;
console.log(linea);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,linea+'\n\nEl detalle está en Albor, vagón de Mejora continua.\n');
if(process.env.VER_DETALLE==='1')for(const x of hallazgos)if(!x.privado)console.log(x.gravedad,x.regla,'|',x.titulo,'|',x.donde);
if(!r&&process.env.GITHUB_ACTIONS)process.exit(1);
