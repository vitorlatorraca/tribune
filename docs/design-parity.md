# Paridade de design — Tribuna ⇄ Tribune

Regra do Vitor (17/12/2026): Tribuna (futebol brasileiro) e Tribune
(futebol inglês) têm o **mesmo design**. Tudo que for feito em um,
faz no outro — mesma estrutura, mesmos detalhes, só mudam idioma,
conteúdo/dados e a cor de acento (verde na Tribuna, azul-marinho na
Tribune).

## Primeira página (hub) — idêntica nos dois

- Visitante e logado veem o mesmo hub; tocar numa seção sem login
  leva para a tela de entrar. Sem landing de marketing na frente.
- Masthead: nome em Instrument Serif itálico, 30px; à direita,
  `@handle` (logado) ou Entrar / Criar conta.
- Overline da competição em caixa alta, tracking 0.22em
  (Brasileirão 2027 / Premier League 2026–27).
- Manchete em Instrument Serif itálico 36–48px
  ("A arquibancada digital." / "The digital terrace.").
- Grade de 9 cards: 2 colunas no celular, 3 a partir de `sm`,
  card branco `rounded-2xl`, borda hairline, sombra mínima,
  ícone Lucide 24px na cor de acento, título semibold,
  descrição 14px em cinza. Hover sobe 2px e acende a borda;
  toque encolhe 1%; `prefers-reduced-motion` desliga o movimento.
- Container `max-w-5xl`, respiro `pt-6 pb-16`.

## Tokens compartilhados

- Fontes: DM Sans (texto) + Instrument Serif itálico (display).
- Papel `#F7F5F1`, tinta `#12151C`, cinza `#5C6575`,
  linha `#E4E0D8`, card branco.
- Fundo com dois radiais suaves nos cantos superiores
  (acento à esquerda, vermelho à direita).
- Acento: Tribuna verde `#007A3D`; Tribune azul `#1B3A6B`.
  Vermelho de atenção nos dois.

## Lacunas de função (design igual, função ainda não)

- TransferReality / Monte seu time existe só na Tribuna;
  Terrace e Fan ratings existem só na Tribune. Quando uma dessas
  funções for portada, entra no mesmo slot da grade nos dois.
- Demo mode existe só na Tribune; na Tribuna o visitante entra
  criando conta.
