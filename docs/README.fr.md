# Side Station

[English](../README.md) · [العربية](README.ar.md) · [Español](README.es.md) · [Português (Brasil)](README.pt-BR.md) · Français · [Deutsch](README.de.md) · [简体中文](README.zh-CN.md)

**Transformez votre téléphone ou votre tablette en panneau de contrôle pour votre PC Windows.**

Rien à installer sur le téléphone. Ouvrez la page dans le navigateur, tapez le code PIN et c'est prêt. Sans compte, sans cloud, gratuit et open source.

![Side Station sur un téléphone](../images/demo.gif)

**[Télécharger SideStation.zip](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation.zip)** · **[Suivre @RektOrReal sur X pour les nouvelles versions](https://x.com/intent/follow?screen_name=RektOrReal)**

J'allais dépenser 150 dollars pour un Elgato Stream Deck. À la place, j'ai demandé à Claude de transformer mon téléphone en panneau de contrôle, et Claude a écrit le code.

## Ce que ça fait

- Ouvre et ferme vos applications
- Règle le volume de chaque application depuis le téléphone
- Contrôle votre musique, et les boutons changent de couleur avec la pochette de l'album
- Coupe votre micro Discord
- Affiche la température et la charge du PC (la température demande une carte NVIDIA)
- Affiche les demandes de Claude Code pour y répondre depuis le téléphone (facultatif, peu testé)

| Mixeur | Musique |
|---|---|
| ![Mixeur](../images/mixer.png) | ![Musique](../images/music.png) |

## Installez-le avec votre IA

Il vous faut Windows 10 ou 11 et un téléphone ou une tablette sur le Wi-Fi de la maison. Le PC peut être en Wi-Fi ou branché en Ethernet. Le téléchargement contient tout le nécessaire. Si vous avez déjà [Node.js](https://nodejs.org) 22 ou plus récent, la [petite version](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation-small.zip) suffit.

Collez ceci dans Claude Code, Codex ou une autre application de code avec IA sur votre PC :

```text
Installe Side Station sur ce PC depuis https://github.com/RektOrReal/SideStation
Lis d'abord READ-ME-FIRST.md et le code.
Dis-moi ce que ça fait, ce que ça change sur mon PC et si quelque chose doit m'inquiéter.
N'installe rien avant que je dise oui.
```

### Ou faites-le vous-même

1. Téléchargez [SideStation.zip](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation.zip) et décompressez-le.
2. Double-cliquez sur `Install.cmd`. Si Windows dit avoir protégé votre ordinateur, cliquez sur **Informations complémentaires**, puis sur **Exécuter quand même**. L'avertissement apparaît parce que l'installateur n'est pas signé.
3. Acceptez quand Windows demande l'autorisation. Cela permet aux téléphones de votre Wi-Fi de se connecter.
4. Suivez la page de configuration qui s'ouvre.

## L'application YouTube Music que j'utilise

J'utilise [Pear Desktop](https://github.com/pear-devs/pear-desktop), une application YouTube Music pour PC, gratuite et open source, faite par d'autres développeurs. Le téléchargement s'appelle encore YouTube Music. Elle est facultative, mais elle donne toutes les commandes : j'aime, aléatoire, répétition et titres à suivre.

1. Téléchargez-la sur [sa page GitHub](https://github.com/pear-devs/pear-desktop/releases/latest).
2. Dans l'application, activez **Plugins > API Server**.
3. Ouvrez la page de configuration de Side Station, choisissez **YouTube Music** et cliquez sur Save.
4. Ouvrez la page musique sur le téléphone. La première fois, un message sur le PC demande d'autoriser **deck-agent**. Cliquez sur **Allow** (Autoriser).

Spotify, Chrome, Edge et d'autres lecteurs fonctionnent avec les commandes de base.

## Adaptez-le

Chacun utilise son PC à sa façon, votre IA peut donc ajouter les boutons que vous voulez. Quelques exemples :

- **Au quotidien :** ouvrir un site, verrouiller le PC, faire une capture d'écran
- **Travail et études :** ouvrir tout ce qu'il vous faut d'un geste, un minuteur, la diapo suivante
- **Jeux :** ouvrir vos applications de jeu et fermer le reste
- **Streaming :** changer de scène OBS, lancer le direct, enregistrer un clip
- **Tablettes :** une disposition qui remplit un iPad ou tout autre écran

Tout cela n'est pas inclus. Un ami a demandé à son Claude d'ajouter des boutons OBS et d'adapter la page à son iPad, et les deux ont marché. [CUSTOMIZE.md](../CUSTOMIZE.md) (en anglais) contient les phrases à copier et les notes utiles à votre IA.

## Soutenir le créateur

Side Station est gratuit. S'il vous plaît :

- **[Suivez @RektOrReal sur X](https://x.com/intent/follow?screen_name=RektOrReal).** Les nouvelles versions y sont annoncées en premier.
- **Dites-moi quel bouton ajouter ensuite.** Répondez sur X ou [ouvrez une issue](https://github.com/RektOrReal/SideStation/issues).
- **Publiez votre panneau** et mentionnez @RektOrReal.
- **Mettez une étoile à cette page** pour que d'autres la trouvent.

## Bon à savoir

- **Il marche uniquement sur votre réseau à la maison.** Le téléphone ou la tablette doit être sur le Wi-Fi de la maison. Le PC peut être sur le même Wi-Fi ou branché à la même box avec un câble Ethernet. En données mobiles ou sur un autre Wi-Fi, il ne se connecte pas.
- Ne l'utilisez pas sur un Wi-Fi public ou partagé. La connexion entre le téléphone et le PC n'est pas chiffrée.
- Un téléphone associé peut ouvrir et fermer les applications que vous avez choisies, régler le volume et activer votre raccourci muet de Discord.
- Il a été utilisé sous Windows avec un iPhone et un iPad. Les téléphones Android n'ont pas été testés, et le PC doit être sous Windows.
- Il est fourni sans garantie. Il n'est lié ni à OBS, ni à Elgato, Discord, Google, Pear Desktop, ni à aucune autre entreprise citée ici.

[Licence MIT](../LICENSE) : utilisez-le, modifiez-le et partagez-le.

*Traduction faite par IA. En cas de différence, c'est la version anglaise qui compte. L'application est en anglais.*
