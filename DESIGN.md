# DESIGN.md — MEI em Dia

## Conceito em 1 frase
Um caderno fiscal digital claro e direto para o microempreendedor brasileiro: rigor contábil em tipografia legível, cor verde-pinho institucional e interface que mostra o número certo sem ruído.

## Referências de nível (o que absorver, sem copiar)
1. **Stripe (stripe.com)** — Clareza numérica e demonstração do produto funcionando direto na dobra inicial, com hierarquia tipográfica firme e tabelas financeiras escaneáveis.
2. **Cal.com (cal.com)** — Ritmo de página bem distribuído com bento grid assimétrico, bordas sutis de 1 px e contraste limpo entre blocos claros e escuros.
3. **Linear (linear.app)** — Precisão de controles, estados interativos nítidos (foco, hover, ativo) e micro-interações curtas sem enfeite gratuito.

## Paleta (7 cores)
| Papel | Nome | Hex | Uso |
|---|---|---|---|
| Fundo principal | Papel Mineral | `#F8FAF8` | Base da página e do painel |
| Superfície elevada | Branco Puro | `#FFFFFF` | Cartões, moldura do app, campos |
| Superfície secundária | Sálvia Claro | `#EDF2EE` | Faixas alternadas, fundos de gráficos e chips |
| Primária / Marca | Pinho Profundo | `#0D3B2E` | Seções de destaque escuro, cabeçalhos, botões principais |
| Ação / Em dia | Esmeralda Fiscal | `#157A4F` | Estados "em dia", links ativos, preenchimento seguro |
| Atenção / Alerta | Ocre Contábil | `#B45309` | Faixa de atenção (80% a 100%) e aviso de limite |
| Perigo / Excesso | Carmim | `#B42318` | Excesso acima do limite e desenquadramento |

Texto principal: `#111C18` (contraste > 14:1 sobre `#F8FAF8`). Texto secundário: `#475852` (contraste > 6.5:1). Borda padrão: `#D6E0D9`.

## Tipografia (OFL, auto-hospedada via Fontsource)
- **Display e títulos**: `Bricolage Grotesque` (variável, pesos 600–800, tracking `-0.03em` em `h1`/`h2`, `text-wrap: balance`).
- **Corpo, formulários e valores**: `Atkinson Hyperlegible Next` (pesos 400, 500, 600, 700), com `font-variant-numeric: tabular-nums` em todos os valores em reais, porcentagens e datas.

## Grid, raio, sombra e ícones
- **Largura máxima**: `1200px` na landing page e `1120px` no painel, com padding lateral de `24px` (desktop) e `16px` (celular 390px).
- **Raios**: `16px` em contêineres principais e moldura de navegador, `12px` em cards e blocos bento, `8px` em botões e inputs, `999px` em pílulas de status.
- **Sombras**: camadas suaves com deslocamento vertical (`0 1px 2px rgba(13, 59, 46, 0.06)`, `0 18px 42px -12px rgba(13, 59, 46, 0.14)` na moldura do hero). Sem sombras duras nem halos coloridos.
- **Ícones**: SVGs autorais em traço contínuo de `1.75px` (`stroke-linecap="round"`, `stroke-linejoin="round"`), sem emoji como substituto de ícone.

## Regras de movimento
- Curva padrão: `cubic-bezier(0.22, 1, 0.36, 1)`.
- Entradas suaves ao rolar com `IntersectionObserver` (350 ms, stagger de 60 ms em grupos de cards), partindo de estado legível.
- Micro-interações em botões (elevação sutil e pressão no clique), abas da demonstração e barras do simulador.
- `prefers-reduced-motion: reduce` desativa transições e animações.
