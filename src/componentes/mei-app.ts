import { LitElement, html } from 'lit';
import type { EstadoApp, TipoAtividade } from '../logica/calculos.js';
import { carregarEstado, salvarEstado } from '../logica/armazenamento.js';
import './mei-landing.js';
import './mei-painel.js';

interface ConfigSimulador {
  atividade: TipoAtividade;
  abertoNoAno: boolean;
  mesAbertura: number;
}

export class MeiApp extends LitElement {
  static override properties = {
    tela: { state: true },
    estado: { state: true },
  };

  declare tela: 'landing' | 'app';
  declare estado: EstadoApp;

  private onHashChangeBound = () => {
    this.tela = window.location.hash === '#app' ? 'app' : 'landing';
  };

  constructor() {
    super();
    this.tela = window.location.hash === '#app' ? 'app' : 'landing';
    this.estado = carregarEstado();
  }

  override createRenderRoot(): HTMLElement {
    return this;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener('hashchange', this.onHashChangeBound);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('hashchange', this.onHashChangeBound);
  }

  private handleAbrirApp(e: CustomEvent<ConfigSimulador | null>): void {
    if (e.detail) {
      const proximo: EstadoApp = {
        ...this.estado,
        perfil: {
          ...this.estado.perfil,
          atividade: e.detail.atividade,
          abertoNoAno: e.detail.abertoNoAno,
          mesAbertura: e.detail.mesAbertura,
        },
      };
      this.estado = proximo;
      salvarEstado(proximo);
    }
    this.tela = 'app';
    window.history.replaceState(null, '', '#app');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  private handleVoltarLanding(): void {
    this.tela = 'landing';
    window.history.replaceState(null, '', '#topo');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  private handleAtualizarEstado(e: CustomEvent<EstadoApp>): void {
    this.estado = e.detail;
    salvarEstado(e.detail);
  }

  override render() {
    if (this.tela === 'app') {
      return html`
        <mei-painel
          .estado=${this.estado}
          @atualizar-estado=${this.handleAtualizarEstado}
          @voltar-landing=${this.handleVoltarLanding}
        ></mei-painel>
      `;
    }

    return html`
      <mei-landing @abrir-app=${this.handleAbrirApp}></mei-landing>
    `;
  }
}

customElements.define('mei-app', MeiApp);
