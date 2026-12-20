let seq = 0;

export function silverIcon(): string {
  const id = `silverGrad${++seq}`;
  return `<svg class="currency-icon silver-icon" viewBox="0 0 32 22" width="18" height="13" title="銀兩" aria-label="銀兩" role="img">
    <defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f7f4ee"/>
        <stop offset="0.45" stop-color="#c9d0d6"/>
        <stop offset="1" stop-color="#8b949c"/>
      </linearGradient>
    </defs>
    <path d="M4 14 C4 8 8 5 16 5 C24 5 28 8 28 14 C28 18 24 20 16 20 C8 20 4 18 4 14 Z" fill="url(#${id})" stroke="#4a4036" stroke-width="1.2"/>
    <ellipse cx="16" cy="9" rx="8" ry="3.2" fill="#ffffff" opacity="0.55"/>
    <path d="M8 13 C11 11 21 11 24 13" fill="none" stroke="#6d767e" stroke-width="0.8"/>
  </svg>`;
}

export function ingotIcon(): string {
  const id = `ingotGrad${++seq}`;
  return `<svg class="currency-icon ingot-icon" viewBox="0 0 32 22" width="18" height="13" title="元寶" aria-label="元寶" role="img">
    <defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffe7a0"/>
        <stop offset="0.4" stop-color="#f0c14b"/>
        <stop offset="1" stop-color="#b8860b"/>
      </linearGradient>
    </defs>
    <path d="M3 13 C6 7 10 5 16 5 C22 5 26 7 29 13 C27 18 22 20 16 20 C10 20 5 18 3 13 Z" fill="url(#${id})" stroke="#6a4310" stroke-width="1.2"/>
    <path d="M8 10 C12 8 20 8 24 10" fill="none" stroke="#fff3c4" stroke-width="1.4" opacity="0.85"/>
    <ellipse cx="13" cy="9" rx="4" ry="1.6" fill="#fff8dc" opacity="0.7"/>
  </svg>`;
}

export function currencyBadge(type: 'silver' | 'ingot', value: number | string): string {
  return `<span class="currency-badge" data-currency="${type}">${type === 'silver' ? silverIcon() : ingotIcon()}<b>${value}</b></span>`;
}
