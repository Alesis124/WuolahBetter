# WuolahBetter

Userscript independiente para [Tampermonkey](https://www.tampermonkey.net/), desarrollado por [Alesis124](https://github.com/Alesis124) como reto personal de programación web y procesamiento de documentos PDF.

El proyecto reúne funciones experimentales de tratamiento de PDF en el navegador, recuperación de páginas, personalización de la interfaz y gestión de la privacidad. Utiliza el mismo script en ordenadores y dispositivos móviles compatibles, sin necesidad de instalar una aplicación adicional aparte de un gestor de userscripts.

[Guía de instalación y capturas](instalacion/README.md) · [Proyecto en mi portafolio](https://alesis.es/proyectos/wuolahbetter) · [Versiones](https://github.com/Alesis124/WuolahBetter/releases) · [Historial de cambios](CHANGELOG.md)

> [!IMPORTANT]
> **Proyecto personal, gratuito, experimental y no oficial.**
>
> WuolahBetter no está afiliado a Wuolah ni cuenta con su respaldo oficial. Algunas funciones modifican el comportamiento del servicio, procesan recursos de su visor o eliminan publicidad. Su utilización puede ser incompatible con las [condiciones de uso de Wuolah](https://wuolah.com/terms).
>
> No se recomienda utilizar funciones que permitan acceder a prestaciones reservadas a una suscripción, especialmente el **Modo Pro en cliente**, ni emplear el proyecto para eludir restricciones de acceso, descarga o protección sin la autorización correspondiente.
>
> Utiliza el software únicamente cuando dispongas de los derechos y permisos necesarios. Consulta el [aviso legal](#aviso-legal-y-uso-responsable) antes de utilizarlo.

## Índice

- [Motivación y objetivos](#motivación-y-objetivos)
- [Funcionalidades](#funcionalidades)
- [Cómo funciona](#cómo-funciona)
- [Sobre la recuperación de la primera página](#sobre-la-recuperación-de-la-primera-página)
- [Maquetas de Super Wuolah](#maquetas-de-super-wuolah)
- [Instalación](#instalación)
- [Compatibilidad móvil](#compatibilidad-móvil)
- [Opciones y configuración](#opciones-y-configuración)
- [Limitaciones](#limitaciones)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Autoría y dependencias](#autoría-y-dependencias)
- [Aviso legal y uso responsable](#aviso-legal-y-uso-responsable)
- [Licencia](#licencia)

## Motivación y objetivos

WuolahBetter nació a raíz de una conversación con un amigo que tenía problemas para descargar unos apuntes. Al analizar el funcionamiento del visor con las herramientas de desarrollo del navegador, observé que los recursos de la vista previa podían presentar particularidades de formato, problemas estructurales y, en ocasiones, una primera página en blanco.

Inicialmente experimenté con **qpdf** desde PowerShell para recuperar documentos de forma manual. Posteriormente decidí convertir ese trabajo en un reto de programación: trasladar el procesamiento al navegador, integrarlo con una interfaz web y conseguir que funcionase tanto en ordenadores como en dispositivos móviles.

Mi objetivo es aprender, resolver problemas técnicos y demostrar mis conocimientos como desarrollador. El proyecto forma parte de mi portafolio personal y no está monetizado: no cobro por su utilización ni obtengo beneficios económicos de él.

Áreas técnicas trabajadas:

- JavaScript y desarrollo de userscripts.
- Manipulación del DOM e integración con interfaces web dinámicas.
- Tratamiento de archivos binarios y procesamiento de PDF.
- Detección y recuperación de errores en documentos.
- Interoperabilidad entre navegadores y dispositivos.
- Gestión de eventos, operaciones asíncronas y configuración de funcionalidades.
- Integración de dependencias y respeto de las licencias de software libre.

## Funcionalidades

| Función | Descripción |
| --- | --- |
| Gestión de documentos | Integra el tratamiento experimental de PDF con el visualizador y los controles de la página. |
| Botones de descarga | Sustituye determinados controles de descarga, manteniéndolos deshabilitados hasta que la vista previa está preparada. |
| Tarjetas y menús | Integra el flujo de tratamiento con las tarjetas de documentos y el menú de tres puntos. |
| Reparación de PDF | Intenta corregir referencias inválidas y reconstruir la estructura de páginas cuando sea necesario. |
| Recuperación de la primera página | Recupera visualmente la primera página si falta o queda en blanco y el visor la ha renderizado. |
| Limpieza de documentos | Incluye un tratamiento experimental de elementos publicitarios y marcas mediante GulagCleaner. Su uso requiere respetar los derechos y condiciones aplicables. |
| Compartir | Permite compartir el archivo procesado mediante las capacidades del navegador; cuando no están disponibles, utiliza alternativas basadas en enlaces o guardado local. |
| Personalización | Incluye opciones para ocultar elementos de la interfaz, publicidad y avisos, así como ajustes experimentales de privacidad. |
| Maquetas | Identifica mediante un distintivo las tarjetas destacadas de Super Wuolah, con las limitaciones descritas más adelante. |
| Compatibilidad móvil | Permite gestionar los archivos desde navegadores compatibles de Android, iPhone y iPad. |

Las funciones de personalización y tratamiento son configurables desde el menú de Tampermonkey en los casos indicados en la sección de opciones. No todas las funciones están disponibles como interruptores independientes.

## Cómo funciona

### Arquitectura orientada al cliente

El tratamiento de los PDF se realiza dentro del navegador, utilizando los recursos y la memoria del dispositivo del usuario. WuolahBetter no incorpora un servidor propio para alojar o distribuir apuntes ni un catálogo propio de documentos.

El visor de Wuolah recibe recursos de la plataforma cuando el usuario accede a una vista previa. El userscript puede reutilizar esos datos para su procesamiento local y, si no dispone del recurso necesario, intentar obtenerlo de nuevo desde su dirección de origen. Por ello, **no se garantiza que todas las operaciones se realicen sin peticiones adicionales a la red**.

El guardado de un archivo procesado en el dispositivo y la petición HTTP que carga el recurso son operaciones técnicamente distintas. Esta distinción no implica permiso para realizar copias permanentes de documentos, eludir límites de descarga, acceder a contenido restringido o modificar medidas de protección.

### Flujo del tratamiento de PDF

| Etapa | Descripción |
| --- | --- |
| Captura | Detecta los datos PDF utilizados por el visor e intenta obtenerlos si no están disponibles localmente. |
| Preparación | Intenta interpretar el formato y la ofuscación parcial de los archivos recibidos. |
| Limpieza | Utiliza GulagCleaner para procesar elementos publicitarios y marcas en archivos de hasta 60 MiB. Si el resultado conserva menos de un tercio de las páginas, se descarta ese resultado de limpieza. |
| Reparación | Utiliza pdf-lib para corregir referencias problemáticas y reconstruir la estructura de páginas cuando es necesario. |
| Recuperación visual | Si falta la primera página o queda en blanco, intenta recuperarla a partir de lo que ya ha dibujado el visor. |
| Resultado | Prepara el archivo para su guardado o, si se configura en un dispositivo compatible, para el menú de compartir del sistema. |

Cuando el tratamiento completo no tiene éxito, el comportamiento actual del script contempla una salida alternativa con el archivo desofuscado y el sufijo `_desofuscado`. Esto no garantiza que el documento sea válido o pueda abrirse.

> [!NOTE]
> La presencia de un recurso en el navegador, incluso cuando es visible en una vista previa, no equivale por sí sola a autorización para guardarlo, transformarlo o redistribuirlo. La descripción de estas etapas documenta el comportamiento existente del software, no constituye una recomendación de uso sin permiso.

### Guardar y compartir

El resultado depende de las funciones disponibles en cada navegador:

- Si admite compartir archivos, se puede utilizar el menú de compartir con el PDF procesado.
- Si solo admite compartir enlaces, el script utiliza esa alternativa.
- Cuando no existe menú de compartir compatible, el comportamiento previsto es copiar el enlace y guardar el archivo.

El enlace de origen y el PDF procesado son elementos diferentes. El enlace puede apuntar al archivo original del CDN, que conserva su formato y su ofuscación y no necesariamente podrá abrirse directamente.

## Sobre la recuperación de la primera página

Una de las motivaciones técnicas del proyecto fue evitar la pérdida de contenido cuando la primera página de un documento aparecía en blanco o faltaba.

El script intenta recuperar esa página mediante una imagen PNG de lo que el visor ha dibujado. No utiliza OCR ni escanea el documento completo.

- La página recuperada puede no contener texto seleccionable.
- Su nitidez puede variar respecto al documento original.
- El tamaño máximo de la imagen es de 2200 píxeles por su lado mayor en ordenador y de 1400 píxeles en móvil o tableta.
- Las demás páginas no se convierten en imágenes por este proceso.
- El script no realiza una compresión general del PDF; una reducción de tamaño puede deberse a los elementos retirados durante el tratamiento.

La recuperación es experimental y depende de que el visor haya dibujado correctamente el contenido.

## Maquetas de Super Wuolah

Algunas tarjetas destacadas muestran vistas previas con texto de relleno, como *Lorem ipsum*, en lugar de los apuntes reales.

WuolahBetter añade la etiqueta **MAQUETA** a las tarjetas destacadas. La etiqueta se aplica por su condición de tarjeta destacada, no porque el script haya verificado individualmente que su contenido sea una plantilla.

La opción de visualización sin desenfoque está relacionada con esas maquetas. No debe interpretarse como una autorización para acceder a contenido de pago. Si una tarjeta no es una maqueta de relleno, no se recomienda utilizar esta función para revelar contenido restringido.

El botón **Ver apuntes reales** es un elemento añadido por WuolahBetter que dirige a otro documento de la misma asignatura disponible en la página, o a la página de la asignatura si no encuentra ninguno. No recupera necesariamente el documento real que correspondería a la tarjeta destacada.

## Instalación

> [!WARNING]
> Antes de instalar cualquier userscript, revisa su código, los permisos que solicita, sus dependencias y las condiciones aplicables al servicio. Las funcionalidades que interfieren con restricciones de acceso o prestaciones de pago no se recomiendan sin autorización.

Consulta la [guía de instalación original](instalacion/README.md), que contiene las instrucciones y capturas para cada plataforma.

El proyecto requiere Tampermonkey y un navegador compatible. El archivo principal del userscript es [WuolahBetter.user.js](WuolahBetter.user.js).

- [Guía para ordenador](instalacion/README.md#ordenador)
- [Guía para Firefox en Android](instalacion/README.md#firefox-android)
- [Guía para Edge en Android](instalacion/README.md#edge-android)
- [Guía para Safari en iPhone y iPad](instalacion/README.md#safari)
- [Solución de problemas](instalacion/README.md#ayuda)
- [Guía complementaria en PDF](Guia-Tampermonkey.pdf)

No se necesita instalar una aplicación de escritorio propia de WuolahBetter.

## Compatibilidad móvil

Compatibilidad documentada en el proyecto:

| Sistema | Navegador | Guía |
| --- | --- | --- |
| Android | Firefox con Tampermonkey | [Ver guía](instalacion/README.md#firefox-android) |
| Android | Edge con Tampermonkey | [Ver guía](instalacion/README.md#edge-android) |
| iOS / iPadOS | Safari con Tampermonkey de App Store (puede ser de pago) | [Ver guía](instalacion/README.md#safari) |

Chrome para Android no es compatible con el flujo de instalación documentado. La compatibilidad puede variar con las versiones de los navegadores y del gestor de userscripts.

En móviles y tabletas, la opción **Usar menu compartir movil al descargar** permite emplear el menú de compartir del sistema cuando el navegador lo admite. En caso contrario, se utiliza el comportamiento de guardado local previsto por el script.

## Opciones y configuración

Las opciones disponibles se gestionan desde el menú de Tampermonkey cuando el userscript está activo. Consulta la guía de instalación si necesitas localizar dicho menú. Tras cambiar una opción, puede ser necesario recargar la página.

La siguiente tabla documenta los nombres de las opciones y sus valores iniciales en la versión publicada consultada. **Los valores por defecto reflejan el código existente y no constituyen una recomendación de uso.** Esta revisión del README no cambia la configuración del software.

| Opción del menú | Por defecto | Descripción |
| --- | :---: | --- |
| Modo Pro en cliente | Sí | Función experimental de terceros adaptada al proyecto. Modifica el comportamiento y la presentación del cliente relacionados con Pro; no modifica la contratación ni concede una suscripción oficial. No se recomienda usarla sin autorización. |
| Bloquear analiticas | Sí | Modifica la emisión de determinados eventos de analítica de la página. |
| Quitar anuncios de interfaz | Sí | Modifica la presentación y gestión de elementos publicitarios de la interfaz. |
| Ocultar avisos no-PRO y anuncios | Sí | Oculta banners, avisos de suscripción y espacios publicitarios. |
| Limpiar distracciones CSS | No | Oculta determinados bloques sociales o secundarios mediante CSS. |
| Ver maqueta de Super sin desenfoque | Sí | Modifica la presentación del texto de relleno en tarjetas destacadas; no se recomienda para contenido restringido. |
| Copiar pagina 1 del visor | Sí | Intenta recuperar la primera página si falta o está en blanco. |
| Usar menu compartir movil al descargar | No | Utiliza el menú de compartir compatible en móviles y tabletas. |

### Aclaración sobre el Modo Pro en cliente

Esta funcionalidad procede de WuolahExtra y se ha integrado respetando la atribución y los avisos de licencia de su autor. WuolahBetter no vende suscripciones ni concede una suscripción oficial a Wuolah.

Puesto que esta opción altera el comportamiento del cliente y podría afectar a restricciones o prestaciones reservadas a usuarios de pago, **no se recomienda utilizarla para acceder a prestaciones o contenido para los que no exista autorización**.

Que una función sea opcional, proceda de código abierto o pueda ejecutarse localmente no supone que su uso esté autorizado por la plataforma.

## Limitaciones

- Es un proyecto experimental que depende de la estructura y el comportamiento actuales de un servicio externo.
- Los cambios de Wuolah, Tampermonkey o los navegadores pueden afectar a su funcionamiento.
- No todos los PDF dañados se pueden reparar.
- Si el visor no renderiza la primera página, la recuperación puede fallar.
- El resultado puede diferir en calidad, estructura o contenido del documento de origen.
- La funcionalidad de compartir depende de las capacidades del navegador y del sistema operativo.
- El enlace de origen puede mantener la ofuscación del documento y no abrirse directamente.
- No se ofrece garantía de compatibilidad permanente, de disponibilidad ni de mantenimiento futuro.
- Las condiciones del servicio, sus límites de descarga y las autorizaciones de acceso siguen siendo aplicables; el proyecto no acredita su cumplimiento automáticamente.

## Estructura del repositorio

```text
WuolahBetter/
├── instalacion/               # Guías de instalación por plataforma
├── CHANGELOG.md               # Historial de cambios
├── Guia-Tampermonkey.pdf       # Guía complementaria
├── LICENSE                    # Licencia del proyecto
├── README.md                  # Documentación general y aviso legal
├── THIRD_PARTY_NOTICES.md     # Avisos de licencias de terceros
└── WuolahBetter.user.js       # Userscript principal
```

## Autoría y dependencias

| Proyecto | Autoría / contribución |
| --- | --- |
| [WuolahBetter](https://github.com/Alesis124/WuolahBetter) | Alesis124. Desarrollo y mantenimiento del proyecto, a partir de su proyecto anterior Wuolah PDF Downloader. |
| [WuolahExtra](https://github.com/pablouser1/WuolahExtra) | Pablo Ferreiro. Origen de opciones adaptadas de interfaz y privacidad, incluido el Modo Pro en cliente. Las partes adaptadas mantienen su aviso MIT. |
| [GulagCleaner](https://github.com/YM162/gulag-cleaner-cli) | YM162. Componente empleado en el tratamiento de PDF, bajo GPL-3.0. |
| [pdf-lib](https://github.com/Hopding/pdf-lib) | Biblioteca utilizada para manipular y reparar la estructura de documentos PDF. |
| [Tampermonkey](https://www.tampermonkey.net/) | Gestor de userscripts compatible con el proyecto; software independiente de WuolahBetter. |

El trabajo propio integra el tratamiento local de documentos, la reparación de errores, la recuperación visual de páginas y la adaptación del flujo a distintos dispositivos. Las contribuciones de terceros no se presentan como desarrollo original de Alesis124.

Consulta [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) para los avisos de terceros y [CHANGELOG.md](CHANGELOG.md) para conocer la evolución del proyecto.

## Aviso legal y uso responsable

### Naturaleza del proyecto

WuolahBetter es un proyecto personal, independiente y experimental, creado como reto técnico de aprendizaje y demostración de conocimientos en programación, tecnologías web y procesamiento de documentos.

El proyecto es gratuito y no está monetizado por su autor. Su publicación tiene como finalidad documentar el trabajo realizado y mostrar las competencias adquiridas en un portafolio profesional.

### Independencia y ausencia de afiliación

WuolahBetter no es un producto oficial de Wuolah y no está afiliado, patrocinado ni respaldado por dicha plataforma. Las referencias a servicios y marcas de terceros tienen carácter identificativo.

Las marcas, logotipos, documentos y demás contenidos de terceros pertenecen a sus respectivos titulares.

### Uso autorizado

El usuario es responsable de comprobar que su instalación y utilización cumplen la legislación aplicable, los derechos de propiedad intelectual y las condiciones de los servicios con los que interactúa.

El procesamiento en el navegador no concede derechos adicionales sobre los documentos ni autoriza a eludir restricciones de acceso, sistemas de descarga, prestaciones de suscripción o medidas tecnológicas. Debe emplearse el software únicamente con los documentos y funcionalidades para los que se disponga de los derechos o permisos necesarios.

No se recomienda utilizar opciones que puedan interferir con prestaciones reservadas a una suscripción, especialmente el Modo Pro en cliente. Tampoco se recomienda utilizar el proyecto para evitar publicidad vinculada a las condiciones de acceso, superar límites de descarga o redistribuir materiales sin autorización.

Consulta las [condiciones de uso de Wuolah](https://wuolah.com/terms) antes de interactuar con su servicio. La instalación o disponibilidad del código no implica autorización concedida por Wuolah ni por los titulares de los documentos.

### Ausencia de garantías y limitación de responsabilidad

El software se proporciona **tal cual (AS IS)**, sin garantías expresas o implícitas en la medida permitida por la legislación aplicable.

No se garantiza la seguridad, exactitud, disponibilidad, compatibilidad, idoneidad para un fin concreto, conservación íntegra de los documentos ni el mantenimiento futuro.

En el alcance permitido por la ley y conforme a los apartados pertinentes de la licencia GPL-3.0, el autor y los colaboradores no asumen responsabilidad por las consecuencias derivadas del uso del software, incluidos errores, pérdida de datos, daños, incompatibilidades, restricciones de cuentas o perjuicios ocasionados por modificaciones o usos de terceros.

Nada de lo anterior excluye responsabilidades que legalmente no puedan excluirse o limitarse. Este aviso no sustituye la licencia aplicable, no supone una autorización para infringir derechos de terceros y no prevalece sobre la legislación vigente.

### Propiedad intelectual

La licencia del repositorio se refiere al software y al material que sus titulares tienen derecho a licenciar. No concede derechos sobre los apuntes, plataformas, marcas, servicios o materiales externos que puedan utilizarse junto con el código.

El usuario debe respetar los derechos de los autores originales y no redistribuir o transformar documentos cuando carezca de la autorización necesaria.

## Licencia

WuolahBetter se distribuye bajo la **GNU General Public License v3.0 (GPL-3.0)**. Las condiciones completas se encuentran en [LICENSE](LICENSE).

Los componentes de terceros conservan las licencias y avisos de autoría que les corresponden. Véase [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Este README no modifica la licencia ni añade restricciones a los derechos que esta concede sobre el código del proyecto. Las recomendaciones de uso responsable se refieren a los servicios, las obras y los derechos de terceros con los que puede interactuar el software.

---

Desarrollado por [Alesis124](https://github.com/Alesis124) · [Portafolio personal](https://alesis.es/)
