# Avera Aire

App personal para el purificador Avera PHEPA01. Se instala en el iPhone desde Safari (Compartir → Agregar a inicio).

- Depa: Inicio es el departamento en 3D (`depa.js`, un solo piso) con el aire de cada cuarto. Se toca un cuarto para abrir su aparato y se pasa el dedo por la cinta de hoy para regresar el depa a esa hora. El cuarto de cada aparato se cambia en Ajustes > Tu depa y se guarda en el teléfono.
- Día: el historial es una cinta de medianoche a medianoche, más ancha mientras más sucio el aire; punteado es apagado. Las lecturas del Dyson se van guardando 8 días en el teléfono. Las gráficas de antes siguen en Día > Más días > Gráficas y datos.
- Encendido, Auto, velocidades 1–3, Sueño, temporizador, ionizador y programación.
- PM2.5 en vivo con índice EPA, historial por hora (24 h y 7 días), consumo, vida del filtro y prefiltro.
- Rutina: sube la velocidad cuando empeora el aire y la baja de noche. Se pausa 2 horas si la cambias a mano.
- Rondas: con el purificador apagado, se prende unos 3 minutos cada hora para medir y solo se queda si el PM2.5 pasa de 15. Se apagan en Ajustes.
- Dyson Hot+Cool HP1: PM2.5, PM10, temperatura, filtro y estado cada 10 minutos, solo lectura. Si deja de contestar, la app lo dice y no enseña la última cifra como si fuera de ahora.
- Ninguno de los dos aparatos detecta gas LP, gas natural ni monóxido de carbono. La app lo dice en Inicio (hasta abrirlo una vez), en Juntos y en Ajustes, y no manda ninguna orden por sospecha de gas.
- Aire de afuera: mapa del Valle de México con el viento en movimiento, las estaciones oficiales de la última hora y el camino que trae el aire a la zona (`viento.js`); pronóstico de 24 horas y contaminantes. La ubicación solo se usa en el teléfono.
- Avisos en el iPhone (Web Push, iOS 16.4+ con la app en la pantalla de inicio): aire malo, prefiltro, filtro, sin señal y resumen del domingo.
- Siri con la app Atajos: un enlace por orden («Purificador en 3», «Apaga el purificador», «Cómo está el aire»).
- Habla con un puente en Supabase protegido con una clave que eliges en el primer uso. Este código no tiene claves.

## Créditos

- Mapa de funciones Tuya de purificadores (categoría `kj`): confirmado con [tuya-local](https://github.com/make-all/tuya-local) (MIT).
- Depa en 3D: [three.js](https://threejs.org/) r160 (MIT, en `lib/`). Muebles y aparatos dibujados aquí, sin modelos de terceros.
- Humo del depa (`aire.js`): el método viene de [WebGL-Fluid-Simulation](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation) de Pavel Dobryakov (MIT, licencia en `lib/FLUIDO-LICENSE`), rehecho para three.js con los muros del depa. Sale según la lectura de cada cuarto; es un dibujo, no una medición de cada rincón.
- Viento: la forma de pintarlo es la de [webgl-wind](https://github.com/mapbox/webgl-wind) de Mapbox (ISC), hecha en un lienzo normal. Estaciones: reporte de cada hora de [aire.cdmx.gob.mx](https://www.aire.cdmx.gob.mx/).
- Mapa: [Leaflet](https://leafletjs.com/) (BSD-2, en `lib/`), mapa base © colaboradores de OpenStreetMap.
- Aire de afuera: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
- Índice de calidad del aire: tabla de PM2.5 de la EPA de EE. UU., revisión de 2024 (dominio público).
- Lectura del Dyson: el protocolo se entendió con [opendyson](https://github.com/libdyson-wg/opendyson), [hass-dyson](https://github.com/cmgrayb/hass-dyson) (MIT) y [matterbridge-dyson-robot](https://github.com/thoukydides/matterbridge-dyson-robot). Conexión no oficial.

De los demás proyectos no se copió código.
