# Side Station

English · [العربية](docs/README.ar.md) · [Español](docs/README.es.md) · [Português (Brasil)](docs/README.pt-BR.md) · [Français](docs/README.fr.md) · [Deutsch](docs/README.de.md) · [简体中文](docs/README.zh-CN.md)

**Turn your phone or tablet into a control panel for your Windows PC.**

Nothing to install on the phone. Open the page in its browser, type the PIN, and you're in. No account, no cloud, free and open source.

![Side Station running on a phone](images/demo.gif)

**[Download SideStation.zip](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation.zip)** · **[Follow @RektOrReal on X for new versions](https://x.com/intent/follow?screen_name=RektOrReal)**

I was about to spend $150 on an Elgato Stream Deck. I asked Claude to turn my phone into a control panel instead, and Claude wrote the code.

## What it does

- Opens and closes your apps
- Changes the volume of each app from your phone
- Controls your music, and the buttons change colour with the album cover
- Mutes your Discord mic
- Shows your PC's temperature and load (temperature needs an NVIDIA card)
- Shows Claude Code requests, so you can answer them from the phone (optional, little tested)

| Mixer | Music |
|---|---|
| ![Mixer page](images/mixer.png) | ![Music page](images/music.png) |

## Install it with your AI

You need Windows 10 or 11, and a phone or tablet on your home Wi-Fi. The PC can be on Wi-Fi or on an Ethernet cable. The download has everything it needs inside. If you already have [Node.js](https://nodejs.org) 22 or newer, the [small version](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation-small.zip) is enough.

Paste this into Claude Code, Codex or another AI coding app on your PC:

```text
Set up Side Station on this PC from https://github.com/RektOrReal/SideStation
Read READ-ME-FIRST.md and the code first.
Tell me what it does, what it changes on my PC and anything I should worry about.
Don't install anything until I say yes.
```

### Or do it yourself

1. Download [SideStation.zip](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation.zip) and unzip it.
2. Double-click `Install.cmd`. If Windows says it protected your PC, click **More info**, then **Run anyway**. It warns because the installer isn't signed.
3. Say yes when Windows asks for permission. That lets phones on your home Wi-Fi connect.
4. Follow the setup page that opens.

## The YouTube Music app I use

I use [Pear Desktop](https://github.com/pear-devs/pear-desktop), a free, open source YouTube Music app for the PC made by other developers. Its download is still named YouTube Music. It is optional, but it gives you the full remote: like, shuffle, repeat and up next.

1. Download it from [its GitHub page](https://github.com/pear-devs/pear-desktop/releases/latest).
2. In the app, turn on **Plugins > API Server**.
3. Open the Side Station setup page, pick **YouTube Music** and press Save.
4. Open the music page on your phone. The first time, a box on the PC asks to let **deck-agent** in. Click **Allow**.

Spotify, Chrome, Edge and other players work with the basic controls.

## Make it yours

Everyone uses their PC differently, so your AI can add the buttons you want. Some examples:

- **Everyday:** open a website, lock the PC, take a screenshot
- **Work and study:** open everything you need with one tap, a focus timer, next slide
- **Gaming:** open your game apps and close the rest
- **Streaming:** switch OBS scenes, go live, save a clip
- **Tablets:** a layout that fills an iPad or any other screen

These are not included. A friend had his Claude add OBS buttons and fit the page to his iPad, and both worked. [CUSTOMIZE.md](CUSTOMIZE.md) has the sentences to copy and the notes your AI needs.

## Support the creator

Side Station is free. If you like it:

- **[Follow @RektOrReal on X](https://x.com/intent/follow?screen_name=RektOrReal).** New versions are posted there first.
- **Tell me which button to add next.** Reply on X or [open an issue](https://github.com/RektOrReal/SideStation/issues).
- **Post your setup** and tag @RektOrReal.
- **Star this page** so other people can find it.

## Good to know

- **It only works on your home network.** The phone or tablet has to be on your home Wi-Fi. The PC can be on the same Wi-Fi or plugged into the same router with an Ethernet cable. On mobile data or another Wi-Fi it won't connect.
- Don't use it on public or shared Wi-Fi. The connection between the phone and the PC is not encrypted.
- A paired phone can open and close the apps you picked, change the volume and press your Discord mute shortcut.
- It has been used on Windows with an iPhone and an iPad. Android phones have not been tested, and the PC has to run Windows.
- It comes without a guarantee. It is not connected to OBS, Elgato, Discord, Google, Pear Desktop or any other company named here.

[MIT licence](LICENSE): use it, change it and share it.
