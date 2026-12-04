import { LitElement, html } from 'lit';
import { REGRAS_2026, type Regras } from '../regras/2026.js';
import {
  NOMES_MESES,
  NOMES_MESES_CURTOS,
  calcularResumoAnual,
  formatarInputMoeda,
  formatarMoeda,
  gerarGuiasDas,
  parseMoedaParaCentavos,
  type EstadoApp,
  type TipoAtividade,
} from '../logica/calculos.js';
import {
  criarEstadoExemplo,
  criarEstadoInicial,
  importarBackupJson,
  serializarBackup,
} from '../logica/armazenamento.js';
import {
  iconeAlerta,
  iconeCheck,
  iconeDownload,
  iconeImpressora,
  iconeMarca,
} from './icones.js';

type AbaPainel = 'visao' | 'receitas' | 'das' | 'dasn' | 'valores';

export class MeiPainel extends LitElement {
  static override properties = {
    estado: { type: Object },
    aba: { state: true },
    toast: { state: true },
  };

  declare estado: EstadoApp;
  declare aba: AbaPainel;
  declare toast: string;

  private toastTimer: number | null = null;

  constructor() {
    super();
    this.estado = criarEstadoExemplo();
    this.aba = 'visao';
    this.toast = '';
  }

  override createRenderRoot(): HTMLElement {
    return this;
  }

  private emitirEstado(proximo: EstadoApp, aviso?: string): void {
    this.dispatchEvent(
      new CustomEvent('atualizar-estado', {
        bubbles: true,
        composed: true,
        detail: proximo,
      }),
    );
    if (aviso) this.mostrarToast(aviso);
  }

  private voltarLanding(): void {
    this.dispatchEvent(
      new CustomEvent('voltar-landing', { bubbles: true, composed: true }),
    );
  }

  private mostrarToast(mensagem: string): void {
    this.toast = mensagem;
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toast = '';
      this.toastTimer = null;
    }, 3200);
  }

  private atualizarLancamento(
    mes: number,
    campo: 'comercio' | 'servicos',
    valorTexto: string,
  ): void {
    const centavos = parseMoedaParaCentavos(valorTexto);
    const lancamentos = this.estado.lancamentos.map((item) =>
      item.mes === mes ? { ...item, [campo]: centavos } : item,
    );
    this.emitirEstado({
      ...this.estado,
      lancamentos,
      modoExemplo: false,
    });
  }

  private alternarDasPago(mes: number): void {
    const atual = Boolean(this.estado.dasPagos[mes]);
    const dasPagos = { ...this.estado.dasPagos, [mes]: !atual };
    this.emitirEstado(
      {
        ...this.estado,
        dasPagos,
        modoExemplo: false,
      },
      !atual
        ? `DAS de ${NOMES_MESES[mes - 1]} marcado como pago.`
        : `DAS de ${NOMES_MESES[mes - 1]} marcado como pendente.`,
    );
  }

  private atualizarPerfil(parcial: Partial<EstadoApp['perfil']>): void {
    this.emitirEstado({
      ...this.estado,
      perfil: { ...this.estado.perfil, ...parcial },
      modoExemplo: false,
    });
  }

  private atualizarRegra(parcial: Partial<Regras>): void {
    this.emitirEstado({
      ...this.estado,
      regras: { ...this.estado.regras, ...parcial },
    });
  }

  private restaurarRegras2026(): void {
    this.emitirEstado(
      {
        ...this.estado,
        regras: { ...REGRAS_2026, prazoDasn: { ...REGRAS_2026.prazoDasn } },
      },
      'Valores oficiais de 2026 restaurados.',
    );
  }

  private exportarBackup(): void {
    const json = serializarBackup(this.estado);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mei-em-dia-backup-${this.estado.regras.ano}.json`;
    link.click();
    URL.revokeObjectURL(url);
    this.mostrarToast('Backup JSON baixado.');
  }

  private async importarArquivo(e: Event): Promise<void> {
    const input = e.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    if (!arquivo) return;
    try {
      const texto = await arquivo.text();
      const novoEstado = importarBackupJson(texto);
      this.emitirEstado(novoEstado, 'Backup importado com sucesso.');
    } catch (erro) {
      const msg =
        erro instanceof Error ? erro.message : 'Não foi possível ler o arquivo.';
      this.mostrarToast(msg);
    } finally {
      input.value = '';
    }
  }

  private renderBannerSituacao(
    situacao: ReturnType<typeof calcularResumoAnual>['situacao'],
    resumo: ReturnType<typeof calcularResumoAnual>,
  ) {
    if (situacao === 'seguro') {
      return html`
        <div class="sim-alert ok">
          <strong>Dentro do limite (${resumo.percentualUsado.toFixed(1)}% usado)</strong><br />
          Você ainda tem <strong class="tabular">${formatarMoeda(resumo.saldoRestante)}</strong> de margem até o limite de
          <strong class="tabular">${formatarMoeda(resumo.limiteEfetivo)}</strong> em ${this.estado.regras.ano}.
        </div>
      `;
    }

    if (situacao === 'atencao') {
      return html`
        <div class="sim-alert warn">
          <strong>Faixa de atenção (${resumo.percentualUsado.toFixed(1)}% do limite)</strong><br />
          Restam <strong class="tabular">${formatarMoeda(resumo.saldoRestante)}</strong> para atingir o teto de
          <strong class="tabular">${formatarMoeda(resumo.limiteEfetivo)}</strong>. Acompanhe os próximos meses com cuidado.
        </div>
      `;
    }

    if (situacao === 'excesso_ate_20') {
      return html`
        <div class="sim-alert warn">
          <strong>Excesso de até 20% (${formatarMoeda(resumo.excesso)} acima do limite)</strong><br />
          Como o total ficou até ${formatarMoeda(resumo.limiteTolerancia)}, você deixa de ser MEI a partir de 1º de janeiro do ano seguinte e paga DAS complementar sobre o excesso. Procure um contador para orientar a transição.
        </div>
      `;
    }

    return html`
      <div class="sim-alert danger">
        <strong>Excesso acima de 20% (${formatarMoeda(resumo.excesso)} acima do limite)</strong><br />
        O total ultrapassou ${formatarMoeda(resumo.limiteTolerancia)}. Pela Lei Complementar 123/2006, o desenquadramento é retroativo ao início do ano. Procure um contador imediatamente.
      </div>
    `;
  }

  private renderVisaoGeral() {
    const resumo = calcularResumoAnual(
      this.estado.lancamentos,
      this.estado.perfil,
      this.estado.regras,
    );
    const guias = gerarGuiasDas(
      this.estado.perfil,
      this.estado.regras,
      this.estado.dasPagos,
    );
    const guiasAtivas = guias.filter((g) => g.ativo);
    const totalPagos = guiasAtivas.filter((g) => g.pago).length;
    const pctBarra = Math.min(100, resumo.percentualUsado);
    const maxMes = Math.max(
      ...this.estado.lancamentos.map((l) => l.comercio + l.servicos),
      this.estado.regras.limiteMensalAbertura,
    );

    const classeBarra =
      resumo.situacao === 'excesso_acima_20'
        ? 'danger'
        : resumo.situacao === 'seguro'
          ? ''
          : 'warn';

    return html`
      <div class="app-kpi-grid">
        <div class="app-card">
          <div class="app-card-label">Faturamento acumulado (${this.estado.regras.ano})</div>
          <div class="app-card-value tabular">${formatarMoeda(resumo.totalGeral)}</div>
          <div class="app-card-sub tabular">
            Saldo: ${formatarMoeda(resumo.saldoRestante)}
          </div>
        </div>

        <div class="app-card">
          <div class="app-card-label">
            Limite ${this.estado.perfil.abertoNoAno ? `proporcional (${resumo.mesesAtivos} meses)` : 'anual'}
          </div>
          <div class="app-card-value tabular">${formatarMoeda(resumo.limiteEfetivo)}</div>
          <div class="app-card-sub tabular">
            Tolerância +20%: ${formatarMoeda(resumo.limiteTolerancia)}
          </div>
        </div>

        <div class="app-card">
          <div class="app-card-label">Projeção para dezembro</div>
          <div class="app-card-value tabular">${formatarMoeda(resumo.projecaoAnual)}</div>
          <div class="app-card-sub tabular">
            Média lançada: ${formatarMoeda(resumo.mediaMensal)}/mês
          </div>
        </div>

        <div class="app-card">
          <div class="app-card-label">DAS mensal (${this.estado.regras.ano})</div>
          <div class="app-card-value tabular">${formatarMoeda(resumo.valorDasMensal)}</div>
          <div class="app-card-sub">
            Dia ${this.estado.regras.diaVencimentoDas} · ${totalPagos} de ${guiasAtivas.length} pagos
          </div>
        </div>
      </div>

      <div class="app-card app-section-gap">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:12px;">
          <h2 style="font-size:1.25rem; color:var(--brand);">Uso do limite em ${this.estado.regras.ano}</h2>
          <span class="tabular" style="font-weight:700; color:var(--ink);">
            ${resumo.percentualUsado.toFixed(1)}% utilizado
          </span>
        </div>

        <div class="meter-track" style="height:14px; margin-bottom:16px;">
          <div class="meter-fill ${classeBarra}" style="width: ${pctBarra.toFixed(1)}%"></div>
        </div>

        ${this.renderBannerSituacao(resumo.situacao, resumo)}
      </div>

      <div class="app-card app-section-gap">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:16px;">
          <div>
            <h2 style="font-size:1.25rem; color:var(--brand);">Faturamento mês a mês</h2>
            <p style="font-size:0.86rem; color:var(--ink-muted); margin-top:4px;">
              Referência média segura: <strong class="tabular">${formatarMoeda(this.estado.regras.limiteMensalAbertura)}/mês</strong>
            </p>
          </div>
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            @click=${() => (this.aba = 'receitas')}
          >
            Editar receitas
          </button>
        </div>

        <div class="mini-bars" style="height:130px; gap:8px;">
          ${this.estado.lancamentos.map((item, idx) => {
            const total = item.comercio + item.servicos;
            const altura = total > 0 ? Math.max(10, Math.round((total / maxMes) * 100)) : 5;
            const acimaMedia = total > this.estado.regras.limiteMensalAbertura;
            return html`
              <div
                class="mini-bar-col"
                title="${NOMES_MESES[idx]}: ${formatarMoeda(total)}"
              >
                <div
                  class="mini-bar ${total === 0 ? 'empty' : ''}"
                  style="height:${altura}%; background:${total === 0 ? '#dbe5df' : acimaMedia ? 'var(--warn)' : 'var(--accent)'};"
                ></div>
                <span class="mini-bar-lbl">${NOMES_MESES_CURTOS[idx]}</span>
              </div>
            `;
          })}
        </div>
      </div>
    `;
  }

  private renderReceitas() {
    const mesInicio = this.estado.perfil.abertoNoAno
      ? this.estado.perfil.mesAbertura
      : 1;
    const resumo = calcularResumoAnual(
      this.estado.lancamentos,
      this.estado.perfil,
      this.estado.regras,
    );

    return html`
      <div class="app-card" style="margin-bottom:16px; display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap;">
        <div>
          <h2 style="font-size:1.3rem; color:var(--brand);">Lançamentos mensais (${this.estado.regras.ano})</h2>
          <p style="font-size:0.9rem; color:var(--ink-muted); margin-top:4px;">
            Informe os valores em reais (ex.: 4.500,00). A separação entre Comércio/Indústria e Serviços já prepara a DASN-SIMEI.
          </p>
        </div>
        <div class="tabular" style="text-align:right;">
          <div style="font-size:0.82rem; color:var(--ink-muted);">Total acumulado</div>
          <strong style="font-size:1.35rem; color:var(--brand);">${formatarMoeda(resumo.totalGeral)}</strong>
        </div>
      </div>

      <div class="months-grid">
        ${this.estado.lancamentos.map((item) => {
          const inativo = item.mes < mesInicio;
          const nome = NOMES_MESES[item.mes - 1];
          return html`
            <div class="month-row ${inativo ? 'inactive' : ''}">
              <div class="month-name">
                ${nome}
                ${inativo
                  ? html`<div style="font-size:0.72rem; font-weight:500; color:var(--ink-muted);">Antes da abertura</div>`
                  : html`<div class="tabular" style="font-size:0.78rem; font-weight:500; color:var(--ink-muted);">
                      ${formatarMoeda(item.comercio + item.servicos)}
                    </div>`}
              </div>

              <div class="month-field">
                <label for="com-${item.mes}">Comércio / Ind. (R$)</label>
                <input
                  id="com-${item.mes}"
                  type="text"
                  inputmode="decimal"
                  placeholder="0,00"
                  ?disabled=${inativo}
                  .value=${formatarInputMoeda(item.comercio)}
                  @change=${(e: Event) =>
                    this.atualizarLancamento(
                      item.mes,
                      'comercio',
                      (e.target as HTMLInputElement).value,
                    )}
                />
              </div>

              <div class="month-field">
                <label for="srv-${item.mes}">Serviços (R$)</label>
                <input
                  id="srv-${item.mes}"
                  type="text"
                  inputmode="decimal"
                  placeholder="0,00"
                  ?disabled=${inativo}
                  .value=${formatarInputMoeda(item.servicos)}
                  @change=${(e: Event) =>
                    this.atualizarLancamento(
                      item.mes,
                      'servicos',
                      (e.target as HTMLInputElement).value,
                    )}
                />
              </div>
            </div>
          `;
        })}
      </div>
    `;
  }

  private renderDas() {
    const guias = gerarGuiasDas(
      this.estado.perfil,
      this.estado.regras,
      this.estado.dasPagos,
    );
    const ativas = guias.filter((g) => g.ativo);
    const pagas = ativas.filter((g) => g.pago);
    const totalPago = pagas.reduce((acc, g) => acc + g.valor, 0);
    const totalPendente = (ativas.length - pagas.length) * (ativas[0]?.valor ?? 0);

    return html`
      <div class="app-card" style="margin-bottom:16px; display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap;">
        <div>
          <h2 style="font-size:1.3rem; color:var(--brand);">Guias DAS (${this.estado.regras.ano})</h2>
          <p style="font-size:0.9rem; color:var(--ink-muted); margin-top:4px;">
            Vencimento no dia ${this.estado.regras.diaVencimentoDas} do mês seguinte (ou próximo dia útil). Emita a guia oficial pelo PGMEI no Portal do Empreendedor.
          </p>
        </div>
        <div class="tabular" style="display:flex; gap:18px; flex-wrap:wrap;">
          <div>
            <div style="font-size:0.78rem; color:var(--ink-muted);">Pago (${pagas.length}/${ativas.length})</div>
            <strong style="color:var(--accent);">${formatarMoeda(totalPago)}</strong>
          </div>
          <div>
            <div style="font-size:0.78rem; color:var(--ink-muted);">Pendente</div>
            <strong style="color:var(--warn);">${formatarMoeda(totalPendente)}</strong>
          </div>
        </div>
      </div>

      <div class="das-grid">
        ${guias.map((guia) => {
          const nome = NOMES_MESES[guia.mes - 1];
          const venc = `${String(guia.diaVencimento).padStart(2, '0')}/${String(guia.mesVencimento).padStart(2, '0')}/${guia.anoVencimento}`;
          return html`
            <article class="das-card ${guia.pago ? 'paid' : ''} ${!guia.ativo ? 'inactive' : ''}">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <strong>${nome}/${this.estado.regras.ano}</strong>
                <span class="status-pill ${!guia.ativo ? '' : guia.pago ? 'ok' : 'warn'}">
                  ${!guia.ativo ? 'Inativo' : guia.pago ? 'Pago' : 'Pendente'}
                </span>
              </div>
              <div class="tabular" style="font-size:1.25rem; font-family:var(--font-display); font-weight:700;">
                ${formatarMoeda(guia.valor)}
              </div>
              <div class="tabular" style="font-size:0.84rem; color:var(--ink-muted);">
                Vencimento: ${venc}
              </div>
              <button
                type="button"
                class="btn ${guia.pago ? 'btn-secondary' : 'btn-primary'} btn-sm"
                ?disabled=${!guia.ativo}
                @click=${() => this.alternarDasPago(guia.mes)}
              >
                ${guia.pago ? html`${iconeCheck(16)} Pago (desmarcar)` : 'Marcar como pago'}
              </button>
            </article>
          `;
        })}
      </div>
    `;
  }

  private renderDasn() {
    const resumo = calcularResumoAnual(
      this.estado.lancamentos,
      this.estado.perfil,
      this.estado.regras,
    );
    const prazo = `${String(this.estado.regras.prazoDasn.dia).padStart(2, '0')}/${String(this.estado.regras.prazoDasn.mes).padStart(2, '0')}/${this.estado.regras.ano + 1}`;

    return html`
      <div class="app-card">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:16px; flex-wrap:wrap; margin-bottom:20px;">
          <div>
            <h2 style="font-size:1.35rem; color:var(--brand);">
              Resumo para DASN-SIMEI — Ano-calendário ${this.estado.regras.ano}
            </h2>
            <p style="font-size:0.92rem; color:var(--ink-muted); margin-top:4px;">
              Prazo legal de entrega: <strong class="tabular">${prazo}</strong> no Portal do Empreendedor.
              ${this.estado.perfil.nomeNegocio ? ` Negócio: ${this.estado.perfil.nomeNegocio}.` : ''}
            </p>
          </div>
          <button
            type="button"
            class="btn btn-primary btn-sm no-print"
            @click=${() => window.print()}
          >
            ${iconeImpressora(16)} Imprimir / Salvar PDF
          </button>
        </div>

        <div class="dasn-grid">
          <div class="app-card" style="background:var(--bg);">
            <div class="app-card-label">1. Receita bruta — Comércio, indústria e transporte intermunicipal</div>
            <div class="app-card-value tabular">${formatarMoeda(resumo.totalComercio)}</div>
          </div>

          <div class="app-card" style="background:var(--bg);">
            <div class="app-card-label">2. Receita bruta — Prestação de serviços</div>
            <div class="app-card-value tabular">${formatarMoeda(resumo.totalServicos)}</div>
          </div>

          <div class="app-card" style="background:var(--accent-soft); border-color:#b2dec7;">
            <div class="app-card-label" style="color:#0e4f31;">3. Receita bruta total do ano</div>
            <div class="app-card-value tabular" style="color:#0d3b2e;">${formatarMoeda(resumo.totalGeral)}</div>
            <div class="app-card-sub tabular" style="color:#0e4f31;">
              Limite aplicável: ${formatarMoeda(resumo.limiteEfetivo)} (${resumo.percentualUsado.toFixed(1)}%)
            </div>
          </div>

          <div class="app-card" style="background:var(--bg);">
            <div class="app-card-label">4. Possuiu empregado durante o período?</div>
            <div class="app-card-value">${this.estado.perfil.possuiEmpregado ? 'Sim' : 'Não'}</div>
            <div class="app-card-sub">Ajustável na aba Valores</div>
          </div>
        </div>

        <div class="app-section-gap">
          ${this.renderBannerSituacao(resumo.situacao, resumo)}
        </div>
      </div>
    `;
  }

  private renderValores() {
    const r = this.estado.regras;
    const p = this.estado.perfil;

    return html`
      <div class="config-grid">
        <section class="app-card">
          <h2 style="font-size:1.25rem; color:var(--brand); margin-bottom:16px;">Perfil do seu MEI</h2>

          <div class="sim-controls">
            <div class="field-group">
              <label for="cfg-nome">Nome do negócio (opcional, salvo só neste aparelho)</label>
              <input
                id="cfg-nome"
                type="text"
                class="input-control"
                placeholder="Ex.: Oficina da Praça"
                .value=${p.nomeNegocio}
                @input=${(e: Event) =>
                  this.atualizarPerfil({
                    nomeNegocio: (e.target as HTMLInputElement).value,
                  })}
              />
            </div>

            <div class="field-group">
              <label for="cfg-atividade">Atividade principal</label>
              <select
                id="cfg-atividade"
                class="select-control"
                .value=${p.atividade}
                @change=${(e: Event) =>
                  this.atualizarPerfil({
                    atividade: (e.target as HTMLSelectElement).value as TipoAtividade,
                  })}
              >
                <option value="comercio">Comércio ou Indústria (INSS + ICMS)</option>
                <option value="servicos">Prestação de Serviços (INSS + ISS)</option>
                <option value="ambos">Comércio + Serviços (INSS + ICMS + ISS)</option>
              </select>
            </div>

            <div class="field-group">
              <label for="cfg-abertura">Data de abertura do CNPJ</label>
              <select
                id="cfg-abertura"
                class="select-control"
                .value=${p.abertoNoAno ? String(p.mesAbertura) : 'antes'}
                @change=${(e: Event) => {
                  const val = (e.target as HTMLSelectElement).value;
                  if (val === 'antes') {
                    this.atualizarPerfil({ abertoNoAno: false, mesAbertura: 1 });
                  } else {
                    this.atualizarPerfil({
                      abertoNoAno: true,
                      mesAbertura: Number(val),
                    });
                  }
                }}
              >
                <option value="antes">Antes de ${r.ano} (ano cheio · 12 meses)</option>
                ${NOMES_MESES.map(
                  (nome, idx) =>
                    html`<option value=${String(idx + 1)}>
                      Aberto em ${nome} de ${r.ano} (${12 - idx} meses proporcionais)
                    </option>`,
                )}
              </select>
            </div>

            <div class="field-group">
              <label style="display:flex; align-items:center; gap:10px; cursor:pointer;">
                <input
                  type="checkbox"
                  .checked=${p.possuiEmpregado}
                  @change=${(e: Event) =>
                    this.atualizarPerfil({
                      possuiEmpregado: (e.target as HTMLInputElement).checked,
                    })}
                />
                <span>Possuiu empregado registrado em ${r.ano} (para DASN-SIMEI)</span>
              </label>
            </div>
          </div>

          <hr style="border:none; border-top:1px solid var(--border); margin:24px 0;" />

          <h3 style="font-size:1.1rem; color:var(--brand); margin-bottom:12px;">Backup local e dados</h3>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            <button type="button" class="btn btn-primary btn-sm" @click=${this.exportarBackup}>
              ${iconeDownload(16)} Exportar JSON
            </button>

            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              Importar JSON
              <input
                type="file"
                accept="application/json,.json"
                class="sr-only"
                @change=${this.importarArquivo}
              />
            </label>

            <button
              type="button"
              class="btn btn-secondary btn-sm"
              @click=${() =>
                this.emitirEstado(
                  criarEstadoExemplo(),
                  'Dados fictícios de exemplo carregados.',
                )}
            >
              Carregar exemplo
            </button>

            <button
              type="button"
              class="btn btn-secondary btn-sm"
              @click=${() =>
                this.emitirEstado(
                  criarEstadoInicial(),
                  'Todos os lançamentos foram zerados.',
                )}
            >
              Zerar tudo
            </button>
          </div>
        </section>

        <section class="app-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:8px;">
            <h2 style="font-size:1.25rem; color:var(--brand);">Valores oficiais (${r.ano})</h2>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              @click=${this.restaurarRegras2026}
            >
              Restaurar 2026
            </button>
          </div>
          <p style="font-size:0.86rem; color:var(--ink-muted); margin-bottom:18px;">
            Valores pré-preenchidos com a tabela oficial de 2026. Confira sempre no Portal do Empreendedor e edite abaixo se houver mudança de lei ou salário mínimo.
          </p>

          <div class="form-grid-2">
            <div class="field-group">
              <label for="reg-sm">Salário mínimo (R$)</label>
              <input
                id="reg-sm"
                type="text"
                inputmode="decimal"
                class="input-control tabular"
                .value=${formatarInputMoeda(r.salarioMinimo)}
                @change=${(e: Event) => {
                  const val = parseMoedaParaCentavos((e.target as HTMLInputElement).value);
                  if (val > 0) this.atualizarRegra({ salarioMinimo: val });
                }}
              />
            </div>

            <div class="field-group">
              <label for="reg-inss">INSS do MEI (%)</label>
              <input
                id="reg-inss"
                type="number"
                step="0.5"
                min="1"
                max="30"
                class="input-control tabular"
                .value=${String(r.inssPercentual)}
                @change=${(e: Event) => {
                  const val = Number((e.target as HTMLInputElement).value);
                  if (Number.isFinite(val) && val > 0) {
                    this.atualizarRegra({ inssPercentual: val });
                  }
                }}
              />
            </div>

            <div class="field-group">
              <label for="reg-icms">ICMS fixo (R$)</label>
              <input
                id="reg-icms"
                type="text"
                inputmode="decimal"
                class="input-control tabular"
                .value=${formatarInputMoeda(r.icms)}
                @change=${(e: Event) =>
                  this.atualizarRegra({
                    icms: parseMoedaParaCentavos((e.target as HTMLInputElement).value),
                  })}
              />
            </div>

            <div class="field-group">
              <label for="reg-iss">ISS fixo (R$)</label>
              <input
                id="reg-iss"
                type="text"
                inputmode="decimal"
                class="input-control tabular"
                .value=${formatarInputMoeda(r.iss)}
                @change=${(e: Event) =>
                  this.atualizarRegra({
                    iss: parseMoedaParaCentavos((e.target as HTMLInputElement).value),
                  })}
              />
            </div>

            <div class="field-group">
              <label for="reg-limite">Limite anual (R$)</label>
              <input
                id="reg-limite"
                type="text"
                inputmode="decimal"
                class="input-control tabular"
                .value=${formatarInputMoeda(r.limiteAnual)}
                @change=${(e: Event) => {
                  const val = parseMoedaParaCentavos((e.target as HTMLInputElement).value);
                  if (val > 0) this.atualizarRegra({ limiteAnual: val });
                }}
              />
            </div>

            <div class="field-group">
              <label for="reg-mensal">Limite mensal abertura (R$)</label>
              <input
                id="reg-mensal"
                type="text"
                inputmode="decimal"
                class="input-control tabular"
                .value=${formatarInputMoeda(r.limiteMensalAbertura)}
                @change=${(e: Event) => {
                  const val = parseMoedaParaCentavos((e.target as HTMLInputElement).value);
                  if (val > 0) this.atualizarRegra({ limiteMensalAbertura: val });
                }}
              />
            </div>
          </div>
        </section>
      </div>
    `;
  }

  override render() {
    return html`
      <div class="app-shell">
        <header class="app-topbar">
          <div class="app-topbar-inner">
            <button
              type="button"
              class="brand-link"
              style="background:none; border:none; cursor:pointer; padding:0;"
              @click=${this.voltarLanding}
            >
              ${iconeMarca()}
              <span>MEI em Dia</span>
            </button>

            <nav class="app-tabs" aria-label="Abas do painel">
              <button
                type="button"
                class="app-tab ${this.aba === 'visao' ? 'active' : ''}"
                @click=${() => (this.aba = 'visao')}
              >
                Visão geral
              </button>
              <button
                type="button"
                class="app-tab ${this.aba === 'receitas' ? 'active' : ''}"
                @click=${() => (this.aba = 'receitas')}
              >
                Receitas
              </button>
              <button
                type="button"
                class="app-tab ${this.aba === 'das' ? 'active' : ''}"
                @click=${() => (this.aba = 'das')}
              >
                Guias DAS
              </button>
              <button
                type="button"
                class="app-tab ${this.aba === 'dasn' ? 'active' : ''}"
                @click=${() => (this.aba = 'dasn')}
              >
                DASN-SIMEI
              </button>
              <button
                type="button"
                class="app-tab ${this.aba === 'valores' ? 'active' : ''}"
                @click=${() => (this.aba = 'valores')}
              >
                Valores
              </button>
            </nav>

            <button
              type="button"
              class="btn btn-secondary btn-sm"
              @click=${this.voltarLanding}
            >
              Início
            </button>
          </div>
        </header>

        <main class="app-main">
          ${this.estado.modoExemplo
            ? html`
                <div class="demo-banner" role="status">
                  <span>
                    <strong>Modo demonstração:</strong> você está vendo dados fictícios do
                    <em>Ateliê Serra Clara</em>. Qualquer edição salva automaticamente no seu navegador.
                  </span>
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    @click=${() =>
                      this.emitirEstado(
                        criarEstadoInicial(),
                        'Painel zerado. Pronto para os seus dados.',
                      )}
                  >
                    Zerar e usar meus dados
                  </button>
                </div>
              `
            : ''}

          ${this.aba === 'visao'
            ? this.renderVisaoGeral()
            : this.aba === 'receitas'
              ? this.renderReceitas()
              : this.aba === 'das'
                ? this.renderDas()
                : this.aba === 'dasn'
                  ? this.renderDasn()
                  : this.renderValores()}

          <div class="mandatory-notice no-print" role="note">
            ${iconeAlerta(20)}
            <div>
              <strong>Aviso obrigatório</strong>
              MEI não cobre atividade de desenvolvimento de software — conferir a lista oficial de ocupações permitidas no
              <a
                href="https://www.gov.br/empresas-e-negocios/pt-br/empreendedor/quero-ser-mei/atividades-permitidas"
                target="_blank"
                rel="noopener noreferrer"
              >Portal do Empreendedor</a>.
              MEI caminhoneiro está fora do escopo. Confira sempre os valores oficiais no Portal do Empreendedor.
            </div>
          </div>
        </main>

        ${this.toast
          ? html`<div class="toast" role="status" aria-live="polite">${this.toast}</div>`
          : ''}
      </div>
    `;
  }
}

customElements.define('mei-painel', MeiPainel);
