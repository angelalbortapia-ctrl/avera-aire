# Auditor

Revisa las tres apps (Harf, Cabina y Avera) al publicarse y cada cuatro horas. Corre en GitHub Actions, no dentro de las apps, y no cambia nada.

- `apps.mjs`: qué archivos se leen de cada app.
- `codigo.mjs`: errores de código, piezas repetidas o sin usar, archivos que faltan, llaves a la vista y bibliotecas con fallas conocidas (OSV).
- `pantallas.mjs` y `dentro.js`: abren la app en Safari (WebKit), parada y acostada, recorren las pantallas y tocan los botones. Un botón solo se marca si no hizo nada en tres intentos desde cero, la app estaba quieta y otro botón de la misma página sí respondió.
- `recorridos.mjs`: cómo se entra a cada app, con datos inventados y un servidor de mentira. Si una app cambia sus pantallas, se actualiza aquí.
- `corre.mjs`: junta todo y lo manda a la base privada.

No hay llaves: GitHub firma cada trabajo (OIDC) y la base comprueba la firma. El registro de Actions es público, así que solo dice números.
