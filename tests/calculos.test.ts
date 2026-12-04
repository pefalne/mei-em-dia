import { describe, expect, it } from 'vitest';
import { REGRAS_2026 } from '../src/regras/2026.js';
import {
  calcularDas,
  calcularInss,
  calcularLimiteEfetivo,
  calcularMesesAtivos,
  calcularResumoAnual,
  classificarSituacao,
  formatarMoeda,
  gerarGuiasDas,
  parseMoedaParaCentavos,
  type LancamentoMensal,
  type PerfilMei,
} from '../src/logica/calculos.js';

describe('Cálculos oficiais do MEI 2026', () => {
  it('calcula o INSS 2026 como 5% do salário mínimo de R$ 1.621,00', () => {
    expect(calcularInss(REGRAS_2026)).toBe(8_105);
  });

  it('calcula os valores exatos do DAS 2026 por tipo de atividade', () => {
    expect(calcularDas('comercio', REGRAS_2026)).toBe(8_205); // R$ 82,05
    expect(calcularDas('servicos', REGRAS_2026)).toBe(8_605); // R$ 86,05
    expect(calcularDas('ambos', REGRAS_2026)).toBe(8_705); // R$ 87,05
  });

  it('recalcula o DAS quando o usuário edita o salário mínimo nas configurações', () => {
    const regrasCustom = { ...REGRAS_2026, salarioMinimo: 170_000 };
    expect(calcularInss(regrasCustom)).toBe(8_500);
    expect(calcularDas('servicos', regrasCustom)).toBe(9_000);
  });
});

describe('Limite anual e proporcional de abertura', () => {
  it('usa R$ 81.000,00 para CNPJ aberto antes do ano', () => {
    expect(calcularMesesAtivos(false, 6)).toBe(12);
    expect(calcularLimiteEfetivo(false, 6, REGRAS_2026)).toBe(8_100_000);
  });

  it('calcula limite proporcional incluindo o mês de abertura', () => {
    // Aberto em julho: jul, ago, set, out, nov, dez = 6 meses * R$ 6.750 = R$ 40.500
    expect(calcularMesesAtivos(true, 7)).toBe(6);
    expect(calcularLimiteEfetivo(true, 7, REGRAS_2026)).toBe(4_050_000);

    // Aberto em dezembro: 1 mês = R$ 6.750
    expect(calcularMesesAtivos(true, 12)).toBe(1);
    expect(calcularLimiteEfetivo(true, 12, REGRAS_2026)).toBe(675_000);

    // Aberto em janeiro: 12 meses = R$ 81.000
    expect(calcularMesesAtivos(true, 1)).toBe(12);
    expect(calcularLimiteEfetivo(true, 1, REGRAS_2026)).toBe(8_100_000);
  });
});

describe('Classificação de limite e tolerância de 20%', () => {
  it('classifica corretamente seguro, atenção, excesso até 20% e acima de 20%', () => {
    const limite = 8_100_000;
    expect(classificarSituacao(5_000_000, limite)).toBe('seguro');
    expect(classificarSituacao(6_480_000, limite)).toBe('atencao'); // 80% exato
    expect(classificarSituacao(8_100_000, limite)).toBe('atencao'); // 100% exato
    expect(classificarSituacao(8_100_001, limite)).toBe('excesso_ate_20');
    expect(classificarSituacao(9_720_000, limite)).toBe('excesso_ate_20'); // 120% exato
    expect(classificarSituacao(9_720_001, limite)).toBe('excesso_acima_20');
  });
});

describe('Resumo anual e projeção', () => {
  const perfil: PerfilMei = {
    nomeNegocio: 'Teste',
    atividade: 'ambos',
    abertoNoAno: false,
    mesAbertura: 1,
    possuiEmpregado: false,
  };

  it('soma comércio e serviços, calcula saldo e projeção anual', () => {
    const lancamentos: LancamentoMensal[] = [
      { mes: 1, comercio: 200_000, servicos: 400_000 },
      { mes: 2, comercio: 300_000, servicos: 500_000 },
    ];
    const resumo = calcularResumoAnual(lancamentos, perfil, REGRAS_2026);
    expect(resumo.totalComercio).toBe(500_000);
    expect(resumo.totalServicos).toBe(900_000);
    expect(resumo.totalGeral).toBe(1_400_000);
    expect(resumo.saldoRestante).toBe(6_700_000);
    expect(resumo.mediaMensal).toBe(700_000);
    expect(resumo.projecaoAnual).toBe(8_400_000); // > 8.100.000 => excesso_ate_20
    expect(resumo.situacao).toBe('seguro');
    expect(resumo.situacaoProjetada).toBe('excesso_ate_20');
    expect(resumo.valorDasMensal).toBe(8_705);
  });

  it('ignora lançamentos anteriores ao mês de abertura proporcional', () => {
    const perfilAbertoJulho: PerfilMei = {
      ...perfil,
      abertoNoAno: true,
      mesAbertura: 7,
    };
    const lancamentos: LancamentoMensal[] = [
      { mes: 6, comercio: 999_000, servicos: 0 },
      { mes: 7, comercio: 100_000, servicos: 200_000 },
    ];
    const resumo = calcularResumoAnual(lancamentos, perfilAbertoJulho, REGRAS_2026);
    expect(resumo.totalGeral).toBe(300_000);
    expect(resumo.limiteEfetivo).toBe(4_050_000);
    expect(resumo.mesesAtivos).toBe(6);
  });
});

describe('Guias DAS mensais', () => {
  it('gera 12 guias com vencimento no dia 20 do mês seguinte (dezembro vence em jan/2027)', () => {
    const perfil: PerfilMei = {
      nomeNegocio: '',
      atividade: 'servicos',
      abertoNoAno: true,
      mesAbertura: 4,
      possuiEmpregado: false,
    };
    const guias = gerarGuiasDas(perfil, REGRAS_2026, { 4: true });
    expect(guias).toHaveLength(12);
    expect(guias[0]?.ativo).toBe(false);
    expect(guias[3]?.ativo).toBe(true);
    expect(guias[3]?.pago).toBe(true);
    expect(guias[3]?.mesVencimento).toBe(5);
    expect(guias[3]?.anoVencimento).toBe(2026);
    expect(guias[11]?.mesVencimento).toBe(1);
    expect(guias[11]?.anoVencimento).toBe(2027);
    expect(guias[11]?.valor).toBe(8_605);
  });
});

describe('Conversão e formatação de moeda pt-BR', () => {
  it('converte entradas em reais para centavos', () => {
    expect(parseMoedaParaCentavos('1.250,50')).toBe(125_050);
    expect(parseMoedaParaCentavos('86,05')).toBe(8_605);
    expect(parseMoedaParaCentavos('5000')).toBe(500_000);
    expect(parseMoedaParaCentavos('R$ 3.400,00')).toBe(340_000);
    expect(parseMoedaParaCentavos('')).toBe(0);
    expect(parseMoedaParaCentavos('abc')).toBe(0);
  });

  it('formata centavos em BRL', () => {
    expect(formatarMoeda(8_605)).toMatch(/86,05/);
    expect(formatarMoeda(8_100_000)).toMatch(/81\.000,00/);
  });
});
