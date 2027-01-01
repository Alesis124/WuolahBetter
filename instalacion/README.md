# Cómo instalar WuolahBetter

[Volver a WuolahBetter](../README.md) · [Ver la guía en PDF](../Guia-Tampermonkey.pdf) · [Descargar el PDF](https://raw.githubusercontent.com/Alesis124/WuolahBetter/main/Guia-Tampermonkey.pdf)

La instalación tiene tres partes: instalar Tampermonkey, comprobar que funciona con **Example Test** (un script de prueba de Redcodi que solo se ejecuta en [example.com](https://example.com/)) e instalar WuolahBetter. Si ya usas Tampermonkey con otros scripts, ve directamente a [instalar WuolahBetter](#wuolahbetter).

> [!TIP]
> En el móvil, abre el enlace del script en el mismo navegador en el que has instalado Tampermonkey. Si se abre en otra aplicación, mantén pulsado el enlace, cópialo y pégalo en la barra de direcciones del navegador correcto.

## Índice

| Dispositivo | Navegador | Pasos |
| --- | --- | --- |
| Ordenador | Chrome, Edge o Firefox | [Instalar la extensión](#ordenador) · [Revisar el permiso](#permiso) |
| Android | Firefox | [Instalar en Firefox](#firefox-android) |
| Android | Edge | [Instalar en Edge](#edge-android) |
| iPhone o iPad | Safari | [Instalar en Safari](#safari) |

**Después de instalar la extensión** · [Abrir el enlace de prueba](#prueba) · [Usar el panel de control](#panel) · [Comprobar el resultado](#resultado) · [Instalar WuolahBetter](#wuolahbetter) · [Resolver problemas](#ayuda)

<a name="ordenador"></a>
## En el ordenador

1. Abre la tienda de tu navegador desde la última columna de la tabla.
2. En la ficha de **Tampermonkey**, pulsa **Añadir a Chrome**, **Obtener** o **Añadir a Firefox**. Revisa los permisos y confirma la instalación.

| Descargar el navegador | Instalar Tampermonkey |
| --- | --- |
| [Google Chrome](https://www.google.com/chrome/) | [Chrome Web Store](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo) |
| [Microsoft Edge](https://www.microsoft.com/edge/download) | [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/tampermonkey/iikmkjmpaadaobahmlepeloendndfphd) |
| [Mozilla Firefox](https://www.mozilla.org/es-ES/firefox/new/) | [Complementos de Firefox](https://addons.mozilla.org/es-ES/firefox/addon/tampermonkey/) |

<img src="imagenes/chrome-tienda.png" alt="Paso 2. El botón Añadir a Chrome está a la derecha del nombre de la extensión." width="710">

3. Si no ves el icono de Tampermonkey, pulsa la **pieza de puzle** de la barra de herramientas. En Chrome, pulsa la chincheta junto a Tampermonkey para dejarlo a la vista. En otros navegadores, busca la opción de fijarlo o mostrarlo en la barra.

<img src="imagenes/chrome-barra.png" alt="Paso 3. La pieza de puzle abre el menú de extensiones." width="610">

Si usas **Firefox**, puedes ir directamente a la [prueba por URL](#prueba).

<a name="permiso"></a>
### El permiso de Chrome y Edge

> [!IMPORTANT]
> En Chrome, comprueba el permiso **Permitir secuencias de comandos del usuario**. Aunque la extensión aparezca activada, puede faltar este segundo permiso.

1. Haz **clic con el botón derecho** sobre el icono de Tampermonkey en la barra de herramientas.
2. Pulsa **Gestionar extensión**. También puede aparecer como **Administrar extensión** o **Manage extension**. El icono de la captura es rojo porque corresponde a la versión beta.

<img src="imagenes/chrome-gestionar.png" alt="Pasos 1 y 2. Clic derecho sobre Tampermonkey y después en Manage extension." width="302">

3. Busca **Permitir secuencias de comandos del usuario** y activa el interruptor. En inglés se llama **Allow User Scripts**. En la captura está activado.

<img src="imagenes/chrome-permiso.png" alt="Paso 3. Interruptor Allow User Scripts activado a la derecha." width="710">

Si no encuentras el ajuste, abre la página de extensiones de tu navegador y entra en **Detalles**. Si tu versión de Edge requiere el modo de desarrollador, consulta la [guía de permisos de Tampermonkey](https://www.tampermonkey.net/faq.php?locale=es&q=Q209).

[Continuar con la prueba por URL](#prueba) · [Volver al índice](#índice)

<a name="firefox-android"></a>
## Firefox en Android

[Descargar Firefox en Google Play](https://play.google.com/store/apps/details?id=org.mozilla.firefox) · [Abrir la ficha de Tampermonkey](https://addons.mozilla.org/es-ES/firefox/addon/tampermonkey/)

En Android necesitas un navegador que admita Tampermonkey. La versión de Chrome para Android no permite instalar esta extensión desde la tienda de Chrome para ordenador.

1. Abre Firefox, pulsa los **tres puntos** y entra en **Extensiones**. En versiones anteriores se llama **Complementos** o **Add-ons**.
2. Busca Tampermonkey y pulsa el signo **+** de su fila. Si no aparece en la lista, abre la ficha de arriba desde Firefox y pulsa **Añadir a Firefox**.

<img src="imagenes/firefox-android.png" alt="Pasos 1 y 2. Menú de complementos de Firefox y signo más junto a Tampermonkey." width="710">

3. Revisa los permisos, pulsa **Añadir** y comprueba que Tampermonkey aparece entre las extensiones instaladas. En Firefox no hace falta activar el permiso de Chrome.

[Continuar con la prueba por URL](#prueba) · [Volver al índice](#índice)

<a name="edge-android"></a>
## Edge en Android

[Descargar Edge en Google Play](https://play.google.com/store/apps/details?id=com.microsoft.emmx) · [Ver la ficha de Tampermonkey](https://microsoftedge.microsoft.com/addons/detail/tampermonkey/iikmkjmpaadaobahmlepeloendndfphd)

1. Abre Edge y pulsa el menú de **tres rayas** de la esquina inferior derecha.
2. Entra en **Extensiones**, busca Tampermonkey y pulsa **Obtener** o el signo **+**. Confirma la instalación. Si no aparece en el catálogo, puedes usar [Firefox en Android](#firefox-android).

<img src="imagenes/edge-menu.png" alt="Menú de Edge, Extensiones y Administrar extensiones, de izquierda a derecha." width="785">

**Solo si Edge te pide el modo de desarrollador**, revisa la [explicación oficial](https://www.tampermonkey.net/faq.php?locale=es&q=Q209) antes de cambiar el ajuste.

3. Vuelve a **Extensiones** y pulsa **Administrar extensiones**.
4. Pulsa el engranaje de la parte superior derecha.
5. Activa **Modo de desarrollador** si decides utilizarlo. Las capturas muestran la versión beta en inglés.

<img src="imagenes/edge-permiso.png" alt="Pasos 4 y 5. Engranaje y opción Developer Mode en Edge para Android." width="710">

[Continuar con la prueba por URL](#prueba) · [Volver al índice](#índice)

<a name="safari"></a>
## Safari en iPhone y iPad

[Descargar Tampermonkey en la App Store](https://apps.apple.com/es/app/tampermonkey/id6738342400) · [Volver a descargar Safari](https://apps.apple.com/es/app/safari/id1146562112)

1. Busca **Tampermonkey**, de Jan Biniok. La aplicación es de pago. Revisa el precio y la versión de iOS o iPadOS necesaria antes de confirmar la compra.
2. Ve a **Ajustes → Apps → Safari → Extensiones → Tampermonkey** y activa **Permitir extensión**. Si no ves **Apps**, busca Safari directamente en Ajustes.
3. Abre Safari en una pestaña normal. Pulsa el botón del menú de página, junto a la dirección de la web. En algunas versiones pone **aA**.
4. Pulsa **Gestionar extensiones** y comprueba que Tampermonkey esté activado para tu perfil. Si Safari solicita acceso, concédelo solo para las páginas necesarias.

<img src="imagenes/safari-iphone.png" alt="Pasos 3 y 4. Menú de página junto a la dirección de Safari y opción Gestionar extensiones." width="250">

[Continuar con la prueba por URL](#prueba) · [Volver al índice](#índice)

<a name="prueba"></a>
## Instalar un script de prueba por URL

El enlace y el código QR abren **Example Test**. No hace falta copiar todo el código ni seleccionar un archivo de tu dispositivo.

**[Abrir Example Test](https://update.greasyfork.org/scripts/527504/Example%20Test.user.js)** · [Revisar la ficha y el código en Greasy Fork](https://greasyfork.org/scripts/527504-example-test)

<img src="imagenes/ejemplo-qr.png" alt="Código QR del enlace de instalación de Example Test." width="180">

1. Pulsa **Abrir Example Test**. Si estás leyendo la guía en el ordenador, puedes escanear el QR con el móvil.
2. Si prefieres pegar la URL, copia la dirección del enlace y pégala en la barra de direcciones del navegador. Pulsa **Intro** o **Ir**.
3. En el aviso de Tampermonkey, comprueba el nombre **Example Test**, el autor **Redcodi** y la dirección **https://example.com/**. Pulsa **Instalar** si los datos coinciden y confías en el código.

Si ya lo has instalado, [comprueba el resultado](#resultado). Si se descarga un archivo o aparece el código en pantalla, prueba con el panel de control.

<a name="panel"></a>
## Pegar la URL en el panel de control

1. Haz clic con el botón izquierdo en el icono de Tampermonkey. En el móvil, abre el menú de extensiones y pulsa Tampermonkey.
2. Entra en **Panel de control** o **Dashboard** y abre la pestaña **Utilidades**.

<img src="imagenes/panel.png" alt="Pasos 1 y 2. Icono de Tampermonkey y opción Dashboard del menú." width="340">

3. Busca **Instalar desde URL** y pega la dirección del [enlace de prueba](#prueba) o la de [WuolahBetter](#wuolahbetter).
4. Pulsa **Instalar**. Revisa los datos del script antes de confirmar.

<img src="imagenes/instalar-url.png" alt="Pasos 3 y 4. Campo Install from URL y botón Install." width="710">

Si tu versión no muestra esta opción, abre la [ficha de Example Test](https://greasyfork.org/scripts/527504-example-test) en el navegador que tenga Tampermonkey y pulsa el botón de instalación.

<a name="resultado"></a>
## Comprobar el resultado

Abre **[example.com](https://example.com/)** en el mismo navegador y perfil. Si ya tenías la página abierta, vuelve a cargarla.

<img src="imagenes/resultado.png" alt="A la izquierda, la página original. A la derecha, el resultado con la palabra test arriba a la izquierda." width="710">

Si ves la palabra **test** arriba a la izquierda sobre un fondo blanco, el ejemplo funciona. Para recuperar la página original, entra en **Panel de control**, desactiva o elimina **Example Test** y vuelve a cargar la página.

<a name="wuolahbetter"></a>
## Instalar WuolahBetter

> [!WARNING]
> WuolahBetter no es de Wuolah, se salta su descarga oficial y puede ir contra sus condiciones de uso. Lee el [aviso del README](../README.md) antes de instalarlo.

**[Instalar WuolahBetter](https://raw.githubusercontent.com/Alesis124/WuolahBetter/main/WuolahBetter.user.js)**

<img src="imagenes/wuolahbetter-qr.png" alt="Código QR del enlace de instalación de WuolahBetter." width="180">

1. Abre el enlace en el navegador donde tienes Tampermonkey. En el móvil también puedes escanear el QR.
2. Comprueba el nombre **WuolahBetter**, el autor **Alesis124** y que se ejecuta en **wuolah.com**. Tampermonkey mostrará además los permisos y los dominios a los que se conecta. Pulsa **Instalar**.
3. Si aparece el código en pantalla o se descarga un archivo, copia esta dirección y pégala en [Instalar desde URL](#panel):

```text
https://raw.githubusercontent.com/Alesis124/WuolahBetter/main/WuolahBetter.user.js
```

4. Abre o recarga [Wuolah](https://wuolah.com/) y entra en un documento. Espera a que se vea la primera página: el botón **Descargar** muestra un círculo de carga hasta que la vista previa está lista.
5. Pulsa **Descargar**. Las opciones del script están en el menú de Tampermonkey y se explican en el [README](../README.md#opciones-y-configuración).

Tampermonkey busca las actualizaciones en esa misma dirección. Para forzarlo, entra en **Panel de control → Utilidades** o usa la opción de buscar actualizaciones del menú de la extensión.

<a name="ayuda"></a>
## Solución de problemas

<details>
<summary>Me aparece Userscript.Zone Search o me pide un archivo</summary>

Has abierto el buscador de scripts o la opción de importar archivos. Vuelve a la [barra de direcciones](#prueba) o usa [Instalar desde URL](#panel).
</details>

<details>
<summary>El enlace se abre en otro navegador</summary>

Mantén pulsado el enlace, copia su dirección y pégala en el navegador donde has instalado Tampermonkey. Si estás en una aplicación de mensajería, sal de su navegador integrado.
</details>

<details>
<summary>La extensión está instalada, pero sigo viendo la página original</summary>

Comprueba que Tampermonkey y Example Test estén activados. Revisa el [permiso de Chrome o Edge](#permiso) o el [acceso de Safari](#safari). Abre una pestaña normal en el mismo perfil y vuelve a cargar [example.com](https://example.com/).
</details>

<details>
<summary>El botón Descargar se queda cargando</summary>

La vista previa todavía no se ha dibujado. Comprueba que ves la primera página y recarga el documento.
</details>

<details>
<summary>La primera página sigue en blanco</summary>

Recarga el documento, quédate al principio de la vista previa hasta que se vea la primera página y vuelve a descargar. Comprueba que **Copiar pagina 1 del visor** esté en **SI** en el menú de Tampermonkey.
</details>

<details>
<summary>El archivo termina en _desofuscado.pdf</summary>

El procesamiento ha fallado y se ha guardado el PDF solo descifrado. Abre la consola del navegador (F12), busca las líneas que empiezan por `[WuolahBetter]` y adjúntalas en un [issue](https://github.com/Alesis124/WuolahBetter/issues), sin datos de tu cuenta.
</details>

<details>
<summary>Documentación y procedencia de las capturas</summary>

- [Navegadores compatibles](https://www.tampermonkey.net/faq.php?locale=es&q=Q406) y [permisos de Chrome y Edge](https://www.tampermonkey.net/faq.php?locale=es&q=Q209) de Tampermonkey.
- [Ayuda de Firefox para Android](https://support.mozilla.org/es/kb/como-encuentro-e-instalo-complementos) y [manual de Safari de Apple](https://support.apple.com/es-es/guide/iphone/iphab0432bf6/ios).
- Capturas anotadas de [Hotelier Tools](https://hotelier.tools/tools/ui/instructions), [synapticloop](https://synapticloop.medium.com/automatically-generating-a-table-of-contents-for-your-medium-article-3fe48be34ca1), [Computerworld](https://www.computerworld.com/article/1626416/chrome-alternatives-android-browsers.html), [Chaphasilor](https://gist.github.com/Chaphasilor/54bb6dd2b12825e8ad5b7c364c1f4479), Apple y Tampermonkey.
- Prueba en Chromium con [Example Test, de Redcodi](https://greasyfork.org/scripts/527504-example-test).
</details>

[Volver al índice](#índice) · [Ver el PDF](../Guia-Tampermonkey.pdf) · [Volver al README principal](../README.md)
