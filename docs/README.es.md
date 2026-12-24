# Side Station

[English](../README.md) · [العربية](README.ar.md) · Español · [Português (Brasil)](README.pt-BR.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [简体中文](README.zh-CN.md)

**Convierte tu móvil o tableta en un panel de control para tu PC con Windows.**

No hay que instalar nada en el móvil. Abre la página en el navegador, escribe el PIN y listo. Sin cuenta, sin nube, gratis y de código abierto.

![Side Station en un móvil](../images/demo.gif)

**[Descargar SideStation.zip](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation.zip)** · **[Sigue a @RektOrReal en X para ver las nuevas versiones](https://x.com/intent/follow?screen_name=RektOrReal)**

Estaba a punto de gastarme 150 dólares en un Elgato Stream Deck. En vez de eso, le pedí a Claude que convirtiera mi móvil en un panel de control, y Claude escribió el código.

## Qué hace

- Abre y cierra tus aplicaciones
- Cambia el volumen de cada aplicación desde el móvil
- Controla tu música, y los botones cambian de color con la portada del álbum
- Silencia tu micrófono de Discord
- Muestra la temperatura y la carga del PC (la temperatura necesita una tarjeta NVIDIA)
- Muestra las peticiones de Claude Code para que respondas desde el móvil (opcional, poco probado)

| Mezclador | Música |
|---|---|
| ![Mezclador](../images/mixer.png) | ![Música](../images/music.png) |

## Instálalo con tu IA

Necesitas Windows 10 u 11 y un móvil o tableta conectado al wifi de casa. El PC puede estar en el wifi o conectado por cable Ethernet. La descarga ya trae todo lo necesario. Si ya tienes [Node.js](https://nodejs.org) 22 o posterior, te basta con la [versión pequeña](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation-small.zip).

Pega esto en Claude Code, Codex u otra app de programación con IA en tu PC:

```text
Instala Side Station en este PC desde https://github.com/RektOrReal/SideStation
Lee primero READ-ME-FIRST.md y el código.
Dime qué hace, qué cambia en mi PC y si hay algo que deba preocuparme.
No instales nada hasta que te diga que sí.
```

### O hazlo tú mismo

1. Descarga [SideStation.zip](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation.zip) y descomprímelo.
2. Haz doble clic en `Install.cmd`. Si Windows dice que protegió tu PC, pulsa **Más información** y luego **Ejecutar de todas formas**. Avisa porque el instalador no está firmado.
3. Acepta cuando Windows pida permiso. Eso permite que se conecten los móviles de tu wifi de casa.
4. Sigue la página de configuración que se abre.

## La app de YouTube Music que uso

Uso [Pear Desktop](https://github.com/pear-devs/pear-desktop), una app de YouTube Music para PC, gratuita y de código abierto, hecha por otros desarrolladores. La descarga todavía se llama YouTube Music. Es opcional, pero te da el control completo: me gusta, aleatorio, repetir y lo siguiente en la cola.

1. Descárgala de [su página de GitHub](https://github.com/pear-devs/pear-desktop/releases/latest).
2. En la app, activa **Plugins > API Server**.
3. Abre la página de configuración de Side Station, elige **YouTube Music** y pulsa Save.
4. Abre la página de música en el móvil. La primera vez, un aviso en el PC pide permiso para **deck-agent**. Pulsa **Allow** (Permitir).

Spotify, Chrome, Edge y otros reproductores funcionan con los controles básicos.

## Hazlo tuyo

Cada uno usa su PC de una forma distinta, así que tu IA puede añadir los botones que quieras. Algunos ejemplos:

- **Día a día:** abrir una web, bloquear el PC, hacer una captura
- **Trabajo y estudio:** abrir todo lo que necesitas con un toque, un temporizador, pasar diapositivas
- **Juegos:** abrir tus apps de juego y cerrar el resto
- **Streaming:** cambiar escenas de OBS, empezar el directo, guardar un clip
- **Tabletas:** un diseño que llene un iPad o cualquier otra pantalla

Esto no viene incluido. Un amigo pidió a su Claude que añadiera botones de OBS y adaptara la página a su iPad, y las dos cosas funcionaron. En [CUSTOMIZE.md](../CUSTOMIZE.md) (en inglés) están las frases para copiar y las notas que necesita tu IA.

## Apoya al creador

Side Station es gratis. Si te gusta:

- **[Sigue a @RektOrReal en X](https://x.com/intent/follow?screen_name=RektOrReal).** Las nuevas versiones se publican allí primero.
- **Dime qué botón añado ahora.** Responde en X o [abre un issue](https://github.com/RektOrReal/SideStation/issues).
- **Publica tu panel** y etiqueta a @RektOrReal.
- **Dale una estrella a esta página** para que otros la encuentren.

## Conviene saber

- **Solo funciona en la red de tu casa.** El móvil o la tableta tiene que estar en el wifi de casa. El PC puede estar en el mismo wifi o conectado al mismo router con un cable Ethernet. Con datos móviles u otro wifi no se conecta.
- No lo uses en un wifi público o compartido. La conexión entre el móvil y el PC no está cifrada.
- Un móvil emparejado puede abrir y cerrar las aplicaciones que elegiste, cambiar el volumen y pulsar tu atajo de silencio de Discord.
- Se ha usado en Windows con un iPhone y un iPad. No se ha probado con móviles Android, y el PC tiene que usar Windows.
- Viene sin garantía. No tiene relación con OBS, Elgato, Discord, Google, Pear Desktop ni ninguna otra empresa mencionada aquí.

[Licencia MIT](../LICENSE): úsalo, cámbialo y compártelo.

*Traducción hecha con IA. Si algo no coincide, vale la versión en inglés. La app está en inglés.*
