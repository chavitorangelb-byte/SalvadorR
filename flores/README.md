# Las Flores de Francisca · demo de Elevate Negocios

Pieza spec (no oficial, no publicada): la página que se le propone al puesto de flores de la Narvarte y el
video de 18.5 s "El ramo se arma" que la presenta. La pantalla del teléfono en el video **es** la página real, capturada.

## Entregables (`flores/out/`)

| Archivo | Qué es |
|---|---|
| `flores_francisca_9x16_master_60fps.mp4` | Master vertical 1080×1920, 60 fps, H.264 alta calidad |
| `flores_francisca_9x16_whatsapp_30fps.mp4` | Versión ligera para WhatsApp e Instagram, 30 fps |
| `flores_francisca_1x1_master_60fps.mp4` / `flores_francisca_1x1_whatsapp_30fps.mp4` | Re-layout real 1080×1080 (no recorte) |
| `stems/voz.wav`, `stems/musica.wav`, `stems/sfx.wav`, `stems/master.wav` | Stems a 48 kHz / 24 bits |
| `pagina_las_flores_de_francisca.html` | La página en un solo archivo (abre sin servidor) |
| `flores_francisca_pagina_para_cliente.jpg` | Imagen para el cliente: seis pantallas reales de la página en celular (2160×4320) |
| `mensaje_whatsapp.txt` | El mensaje para la dueña, que va antes del video y la imagen |
| `hoja_contactos_9x16.jpg` / `hoja_contactos_1x1.jpg` | Hojas de revisión internas (no son para el cliente) |

## Estructura

| Carpeta | Qué hay |
|---|---|
| `assets/` | Originales recibidos (capturas de Instagram y el prompt). No se editan. |
| `site/` | La página: `index.html` + `img/` (recortes) + `fonts/`. Fuente de verdad. |
| `tools/` | `prep_photos.py` (recortes y logo), `shoot_page.js` (capturas para el video), `client_board.js` (imagen para el cliente), `build_single.py`. |
| `video/timeline/` | `timeline.mjs` (línea de tiempo maestra), `vo_words.json` (voz), `timeline.json` y `sfx_cues.json` (generados). |
| `video/compositor/` | `frame(t)` en Canvas 2D: mundo 2.5D, una cámara, campo líquido, listón continuo, cristal, tipografía cinética. |
| `video/tools/` | Voz, música, SFX, mezcla, brief, render en paralelo y entregables. |

## Reconstruir

```bash
cd flores
python3 tools/prep_photos.py                 # recortes de las fotos y logo en círculo
node tools/shoot_page.js                     # capturas de la página para el teléfono del video
python3 video/tools/vo_assemble.py           # voz en la línea de tiempo
node video/tools/dump_timeline.mjs           # timeline.json para el audio
python3 video/tools/music.py && python3 video/tools/sfx.py && python3 video/tools/mix.py
video/tools/render_all.sh 916 && video/tools/render_all.sh 11     # ~7 min cada uno en 4 núcleos
python3 tools/build_single.py && video/tools/deliver.sh
node tools/client_board.js && node video/tools/brief.mjs
```

Cuadros sueltos: `node video/render.mjs --format 916 --scale 0.5 --subs 2 --frames 120,300 --png build/st`.

## Página: parámetros de URL

- `?wa=52XXXXXXXXXX` manda los pedidos a ese número. Sin él, WhatsApp deja elegir el contacto (el teléfono del negocio no está confirmado).
- `?tab=temporada` abre el catálogo en esa pestaña.
- `?capture=1` modo captura (no abre WhatsApp, sin barra fija); con `&sticky=1` la barra se queda fija.

## Antes de publicar

- Pedir al negocio permiso, las fotos originales y el logo en alta resolución (lo de aquí son capturas de Instagram).
- Confirmar teléfono de WhatsApp, horarios y precios. Hoy la página no muestra ninguno de los tres.
- Los tiempos por palabra de la voz son estimados (cortes por silencios), no vienen de una transcripción.
