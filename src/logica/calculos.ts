import { REGRAS_2026, type Regras } from '../regras/2026.js';

export type TipoAtividade = 'comercio' | 'servicos' | 'ambos';

export type SituacaoLimite =
  | 'seguro'
  | 'atencao'
  | 'excesso_ate_20'
  | 'excesso_acima_20';

export interface LancamentoMensal {
  /** Mês de 1 (janeiro) a 12 (dezembro). */
  mes: number;
  /** Receita bruta de comércio/indústria em centavos. */
  comercio: number;
  /** Receita bruta de prestação de serviços em centavos. */
  servicos: number;
}

export interface PerfilMei {
  nomeNegocio: string;
  atividade: TipoAtividade;
  /** true se abriu o CNPJ no ano de referência (limite proporcional). */
  abertoNoAno: boolean;
  /** Mês de abertura (1 a 12) quando abertoNoAno = true. */
  mesAbertura: number;
  /** Possui empregado registrado (campo da DASN-SIMEI). */
  possuiEmpregado: boolean;
}

export interface EstadoApp {
  versao: number;
  perfil: PerfilMei;
  regras: Regras;
  lancamentos: LancamentoMensal[];
  /** Mapa de mês (1..12) -> pago (true/false). */
  dasPagos: Record<number, boolean>;
  /** Indica se os dados atuais são o conjunto de demonstração fictício. */
  modoExemplo: boolean;
}

export interface ResumoAnual {
  totalComercio: number;
  totalServicos: number;
  totalGeral: number;
  mesesAtivos: number;
  limiteEfetivo: number;
  limiteTolerancia: number;
  saldoRestante: number;
  percentualUsado: number;
  excesso: number;
  situacao: SituacaoLimite;
  mediaMensal: number;
  projecaoAnual: number;
  situacaoProjetada: SituacaoLimite;
  valorDasMensal: number;
}

export interface GuiaDas {
  mes: number;
  /** Mês e ano de vencimento (dia 20 do mês seguinte). */
  mesVencimento: number;
  anoVencimento: number;
  diaVencimento: number;
  valor: number;
  ativo: boolean;
  pago: boolean;
}

export const NOMES_MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

export const NOMES_MESES_CURTOS = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;

/**
 * Calcula o valor mensal do INSS do MEI em centavos (5% do salário mínimo).
 */
export function calcularInss(regras: Regras = REGRAS_2026): number {
  return Math.round((regras.salarioMinimo * regras.inssPercentual) / 100);
}

/**
 * Calcula o valor mensal do DAS em centavos para a atividade escolhida.
 */
export function calcularDas(
  atividade: TipoAtividade,
  regras: Regras = REGRAS_2026,
): number {
  const inss = calcularInss(regras);
  if (atividade === 'comercio') return inss + regras.icms;
  if (atividade === 'servicos') return inss + regras.iss;
  return inss + regras.icms + regras.iss;
}

/**
 * Quantidade de meses ativos no ano (1 a 12).
 * Inclui o mês de abertura conforme LC 123/2006 art. 18-A § 2º.
 */
export function calcularMesesAtivos(
  abertoNoAno: boolean,
  mesAbertura: number,
): number {
  if (!abertoNoAno) return 12;
  const mes = Math.min(12, Math.max(1, Math.trunc(mesAbertura)));
  return 13 - mes;
}

/**
 * Limite de faturamento em centavos considerando ano cheio ou abertura no ano.
 */
export function calcularLimiteEfetivo(
  abertoNoAno: boolean,
  mesAbertura: number,
  regras: Regras = REGRAS_2026,
): number {
  if (!abertoNoAno) return regras.limiteAnual;
  const meses = calcularMesesAtivos(true, mesAbertura);
  return meses * regras.limiteMensalAbertura;
}

/**
 * Classifica um valor de receita em relação ao limite e à tolerância de 20%.
 */
export function classificarSituacao(
  total: number,
  limiteEfetivo: number,
  toleranciaPercentual: number = REGRAS_2026.toleranciaPercentual,
): SituacaoLimite {
  if (limiteEfetivo <= 0) return 'excesso_acima_20';
  const limiteTolerancia = Math.round(
    limiteEfetivo * (1 + toleranciaPercentual / 100),
  );
  if (total > limiteTolerancia) return 'excesso_acima_20';
  if (total > limiteEfetivo) return 'excesso_ate_20';
  if (total >= limiteEfetivo * 0.8) return 'atencao';
  return 'seguro';
}

/**
 * Gera o resumo anual completo a partir dos lançamentos, perfil e regras.
 */
export function calcularResumoAnual(
  lancamentos: readonly LancamentoMensal[],
  perfil: PerfilMei,
  regras: Regras = REGRAS_2026,
): ResumoAnual {
  const mesInicio = perfil.abertoNoAno
    ? Math.min(12, Math.max(1, Math.trunc(perfil.mesAbertura)))
    : 1;

  let totalComercio = 0;
  let totalServicos = 0;
  let mesesComLancamento = 0;

  for (const item of lancamentos) {
    if (item.mes < mesInicio || item.mes > 12) continue;
    const com = Math.max(0, Math.round(item.comercio));
    const srv = Math.max(0, Math.round(item.servicos));
    totalComercio += com;
    totalServicos += srv;
    if (com + srv > 0) mesesComLancamento += 1;
  }

  const totalGeral = totalComercio + totalServicos;
  const mesesAtivos = calcularMesesAtivos(perfil.abertoNoAno, perfil.mesAbertura);
  const limiteEfetivo = calcularLimiteEfetivo(
    perfil.abertoNoAno,
    perfil.mesAbertura,
    regras,
  );
  const limiteTolerancia = Math.round(
    limiteEfetivo * (1 + regras.toleranciaPercentual / 100),
  );
  const saldoRestante = Math.max(0, limiteEfetivo - totalGeral);
  const excesso = Math.max(0, totalGeral - limiteEfetivo);
  const percentualUsado =
    limiteEfetivo > 0 ? (totalGeral / limiteEfetivo) * 100 : 0;

  const situacao = classificarSituacao(
    totalGeral,
    limiteEfetivo,
    regras.toleranciaPercentual,
  );

  const mediaMensal =
    mesesComLancamento > 0 ? Math.round(totalGeral / mesesComLancamento) : 0;
  const projecaoAnual = mediaMensal * mesesAtivos;
  const situacaoProjetada = classificarSituacao(
    projecaoAnual,
    limiteEfetivo,
    regras.toleranciaPercentual,
  );

  const valorDasMensal = calcularDas(perfil.atividade, regras);

  return {
    totalComercio,
    totalServicos,
    totalGeral,
    mesesAtivos,
    limiteEfetivo,
    limiteTolerancia,
    saldoRestante,
    percentualUsado,
    excesso,
    situacao,
    mediaMensal,
    projecaoAnual,
    situacaoProjetada,
    valorDasMensal,
  };
}

/**
 * Monta a lista das 12 guias DAS do ano (competência Jan..Dez).
 * O vencimento de cada competência é no dia 20 do mês seguinte.
 */
export function gerarGuiasDas(
  perfil: PerfilMei,
  regras: Regras,
  dasPagos: Readonly<Record<number, boolean>>,
): GuiaDas[] {
  const mesInicio = perfil.abertoNoAno
    ? Math.min(12, Math.max(1, Math.trunc(perfil.mesAbertura)))
    : 1;
  const valor = calcularDas(perfil.atividade, regras);
  const guias: GuiaDas[] = [];

  for (let mes = 1; mes <= 12; mes++) {
    const mesVencimento = mes === 12 ? 1 : mes + 1;
    const anoVencimento = mes === 12 ? regras.ano + 1 : regras.ano;
    const ativo = mes >= mesInicio;
    guias.push({
      mes,
      mesVencimento,
      anoVencimento,
      diaVencimento: regras.diaVencimentoDas,
      valor,
      ativo,
      pago: Boolean(dasPagos[mes]),
    });
  }

  return guias;
}

/**
 * Formata um valor em centavos para moeda brasileira (ex.: "R$ 86,05").
 */
export function formatarMoeda(centavos: number): string {
  const valor = centavos / 100;
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

/**
 * Converte texto digitado em pt-BR ("1.250,50" ou "1250.50") para centavos.
 * Retorna 0 para entradas inválidas ou negativas.
 */
export function parseMoedaParaCentavos(texto: string): number {
  const limpo = texto.replace(/[^\d.,]/g, '').trim();
  if (!limpo) return 0;

  const temVirgula = limpo.includes(',');
  let normalizado: string;

  if (temVirgula) {
    normalizado = limpo.replace(/\./g, '').replace(',', '.');
  } else {
    const partes = limpo.split('.');
    if (partes.length === 2 && (partes[1]?.length ?? 0) <= 2) {
      normalizado = limpo;
    } else {
      normalizado = limpo.replace(/\./g, '');
    }
  }

  const numero = Number.parseFloat(normalizado);
  if (!Number.isFinite(numero) || numero < 0) return 0;
  return Math.round(numero * 100);
}

/**
 * Formata centavos para exibição em input editável sem "R$" (ex.: "1.250,00").
 */
export function formatarInputMoeda(centavos: number): string {
  if (centavos <= 0) return '';
  return (centavos / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
