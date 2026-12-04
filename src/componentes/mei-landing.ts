import { LitElement, html } from 'lit';
import { REGRAS_2026 } from '../regras/2026.js';
import {
  NOMES_MESES,
  NOMES_MESES_CURTOS,
  calcularDas,
  calcularLimiteEfetivo,
  calcularMesesAtivos,
  calcularResumoAnual,
  classificarSituacao,
  formatarMoeda,
  type TipoAtividade,
} from '../logica/calculos.js';
import { criarEstadoExemplo } from '../logica/armazenamento.js';
import {
  iconeAlerta,
  iconeCalendario,
  iconeCheck,
  iconeDocumento,
  iconeEscudo,
  iconeFechar,
  iconeMarca,
  iconeMenu,
  iconeSetaBaixo,
  iconeSliders,
} from './icones.js';

interface ItemFaq {
  pergunta: string;
  resposta: string;
}

const FAQ_ITENS: readonly ItemFaq[] = [
  {
    pergunta: 'Os valores do DAS de 2026 estão atualizados?',
    resposta:
      'Sim. O app usa o salário mínimo de 2026 (R$ 1.621,00), com INSS de 5% (R$ 81,05), mais R$ 1,00 de ICMS para comércio/indústria (total R$ 82,05), R$ 5,00 de ISS para serviços (total R$ 86,05) ou R$ 6,00 para quem exerce ambos (total R$ 87,05). Todos esses campos podem ser ajustados na aba Valores caso haja mudança oficial.',
  },
  {
    pergunta: 'Abri meu MEI no meio do ano. Meu limite ainda é de R$ 81.000?',
    resposta:
      'Não. No ano de abertura, o limite é proporcional aos meses de atividade, contando o mês em que o CNPJ foi aberto: R$ 6.750,00 multiplicado pelo número de meses até dezembro. O simulador e o painel fazem esse cálculo automaticamente.',
  },
  {
    pergunta: 'O que acontece se eu faturar acima do limite?',
    resposta:
      'Se o excesso for de até 20% (até R$ 97.200,00 no ano cheio), você continua como MEI até dezembro, paga um DAS complementar sobre o valor excedente e passa a recolher como microempresa a partir de 1º de janeiro do ano seguinte. Acima de 20%, o desenquadramento é retroativo ao início do ano. Nos dois casos, procure um contador.',
  },
  {
    pergunta: 'Meus dados financeiros ficam salvos em algum servidor?',
    resposta:
      'Não. Tudo fica gravado apenas no armazenamento local (localStorage) do seu navegador. Nenhum dado de faturamento é enviado pela internet. Na aba Valores você pode exportar um arquivo JSON de backup e importar em outro dispositivo quando quiser.',
  },
  {
    pergunta: 'Qual é o prazo da declaração anual (DASN-SIMEI)?',
    resposta:
      'A DASN-SIMEI referente ao ano-calendário de 2026 deve ser entregue até 31 de maio de 2027 no Portal do Empreendedor. O painel já soma separadamente a receita de comércio/indústria e a de serviços para facilitar o preenchimento.',
  },
  {
    pergunta: 'Posso usar este app se trabalho com desenvolvimento de software ou sou MEI caminhoneiro?',
    resposta:
      'MEI não cobre atividade de desenvolvimento de software — confira a lista oficial de ocupações permitidas no Portal do Empreendedor. Além disso, o MEI caminhoneiro possui regras e limites próprios e está fora do escopo desta ferramenta.',
  },
];

export class MeiLanding extends LitElement {
  static override properties = {
    abaComo: { state: true },
    faqAberto: { state: true },
    menuAberto: { state: true },
    rolou: { state: true },
    simAtividade: { state: true },
    simAbertoNoAno: { state: true },
    simMesAbertura: { state: true },
    simMediaMensalReais: { state: true },
  };

  declare abaComo: number;
  declare faqAberto: number | null;
  declare menuAberto: boolean;
  declare rolou: boolean;
  declare simAtividade: TipoAtividade;
  declare simAbertoNoAno: boolean;
  declare simMesAbertura: number;
  declare simMediaMensalReais: number;

  private readonly exemplo = criarEstadoExemplo();
  private onScrollBound = () => {
    this.rolou = window.scrollY > 18;
  };
  private observer: IntersectionObserver | null = null;

  constructor() {
    super();
    this.abaComo = 0;
    this.faqAberto = 0;
    this.menuAberto = false;
    this.rolou = false;
    this.simAtividade = 'servicos';
    this.simAbertoNoAno = false;
    this.simMesAbertura = 4;
    this.simMediaMensalReais = 6200;
  }

  override createRenderRoot(): HTMLElement {
    return this;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener('scroll', this.onScrollBound, { passive: true });
    this.onScrollBound();
  }

  override firstUpdated(): void {
    if (typeof IntersectionObserver === 'undefined') {
      this.querySelectorAll('.reveal').forEach((el) =>
        el.classList.add('is-visible'),
      );
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            this.observer?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08 },
    );

    this.querySelectorAll('.reveal').forEach((el) => {
      this.observer?.observe(el);
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('scroll', this.onScrollBound);
    this.observer?.disconnect();
  }

  private abrirApp(configSimulador = false): void {
    const detail = configSimulador
      ? {
          atividade: this.simAtividade,
          abertoNoAno: this.simAbertoNoAno,
          mesAbertura: this.simMesAbertura,
        }
      : null;

    this.dispatchEvent(
      new CustomEvent('abrir-app', {
        bubbles: true,
        composed: true,
        detail,
      }),
    );
  }

  private renderTelaHero() {
    const resumo = calcularResumoAnual(
      this.exemplo.lancamentos,
      this.exemplo.perfil,
      REGRAS_2026,
    );
    const maxMes = Math.max(
      ...this.exemplo.lancamentos.map((l) => l.comercio + l.servicos),
      1,
    );
    const pctBarra = Math.min(100, resumo.percentualUsado);

    return html`
      <div class="browser-frame" aria-label="Prévia do painel MEI em Dia com dados fictícios">
        <div class="browser-bar">
          <div class="browser-dots" aria-hidden="true">
            <span></span><span></span><span></span>
          </div>
          <span class="browser-url">mei-em-dia · 100% no navegador</span>
          <span class="browser-badge">Exemplo fictício</span>
        </div>

        <div class="hero-screen">
          <div class="screen-top">
            <div>
              <div class="screen-biz">Ateliê Serra Clara</div>
              <div class="screen-sub">Comércio + Serviços · Ano-calendário 2026</div>
            </div>
            <span class="status-pill warn">${resumo.percentualUsado.toFixed(1).replace('.', ',')}% do limite</span>
          </div>

          <div class="screen-kpis">
            <div class="mini-kpi">
              <div class="mini-kpi-label">Faturamento acumulado</div>
              <div class="mini-kpi-val tabular">${formatarMoeda(resumo.totalGeral)}</div>
              <div class="mini-kpi-note tabular">
                Saldo: ${formatarMoeda(resumo.saldoRestante)}
              </div>
            </div>
            <div class="mini-kpi">
              <div class="mini-kpi-label">DAS mensal 2026</div>
              <div class="mini-kpi-val tabular">${formatarMoeda(resumo.valorDasMensal)}</div>
              <div class="mini-kpi-note">Vencimento dia 20 · 10 de 12 pagos</div>
            </div>
          </div>

          <div class="meter-box">
            <div class="meter-head">
              <span>Limite anual 2026</span>
              <strong class="tabular">
                ${formatarMoeda(resumo.totalGeral)} / ${formatarMoeda(resumo.limiteEfetivo)}
              </strong>
            </div>
            <div class="meter-track" role="img" aria-label="86,5 por cento do limite anual utilizado">
              <div class="meter-fill warn" style="width: ${pctBarra.toFixed(1)}%"></div>
            </div>

            <div class="mini-bars" aria-hidden="true">
              ${this.exemplo.lancamentos.map((item, idx) => {
                const soma = item.comercio + item.servicos;
                const altura = soma > 0 ? Math.max(16, Math.round((soma / maxMes) * 100)) : 10;
                return html`
                  <div class="mini-bar-col">
                    <div
                      class="mini-bar ${soma === 0 ? 'empty' : ''}"
                      style="height: ${altura}%"
                    ></div>
                    <span class="mini-bar-lbl">${NOMES_MESES_CURTOS[idx]}</span>
                  </div>
                `;
              })}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderTelaComoFunciona() {
    if (this.abaComo === 0) {
      const resumo = calcularResumoAnual(
        this.exemplo.lancamentos,
        this.exemplo.perfil,
        REGRAS_2026,
      );
      const ultimos = this.exemplo.lancamentos.slice(7, 11);
      return html`
        <div class="how-stage-bar">
          <span>Aba Receitas · Ateliê Serra Clara (exemplo fictício)</span>
          <span class="tabular">Total até nov: ${formatarMoeda(resumo.totalGeral)}</span>
        </div>
        <div class="how-stage-body">
          <table class="preview-table">
            <thead>
              <tr>
                <th>Mês</th>
                <th class="num">Comércio / Ind.</th>
                <th class="num">Serviços</th>
                <th class="num">Total do mês</th>
              </tr>
            </thead>
            <tbody>
              ${ultimos.map(
                (item) => html`
                  <tr>
                    <td><strong>${NOMES_MESES[item.mes - 1]}</strong></td>
                    <td class="num tabular">${formatarMoeda(item.comercio)}</td>
                    <td class="num tabular">${formatarMoeda(item.servicos)}</td>
                    <td class="num tabular">
                      <strong>${formatarMoeda(item.comercio + item.servicos)}</strong>
                    </td>
                  </tr>
                `,
              )}
            </tbody>
          </table>
          <p style="margin-top: 14px; font-size: 0.86rem; color: var(--ink-muted);">
            Cada lançamento atualiza imediatamente o saldo restante, a projeção anual e os totais separados exigidos na DASN-SIMEI.
          </p>
        </div>
      `;
    }

    if (this.abaComo === 1) {
      const meses = [8, 9, 10, 11, 12];
      return html`
        <div class="how-stage-bar">
          <span>Aba Guias DAS · Vencimento dia 20</span>
          <span class="tabular">Valor 2026: R$ 87,05/mês</span>
        </div>
        <div class="how-stage-body">
          <table class="preview-table">
            <thead>
              <tr>
                <th>Competência</th>
                <th>Vencimento</th>
                <th class="num">Valor</th>
                <th class="num">Situação</th>
              </tr>
            </thead>
            <tbody>
              ${meses.map((mes) => {
                const pago = Boolean(this.exemplo.dasPagos[mes]);
                const vencMes = mes === 12 ? '20/01/2027' : `20/${String(mes + 1).padStart(2, '0')}/2026`;
                return html`
                  <tr>
                    <td><strong>${NOMES_MESES[mes - 1]}/2026</strong></td>
                    <td class="tabular">${vencMes}</td>
                    <td class="num tabular">R$ 87,05</td>
                    <td class="num">
                      <span class="status-pill ${pago ? 'ok' : 'warn'}">
                        ${pago ? 'Pago' : 'Pendente'}
                      </span>
                    </td>
                  </tr>
                `;
              })}
            </tbody>
          </table>
        </div>
      `;
    }

      const resumoDasn = calcularResumoAnual(
        this.exemplo.lancamentos,
        this.exemplo.perfil,
        REGRAS_2026,
      );
      return html`
      <div class="how-stage-bar">
        <span>Aba DASN-SIMEI · Ano-calendário 2026</span>
        <span>Prazo: 31/05/2027</span>
      </div>
      <div class="how-stage-body">
        <div class="screen-kpis">
          <div class="mini-kpi">
            <div class="mini-kpi-label">Receita bruta de Comércio/Indústria</div>
            <div class="mini-kpi-val tabular">${formatarMoeda(resumoDasn.totalComercio)}</div>
          </div>
          <div class="mini-kpi">
            <div class="mini-kpi-label">Receita bruta de Serviços</div>
            <div class="mini-kpi-val tabular">${formatarMoeda(resumoDasn.totalServicos)}</div>
          </div>
          <div class="mini-kpi">
            <div class="mini-kpi-label">Receita bruta total (2026)</div>
            <div class="mini-kpi-val tabular">${formatarMoeda(resumoDasn.totalGeral)}</div>
          </div>
          <div class="mini-kpi">
            <div class="mini-kpi-label">Possuiu empregado no período</div>
            <div class="mini-kpi-val">Não</div>
          </div>
        </div>
        <p style="margin-top: 14px; font-size: 0.86rem; color: var(--ink-muted);">
          Copie os três campos direto para o Portal do Empreendedor ou salve o resumo em PDF para o seu arquivo.
        </p>
      </div>
    `;
  }

  private renderSimulador() {
    const mesesAtivos = calcularMesesAtivos(this.simAbertoNoAno, this.simMesAbertura);
    const limiteEfetivo = calcularLimiteEfetivo(
      this.simAbertoNoAno,
      this.simMesAbertura,
      REGRAS_2026,
    );
    const limiteTolerancia = Math.round(limiteEfetivo * 1.2);
    const mediaCentavos = Math.round(this.simMediaMensalReais * 100);
    const projecao = mediaCentavos * mesesAtivos;
    const valorDas = calcularDas(this.simAtividade, REGRAS_2026);
    const situacao = classificarSituacao(projecao, limiteEfetivo, REGRAS_2026.toleranciaPercentual);
    const pct = limiteEfetivo > 0 ? Math.min(100, (projecao / limiteEfetivo) * 100) : 100;

    let classeAlerta = 'ok';
    let tituloAlerta = 'Dentro do limite do MEI';
    let textoAlerta = `No ritmo de ${formatarMoeda(mediaCentavos)} por mês, você fecha 2026 com margem de ${formatarMoeda(Math.max(0, limiteEfetivo - projecao))} abaixo do teto.`;

    if (situacao === 'atencao') {
      classeAlerta = 'warn';
      tituloAlerta = 'Faixa de atenção (acima de 80%)';
      textoAlerta = `Sua projeção chega perto do teto de ${formatarMoeda(limiteEfetivo)}. Acompanhe mês a mês para não cruzar o limite sem planejamento.`;
    } else if (situacao === 'excesso_ate_20') {
      classeAlerta = 'warn';
      tituloAlerta = 'Excesso de até 20% sobre o limite';
      textoAlerta = `Você passa do teto em ${formatarMoeda(projecao - limiteEfetivo)}, mas fica abaixo de ${formatarMoeda(limiteTolerancia)}. Deixa de ser MEI em 1º de janeiro do ano seguinte e paga DAS complementar sobre o excesso. Procure um contador.`;
    } else if (situacao === 'excesso_acima_20') {
      classeAlerta = 'danger';
      tituloAlerta = 'Acima da tolerância de 20%';
      textoAlerta = `A projeção ultrapassa ${formatarMoeda(limiteTolerancia)}. Nessa faixa ocorre desenquadramento retroativo ao início do ano, com recolhimento de tributos como microempresa. Procure um contador com urgência.`;
    }

    return html`
      <div class="sim-box">
        <div class="sim-controls">
          <div class="field-group">
            <label>Tipo de atividade do MEI</label>
            <div class="seg-group" role="group" aria-label="Tipo de atividade do MEI">
              <button
                type="button"
                class="seg-btn ${this.simAtividade === 'comercio' ? 'active' : ''}"
                @click=${() => (this.simAtividade = 'comercio')}
              >
                Comércio / Ind.
              </button>
              <button
                type="button"
                class="seg-btn ${this.simAtividade === 'servicos' ? 'active' : ''}"
                @click=${() => (this.simAtividade = 'servicos')}
              >
                Serviços
              </button>
              <button
                type="button"
                class="seg-btn ${this.simAtividade === 'ambos' ? 'active' : ''}"
                @click=${() => (this.simAtividade = 'ambos')}
              >
                Comércio + Serviços
              </button>
            </div>
          </div>

          <div class="field-group">
            <label for="sim-abertura">Quando o CNPJ foi aberto?</label>
            <select
              id="sim-abertura"
              class="select-control"
              .value=${this.simAbertoNoAno ? String(this.simMesAbertura) : 'antes'}
              @change=${(e: Event) => {
                const val = (e.target as HTMLSelectElement).value;
                if (val === 'antes') {
                  this.simAbertoNoAno = false;
                } else {
                  this.simAbertoNoAno = true;
                  this.simMesAbertura = Number(val);
                }
              }}
            >
              <option value="antes">Antes de 2026 (ano cheio · 12 meses)</option>
              ${NOMES_MESES.map(
                (nome, idx) =>
                  html`<option value=${String(idx + 1)}>
                    Aberto em ${nome} de 2026 (${12 - idx} ${12 - idx === 1 ? 'mês' : 'meses'})
                  </option>`,
              )}
            </select>
          </div>

          <div class="field-group">
            <label for="sim-media">
              Faturamento médio mensal:
              <strong class="tabular">${formatarMoeda(mediaCentavos)}</strong>
            </label>
            <input
              id="sim-media"
              type="range"
              class="range-control"
              min="500"
              max="11000"
              step="100"
              .value=${String(this.simMediaMensalReais)}
              @input=${(e: Event) => {
                this.simMediaMensalReais = Number((e.target as HTMLInputElement).value);
              }}
            />
            <div
              style="display:flex; justify-content:space-between; font-size:0.8rem; color:var(--ink-muted); margin-top:4px;"
              class="tabular"
            >
              <span>R$ 500</span>
              <span>Média teto: R$ 6.750/mês</span>
              <span>R$ 11.000</span>
            </div>
          </div>

          <button
            type="button"
            class="btn btn-primary"
            @click=${() => this.abrirApp(true)}
          >
            Abrir painel com esta configuração
          </button>
        </div>

        <div class="sim-result" aria-live="polite">
          <div>
            <div style="font-size:0.84rem; color:var(--ink-muted);">Projeção anual (${mesesAtivos} ${mesesAtivos === 1 ? 'mês' : 'meses'})</div>
            <div class="sim-big tabular">${formatarMoeda(projecao)}</div>
          </div>

          <div class="meter-track">
            <div
              class="meter-fill ${situacao === 'excesso_acima_20' ? 'danger' : situacao === 'seguro' ? '' : 'warn'}"
              style="width: ${pct.toFixed(1)}%"
            ></div>
          </div>

          <div class="sim-rows">
            <div class="sim-row">
              <span>Seu limite em 2026</span>
              <strong class="tabular">${formatarMoeda(limiteEfetivo)}</strong>
            </div>
            <div class="sim-row">
              <span>Teto com tolerância (+20%)</span>
              <strong class="tabular">${formatarMoeda(limiteTolerancia)}</strong>
            </div>
            <div class="sim-row">
              <span>DAS mensal 2026</span>
              <strong class="tabular">${formatarMoeda(valorDas)}</strong>
            </div>
            <div class="sim-row">
              <span>Total de DAS no período</span>
              <strong class="tabular">${formatarMoeda(valorDas * mesesAtivos)}</strong>
            </div>
          </div>

          <div class="sim-alert ${classeAlerta}">
            <strong>${tituloAlerta}</strong><br />
            ${textoAlerta}
          </div>
        </div>
      </div>
    `;
  }

  override render() {
    return html`
      <header class="site-header ${this.rolou ? 'scrolled' : ''}">
        <div class="wrap header-inner">
          <a href="#topo" class="brand-link">
            ${iconeMarca()}
            <span>MEI em Dia</span>
          </a>

          <nav class="header-nav" aria-label="Navegação principal">
            <a href="#como-funciona">Como funciona</a>
            <a href="#recursos">Recursos</a>
            <a href="#simulador">Simulador 2026</a>
            <a href="#duvidas">Dúvidas</a>
          </nav>

          <div class="header-actions">
            <a href="#simulador" class="btn btn-secondary btn-sm">Simular</a>
            <button
              type="button"
              class="btn btn-primary btn-sm"
              @click=${() => this.abrirApp(false)}
            >
              Abrir painel
            </button>
            <button
              type="button"
              class="menu-toggle"
              aria-label=${this.menuAberto ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded=${this.menuAberto ? 'true' : 'false'}
              @click=${() => (this.menuAberto = !this.menuAberto)}
            >
              ${this.menuAberto ? iconeFechar() : iconeMenu()}
            </button>
          </div>
        </div>

        <div class="mobile-drawer ${this.menuAberto ? 'open' : ''}">
          <a href="#como-funciona" @click=${() => (this.menuAberto = false)}>Como funciona</a>
          <a href="#recursos" @click=${() => (this.menuAberto = false)}>Recursos</a>
          <a href="#simulador" @click=${() => (this.menuAberto = false)}>Simulador 2026</a>
          <a href="#duvidas" @click=${() => (this.menuAberto = false)}>Dúvidas</a>
          <button
            type="button"
            class="btn btn-primary"
            @click=${() => {
              this.menuAberto = false;
              this.abrirApp(false);
            }}
          >
            Abrir painel gratuito
          </button>
        </div>
      </header>

      <main id="topo">
        <!-- 1. HERO -->
        <section class="hero">
          <div class="wrap hero-grid">
            <div class="hero-copy">
              <h1>Controle seu MEI em 2026 sem estourar o limite nem perder o dia 20.</h1>
              <p class="hero-lead">
                Lance o faturamento do mês, acompanhe o DAS de R$ 82,05 a R$ 87,05 e chegue em maio com os números prontos para a DASN-SIMEI. Tudo roda direto no seu navegador.
              </p>
              <div class="hero-ctas">
                <button
                  type="button"
                  class="btn btn-primary"
                  @click=${() => this.abrirApp(false)}
                >
                  Abrir painel gratuito
                </button>
                <a href="#simulador" class="btn btn-secondary">
                  Testar simulador 2026
                </a>
              </div>
              <div class="hero-meta">
                <span>${iconeCheck(16)} Sem cadastro nem login</span>
                <span>${iconeCheck(16)} Dados ficam no seu aparelho</span>
                <span>${iconeCheck(16)} Código aberto (MIT)</span>
              </div>
            </div>

            ${this.renderTelaHero()}
          </div>
        </section>

        <!-- 2. FAIXA DE CONFIANÇA / VALORES OFICIAIS 2026 -->
        <section class="trust-strip" aria-label="Valores oficiais do MEI em 2026">
          <div class="wrap trust-grid">
            <div class="trust-item">
              <div class="trust-num tabular">R$ 81.000,00</div>
              <div class="trust-desc">Limite anual MEI (R$ 6.750/mês na abertura)</div>
            </div>
            <div class="trust-item">
              <div class="trust-num tabular">R$ 82,05 a R$ 87,05</div>
              <div class="trust-desc">DAS mensal 2026 (INSS R$ 81,05 + ICMS/ISS)</div>
            </div>
            <div class="trust-item">
              <div class="trust-num">Dia 20</div>
              <div class="trust-desc">Vencimento mensal da guia DAS</div>
            </div>
            <div class="trust-item">
              <div class="trust-num">31 de maio</div>
              <div class="trust-desc">Prazo anual da declaração DASN-SIMEI</div>
            </div>
            <div class="trust-item">
              <div class="trust-num">100% local</div>
              <div class="trust-desc">Backup em JSON, nada enviado a servidores</div>
            </div>
          </div>
        </section>

        <!-- 3. A DOR (ANTES x DEPOIS) -->
        <section class="section reveal">
          <div class="wrap">
            <div class="section-head">
              <h2>Três imprevistos que custam caro para quem trabalha por conta própria</h2>
              <p>
                A maioria das multas e sustos do MEI acontece por falta de visão simples do acumulado no ano.
              </p>
            </div>

            <div class="pain-grid">
              <article class="pain-card">
                <h3>Estourar o limite sem perceber</h3>
                <div class="before-after">
                  <div class="ba-box ba-before">
                    <span class="ba-tag">Antes</span>
                    Descobrir só em dezembro que passou de R$ 81.000 — ou dos R$ 6.750/mês no ano de abertura — e encarar desenquadramento de surpresa.
                  </div>
                  <div class="ba-box ba-after">
                    <span class="ba-tag">Com o MEI em Dia</span>
                    Barra de limite em tempo real com projeção anual e aviso claro na faixa de 80%, até 20% e acima de 20%.
                  </div>
                </div>
              </article>

              <article class="pain-card">
                <h3>Esquecer o vencimento do DAS</h3>
                <div class="before-after">
                  <div class="ba-box ba-before">
                    <span class="ba-tag">Antes</span>
                    Passar do dia 20, acumular guias em aberto, pagar juros e arriscar perder benefícios do INSS.
                  </div>
                  <div class="ba-box ba-after">
                    <span class="ba-tag">Com o MEI em Dia</span>
                    Checklist dos 12 meses com valor exato da sua atividade em 2026 e data de vencimento de cada competência.
                  </div>
                </div>
              </article>

              <article class="pain-card">
                <h3>Correria na DASN-SIMEI em maio</h3>
                <div class="before-after">
                  <div class="ba-box ba-before">
                    <span class="ba-tag">Antes</span>
                    Somar extratos bancários e notas fiscais na última semana de maio misturando vendas com prestação de serviços.
                  </div>
                  <div class="ba-box ba-after">
                    <span class="ba-tag">Com o MEI em Dia</span>
                    Resumo pronto separado entre Comércio/Indústria e Serviços, pronto para copiar ou salvar em PDF.
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <!-- 4. COMO FUNCIONA (TELAS REAIS EM ABAS) -->
        <section id="como-funciona" class="section section-alt reveal">
          <div class="wrap">
            <div class="section-head">
              <h2>Como funciona no dia a dia</h2>
              <p>
                Três telas diretas para registrar o mês em dois minutos e manter a obrigação fiscal sob controle o ano inteiro.
              </p>
            </div>

            <div class="how-wrap">
              <div class="how-tabs" role="tablist" aria-label="Etapas do MEI em Dia">
                <button
                  type="button"
                  role="tab"
                  aria-selected=${this.abaComo === 0 ? 'true' : 'false'}
                  class="how-tab ${this.abaComo === 0 ? 'active' : ''}"
                  @click=${() => (this.abaComo = 0)}
                >
                  <div class="how-tab-num">Etapa 1</div>
                  <div class="how-tab-title">Registre o faturamento do mês</div>
                  <div class="how-tab-desc">
                    Informe quanto entrou de comércio/indústria e quanto veio de serviços. O painel soma tudo na hora.
                  </div>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected=${this.abaComo === 1 ? 'true' : 'false'}
                  class="how-tab ${this.abaComo === 1 ? 'active' : ''}"
                  @click=${() => (this.abaComo = 1)}
                >
                  <div class="how-tab-num">Etapa 2</div>
                  <div class="how-tab-title">Marque cada DAS pago</div>
                  <div class="how-tab-desc">
                    Veja o valor atualizado de 2026 para a sua atividade e controle o pagamento de janeiro a dezembro.
                  </div>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected=${this.abaComo === 2 ? 'true' : 'false'}
                  class="how-tab ${this.abaComo === 2 ? 'active' : ''}"
                  @click=${() => (this.abaComo = 2)}
                >
                  <div class="how-tab-num">Etapa 3</div>
                  <div class="how-tab-title">Feche a DASN-SIMEI sem retrabalho</div>
                  <div class="how-tab-desc">
                    Até 31 de maio do ano seguinte, abra o resumo anual e transfira os totais direto para o Portal do Empreendedor.
                  </div>
                </button>
              </div>

              <div class="how-stage" role="tabpanel">
                ${this.renderTelaComoFunciona()}
              </div>
            </div>
          </div>
        </section>

        <!-- 5. RECURSOS EM BENTO GRID -->
        <section id="recursos" class="section reveal">
          <div class="wrap">
            <div class="section-head">
              <h2>Feito para as regras reais do MEI brasileiro</h2>
              <p>
                Sem gráficos decorativos: cada bloco responde a uma pergunta concreta da rotina fiscal.
              </p>
            </div>

            <div class="bento-grid">
              <article class="bento-card span-7">
                <div>
                  <h3>Medidor de limite com faixas de 20% e projeção anual</h3>
                  <p>
                    Mostra quanto já foi usado, quanto ainda pode faturar e em que faixa você termina o ano se mantiver a média atual.
                  </p>
                </div>
                <div class="bento-visual">
                  <div style="display:flex; justify-content:space-between; font-size:0.84rem; margin-bottom:8px;">
                    <span>Faixas do art. 18-A (LC 123/2006)</span>
                    <strong class="tabular">Teto: R$ 81.000 · +20%: R$ 97.200</strong>
                  </div>
                  <div class="meter-track">
                    <div class="meter-fill" style="width: 68%;"></div>
                  </div>
                  <div style="display:flex; justify-content:space-between; font-size:0.76rem; color:var(--ink-muted); margin-top:8px;">
                    <span>Até 80%: Seguro</span>
                    <span>80%–100%: Atenção</span>
                    <span>Até +20%: DAS compl.</span>
                    <span>&gt;20%: Retroativo</span>
                  </div>
                </div>
              </article>

              <article class="bento-card span-5 bento-dark">
                <div>
                  <div style="margin-bottom:10px; color:#8ee3ba;">${iconeEscudo(24)}</div>
                  <h3>Privacidade por padrão</h3>
                  <p>
                    Seu faturamento nunca sai do navegador. Exporte um arquivo JSON quando quiser guardar cópia ou trocar de computador.
                  </p>
                </div>
                <div class="bento-visual" style="font-size:0.84rem; color:#d4e8dc;">
                  Armazenamento: <strong>localStorage</strong><br />
                  Requisições externas: <strong>0</strong><br />
                  Exportação: <strong>JSON + Impressão PDF</strong>
                </div>
              </article>

              <article class="bento-card span-4">
                <div>
                  <div style="margin-bottom:10px; color:var(--accent);">${iconeCalendario(22)}</div>
                  <h3>Controle dos 12 DAS</h3>
                  <p>
                    Competências de janeiro a dezembro com vencimento no dia 20 do mês seguinte.
                  </p>
                </div>
                <div class="das-dots-grid" aria-hidden="true">
                  ${NOMES_MESES_CURTOS.map(
                    (m, i) =>
                      html`<div class="das-chip ${i < 10 ? 'paid' : 'due'}">${m}</div>`,
                  )}
                </div>
              </article>

              <article class="bento-card span-4">
                <div>
                  <div style="margin-bottom:10px; color:var(--accent);">${iconeSliders(22)}</div>
                  <h3>Valores 2026 editáveis</h3>
                  <p>
                    Salário mínimo, ICMS, ISS e limite ficam em uma tela dedicada. Se o governo atualizar a tabela, você ajusta em segundos.
                  </p>
                </div>
                <div class="bento-visual tabular" style="font-size:0.84rem;">
                  Salário mínimo: <strong>R$ 1.621,00</strong><br />
                  INSS (5%): <strong>R$ 81,05</strong><br />
                  ICMS: <strong>R$ 1,00</strong> · ISS: <strong>R$ 5,00</strong>
                </div>
              </article>

              <article class="bento-card span-4">
                <div>
                  <div style="margin-bottom:10px; color:var(--accent);">${iconeDocumento(22)}</div>
                  <h3>Limite proporcional automático</h3>
                  <p>
                    Abriu o CNPJ durante o ano? Escolha o mês de abertura e o sistema ajusta o teto multiplicando R$ 6.750 pelos meses ativos.
                  </p>
                </div>
                <div class="bento-visual tabular" style="font-size:0.84rem;">
                  Aberto em jul/2026 (6 meses)<br />
                  Limite efetivo: <strong>R$ 40.500,00</strong>
                </div>
              </article>
            </div>
          </div>
        </section>

        <!-- 6. DEMONSTRAÇÃO INTERATIVA (SIMULADOR AO VIVO) -->
        <section id="simulador" class="section section-alt reveal">
          <div class="wrap">
            <div class="section-head">
              <h2>Simule agora seu limite e seu DAS de 2026</h2>
              <p>
                Escolha sua atividade, informe quando abriu o CNPJ e mova o faturamento médio mensal para ver o diagnóstico na hora.
              </p>
            </div>

            ${this.renderSimulador()}
          </div>
        </section>

        <!-- 7. PARA QUEM É + AVISO OBRIGATÓRIO -->
        <section class="section reveal">
          <div class="wrap">
            <div class="section-head">
              <h2>Para quem o MEI em Dia foi feito</h2>
              <p>
                Pensado para microempreendedores que exercem ocupações permitidas no enquadramento do MEI e querem controle claro sem planilhas complexas.
              </p>
            </div>

            <div class="audience-grid">
              <article class="audience-card">
                <h3>Prestadores de serviço</h3>
                <p>
                  Cabeleireiros, barbeiros, fotógrafos, eletricistas, encanadores, jardineiros, manutenedores e outros profissionais enquadrados na tabela oficial do MEI.
                </p>
              </article>

              <article class="audience-card">
                <h3>Comércio local e artesanato</h3>
                <p>
                  Pequenas lojas, docerias artesanais, confecções, papelarias e quem vende produtos físicos e também presta serviços complementares.
                </p>
              </article>

              <article class="audience-card">
                <h3>Quem abriu o CNPJ em 2026</h3>
                <p>
                  Empreendedores em primeiro ano de atividade que precisam acompanhar o teto proporcional de R$ 6.750 por mês ativo para não cruzar o limite cedo demais.
                </p>
              </article>
            </div>

            <div class="mandatory-notice" role="note" aria-label="Aviso importante sobre ocupações permitidas no MEI">
              ${iconeAlerta(22)}
              <div>
                <strong>Aviso importante sobre ocupações permitidas</strong>
                MEI não cobre atividade de desenvolvimento de software — confira a lista oficial de ocupações permitidas no
                <a
                  href="https://www.gov.br/empresas-e-negocios/pt-br/empreendedor/quero-ser-mei/atividades-permitidas"
                  target="_blank"
                  rel="noopener noreferrer"
                >Portal do Empreendedor</a>.
                O MEI caminhoneiro possui regras próprias e está fora do escopo desta ferramenta.
              </div>
            </div>
          </div>
        </section>

        <!-- 8. ACESSO / PREÇO (100% GRATUITO E OPEN SOURCE) -->
        <section class="section section-alt reveal">
          <div class="wrap">
            <div class="section-head">
              <h2>Gratuito de verdade, sem plano pago escondido</h2>
              <p>
                O MEI em Dia é software livre sob licença MIT. Você usa todos os recursos sem criar conta e sem limite de lançamentos.
              </p>
            </div>

            <div class="pricing-grid">
              <div class="plan-card featured">
                <div>
                  <div style="font-size:0.86rem; color:#9ae0be; font-weight:600;">Acesso completo · Licença MIT</div>
                  <div class="plan-price tabular" style="margin-top:6px;">R$ 0</div>
                  <p style="margin-top:6px; color:var(--ink-on-dark-muted);">
                    Roda no navegador, sem cadastro, sem cartão e sem rastreadores.
                  </p>
                </div>

                <ul class="plan-list">
                  <li>${iconeCheck(18)} <span>Lançamento mensal separado por Comércio/Indústria e Serviços</span></li>
                  <li>${iconeCheck(18)} <span>Cálculo automático do DAS 2026 e limite proporcional</span></li>
                  <li>${iconeCheck(18)} <span>Projeção anual com alertas de 80%, até 20% e acima de 20%</span></li>
                  <li>${iconeCheck(18)} <span>Resumo pronto para a DASN-SIMEI com impressão em PDF</span></li>
                  <li>${iconeCheck(18)} <span>Backup local em JSON e valores oficiais editáveis</span></li>
                </ul>

                <button
                  type="button"
                  class="btn btn-accent"
                  @click=${() => this.abrirApp(false)}
                >
                  Abrir painel agora
                </button>
              </div>

              <div class="plan-card">
                <div>
                  <h3 style="font-size:1.3rem; color:var(--brand);">Quando procurar um contador?</h3>
                  <p style="margin-top:10px; color:var(--ink-muted);">
                    Esta ferramenta ajuda na organização do dia a dia, mas não substitui orientação contábil nos momentos decisivos:
                  </p>
                </div>
                <ul class="plan-list" style="color:var(--ink-muted);">
                  <li>${iconeCheck(18)} <span>Quando a projeção anual passar do limite do MEI</span></li>
                  <li>${iconeCheck(18)} <span>Para gerar DAS complementar ou migrar para Microempresa (ME)</span></li>
                  <li>${iconeCheck(18)} <span>Ao contratar empregado registrado e enviar folha no eSocial</span></li>
                  <li>${iconeCheck(18)} <span>Para confirmar se o CNAE da sua atividade é aceito no MEI</span></li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <!-- 9. PERGUNTAS FREQUENTES -->
        <section id="duvidas" class="section reveal">
          <div class="wrap">
            <div class="section-head">
              <h2>Perguntas frequentes</h2>
              <p>Respostas diretas baseadas na Lei Complementar 123/2006 e nos valores oficiais de 2026.</p>
            </div>

            <div class="faq-list">
              ${FAQ_ITENS.map((item, idx) => {
                const aberto = this.faqAberto === idx;
                return html`
                  <div class="faq-item ${aberto ? 'open' : ''}">
                    <button
                      type="button"
                      class="faq-trigger"
                      aria-expanded=${aberto ? 'true' : 'false'}
                      @click=${() => (this.faqAberto = aberto ? null : idx)}
                    >
                      <span>${item.pergunta}</span>
                      ${iconeSetaBaixo(18)}
                    </button>
                    ${aberto
                      ? html`<div class="faq-panel">${item.resposta}</div>`
                      : ''}
                  </div>
                `;
              })}
            </div>
          </div>
        </section>

        <!-- 10. CTA FINAL -->
        <section class="cta-final">
          <div class="wrap cta-final-inner">
            <div>
              <h2>Comece a acompanhar seu MEI em menos de um minuto</h2>
              <p>
                Teste primeiro com o negócio fictício de exemplo ou zere os campos para lançar seus próprios números de 2026.
              </p>
            </div>
            <div style="display:flex; gap:12px; flex-wrap:wrap;">
              <button
                type="button"
                class="btn btn-accent"
                @click=${() => this.abrirApp(false)}
              >
                Abrir painel gratuito
              </button>
              <a href="#simulador" class="btn btn-ghost-dark">
                Voltar ao simulador
              </a>
            </div>
          </div>
        </section>
      </main>

      <!-- RODAPÉ COMPLETO -->
      <footer class="site-footer">
        <div class="wrap">
          <div class="footer-grid">
            <div>
              <div style="display:flex; align-items:center; gap:10px; color:#ffffff; font-family:var(--font-display); font-weight:700; font-size:1.1rem;">
                ${iconeMarca()}
                <span>MEI em Dia</span>
              </div>
              <p style="margin-top:12px; line-height:1.6;">
                Controle aberto de faturamento, limite anual, DAS mensal e DASN-SIMEI. Roda 100% no navegador.
              </p>
            </div>

            <div>
              <div class="footer-title">Produto</div>
              <ul class="footer-links">
                <li><a href="#como-funciona">Como funciona</a></li>
                <li><a href="#recursos">Recursos</a></li>
                <li><a href="#simulador">Simulador 2026</a></li>
                <li><a href="#duvidas">Perguntas frequentes</a></li>
              </ul>
            </div>

            <div>
              <div class="footer-title">Fontes oficiais (2026)</div>
              <ul class="footer-links">
                <li>
                  <a
                    href="https://www.gov.br/empresas-e-negocios/pt-br/empreendedor"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Portal do Empreendedor
                  </a>
                </li>
                <li>
                  <a
                    href="https://agenciabrasil.ebc.com.br/economia/noticia/2026-01/recolhimento-do-mei-sobe-para-r-8105-em-2026"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Agência Brasil — DAS 2026
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Lei Complementar 123/2006
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <div class="footer-title">Contato e aviso</div>
              <p style="line-height:1.55;">
                Dúvidas ou sugestões:
                <a href="mailto:oi@entrecho.com.br" style="color:#ffffff;">oi@entrecho.com.br</a>
              </p>
              <p style="margin-top:10px; font-size:0.82rem; line-height:1.5;">
                MEI não cobre atividade de desenvolvimento de software — conferir a lista oficial de ocupações permitidas no Portal do Empreendedor.
              </p>
            </div>
          </div>

          <div class="footer-bottom">
            <span>Um produto ENTRECHO · Licença MIT (Copyright © 2026 Pedro Alves)</span>
            <span>Valores de referência 2026 — confira sempre no Portal do Empreendedor.</span>
          </div>
        </div>
      </footer>
    `;
  }
}

customElements.define('mei-landing', MeiLanding);
