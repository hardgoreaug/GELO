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

- Aplicações: 15 peças editáveis (posts, stories, série, perfil, cartaz, site, slide, cartão, folder, lower third, playlist), com cor-chave, remix e exportação em PNG.
- Kit painel (`miv/panel.js`): formas em contorno no estilo dos sons automotivos dos anos 2000, baixáveis em SVG.
- Lava: foto em `miv/img/lava.jpg`, usada como fundo, faixa e máscara (o logo vira recorte vazado para a lava).
- Braços (asset opcional): 6 poses em cinza e branco, `miv/img/braco-{cinza|branco}-{1..6}.webp`. A mão define o tamanho (cerca de 1/3 da largura do logo) e o braço sempre sai pela borda.
