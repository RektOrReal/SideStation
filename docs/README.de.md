# Side Station

[English](../README.md) · [العربية](README.ar.md) · [Español](README.es.md) · [Português (Brasil)](README.pt-BR.md) · [Français](README.fr.md) · Deutsch · [简体中文](README.zh-CN.md)

**Mach dein Handy oder Tablet zum Bedienfeld für deinen Windows-PC.**

Auf dem Handy musst du nichts installieren. Öffne die Seite im Browser, gib die PIN ein und fertig. Kein Konto, keine Cloud, kostenlos und Open Source.

![Side Station auf einem Handy](../images/demo.gif)

**[SideStation.zip herunterladen](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation.zip)** · **[@RektOrReal auf X folgen, um neue Versionen zu sehen](https://x.com/intent/follow?screen_name=RektOrReal)**

Ich wollte gerade 150 Dollar für ein Elgato Stream Deck ausgeben. Stattdessen habe ich Claude gebeten, mein Handy in ein Bedienfeld zu verwandeln, und Claude hat den Code geschrieben.

## Was es kann

- Öffnet und schließt deine Programme
- Ändert die Lautstärke jedes Programms vom Handy aus
- Steuert deine Musik, und die Tasten wechseln die Farbe mit dem Albumcover
- Schaltet dein Discord-Mikrofon stumm
- Zeigt Temperatur und Auslastung deines PCs (für die Temperatur brauchst du eine NVIDIA-Karte)
- Zeigt Anfragen von Claude Code, die du am Handy beantworten kannst (optional, wenig getestet)

| Mixer | Musik |
|---|---|
| ![Mixer](../images/mixer.png) | ![Musik](../images/music.png) |

## Mit deiner KI installieren

Du brauchst Windows 10 oder 11 und ein Handy oder Tablet in deinem Heim-WLAN. Der PC kann im WLAN oder am Ethernet-Kabel hängen. Im Download ist alles Nötige enthalten. Wenn du schon [Node.js](https://nodejs.org) 22 oder neuer hast, reicht die [kleine Version](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation-small.zip).

Füge das in Claude Code, Codex oder eine andere KI-App zum Programmieren auf deinem PC ein:

```text
Richte Side Station auf diesem PC ein, von https://github.com/RektOrReal/SideStation
Lies zuerst READ-ME-FIRST.md und den Code.
Sag mir, was es macht, was es auf meinem PC ändert und ob mir etwas Sorgen machen sollte.
Installiere nichts, bis ich Ja sage.
```

### Oder mach es selbst

1. Lade [SideStation.zip](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation.zip) herunter und entpacke es.
2. Doppelklicke auf `Install.cmd`. Wenn Windows meldet, dass dein PC geschützt wurde, klicke auf **Weitere Informationen** und dann auf **Trotzdem ausführen**. Die Warnung kommt, weil das Installationsprogramm nicht signiert ist.
3. Stimme zu, wenn Windows um Erlaubnis fragt. Damit können sich Handys in deinem Heim-WLAN verbinden.
4. Folge der Einrichtungsseite, die sich öffnet.

## Die YouTube-Music-App, die ich nutze

Ich nutze [Pear Desktop](https://github.com/pear-devs/pear-desktop), eine kostenlose Open-Source-App für YouTube Music am PC, die andere Entwickler gemacht haben. Der Download heißt noch YouTube Music. Sie ist optional, gibt dir aber die volle Steuerung: Gefällt mir, Zufall, Wiederholen und die nächsten Titel.

1. Lade sie von [ihrer GitHub-Seite](https://github.com/pear-devs/pear-desktop/releases/latest) herunter.
2. Schalte in der App **Plugins > API Server** ein.
3. Öffne die Einrichtungsseite von Side Station, wähle **YouTube Music** und klicke auf Save.
4. Öffne die Musikseite auf dem Handy. Beim ersten Mal fragt ein Fenster auf dem PC, ob **deck-agent** zugreifen darf. Klicke auf **Allow** (Erlauben).

Spotify, Chrome, Edge und andere Player funktionieren mit der einfachen Steuerung.

## Mach es zu deinem

Jeder nutzt seinen PC anders, also kann deine KI die Tasten hinzufügen, die du willst. Ein paar Beispiele:

- **Alltag:** eine Website öffnen, den PC sperren, einen Screenshot machen
- **Arbeit und Lernen:** alles Nötige mit einem Tippen öffnen, ein Fokus-Timer, nächste Folie
- **Gaming:** deine Spiele-Apps öffnen und den Rest schließen
- **Streaming:** OBS-Szenen wechseln, live gehen, einen Clip speichern
- **Tablets:** ein Layout, das ein iPad oder einen anderen Bildschirm füllt

Das ist nicht enthalten. Ein Freund hat seinen Claude OBS-Tasten hinzufügen und die Seite an sein iPad anpassen lassen, und beides hat funktioniert. In [CUSTOMIZE.md](../CUSTOMIZE.md) (auf Englisch) stehen die Sätze zum Kopieren und die Hinweise für deine KI.

## Unterstütze den Entwickler

Side Station ist kostenlos. Wenn es dir gefällt:

- **[Folge @RektOrReal auf X](https://x.com/intent/follow?screen_name=RektOrReal).** Neue Versionen erscheinen dort zuerst.
- **Sag mir, welche Taste als Nächstes kommen soll.** Antworte auf X oder [erstelle ein Issue](https://github.com/RektOrReal/SideStation/issues).
- **Poste dein Bedienfeld** und markiere @RektOrReal.
- **Gib dieser Seite einen Stern**, damit andere sie finden.

## Gut zu wissen

- **Es funktioniert nur in deinem Heimnetz.** Das Handy oder Tablet muss in deinem Heim-WLAN sein. Der PC kann im selben WLAN sein oder per Ethernet-Kabel am selben Router hängen. Über mobile Daten oder ein anderes WLAN klappt die Verbindung nicht.
- Nutze es nicht in einem öffentlichen oder geteilten WLAN. Die Verbindung zwischen Handy und PC ist nicht verschlüsselt.
- Ein gekoppeltes Handy kann die von dir gewählten Programme öffnen und schließen, die Lautstärke ändern und deine Discord-Tastenkombination zum Stummschalten auslösen.
- Es wurde unter Windows mit einem iPhone und einem iPad genutzt. Android-Handys wurden nicht getestet, und auf dem PC muss Windows laufen.
- Es kommt ohne Garantie. Es steht in keiner Verbindung zu OBS, Elgato, Discord, Google, Pear Desktop oder anderen hier genannten Firmen.

[MIT-Lizenz](../LICENSE): nutzen, ändern und teilen erlaubt.

*Mit KI übersetzt. Bei Unterschieden gilt die englische Version. Die App selbst ist auf Englisch.*
