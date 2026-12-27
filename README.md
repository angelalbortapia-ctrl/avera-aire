# Avera Aire

App personal para el purificador Avera PHEPA01. Se instala en el iPhone desde Safari (Compartir → Agregar a inicio).

- Encendido, Auto, velocidades 1–3, Sueño, temporizador, ionizador, bloqueo y programación.
- PM2.5 en vivo con índice EPA, historial por hora (24 h y 7 días), consumo, vida del filtro y prefiltro.
- Modo inteligente: sube la velocidad cuando empeora el aire y la baja de noche. Se pausa 2 horas si la cambias a mano.
- Rondas: con el purificador apagado, se prende unos 3 minutos cada hora para medir y solo se queda si el PM2.5 pasa de 15. Se apagan en Inicio o en Ajustes.
- Dyson Hot+Cool HP1: PM2.5, PM10, temperatura, filtro y estado cada 10 minutos, solo lectura. Si deja de contestar, la app lo dice y no enseña la última cifra como si fuera de ahora.
- Aire de afuera: mapa con la calidad del aire alrededor de tu ubicación (la ubicación solo se usa en el teléfono), pronóstico de 24 horas y contaminantes.
- Avisos en el iPhone (Web Push, iOS 16.4+ con la app en la pantalla de inicio): aire malo, prefiltro, filtro, sin señal y resumen del domingo.
- Siri con la app Atajos: un enlace por orden («Purificador en 3», «Apaga el purificador», «Cómo está el aire»).
- Habla con un puente en Supabase protegido con una clave que eliges en el primer uso. Este código no tiene claves.

## Créditos

- Mapa de funciones Tuya de purificadores (categoría `kj`): confirmado con [tuya-local](https://github.com/make-all/tuya-local) (MIT).
- Mapa: [Leaflet](https://leafletjs.com/) (BSD-2, en `lib/`), mapa base © colaboradores de OpenStreetMap.
- Aire de afuera: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
- Índice de calidad del aire: tabla de PM2.5 de la EPA de EE. UU., revisión de 2024 (dominio público).
- Lectura del Dyson: el protocolo se entendió con [opendyson](https://github.com/libdyson-wg/opendyson), [hass-dyson](https://github.com/cmgrayb/hass-dyson) (MIT) y [matterbridge-dyson-robot](https://github.com/thoukydides/matterbridge-dyson-robot). Conexión no oficial.

No se copió código de esos proyectos.
