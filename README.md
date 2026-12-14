# GELO — proposta de logo

Apresentação interativa do logo GELO em 3D.

- Arraste (mouse ou dedo) para girar; toque duplo / duplo clique volta à pose inicial.
- Botões 1–4 (ou teclas 1–4) trocam a versão de cor sem mexer na posição:
  1. Preto sobre branco
  2. Branco com contorno preto
  3. Branco sobre fundo transparente (quadriculado)
  4. Contorno branco vazado sobre fogo

O fogo do modo 4 é gerado em tempo real. Para usar uma foto no lugar, coloque um arquivo `fogo.jpg` na raiz do repositório.

## Guardião

`/guardiao/` — animação do Guardião em loop (8 s, 30 fps, 1080×1920), centralizada em fundo branco, sem controles.

## MIV — Manual de Identidade Visual

`/miv/` — manual interativo, fase 1 (fundamentos): conceito, logo 3D com playground (versões, fundos, ângulos oficiais, braço e exportação em PNG), versões, área de proteção, cores (uma por vez), textura alpha, tipografia (Geist + Geist Mono, licença OFL em `miv/fonts/`), calor (lava), braços e usos a evitar.

- Lava: gerada por código, provisória. Para usar um vídeo, coloque o arquivo em `miv/video/` e troque `LAVA_VIDEO` no topo de `miv/miv.js`.
- Braços: `miv/img/` traz os renders provisórios (exportados da referência). Substitua pelos PNGs finais com o mesmo nome.
