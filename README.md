# MEI em Dia

Ferramenta gratuita e de código aberto para o Microempreendedor Individual (MEI) acompanhar faturamento mensal, limite anual ou proporcional de abertura, pagamento do DAS e resumo pronto para a DASN-SIMEI. Roda inteiramente no navegador, sem cadastro e sem enviar dados financeiros a servidores externos.

Acesse em: https://SITE

> **Aviso obrigatório:** MEI não cobre atividade de desenvolvimento de software — confira a lista oficial de ocupações permitidas no [Portal do Empreendedor](https://www.gov.br/empresas-e-negocios/pt-br/empreendedor/quero-ser-mei/atividades-permitidas). O MEI caminhoneiro possui regras próprias e está fora do escopo deste projeto.

## Telas

### Painel no computador e no celular

![Painel MEI em Dia no desktop](docs/print.png)

![Painel MEI em Dia no celular](docs/print-celular.png)

### Página inicial

![Página inicial MEI em Dia no desktop](docs/lp-desktop.png)

## Funcionalidades

- **Acompanhamento do limite anual e proporcional:** usa o limite de R$ 81.000,00 para CNPJ aberto antes do ano ou calcula R$ 6.750,00 × meses ativos (incluindo o mês de abertura) para quem abriu durante o ano.
- **Faixas de alerta e projeção:** sinaliza faixa segura (até 80%), atenção (80% a 100%), excesso de até 20% (desenquadramento em 1º de janeiro do ano seguinte + DAS complementar) e excesso acima de 20% (desenquadramento retroativo ao início do ano, orientando procurar um contador).
- **Controle das 12 guias DAS:** calcula o valor de 2026 conforme a atividade (Comércio/Indústria R$ 82,05; Serviços R$ 86,05; Ambos R$ 87,05) com vencimento no dia 20 do mês seguinte.
- **Resumo para DASN-SIMEI:** soma separadamente Comércio/Indústria e Serviços, exibe o prazo legal (31 de maio do ano seguinte) e oferece impressão limpa em PDF.
- **Simulador interativo na página inicial:** permite testar atividade, mês de abertura e faturamento médio antes de abrir o painel.
- **Valores editáveis e backup local:** todos os parâmetros de 2026 ficam em `src/regras/2026.ts` e podem ser ajustados na aba **Valores**. Os lançamentos ficam no `localStorage` e podem ser exportados ou importados em JSON.

## Valores de referência 2026

Fontes conferidas em 04/12/2026:
- [Agência Brasil (jan/2026) — Recolhimento do MEI sobe para R$ 81,05 em 2026](https://agenciabrasil.ebc.com.br/economia/noticia/2026-01/recolhimento-do-mei-sobe-para-r-8105-em-2026)
- [Lei Complementar 123/2006, art. 18-A](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm)

| Parâmetro | Valor 2026 |
|---|---|
| Salário mínimo | R$ 1.621,00 |
| INSS do MEI (5%) | R$ 81,05 |
| ICMS (comércio/indústria) | R$ 1,00 |
| ISS (serviços) | R$ 5,00 |
| DAS Comércio / Indústria | R$ 82,05 |
| DAS Serviços | R$ 86,05 |
| DAS Comércio + Serviços | R$ 87,05 |
| Limite anual | R$ 81.000,00 |
| Limite mensal proporcional (ano de abertura) | R$ 6.750,00 |
| Tolerância de excesso | 20% (até R$ 97.200,00 no ano cheio) |
| Vencimento do DAS | Dia 20 de cada mês (prorrogado para o próximo dia útil) |
| Prazo da DASN-SIMEI | 31 de maio do ano seguinte |

Confira sempre no Portal do Empreendedor caso haja atualização oficial.

## Stack e por quê

- **Lit 3 + TypeScript:** Web Components leves, tipagem estrita e bundle enxuto (~24 kB gzipped) sem peso de frameworks maiores.
- **Vite:** servidor de desenvolvimento rápido e build estático pronto para hospedagem simples.
- **Vitest + Happy DOM:** testes rápidos da lógica de cálculo, limite proporcional, classificação de excesso e backup JSON.
- **Fontsource (`Bricolage Grotesque` + `Atkinson Hyperlegible Next`):** fontes auto-hospedadas sob licença OFL, sem dependência de CDN externo e com numerais tabulares legíveis.

## Como rodar localmente

Requisitos: Node.js 20.19+ (ou 22).

```bash
npm install
npm run dev
```

Outros comandos:

```bash
npm test          # roda os testes unitários
npm run typecheck # valida tipos TypeScript
npm run build     # gera o build de produção em dist/
npm run preview   # pré-visualiza o build gerado
```

## Variáveis de ambiente

Nenhuma variável de ambiente é necessária. O arquivo `.env.example` documenta que a aplicação roda 100% no cliente.

## Estrutura de pastas

```text
src/
  componentes/   # Web Components Lit (landing page, painel, ícones SVG)
  estilos/       # Design tokens, layout responsivo e folha de impressão
  logica/        # Cálculos fiscais em centavos e persistência local/JSON
  regras/        # Tabela oficial por ano (2026.ts)
tests/           # Testes automatizados com Vitest
public/          # Favicon e imagem Open Graph
docs/            # Capturas de tela (desktop e celular)
```

## Decisões técnicas

- **Valores monetários em centavos (inteiros):** evita erros de ponto flutuante em somas e percentuais.
- **Sem backend:** reduz risco de exposição de dados financeiros e permite uso offline depois de carregado.
- **Modo demonstração explícito:** a primeira visita carrega o negócio fictício *Ateliê Serra Clara* para o visitante entender a interface na hora, com botão visível para zerar tudo.

## Limites

- Não emite a guia DAS nem transmite a DASN-SIMEI (ambos são feitos exclusivamente no Portal do Empreendedor / PGMEI).
- Não cobre regras do MEI caminhoneiro nem cálculos trabalhistas de empregado no eSocial.
- Não substitui acompanhamento de um contador, especialmente em caso de desenquadramento.

## Licença

[MIT](LICENSE) — Copyright (c) 2026 Pedro Alves.
