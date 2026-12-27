// Qué se revisa de cada app. Aquí no va ningún dato de personas ni ninguna llave.
const HTML=/(?:src|href)=["']([^"'>]+)["']/g;
export const APPS={
 harf:{nombre:'Harf',repo:'harf',url:'https://angelalbortapia-ctrl.github.io/harf/',version:{en:'index.html',re:/VER="v(\d+)"/},viva:{en:'sw.js',re:/V="v(\d+)/},
  codigo:[/^index\.html$/,/^sw\.js$/,/^content\/(?!clase-|palabras-|gram-)[\w-]+\.js$/],sinLlaves:[/^(?:audio|stories|hanzi|dict|ai)\//,/^content\/app\//,/package-lock/],
  ajenos:[/@license|Copyright|\(MIT\)|\* Hanzi Writer v/i],globales:{claude:false},piden:[{en:'app.html',re:/(?:src|href)=["']((?!data:)[\w./-]+\.(?:js|css|woff2|png|webp|webmanifest)[^"']*)["']/g},{en:'index.html',re:/<(?:script|link|img)\b[^>]*(?:src|href)=["']([\w./-]+\.(?:js|css|woff2|png|webp|webmanifest))["']/g},{en:'sw.js',re:/"((?:content|icons|audio|fonts|stories)\/[\w./-]+\.\w+)"/g}],
  bibliotecas:[{paquete:'focus-trap',archivo:'lib/focus-trap-8.2.6.js',version:'8.2.6'},{paquete:'web-vitals',archivo:'lib/web-vitals-6.2.3.attribution.iife.js',version:'6.2.3'}]},
 cabina:{nombre:'Cabina',repo:'cabina',url:'https://angelalbortapia-ctrl.github.io/cabina/',version:{en:'version.json',re:/"v":\s*(\d+)/},viva:{en:'version.json',re:/"v":\s*(\d+)/},
  codigo:[/^[\w-]+\.js$/,/^index\.html$/,/^vuela\/js\/.+\.js$/,/^vuela\/index\.html$/],modulos:[/^vuela\/js\//],globales:{maplibregl:false},
  piden:[{en:'index.html',re:HTML},{en:'vuela/index.html',re:HTML},{en:'sw.js',re:/'((?:\.\/)?[\w./-]+\.(?:js|css|json|png|webp|woff2|webmanifest|html))'/g}],
  bibliotecas:[{paquete:'maplibre-gl',archivo:'vendor/maplibre-gl.js',re:/maplibre-gl-js\/(?:blob|releases)?[^\n]*?v(\d+\.\d+\.\d+)/},{paquete:'three',archivo:/^vuela\/lib[^/]*\/three\.core\.min\.js$/,re:/(?:const \w+=|REVISION\s*=\s*|revision:|__THREE__=)"(1\d\d)"/,mapa:r=>`0.${r}.0`}]},
 avera:{nombre:'Avera',repo:'avera-aire',url:'https://angelalbortapia-ctrl.github.io/avera-aire/',version:{en:'index.html',re:/const VER=(\d+)/},viva:{en:'sw.js',re:/avera-v(\d+)/},
  codigo:[/^index\.html$/,/^depa\.js$/,/^sw\.js$/,/^widget\.js$/],modulos:[/^widget\.js$/],sinUndef:[/^widget\.js$/],globales:{L:false,THREE:false,claude:false,cowork:false},
  piden:[{en:'index.html',re:HTML},{en:'sw.js',re:/['"]((?:\.\/)?[\w./-]+\.(?:js|css|png|webp|woff2|webmanifest|html))['"]/g}],
  bibliotecas:[{paquete:'leaflet',archivo:'lib/leaflet.js',re:/Leaflet (\d+\.\d+\.\d+)/},{paquete:'three',archivo:'lib/three.min.js',lee:3000,re:/const e="(1\d\d)"/,mapa:r=>`0.${r}.0`}]}};
