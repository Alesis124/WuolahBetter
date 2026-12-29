# WuolahBetter

Userscript para Tampermonkey de [Alesis124](https://github.com/Alesis124). Añade un acceso a la descarga oficial del documento y permite simplificar la interfaz de Wuolah.

> [!IMPORTANT]
> **Espera a que se cargue la vista previa del PDF.** Si todavía no ves el documento, aún no podrás descargarlo desde WuolahBetter. El botón se activa cuando el script detecta el visor y una única descarga habilitada. Wuolah puede pedirte que inicies sesión o que dispongas de un plan compatible.

## Instalación

1. Instala [Tampermonkey](https://www.tampermonkey.net/) y habilita la extensión.
2. Abre [WuolahBetter.user.js](https://raw.githubusercontent.com/Alesis124/WuolahBetter/main/WuolahBetter.user.js) y pulsa **Instalar**. Si el repositorio es privado o el enlace no se abre, crea un script en Tampermonkey, sustituye la plantilla por el contenido del archivo y guarda con **Ctrl + S**.
3. Desactiva las versiones anteriores de WuolahExtra y Wuolah PDF Downloader para evitar botones duplicados. Recarga Wuolah.

## Uso

Abre un documento y espera a que se vean sus páginas. El panel aparece en la esquina inferior derecha. Puedes plegarlo con **−** y volver a abrirlo con **+**.

| Control | Qué hace |
| --- | --- |
| **Descargar PDF** | Pulsa el control oficial de Wuolah. La web decide si inicia la descarga o muestra un aviso. |
| **Omitir primera página vacía** | Crea una copia con el sufijo `-sin-portada.pdf` si la primera página no tiene contenido ni anotaciones y quedan otras páginas. |
| **Vista sencilla** | Oculta algunos bloques secundarios de comunidad y asignaturas. Se activa y desactiva desde el menú de Tampermonkey. |

La segunda opción solo aparece si Wuolah ofrece un enlace directo de descarga de PDF con el atributo `download` y del mismo origen. Si la página parece blanca pero contiene objetos, el script conserva el original y no genera una copia. Usa **Descargar PDF** para guardarlo sin cambios.

## Si la descarga no comienza

- **El panel sigue esperando.** Vuelve a la primera página y recarga la pestaña. Algunos visores pueden no ser compatibles.
- **Aparecen varias descargas.** Elige el botón del documento en la propia web. El script evita seleccionar uno al azar.
- **Wuolah solicita Pro o Pro Plus.** La vista previa y el permiso para descargar son independientes. Este script no cambia tu suscripción ni obtiene archivos de la red del visor.

## Autoría y licencia

- **Alesis124** desarrolla WuolahBetter. El panel y la detección de la vista previa se basan en su Wuolah PDF Downloader 1.0.0.
- **Pablo Ferreiro** es el autor de [WuolahExtra](https://github.com/pablouser1/WuolahExtra). De la versión 1.4.2 se adaptaron los estilos de la vista sencilla y el procesamiento de PDF.
- [pdf-lib 1.17.1](https://github.com/Hopding/pdf-lib) se carga mediante Tampermonkey para crear la copia opcional.

Proyecto independiente de Wuolah. Consulta la [licencia MIT](LICENSE) y el [historial de cambios](CHANGELOG.md).
