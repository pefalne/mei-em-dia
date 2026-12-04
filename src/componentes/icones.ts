import { html, type TemplateResult } from 'lit';

export const iconeMarca = (): TemplateResult => html`
  <svg width="32" height="32" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <rect width="64" height="64" rx="16" fill="#0D3B2E" />
    <rect x="12" y="16" width="40" height="32" rx="6" fill="#F8FAF8" />
    <path d="M12 24h40" stroke="#0D3B2E" stroke-width="2.5" />
    <circle cx="20" cy="20" r="2" fill="#157A4F" />
    <circle cx="27" cy="20" r="2" fill="#B45309" />
    <path
      d="M22 36.5l5.5 5.5 14.5-14"
      stroke="#157A4F"
      stroke-width="4"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
`;

export const iconeCheck = (tam = 18): TemplateResult => html`
  <svg width=${tam} height=${tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M20 6 9 17l-5-5" />
  </svg>
`;

export const iconeAlerta = (tam = 18): TemplateResult => html`
  <svg width=${tam} height=${tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
`;

export const iconeCalendario = (tam = 18): TemplateResult => html`
  <svg width=${tam} height=${tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </svg>
`;

export const iconeEscudo = (tam = 18): TemplateResult => html`
  <svg width=${tam} height=${tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
`;

export const iconeDocumento = (tam = 18): TemplateResult => html`
  <svg width=${tam} height=${tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
    <path d="M14 2v6h6M8 13h8M8 17h5" />
  </svg>
`;

export const iconeSliders = (tam = 18): TemplateResult => html`
  <svg width=${tam} height=${tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />
  </svg>
`;

export const iconeDownload = (tam = 18): TemplateResult => html`
  <svg width=${tam} height=${tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="m7 10 5 5 5-5M12 15V3" />
  </svg>
`;

export const iconeImpressora = (tam = 18): TemplateResult => html`
  <svg width=${tam} height=${tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M6 9V2h12v7" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
`;

export const iconeMenu = (tam = 22): TemplateResult => html`
  <svg width=${tam} height=${tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
`;

export const iconeFechar = (tam = 22): TemplateResult => html`
  <svg width=${tam} height=${tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
`;

export const iconeSetaBaixo = (tam = 18): TemplateResult => html`
  <svg width=${tam} height=${tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
`;
