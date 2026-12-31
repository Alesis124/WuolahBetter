# WuolahBetter

Userscript de [Alesis124](https://github.com/Alesis124) para Tampermonkey. Trabaja con el PDF de la vista previa de Wuolah, limpia y repara el archivo en el navegador y recupera la primera página cuando falta o aparece en blanco.

[Ver el antes y el después en mi porfolio](https://alesis.es/proyectos/wuolahbetter) · [Última versión](https://github.com/Alesis124/WuolahBetter/releases/latest)

> [!IMPORTANT]
> **El botón Descargar se activa cuando la vista previa está lista.** Si la primera página del documento falta o está en blanco, WuolahBetter la reconstruye con la imagen del visor.

## Por qué lo creé

En algunos apuntes veía la primera página perfectamente en Wuolah, pero al abrir el PDF de la vista previa esa misma página estaba en blanco. Además, tenía que localizar el archivo a mano y ejecutar qpdf desde PowerShell para corregir errores de estructura.

Quería resolver las dos cosas desde el navegador. Reparar la estructura podía hacer que el archivo se abriera correctamente, pero seguía faltando el contenido de la primera página. Para recuperarlo aproveché la imagen que el visor ya mostraba en pantalla.

## Qué aporta frente a WuolahExtra

[WuolahExtra 1.4.2](https://github.com/pablouser1/WuolahExtra), de Pablo Ferreiro, ya incluía opciones de interfaz, privacidad y tratamiento de PDF. Una de sus opciones permitía eliminar la primera página. En mi caso, esa página contenía apuntes que quería conservar.

En WuolahBetter combiné parte de ese trabajo con mi proyecto **Wuolah PDF Downloader**. Mi aportación fue reunir en un solo flujo la identificación del PDF de la vista previa, la reparación en el navegador y la recuperación de la primera página con la imagen del visor.

## Cómo se procesa el documento

| Etapa | Qué ocurre |
| --- | --- |
| Vista previa | El script identifica el PDF del documento abierto y espera a que el visor dibuje la primera página. |
| Descifrado | Prueba distintos tamaños de XOR y se queda con el que permite leer el PDF. |
| Limpieza | Para archivos de hasta 60 MiB usa GulagCleaner. Si el resultado pierde demasiadas páginas, se descarta y se conserva el PDF sin limpiar. |
| Primera página | Solo si falta o está en blanco, pdf-lib la sustituye por una imagen PNG del visor. Esa imagen puede verse menos nítida y no tiene texto seleccionable. |

## Maquetas de Super Wuolah

Algunas tarjetas de Super Wuolah muestran una vista previa con texto de relleno (*Lorem ipsum*), no con apuntes reales. WuolahBetter las marca con un sello **MAQUETA** en la lista, añade un aviso y ofrece el botón **Ver apuntes reales**, que lleva a apuntes de la misma asignatura o a su página.

El script quita el desenfoque de la maqueta, pero eso solo deja leer el texto de relleno. No desbloquea ningún contenido de Super Wuolah.

## Instalación y uso

**[Guía de Tampermonkey con capturas](instalacion/README.md)** · [Versión en PDF](Guia-Tampermonkey.pdf)

Elige tu dispositivo y comprueba que la extensión funciona con Example Test. La guía incluye el permiso de Chrome y la instalación por URL para evitar que se corte el código al copiarlo en el móvil.

[Ordenador](instalacion/README.md#ordenador) · [Android con Firefox](instalacion/README.md#firefox-android) · [Android con Edge](instalacion/README.md#edge-android) · [iPhone y iPad](instalacion/README.md#safari) · [Solución de problemas](instalacion/README.md#ayuda)

1. Instala [Tampermonkey](https://www.tampermonkey.net/) y habilita la extensión.
2. Abre el archivo `WuolahBetter.user.js` de la [última versión](https://github.com/Alesis124/WuolahBetter/releases/latest). Revisa los permisos y las opciones de la extensión antes de usarlo.
3. Abre un documento que tengas permiso para descargar y pulsa **Descargar** cuando el botón se active.
4. También puedes pulsar **Descargar** en las tarjetas de la lista: el script abre el documento y lo descarga al cargar la vista previa.

### Opciones y límites

- El menú de Tampermonkey incluye ajustes de analíticas, anuncios, interfaz, copia de la primera página, maqueta sin desenfoque y menú de compartir en el móvil.
- Wuolah puede cambiar su web en cualquier momento y dejar de funcionar alguna parte del script.
- El modo Pro en el cliente modifica cómo se presenta la cuenta en el navegador. No cambia la suscripción ni concede permisos de descarga.
- Si no se encuentra la imagen en el visor, el proceso puede terminar con la primera página todavía en blanco. La reparación tampoco garantiza que se pueda abrir cualquier archivo dañado.

## Autoría y licencia

- **[Alesis124](https://github.com/Alesis124)** desarrolla y mantiene WuolahBetter.
- **[Pablo Ferreiro](https://github.com/pablouser1/WuolahExtra)** es el autor de WuolahExtra. De su proyecto adapté opciones de interfaz y privacidad, incluido el modo Pro local.
- El procesamiento del documento utiliza [GulagCleaner](https://github.com/YM162/gulag-cleaner-cli), de YM162 (GPL-3.0), y [pdf-lib](https://github.com/Hopding/pdf-lib).

Proyecto independiente de Wuolah. [Licencia MIT](LICENSE) · [Versiones publicadas](https://github.com/Alesis124/WuolahBetter/releases)