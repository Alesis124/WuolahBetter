# WuolahBetter

Userscript de [Alesis124](https://github.com/Alesis124) para Tampermonkey. Trabaja con el PDF de la vista previa de Wuolah, intenta reparar el archivo en el navegador y permite recuperar la primera página cuando aparece en blanco.

[Ver el antes y el después en mi porfolio](https://alesis.es/proyectos/wuolahbetter) · [Última versión](https://github.com/Alesis124/WuolahBetter/releases/latest)

> [!IMPORTANT]
> **Espera a que la primera página se vea completa en el visor.** El botón puede aparecer antes de que termine de cargar la vista previa. Sin esa imagen, WuolahBetter no puede reconstruir la primera página.

## Por qué lo creé

En algunos apuntes veía la primera página perfectamente en Wuolah, pero al abrir el PDF de la vista previa esa misma página estaba en blanco. Además, tenía que localizar el archivo a mano y ejecutar qpdf desde PowerShell para corregir errores de estructura.

Quería resolver las dos cosas desde el navegador. Reparar la estructura podía hacer que el archivo se abriera correctamente, pero seguía faltando el contenido de la primera página. Para recuperarlo aproveché la imagen que el visor ya mostraba en pantalla.

## Qué aporta frente a WuolahExtra

[WuolahExtra 1.4.2](https://github.com/pablouser1/WuolahExtra), de Pablo Ferreiro, ya incluía opciones de interfaz, privacidad y tratamiento de PDF. Una de sus opciones permitía eliminar la primera página. En mi caso, esa página contenía apuntes que quería conservar.

En WuolahBetter combiné parte de ese trabajo con mi proyecto **Wuolah PDF Downloader**. Mi aportación fue reunir en un solo flujo la identificación del PDF de la vista previa, la reparación con qpdf en el navegador y la sustitución de la primera página por la imagen del visor.

## Cómo se procesa el documento

| Etapa | Qué ocurre |
| --- | --- |
| Vista previa | El script identifica el PDF asociado al documento abierto y comprueba si el visor ha dibujado la primera página. |
| Reparación | Para archivos de hasta 150 MiB, el script intenta corregir errores estructurales con qpdf compilado a WebAssembly. Si se supera ese tamaño o qpdf falla, continúa con pdf-lib. |
| Primera página | Si la copia está activada y la imagen está disponible, pdf-lib sustituye la página 1 por una imagen PNG del visor. Las demás páginas no se convierten en capturas. |

**La copia está activada de forma predeterminada.** El script no comprueba si la página original está en blanco antes de sustituirla. Si ya tiene texto seleccionable, desactiva la copia para conservarlo. La imagen recuperada no incluye reconocimiento de texto (OCR).

## Instalación y uso

**[Guía de Tampermonkey con capturas](instalacion/README.md)** · [Versión en PDF](Guia-Tampermonkey.pdf)

Elige tu dispositivo y comprueba que la extensión funciona con Example Test. La guía incluye el permiso de Chrome y la instalación por URL para evitar que se corte el código al copiarlo en el móvil.

[Ordenador](instalacion/README.md#ordenador) · [Android con Firefox](instalacion/README.md#firefox-android) · [Android con Edge](instalacion/README.md#edge-android) · [iPhone y iPad](instalacion/README.md#safari) · [Solución de problemas](instalacion/README.md#ayuda)

1. Instala [Tampermonkey](https://www.tampermonkey.net/) y habilita la extensión.
2. Abre el archivo `WuolahBetter.user.js` de la [última versión](https://github.com/Alesis124/WuolahBetter/releases/latest). Revisa los permisos y las opciones de la extensión antes de usarlo.
3. Abre un documento que tengas permiso para descargar. Espera a que se vea la primera página.
4. Si necesitas conservar la página original, desactiva **Copiar pagina 1 del visor** en el menú de Tampermonkey. Pulsa **Descargar** y comprueba la primera página del PDF guardado.

### Opciones y límites

- El menú también incluye ajustes de analíticas, anuncios y elementos secundarios de la interfaz.
- El modo Pro en el cliente modifica cómo se presenta la cuenta en el navegador. No cambia la suscripción ni concede permisos de descarga.
- Si no se encuentra la imagen en el visor, el proceso puede terminar con la primera página todavía en blanco. La reparación tampoco garantiza que se pueda abrir cualquier archivo dañado.

## Autoría y licencia

- **[Alesis124](https://github.com/Alesis124)** desarrolla y mantiene WuolahBetter.
- **[Pablo Ferreiro](https://github.com/pablouser1/WuolahExtra)** es el autor de WuolahExtra. De su proyecto adapté opciones de interfaz y privacidad, incluido el modo Pro local.
- El procesamiento del documento utiliza [qpdf-wasm](https://www.npmjs.com/package/@neslinesli93/qpdf-wasm) y [pdf-lib](https://github.com/Hopding/pdf-lib).

Proyecto independiente de Wuolah. [Licencia MIT](LICENSE) · [Versiones publicadas](https://github.com/Alesis124/WuolahBetter/releases)
