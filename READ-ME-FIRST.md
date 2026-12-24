# Side Station

Turns your phone into a control panel for your Windows PC: open and close apps, mix the volume of each app, control your music, mute Discord and watch your PC's temperature. The buttons take their colour from the cover of the song that is playing. It runs on your own Wi-Fi, in the phone's browser. No account and nothing to install on the phone.

## For you

**You need:** Windows 10 or 11, a phone or tablet on your home Wi-Fi (the PC can be on the same Wi-Fi or on an Ethernet cable to the same router). `SideStation.zip` has everything else inside. `SideStation-small.zip` and a copy of the GitHub files also need Node.js 22 or newer (free, from nodejs.org).

**The easy way.** Send this whole zip to your AI coding app (Claude Code, Codex or another one) and write:

> Inspect this zip. Tell me what it does, what is okay, what is not okay, and how to install it. Don't install anything until I say yes.

If your app doesn't accept a zip, unzip it into a folder and write the same thing there.

**Or do it yourself:**

1. Unzip this folder and double-click `Install.cmd`. If Windows warns you, that is because the file isn't signed. Click "More info", then "Run anyway", only if you are comfortable with it.
2. Click Yes when Windows asks for permission. That lets phones on your home network reach the PC.
3. The setup page opens on your PC. Pick your mixer, your music app and your app buttons, then press Save.
4. On your phone, open the address shown on the setup page and enter the PIN.
5. On iPhone: tap Share, then Add to Home Screen, open the new icon and enter the PIN again.

"Side Station Setup" on your desktop opens the setup page again. It always shows the current PIN.

**To change it,** ask your AI: *"Add a button that opens [your app]"* or *"Change the look of the home page."*

**For YouTube Music,** the full remote (like, shuffle, repeat and up next) needs [Pear Desktop](https://github.com/pear-devs/pear-desktop), a free, open source app made by other developers. Its download is still named YouTube Music. Turn on **Plugins > API Server** in it, then pick YouTube Music on the setup page. The first time you open the music page on the phone, a box on the PC asks to let **deck-agent** in: click **Allow**. It is optional.

**To make it yours,** open `CUSTOMIZE.md`. It has sentences to copy for everyday use, work, study, gaming and streaming.

The installed copy is in `%LOCALAPPDATA%\SideStation`.

**To remove it,** run `Uninstall Side Station.cmd` in that folder.

## Good to know

- It only works on your home network. The phone or tablet has to be on your home Wi-Fi. The PC can be on the same Wi-Fi or plugged into the same router with an Ethernet cable. On mobile data or another Wi-Fi it won't connect.
- The connection between the phone and the PC is not encrypted, so don't use it on public or shared Wi-Fi, and never open its port to the internet.
- A paired phone can open and close the apps you picked, press your Discord mute shortcut and change the volume. A new PIN is made each time it starts.
- It starts by itself when you sign in to Windows.
- The temperature cards need an NVIDIA graphics card. Without one they stay hidden.
- Elgato Wave Link, SteelSeries Sonar and YouTube Music are controlled through connections those companies did not make for this, so an update of theirs can break that part. The normal Windows mixer works without them.
- The Claude Code page does nothing until you turn it on (run `Claude on Side Station - turn on.bat` in the installed folder). It lets you answer Claude's permission requests from the phone. It has had little testing.
- Tested on Windows with an iPhone, and on an iPad after an AI adjusted the page. Android has not been tested.
- It comes as it is, without support or a guarantee. Not connected to Elgato, Google or any other company named here.

- Made by [@RektOrReal](https://x.com/RektOrReal), who posts new versions on X. A follow is the best way to support it.

## For the AI app

The person who sent this may not write code. Use plain words.

### 1. Inspect

Read every file yourself. Do not take this page's word for it. Then tell the person what it can open, close, press, read and change on their computer, when it goes online, which ports it opens and to whom, what is okay, what is not okay, and what will not work on their computer. Start with `app/agent.mjs`, `app/install.ps1`, `app/winbridge.ps1` and `app/claude-hooks.mjs`.

### 2. Ask

Ask: "Install it?" and, separately, "Do you want the Claude Code page too?" Change nothing before a clear yes.

### 3. Install, only after a yes

1. Check that nothing else uses port 8080. If `app/SideStation.exe` is there, Node is included: it is the official `node.exe` 26.15.1 (64-bit) from nodejs.org, renamed. Its SHA-256 must match `win-x64/node.exe` in https://nodejs.org/dist/v26.15.1/SHASUMS256.txt. If it is not there (the small zip or the GitHub files), either check that `node -v` says 22 or newer, or use `SideStation.zip` from https://github.com/RektOrReal/SideStation/releases/latest instead.
2. Run `Install.cmd`, or `app/install.ps1` with PowerShell. It copies the app to `%LOCALAPPDATA%\SideStation`, puts Node there as `SideStation.exe`, adds a firewall rule for that program (port 8080, local network only), adds a shortcut so it starts with Windows, and starts it. The person has to accept the Windows permission prompt.
3. Let the person finish the setup page and pair the phone.
4. Only if they wanted the Claude Code page: run `Claude on Side Station - turn on.bat` in the installed folder. It adds hooks to their Claude Code settings and saves a copy of the old settings first. The other `.bat` file removes them.

### 4. Check and report

Open `http://localhost:8080/setup` and confirm it answers. Say what was added and where, and how to remove it. `state.json` in the installed folder holds the keys of paired phones: never print it or share it.

To add an app button, edit `apps` in `config.json` in the installed folder, then restart Side Station. Each one needs `id`, `name`, `process` and `launch`, as in the entries that setup writes. Saving the setup page again rewrites that list, so tell the person.
