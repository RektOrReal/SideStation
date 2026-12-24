# Make Side Station yours

Side Station is for anyone with a Windows PC and a phone. It comes with the basics, and your AI coding app (Claude Code, Codex or another one) can add the buttons you want. You don't need to know how to code.

## Before you start

1. Install Side Station and check that your phone connects.
2. Open the folder `%LOCALAPPDATA%\SideStation` in your AI app. This file is in it.

## Start with this sentence

> Read CUSTOMIZE.md and the app's code. Tell me what you can add, what you will change and what could go wrong. Don't change anything until I say yes.

## Then ask for what you need

**Everyday**
> Add a button that opens [your app or website].

> Add buttons to lock my PC, put it to sleep and take a screenshot. Ask me to confirm before sleep.

**Work and study**
> Add a Work button that opens my email, my calendar and [your app], and lowers the music to 20%.

> Add a 25 minute focus timer that I can start and stop from the phone.

> Add buttons for next slide and previous slide when I present.

**Gaming**
> Add a Game button that opens Steam and Discord and closes [the apps you don't need].

**Your look**
> Change the colours to [your colours], make the buttons bigger and put the ones I use most first.

> Make the page fill my iPad screen, with bigger buttons in more columns. Keep it working on my phone too.

Change the words in brackets to your own. Ask for one thing at a time and try it before you ask for the next. If something breaks, tell your AI exactly what you tapped and what happened.

## If you stream

Use OBS Studio 28 or newer. In OBS, open **Tools > WebSocket Server Settings** and tick **Enable WebSocket server**. Keep the password on, and don't paste it into the chat. Ask your AI where to type it yourself. Test with a recording, not a live stream.

**Scenes**
> Add a Scenes page to my phone. Show one button for each of my OBS scenes, with the live one highlighted. Tapping a button switches to that scene.

**Go live and record**
> Add a Go Live button and a Record button. Show how long each has been running. I must hold the button for one second to stop, so I don't end the stream by accident.

**Be right back**
> Add a BRB button that switches to my "BRB" scene and mutes my mic in OBS. Tapping it again takes me back to the scene I was on and unmutes me.

**Save a clip**
> Add a Clip button that saves the OBS replay buffer. Tell me if the replay buffer isn't running.

**Show or hide something**
> Add a button that shows and hides my camera in the current scene.

**Start of stream**
> Add a Start Stream button that opens OBS, Discord and my music app, then switches to my "Starting soon" scene. It must not go live by itself.

## For the AI app

The person may not write code. Use plain words. Copy the installed folder before the first change, and change one thing at a time.

**How the app is built**

- `agent.mjs` runs on the PC with no packages. It serves the pages, keeps the connections to other programs and sends live updates to the phone through `/api/events`.
- `deck.html` is the phone page: home tiles, mixer, PC monitor and Claude page.
- `config.json` holds the settings. Saving the setup page keeps keys it doesn't know, but it rewrites `apps`.
- `state.json` holds the keys of paired phones. Never print or share it.

**Adding buttons**

- Things that run on the PC belong in `agent.mjs`, behind the pairing check. Accept only a fixed list of actions from the phone, never a command or a path.
- Ask for a confirmation on the phone before anything that closes work, sleeps or shuts down the PC.

**Adding OBS, only if the person streams**

- Use the obs-websocket 5.x protocol built into OBS 28 and newer: https://github.com/obsproject/obs-websocket/blob/master/docs/generated/protocol.md. The default address is `ws://127.0.0.1:4455`. Node 22 and newer has `WebSocket` built in, so no package is needed.
- Connect from `agent.mjs` only. The phone must never receive the OBS password or connect to OBS itself.
- Keep the address and password under an `obs` key in `config.json`, and have the person type the password there. Never log it or send it in `/api/state`.
- Useful requests: `GetSceneList`, `SetCurrentProgramScene`, `ToggleStream`, `ToggleRecord`, `SetInputMute`, `SaveReplayBuffer`, `SetSceneItemEnabled`. Listen for `CurrentProgramSceneChanged`, `StreamStateChanged` and `RecordStateChanged`, so the phone also shows changes made in OBS.
- Put new routes after the pairing check, like the other `/api/` routes, and send the same `X-Deck: 1` header from the phone. Check scene names against the list from OBS.
- Reconnect quietly when OBS closes and opens. When OBS is closed, show that on the page and don't fail silently.
- Never start or stop a stream while testing. Use a recording, and ask first.
