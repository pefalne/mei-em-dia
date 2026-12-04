import { REGRAS_2026, type Regras } from '../regras/2026.js';
import type { EstadoApp, LancamentoMensal, PerfilMei, TipoAtividade } from './calculos.js';

export const CHAVE_STORAGE = 'mei-em-dia:v1';

export function criarLancamentosVazios(): LancamentoMensal[] {
  return Array.from({ length: 12 }, (_, idx) => ({
    mes: idx + 1,
    comercio: 0,
    servicos: 0,
  }));
}

export function criarEstadoInicial(): EstadoApp {
  return {
    versao: 1,
    perfil: {
      nomeNegocio: '',
      atividade: 'servicos',
      abertoNoAno: false,
      mesAbertura: 1,
      possuiEmpregado: false,
    },
    regras: { ...REGRAS_2026, prazoDasn: { ...REGRAS_2026.prazoDasn } },
    lancamentos: criarLancamentosVazios(),
    dasPagos: {},
    modoExemplo: false,
  };
}

/**
 * Conjunto fictício de demonstração para o visitante testar o painel sem
 * precisar digitar tudo do zero. Sempre sinalizado como exemplo na interface.
 */
export function criarEstadoExemplo(): EstadoApp {
  const lancamentos: LancamentoMensal[] = [
    { mes: 1, comercio: 140_000, servicos: 420_000 },
    { mes: 2, comercio: 115_000, servicos: 390_000 },
    { mes: 3, comercio: 160_000, servicos: 485_000 },
    { mes: 4, comercio: 130_000, servicos: 460_000 },
    { mes: 5, comercio: 175_000, servicos: 510_000 },
    { mes: 6, comercio: 190_000, servicos: 530_000 },
    { mes: 7, comercio: 155_000, servicos: 470_000 },
    { mes: 8, comercio: 165_000, servicos: 495_000 },
    { mes: 9, comercio: 180_000, servicos: 520_000 },
    { mes: 10, comercio: 145_000, servicos: 455_000 },
    { mes: 11, comercio: 210_000, servicos: 560_000 },
    { mes: 12, comercio: 0, servicos: 0 },
  ];

  return {
    versao: 1,
    perfil: {
      nomeNegocio: 'Ateliê Serra Clara (exemplo fictício)',
      atividade: 'ambos',
      abertoNoAno: false,
      mesAbertura: 1,
      possuiEmpregado: false,
    },
    regras: { ...REGRAS_2026, prazoDasn: { ...REGRAS_2026.prazoDasn } },
    lancamentos,
    dasPagos: {
      1: true,
      2: true,
      3: true,
      4: true,
      5: true,
      6: true,
      7: true,
      8: true,
      9: true,
      10: true,
      11: false,
      12: false,
    },
    modoExemplo: true,
  };
}

function validarAtividade(valor: unknown): TipoAtividade {
  if (valor === 'comercio' || valor === 'servicos' || valor === 'ambos') {
    return valor;
  }
  return 'servicos';
}

function numeroPositivo(valor: unknown, padrao: number): number {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0) {
    return padrao;
  }
  return Math.round(valor);
}

/**
 * Valida e normaliza um JSON importado ou lido do localStorage.
 * Lança erro descritivo se o formato for irreconhecível.
 */
export function validarEstadoImportado(bruto: unknown): EstadoApp {
  if (!bruto || typeof bruto !== 'object') {
    throw new Error('O arquivo não contém um objeto de backup válido.');
  }

  const obj = bruto as Record<string, unknown>;
  const base = criarEstadoInicial();

  const p = (obj['perfil'] ?? {}) as Record<string, unknown>;
  const perfil: PerfilMei = {
    nomeNegocio:
      typeof p['nomeNegocio'] === 'string'
        ? p['nomeNegocio'].slice(0, 80)
        : base.perfil.nomeNegocio,
    atividade: validarAtividade(p['atividade']),
    abertoNoAno: Boolean(p['abertoNoAno']),
    mesAbertura: Math.min(
      12,
      Math.max(1, numeroPositivo(p['mesAbertura'], 1)),
    ),
    possuiEmpregado: Boolean(p['possuiEmpregado']),
  };

  const r = (obj['regras'] ?? {}) as Record<string, unknown>;
  const prazo = (r['prazoDasn'] ?? {}) as Record<string, unknown>;
  const regras: Regras = {
    ano: numeroPositivo(r['ano'], REGRAS_2026.ano) || REGRAS_2026.ano,
    salarioMinimo:
      numeroPositivo(r['salarioMinimo'], REGRAS_2026.salarioMinimo) ||
      REGRAS_2026.salarioMinimo,
    inssPercentual:
      typeof r['inssPercentual'] === 'number' &&
      Number.isFinite(r['inssPercentual']) &&
      r['inssPercentual'] > 0 &&
      r['inssPercentual'] <= 100
        ? r['inssPercentual']
        : REGRAS_2026.inssPercentual,
    icms: numeroPositivo(r['icms'], REGRAS_2026.icms),
    iss: numeroPositivo(r['iss'], REGRAS_2026.iss),
    limiteAnual:
      numeroPositivo(r['limiteAnual'], REGRAS_2026.limiteAnual) ||
      REGRAS_2026.limiteAnual,
    limiteMensalAbertura:
      numeroPositivo(
        r['limiteMensalAbertura'],
        REGRAS_2026.limiteMensalAbertura,
      ) || REGRAS_2026.limiteMensalAbertura,
    toleranciaPercentual:
      typeof r['toleranciaPercentual'] === 'number' &&
      Number.isFinite(r['toleranciaPercentual']) &&
      r['toleranciaPercentual'] >= 0 &&
      r['toleranciaPercentual'] <= 100
        ? r['toleranciaPercentual']
        : REGRAS_2026.toleranciaPercentual,
    diaVencimentoDas: Math.min(
      28,
      Math.max(1, numeroPositivo(r['diaVencimentoDas'], REGRAS_2026.diaVencimentoDas)),
    ),
    prazoDasn: {
      dia: Math.min(31, Math.max(1, numeroPositivo(prazo['dia'], REGRAS_2026.prazoDasn.dia))),
      mes: Math.min(12, Math.max(1, numeroPositivo(prazo['mes'], REGRAS_2026.prazoDasn.mes))),
    },
  };

  const lancamentos = criarLancamentosVazios();
  if (Array.isArray(obj['lancamentos'])) {
    for (const item of obj['lancamentos']) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const mes = numeroPositivo(rec['mes'], 0);
      if (mes >= 1 && mes <= 12) {
        lancamentos[mes - 1] = {
          mes,
          comercio: numeroPositivo(rec['comercio'], 0),
          servicos: numeroPositivo(rec['servicos'], 0),
        };
      }
    }
  }

  const dasPagos: Record<number, boolean> = {};
  if (obj['dasPagos'] && typeof obj['dasPagos'] === 'object') {
    const mapa = obj['dasPagos'] as Record<string, unknown>;
    for (let mes = 1; mes <= 12; mes++) {
      if (mapa[String(mes)] === true) {
        dasPagos[mes] = true;
      }
    }
  }

  return {
    versao: 1,
    perfil,
    regras,
    lancamentos,
    dasPagos,
    modoExemplo: Boolean(obj['modoExemplo']),
  };
}

export function carregarEstado(storage: Storage = window.localStorage): EstadoApp {
  try {
    const salvo = storage.getItem(CHAVE_STORAGE);
    if (!salvo) return criarEstadoExemplo();
    const parsed: unknown = JSON.parse(salvo);
    return validarEstadoImportado(parsed);
  } catch {
    return criarEstadoExemplo();
  }
}

export function salvarEstado(
  estado: EstadoApp,
  storage: Storage = window.localStorage,
): void {
  try {
    storage.setItem(CHAVE_STORAGE, JSON.stringify(estado));
  } catch {
    // Ignora falha de quota em modo privado do navegador
  }
}

export function serializarBackup(estado: EstadoApp): string {
  return JSON.stringify(estado, null, 2);
}

export function importarBackupJson(conteudo: string): EstadoApp {
  let parsed: unknown;
  try {
    parsed = JSON.parse(conteudo);
  } catch {
    throw new Error('Arquivo JSON inválido. Verifique se o backup não foi alterado.');
  }
  const estado = validarEstadoImportado(parsed);
  return { ...estado, modoExemplo: false };
}
