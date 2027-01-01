# WuolahBetter

Userscript de [Alesis124](https://github.com/Alesis124) para Tampermonkey. Usa el PDF que Wuolah carga en la vista previa, lo descifra, lo limpia y lo repara en el propio navegador, y recupera la primera página cuando falta o sale en blanco.

**Funciona en ordenador y en móvil**, con el mismo script y sin instalar otra aplicación aparte de Tampermonkey.

**[Instalar WuolahBetter](https://github.com/Alesis124/WuolahBetter/blob/main/instalacion/README.md)** · [Guía con capturas](instalacion/README.md) · [Antes y después en mi porfolio](https://alesis.es/proyectos/wuolahbetter) · [Versiones](https://github.com/Alesis124/WuolahBetter/releases)

> [!WARNING]
> Proyecto independiente, sin relación con Wuolah. El script se salta la descarga oficial y quita publicidad, que es parte de cómo se financian la plataforma y quienes suben apuntes. Es probable que esto vaya contra las condiciones de uso de Wuolah y que tu cuenta corra riesgo. Úsalo con documentos tuyos o que tengas permiso para descargar, y no redistribuyas apuntes de otras personas.

## Por qué lo creé

Un amigo me dijo que no podía descargarse unos apuntes. Abrí las herramientas de desarrollador, miré la pestaña **Red** y vi el PDF que el visor cargaba para la vista previa.

Ese archivo no se podía usar tal cual: tenía el principio cifrado, a veces errores de estructura y, en algunos apuntes, la primera página en blanco aunque en la web se viera bien. Antes lo arreglaba a mano con qpdf desde PowerShell. WuolahBetter hace todo el proceso desde el navegador.

## Qué hace

- Sustituye el botón **Descargar** de Wuolah y lo bloquea hasta que la vista previa está lista.
- Permite descargar desde las tarjetas de las listas: abre el documento y lo descarga al cargar.
- Limpia el PDF y repara referencias rotas y el índice de páginas.
- Recupera la primera página si falta o está en blanco.
- Sustituye **Compartir**: envía el PDF ya procesado. Si el navegador no permite enviar el archivo, comparte el enlace; si no hay menú de compartir, copia el enlace y descarga el PDF.
- Hace que **Descargar**, en el menú de tres puntos, descargue directamente.
- Marca como **MAQUETA** las tarjetas destacadas de Super Wuolah.
- Oculta anuncios y avisos para pasarse a Pro, y bloquea analíticas.

## En el móvil

| Sistema | Navegador | Guía |
| --- | --- | --- |
| Android | Firefox | [Instalar](instalacion/README.md#firefox-android) |
| Android | Edge | [Instalar](instalacion/README.md#edge-android) |
| iPhone y iPad | Safari, con Tampermonkey de la App Store (de pago) | [Instalar](instalacion/README.md#safari) |

Chrome para Android no admite la extensión. En móvil y tableta el PDF se descarga directamente. Si activas **Usar menu compartir movil al descargar**, se abre el menú del sistema para enviarlo o guardarlo.

## Cómo se procesa el documento

| Etapa | Qué ocurre |
| --- | --- |
| Captura | Intercepta el PDF que carga el visor. Si no lo tiene, lo vuelve a pedir a su dirección. |
| Descifrado | Wuolah cifra con XOR 27 el principio del archivo, y la longitud cambia según el PDF. El script prueba varias y comprueba cuál deja un PDF legible. |
| Limpieza | [GulagCleaner](https://github.com/YM162/gulag-cleaner-cli) quita la publicidad y las marcas en archivos de hasta 60 MiB. Si el resultado conserva menos de un tercio de las páginas, se descarta. |
| Reparación | [pdf-lib](https://github.com/Hopding/pdf-lib) anula referencias inválidas y reconstruye el índice de páginas si hace falta. |
| Primera página | Solo si falta o está en blanco, se sustituye por una imagen PNG de lo que dibuja el visor. |
| Descarga | Guarda el PDF o, si activas la opción, abre el menú de compartir del móvil. |

Si el proceso falla, el script intenta descargar el PDF solo descifrado, con `_desofuscado` en el nombre.

### Sobre la primera página

No hay OCR ni escaneo: es una captura del visor. Por eso esa página no tiene texto seleccionable y puede verse algo menos nítida que el resto. La imagen mide como máximo 2200 px de lado en ordenador y 1400 px en móvil o tableta.

El resto de páginas no se convierte en imagen. El script tampoco comprime el PDF: si pesa menos es por lo que se ha quitado al limpiarlo.

## Maquetas de Super Wuolah

Algunas tarjetas de Super Wuolah enseñan una vista previa que es una plantilla con *Lorem ipsum*, sin apuntes reales. El script pone el sello **MAQUETA** a todas las tarjetas destacadas, sin comprobar su contenido. Con la opción activada, además quita el desenfoque para que se vea el texto de relleno. No desbloquea ningún contenido de pago, porque en esa vista previa no lo hay.

El botón **Ver apuntes reales** lo añade WuolahBetter. No lleva a un original de la maqueta: abre el primer documento de la misma asignatura que encuentre en la página, o la página de la asignatura si no hay ninguno.

## Instalación

1. Instala [Tampermonkey](https://www.tampermonkey.net/). En Chrome y Edge activa además **Permitir secuencias de comandos del usuario**.
2. Abre el [enlace de instalación](https://raw.githubusercontent.com/Alesis124/WuolahBetter/main/WuolahBetter.user.js) y pulsa **Instalar**.
3. Recarga Wuolah, abre un documento y pulsa **Descargar** cuando el botón se active.

Guía paso a paso: [Ordenador](instalacion/README.md#ordenador) · [Android con Firefox](instalacion/README.md#firefox-android) · [Android con Edge](instalacion/README.md#edge-android) · [iPhone y iPad](instalacion/README.md#safari) · [Solución de problemas](instalacion/README.md#ayuda)

## Opciones

Se cambian desde el menú de Tampermonkey; cada opción alterna entre SI y NO al pulsarla. Con una página de Wuolah abierta:

- **Ordenador:** pulsa el icono de Tampermonkey. Si no lo ves, está en la pieza de puzle.
- **Firefox en Android:** tres puntos → **Extensiones** → **Tampermonkey**.
- **Edge en Android:** tres rayas → **Extensiones** → **Tampermonkey**.
- **Safari en iPhone o iPad:** menú de página, junto a la dirección (a veces **aA**) → **Tampermonkey**.

Después, recarga la página para aplicar el cambio.

| Opción del menú | Por defecto | Qué hace |
| --- | :---: | --- |
| Modo Pro en cliente | Sí | Hace que la web se muestre como para una cuenta Pro. No cambia tu suscripción. |
| Bloquear analiticas | Sí | Vacía los eventos que Wuolah envía a `/v2/events`. |
| Quitar anuncios de interfaz | Sí | Vacía la lista de anuncios que pide la web. |
| Ocultar avisos no-PRO y anuncios | Sí | Oculta banners, botones de «Hazte Pro» y huecos de publicidad. |
| Limpiar distracciones CSS | No | Oculta los bloques sociales y secundarios. |
| Ver maqueta de Super sin desenfoque | Sí | Muestra el texto de relleno de las maquetas. |
| Copiar pagina 1 del visor | Sí | Recupera la primera página cuando falta o está en blanco. |
| Usar menu compartir movil al descargar | No | En móvil y tableta, abre el menú de compartir en lugar de descargar. |

## Límites

- Wuolah puede cambiar su web en cualquier momento y romper alguna parte del script.
- Si el visor no llega a dibujar la primera página, puede quedarse en blanco.
- No todos los PDF dañados se pueden reparar.
- El enlace que se comparte o se copia apunta al archivo original del CDN, que sigue cifrado y puede no abrirse.

## Autoría y licencia

- **[Alesis124](https://github.com/Alesis124)** desarrolla y mantiene WuolahBetter, que parte de su proyecto anterior Wuolah PDF Downloader.
- De **[WuolahExtra](https://github.com/pablouser1/WuolahExtra)**, de Pablo Ferreiro, adapté opciones de interfaz y privacidad, incluido el modo Pro local. WuolahExtra permite eliminar la primera página; yo quería conservarla porque en mis apuntes tenía contenido.
- El tratamiento del PDF usa [GulagCleaner](https://github.com/YM162/gulag-cleaner-cli), de YM162 (GPL-3.0), y [pdf-lib](https://github.com/Hopding/pdf-lib).

WuolahBetter se distribuye bajo la [licencia GPL-3.0](LICENSE). Las partes adaptadas de WuolahExtra conservan su aviso MIT en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Consulta el [historial de cambios](CHANGELOG.md).