/**
 * Valores oficiais do MEI para 2026.
 *
 * Fontes:
 * - Agência Brasil, jan/2026: "Recolhimento do MEI sobe para R$ 81,05 em 2026"
 *   https://agenciabrasil.ebc.com.br/economia/noticia/2026-01/recolhimento-do-mei-sobe-para-r-8105-em-2026
 * - Lei Complementar 123/2006, art. 18-A (limite, desenquadramento e DASN-SIMEI).
 *
 * Todos os valores em centavos para evitar erro de arredondamento.
 * Podem ser ajustados na tela "Valores" se o governo mudar algo.
 */
export interface Regras {
  /** Ano a que os valores se referem. */
  ano: number;
  /** Salário mínimo nacional, em centavos. */
  salarioMinimo: number;
  /** Percentual do INSS sobre o salário mínimo (5 = 5%). */
  inssPercentual: number;
  /** ICMS fixo para comércio e indústria, em centavos. */
  icms: number;
  /** ISS fixo para serviços, em centavos. */
  iss: number;
  /** Limite de faturamento no ano completo, em centavos. */
  limiteAnual: number;
  /** Limite por mês de atividade no ano de abertura, em centavos. */
  limiteMensalAbertura: number;
  /** Tolerância de excesso antes do desenquadramento retroativo (20 = 20%). */
  toleranciaPercentual: number;
  /** Dia de vencimento do DAS. */
  diaVencimentoDas: number;
  /** Dia e mês do prazo da DASN-SIMEI no ano seguinte. */
  prazoDasn: { dia: number; mes: number };
}

export const REGRAS_2026: Readonly<Regras> = Object.freeze({
  ano: 2026,
  salarioMinimo: 162_100,
  inssPercentual: 5,
  icms: 100,
  iss: 500,
  limiteAnual: 8_100_000,
  limiteMensalAbertura: 675_000,
  toleranciaPercentual: 20,
  diaVencimentoDas: 20,
  prazoDasn: Object.freeze({ dia: 31, mes: 5 }),
});
