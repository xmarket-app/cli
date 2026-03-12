import chalk from 'chalk';
import Table from 'cli-table3';
import ora, { type Ora } from 'ora';

// ─── Brand Colors ───────────────────────────────────────────────────────

const brand = {
  primary: chalk.hex('#6C5CE7'),
  secondary: chalk.hex('#00CEC9'),
  accent: chalk.hex('#FD79A8'),
  success: chalk.hex('#00B894'),
  warning: chalk.hex('#FDCB6E'),
  danger: chalk.hex('#FF7675'),
  muted: chalk.hex('#636E72'),
  bright: chalk.hex('#DFE6E9'),
  buy: chalk.hex('#00B894'),
  sell: chalk.hex('#FF7675'),
};

// ─── Banner ─────────────────────────────────────────────────────────────

export function printBanner(): void {
  const lines = [
    '',
    brand.primary('  ╔══════════════════════════════════════════════════════════════════════╗'),
    brand.primary('  ║') + brand.secondary('  ██╗  ██╗ ███╗   ███╗  █████╗  ██████╗  ██╗  ██╗ ███████╗ ████████╗  ') + brand.primary('║'),
    brand.primary('  ║') + brand.secondary('  ╚██╗██╔╝ ████╗ ████║ ██╔══██╗ ██╔══██╗ ██║ ██╔╝ ██╔════╝ ╚══██╔══╝  ') + brand.primary('║'),
    brand.primary('  ║') + brand.secondary('   ╚███╔╝  ██╔████╔██║ ███████║ ██████╔╝ █████╔╝  █████╗     ██║      ') + brand.primary('║'),
    brand.primary('  ║') + brand.secondary('   ██╔██╗  ██║╚██╔╝██║ ██╔══██║ ██╔══██╗ ██╔═██╗  ██╔══╝     ██║      ') + brand.primary('║'),
    brand.primary('  ║') + brand.secondary('  ██╔╝ ██╗ ██║ ╚═╝ ██║ ██║  ██║ ██║  ██║ ██║  ██╗ ███████╗   ██║      ') + brand.primary('║'),
    brand.primary('  ║') + brand.secondary('  ╚═╝  ╚═╝ ╚═╝     ╚═╝ ╚═╝  ╚═╝ ╚═╝  ╚═╝ ╚═╝  ╚═╝ ╚══════╝   ╚═╝      ') + brand.primary('║'),
    brand.primary('  ║') + brand.muted('                        Prediction Market CLI                         ') + brand.primary('║'),
    brand.primary('  ╚══════════════════════════════════════════════════════════════════════╝'),
    '',
  ];
  console.log(lines.join('\n'));
}

// ─── Spinner ────────────────────────────────────────────────────────────

export function spinner(text: string): Ora {
  return ora({
    text: brand.muted(text),
    spinner: 'dots',
    color: 'magenta',
  });
}

// ─── Section Headers ────────────────────────────────────────────────────

export function heading(text: string): void {
  console.log();
  console.log(brand.primary('  ▸ ') + chalk.bold.white(text));
  console.log(brand.primary('  ' + '─'.repeat(text.length + 2)));
}

export function subheading(text: string): void {
  console.log(brand.muted('    ' + text));
}

// ─── Status Indicators ──────────────────────────────────────────────────

export function success(text: string): void {
  console.log(brand.success('  ✓ ') + text);
}

export function warn(text: string): void {
  console.log(brand.warning('  ⚠ ') + text);
}

export function error(text: string): void {
  console.log(brand.danger('  ✗ ') + text);
}

export function info(text: string): void {
  console.log(brand.secondary('  ℹ ') + text);
}

// ─── Key-Value Display ──────────────────────────────────────────────────

export function kvPair(key: string, value: string | number | undefined | null): void {
  const display = value !== undefined && value !== null ? String(value) : brand.muted('—');
  console.log(brand.muted('    ' + key.padEnd(18)) + chalk.white(display));
}

// ─── Tables ─────────────────────────────────────────────────────────────

export function createTable(headers: string[], colWidths?: number[]): Table.Table {
  const opts: Table.TableConstructorOptions = {
    head: headers.map((h) => brand.primary(h)),
    style: {
      head: [],
      border: [],
      'padding-left': 1,
      'padding-right': 1,
    },
    chars: {
      top: brand.muted('─').toString(),
      'top-mid': brand.muted('┬').toString(),
      'top-left': brand.muted('┌').toString(),
      'top-right': brand.muted('┐').toString(),
      bottom: brand.muted('─').toString(),
      'bottom-mid': brand.muted('┴').toString(),
      'bottom-left': brand.muted('└').toString(),
      'bottom-right': brand.muted('┘').toString(),
      left: brand.muted('│').toString(),
      'left-mid': brand.muted('├').toString(),
      mid: brand.muted('─').toString(),
      'mid-mid': brand.muted('┼').toString(),
      right: brand.muted('│').toString(),
      'right-mid': brand.muted('┤').toString(),
      middle: brand.muted('│').toString(),
    },
  };
  if (colWidths) {
    opts.colWidths = colWidths;
  }
  return new Table(opts) as Table.Table;
}

// ─── Formatting Helpers ─────────────────────────────────────────────────

export function formatPrice(price: number | undefined | null): string {
  if (price === undefined || price === null) return brand.muted('—').toString();
  if (price >= 1 && price <= 99) {
    return chalk.white(`${price}¢`);
  }
  return chalk.white(price.toFixed(2));
}

export function formatPnL(pnl: number | undefined | null): string {
  if (pnl === undefined || pnl === null) return brand.muted('—').toString();
  const sign = pnl >= 0 ? '+' : '';
  const color = pnl >= 0 ? brand.success : brand.danger;
  return color(`${sign}${pnl.toFixed(2)}`);
}

export function formatSide(side: string): string {
  return side === 'buy' ? brand.buy('BUY') : brand.sell('SELL');
}

export function formatStatus(status: string): string {
  switch (status) {
    case 'open':
      return brand.success('● open');
    case 'filled':
      return brand.primary('● filled');
    case 'partially_filled':
      return brand.warning('◐ partial');
    case 'cancelled':
      return brand.muted('○ cancelled');
    case 'pending':
      return brand.warning('◌ pending');
    case 'failed':
      return brand.danger('✗ failed');
    default:
      return brand.muted(status);
  }
}

export function formatDate(date: string | undefined | null): string {
  if (!date) return brand.muted('—').toString();
  const d = new Date(date);
  return brand.muted(d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })).toString();
}

export function formatQuantity(qty: number | undefined | null): string {
  if (qty === undefined || qty === null) return brand.muted('—').toString();
  return chalk.white(String(qty));
}

export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 1) + '…';
}

// ─── Probability Bar ────────────────────────────────────────────────────

export function probabilityBar(price: number, width: number = 20): string {
  const pct = price >= 1 ? price / 100 : price;
  const filled = Math.round(pct * width);
  const empty = width - filled;

  let color: (s: string) => string;
  if (pct >= 0.7) color = (s: string) => brand.success(s);
  else if (pct >= 0.4) color = (s: string) => brand.warning(s);
  else color = (s: string) => brand.danger(s);

  return color('█'.repeat(filled)) + brand.muted('░'.repeat(empty)) + brand.muted(` ${(pct * 100).toFixed(0)}%`);
}

// ─── Depth Visualization ────────────────────────────────────────────────

export function depthBar(quantity: number, maxQuantity: number, width: number = 15, type: 'bid' | 'ask'): string {
  const pct = maxQuantity > 0 ? quantity / maxQuantity : 0;
  const filled = Math.round(pct * width);
  const empty = width - filled;
  const color = type === 'bid' ? brand.buy : brand.sell;
  if (type === 'bid') {
    return brand.muted('░'.repeat(empty)) + color('█'.repeat(filled));
  }
  return color('█'.repeat(filled)) + brand.muted('░'.repeat(empty));
}

// ─── Empty State ────────────────────────────────────────────────────────

export function emptyState(message: string): void {
  console.log();
  console.log(brand.muted('    ┌─────────────────────────────────┐'));
  console.log(brand.muted('    │                                 │'));
  console.log(brand.muted('    │  ') + brand.muted(message.padEnd(31)) + brand.muted('│'));
  console.log(brand.muted('    │                                 │'));
  console.log(brand.muted('    └─────────────────────────────────┘'));
  console.log();
}

// ─── Confirmation Box ───────────────────────────────────────────────────

export function orderSummaryBox(details: Record<string, string>): void {
  const maxKeyLen = Math.max(...Object.keys(details).map((k) => k.length));
  const maxValLen = Math.max(...Object.values(details).map((v) => v.length));
  const innerWidth = maxKeyLen + maxValLen + 5;

  console.log();
  console.log(brand.warning('    ┌' + '─'.repeat(innerWidth + 2) + '┐'));
  console.log(brand.warning('    │ ') + chalk.bold.white('Order Summary'.padEnd(innerWidth)) + brand.warning(' │'));
  console.log(brand.warning('    ├' + '─'.repeat(innerWidth + 2) + '┤'));
  for (const [key, value] of Object.entries(details)) {
    const line = brand.muted(key.padEnd(maxKeyLen)) + '  ' + chalk.white(value);
    const padding = innerWidth - maxKeyLen - value.length - 2;
    console.log(brand.warning('    │ ') + line + ' '.repeat(Math.max(0, padding)) + brand.warning(' │'));
  }
  console.log(brand.warning('    └' + '─'.repeat(innerWidth + 2) + '┘'));
  console.log();
}

export { brand };
