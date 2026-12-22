# Cavalo de vidro

Atlas 3D interativo de anatomia equina para estudo de medicina veterinária. Roda no navegador, sem instalação e sem modelo externo: corpo, esqueleto, órgãos, vasos e nervos são gerados no carregamento a partir de coordenadas anatômicas.

## O que tem

- 67 estruturas em 6 sistemas (esqueleto, digestório, respiratório, circulatório, nervoso, urogenital de égua), cada uma com nome, termo em latim, descrição e nota clínica.
- Girar e entrar no cavalo com zoom no cursor; ligar, desligar e isolar sistemas e estruturas; busca.
- Lente de raio X sobre a pelagem e plano de corte transversal, sagital ou dorsal.
- Quatro percursos guiados e um desafio de identificação com pontuação.

## Rodar

Qualquer servidor de arquivos estáticos serve. Exemplo:

```
npx serve .
```

O three.js 0.170 é carregado do jsDelivr por import map, então precisa de internet.

## Arquivos

- `index.html`: página, estilos e estrutura da interface.
- `js/geo.js`: campos de distância, malha por surface nets, tubos de raio variável.
- `js/anatomy.js`: coordenadas (metros; x cranial, y altura, z direita) e textos de cada estrutura; percursos.
- `js/app.js`: cena, seleção, modos e interface.
- `shot.mjs`, `interage.mjs`: capturas de tela e teste de interação com Playwright (caminhos do ambiente onde foram escritos; ajuste antes de usar).

## Limites

- Formas esquemáticas: posição, proporção e relações seguem a anatomia, mas o contorno de cada órgão não é de atlas. Não há músculos, tendões nem linfáticos.
- Os textos não passaram por revisão de veterinário. Conferir antes de usar como material de estudo oficial.
