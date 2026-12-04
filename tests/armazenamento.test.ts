import { beforeEach, describe, expect, it } from 'vitest';
import {
  CHAVE_STORAGE,
  carregarEstado,
  criarEstadoExemplo,
  criarEstadoInicial,
  importarBackupJson,
  salvarEstado,
  serializarBackup,
} from '../src/logica/armazenamento.js';

describe('Persistência local e backup JSON', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('carrega estado de exemplo na primeira visita', () => {
    const estado = carregarEstado();
    expect(estado.modoExemplo).toBe(true);
    expect(estado.lancamentos).toHaveLength(12);
    expect(estado.perfil.atividade).toBe('ambos');
  });

  it('salva e recarrega o estado personalizado do localStorage', () => {
    const inicial = criarEstadoInicial();
    inicial.perfil.nomeNegocio = 'Barbearia Central';
    inicial.perfil.atividade = 'servicos';
    inicial.lancamentos[0] = { mes: 1, comercio: 0, servicos: 450_000 };
    inicial.dasPagos[1] = true;

    salvarEstado(inicial);
    const lido = carregarEstado();

    expect(lido.modoExemplo).toBe(false);
    expect(lido.perfil.nomeNegocio).toBe('Barbearia Central');
    expect(lido.lancamentos[0]?.servicos).toBe(450_000);
    expect(lido.dasPagos[1]).toBe(true);
  });

  it('exporta e importa backup JSON desativando o modo exemplo', () => {
    const exemplo = criarEstadoExemplo();
    const json = serializarBackup(exemplo);
    const importado = importarBackupJson(json);

    expect(importado.modoExemplo).toBe(false);
    expect(importado.lancamentos[0]?.comercio).toBe(140_000);
    expect(importado.dasPagos[10]).toBe(true);
  });

  it('rejeita JSON inválido ou malformado com mensagem clara', () => {
    expect(() => importarBackupJson('{invalido')).toThrow(/JSON inválido/i);
    expect(() => importarBackupJson('null')).toThrow(/backup válido/i);
  });

  it('recupera sem quebrar se o localStorage estiver corrompido', () => {
    window.localStorage.setItem(CHAVE_STORAGE, '{{{corrompido');
    const estado = carregarEstado();
    expect(estado.modoExemplo).toBe(true);
  });
});
