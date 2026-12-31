# Invitación web · Sofia & Diego

Invitación de boda en una sola página, con HTML, CSS y JavaScript nativos. Adaptada a móvil y escritorio.

## Secciones
- Tarjeta de dos tapas en relieve con lacre, sobre una mesa con sombra de hojas. Tocar la pantalla o activar el lacre con el teclado abre la carta: cae la noche, el lacre suelta chispas de oro, las tapas giran y muestran el forro dorado, salen rayos de luz, florece un ramo alrededor y la carta avanza hasta encajar en la portada (unos 6 segundos). Otro toque adelanta la apertura. Con movimiento reducido, solo se desvanece.
- Portada con «Nos casamos», una foto pequeña opcional y los nombres
- Calendario, cuenta regresiva y enlace para agendar en Google Calendar; en iPhone también aparece «Guardar en el calendario del iPhone» (`boda.ics`)
- Itinerario con una rosa que recorre la línea al bajar y un ícono que se dibuja en cada momento
- Lugar (Fundo Pozo Santo, Pachacámac) con foto del campo y botón a Google Maps
- Guía de vestimenta: color libre, con un recuadro que reserva el blanco y el marfil para la novia y el granate para las damas de honor
- Confirmación de asistencia: una sola invitación para todos; quien confirma agrega una casilla por cada persona que viene con él (nombre, DNI y si asiste). Se guarda en Google Sheets.
- Regalos en una página aparte (`regalos.html`)
- «Nuestros momentos»: carrusel de fotos con la tarjeta «Estos niños se casaron»
- Recomendación de canciones para el baile (también en Google Sheets)
- Botón flotante con la canción de los novios

## Cómo editar
- **Dirección**: https://bodasofiaydiego.com. El archivo `CNAME` la conecta con GitHub Pages: no borrarlo. El dominio está en Spaceship y vence el 31 de diciembre de 2027.
- **Datos generales**: `config.js` (fecha, lugar, URL de la hoja de Google, canción, fotos de portada y del lugar, datos para transferencia). Los textos de fecha y horarios están en `index.html`.
- **Confirmaciones y canciones**: ver `google-apps-script/LEEME.md` (ahí están también los links para 1, 2, 3, 4 y 5 personas). Mientras `hojaUrl` esté vacío, el formulario funciona en modo demostración y no guarda nada.
- **Canción**: copiar el MP3 a `musica/` y escribir `cancion: { src: "musica/archivo.mp3" }` en `config.js`.
- **Fotos de portada y del lugar**: guardarlas como `img/fotos/portada.jpg` e `img/fotos/fundo.jpg`, o cambiar las rutas en `config.js`.
- **Foto en «Y ahora, para siempre»** (opcional): `FOTOS` en `invitacion.js`.
- **Nuestros momentos**: `MOMENTOS` en `momentos.js`. En `ninos` van las fotos de Sofia y Diego de niños; en `fotos`, el resto del carrusel. Mientras un archivo no exista, se muestra «Foto pendiente».
- **Regalos**: textos e ideas en `regalos.html`; datos bancarios en `config.js` (`transferencia`).
- **Itinerario**: horarios en `index.html` (`.route-stops`); la rosa está en `img/rosa-itinerario.webp` y su movimiento en `experiencia.js`.
- **Fecha u hora**: además de `config.js` e `index.html`, cambiar `boda.ics` y volver a capturar `img/compartir.jpg`.

## Cómo está hecho el movimiento
- `apertura.js` y `apertura.css`: el sobre. Son dos capas (fondo y tapas) y entre ellas queda la tarjeta real de la portada, no una copia; por eso encaja exacta.
- `RAMO`, en `apertura.js`: la lista de flores que florecen alrededor del sobre (ángulo, tamaño y distancia).
- `petalos.js`: los pétalos de la apertura y de la confirmación. `oro.js`: el polvo de oro de la apertura.
- `detalles.js` y `detalles.css`: grano de papel, bordes rasgados, apariciones al bajar, calendario, íconos y botones.
- `tools/detalles.py` genera las texturas (`cubierta-hd`, `sombra-hojas`, `grano-papel`, `petalos`, `borde-papel`) a partir de las imágenes del sitio.
- `tools/apertura.py` genera el forro dorado, los rayos, el resplandor y la flor desenfocada (`forro`, `rayos`, `resplandor`, `cerca`).
- `tools/compartir.html` es la plantilla de `img/compartir.jpg`, la vista previa del enlace en WhatsApp (captura a 1200 × 630).
- Las letras están en `fonts/` (licencia OFL), sin depender de Google Fonts.
- Al cambiar un `.css` o `.js`, subir su número `?v=` en `index.html` para que los celulares no usen la versión guardada.

> Fecha, horarios y dirección tomados de la invitación anterior de Canva (11 de junio de 2027). Faltan la cuenta bancaria y la foto del fundo.

## Publicar con GitHub Pages
Settings → Pages → *Deploy from a branch* → rama `main`, carpeta `/ (root)`.
La invitación queda en `https://<usuario>.github.io/<repo>/`.

## Imágenes editoriales
La cubierta en relieve y el monograma de lacre se encuentran en `img/cubierta-hd.webp` (generada desde `img/cubierta-relieve.webp`) e `img/lacre-sd.webp`. Las flores que enmarcan la carta durante la apertura y en la portada se encuentran en `img/cascada-orquideas*.webp` e `img/cala-prensada.webp`. La rama de olivo y la orquídea que aparecen en las secciones interiores están en `img/olivo-de-la-carta.webp` e `img/orquidea-suelta.webp`. Las referencias de vestimenta están en `img/traje-invitado*.webp` e `img/vestido-invitada*.webp`. Sus pestañas y la vista ampliada se controlan desde `vestimenta.js`. Los retratos de los novios se configuran por separado en `FOTOS`. Las referencias de vestimenta se recolorearon a terracota (vestido) y verde salvia (corbata).
