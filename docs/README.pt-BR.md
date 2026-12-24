# Side Station

[English](../README.md) · [العربية](README.ar.md) · [Español](README.es.md) · Português (Brasil) · [Français](README.fr.md) · [Deutsch](README.de.md) · [简体中文](README.zh-CN.md)

**Transforme seu celular ou tablet em um painel de controle para o seu PC com Windows.**

Não precisa instalar nada no celular. Abra a página no navegador, digite o PIN e pronto. Sem conta, sem nuvem, grátis e de código aberto.

![Side Station em um celular](../images/demo.gif)

**[Baixar SideStation.zip](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation.zip)** · **[Siga @RektOrReal no X para ver as novas versões](https://x.com/intent/follow?screen_name=RektOrReal)**

Eu ia gastar 150 dólares em um Elgato Stream Deck. Em vez disso, pedi ao Claude para transformar meu celular em um painel de controle, e o Claude escreveu o código.

## O que ele faz

- Abre e fecha seus aplicativos
- Muda o volume de cada aplicativo pelo celular
- Controla sua música, e os botões mudam de cor com a capa do álbum
- Silencia seu microfone no Discord
- Mostra a temperatura e a carga do PC (a temperatura precisa de uma placa NVIDIA)
- Mostra os pedidos do Claude Code para você responder pelo celular (opcional, pouco testado)

| Mixer | Música |
|---|---|
| ![Mixer](../images/mixer.png) | ![Música](../images/music.png) |

## Instale com a sua IA

Você precisa do Windows 10 ou 11 e de um celular ou tablet no Wi-Fi de casa. O PC pode estar no Wi-Fi ou no cabo Ethernet. O download já vem com tudo o que é necessário. Se você já tem o [Node.js](https://nodejs.org) 22 ou mais novo, a [versão pequena](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation-small.zip) basta.

Cole isto no Claude Code, Codex ou outro app de programação com IA no seu PC:

```text
Instale o Side Station neste PC a partir de https://github.com/RektOrReal/SideStation
Leia primeiro o READ-ME-FIRST.md e o código.
Me diga o que ele faz, o que muda no meu PC e se há algo com que eu deva me preocupar.
Não instale nada até eu dizer sim.
```

### Ou faça você mesmo

1. Baixe o [SideStation.zip](https://github.com/RektOrReal/SideStation/releases/latest/download/SideStation.zip) e descompacte.
2. Clique duas vezes em `Install.cmd`. Se o Windows disser que protegeu o computador, clique em **Mais informações** e depois em **Executar assim mesmo**. O aviso aparece porque o instalador não é assinado.
3. Aceite quando o Windows pedir permissão. Isso deixa os celulares do seu Wi-Fi de casa se conectarem.
4. Siga a página de configuração que abrir.

## O app de YouTube Music que eu uso

Eu uso o [Pear Desktop](https://github.com/pear-devs/pear-desktop), um app de YouTube Music para PC, grátis e de código aberto, feito por outros desenvolvedores. O download ainda se chama YouTube Music. É opcional, mas dá o controle completo: curtir, aleatório, repetir e as próximas da fila.

1. Baixe na [página dele no GitHub](https://github.com/pear-devs/pear-desktop/releases/latest).
2. No app, ative **Plugins > API Server**.
3. Abra a página de configuração do Side Station, escolha **YouTube Music** e clique em Save.
4. Abra a página de música no celular. Na primeira vez, um aviso no PC pede permissão para o **deck-agent**. Clique em **Allow** (Permitir).

Spotify, Chrome, Edge e outros players funcionam com os controles básicos.

## Deixe do seu jeito

Cada pessoa usa o PC de um jeito, então sua IA pode adicionar os botões que você quiser. Alguns exemplos:

- **Dia a dia:** abrir um site, bloquear o PC, tirar um print
- **Trabalho e estudo:** abrir tudo o que você precisa com um toque, um timer de foco, próximo slide
- **Jogos:** abrir seus apps de jogo e fechar o resto
- **Streaming:** trocar cenas do OBS, entrar ao vivo, salvar um clipe
- **Tablets:** um layout que preenche um iPad ou qualquer outra tela

Isso não vem incluído. Um amigo pediu ao Claude dele para adicionar botões do OBS e ajustar a página ao iPad, e as duas coisas funcionaram. O [CUSTOMIZE.md](../CUSTOMIZE.md) (em inglês) tem as frases para copiar e as notas de que sua IA precisa.

## Apoie o criador

O Side Station é grátis. Se você gostar:

- **[Siga @RektOrReal no X](https://x.com/intent/follow?screen_name=RektOrReal).** As novas versões saem lá primeiro.
- **Me diga qual botão adicionar agora.** Responda no X ou [abra uma issue](https://github.com/RektOrReal/SideStation/issues).
- **Poste o seu painel** e marque @RektOrReal.
- **Dê uma estrela nesta página** para outras pessoas a encontrarem.

## Bom saber

- **Só funciona na rede da sua casa.** O celular ou tablet precisa estar no Wi-Fi de casa. O PC pode estar no mesmo Wi-Fi ou ligado ao mesmo roteador com um cabo Ethernet. Com dados móveis ou em outro Wi-Fi, ele não conecta.
- Não use em Wi-Fi público ou compartilhado. A conexão entre o celular e o PC não é criptografada.
- Um celular pareado pode abrir e fechar os aplicativos que você escolheu, mudar o volume e acionar seu atalho de mudo do Discord.
- Foi usado no Windows com um iPhone e um iPad. Celulares Android não foram testados, e o PC precisa ter Windows.
- Vem sem garantia. Não tem ligação com OBS, Elgato, Discord, Google, Pear Desktop nem com nenhuma outra empresa citada aqui.

[Licença MIT](../LICENSE): use, mude e compartilhe.

*Tradução feita com IA. Se algo for diferente, vale a versão em inglês. O app está em inglês.*
