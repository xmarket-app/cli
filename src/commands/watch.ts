import { api, type Position } from '../lib/api.js';
import { hasApiKey } from '../lib/config.js';
import {
  heading, subheading, error, info, brand, formatPrice, formatPnL,
  formatQuantity, truncate, probabilityBar,
} from '../lib/ui.js';

function clearScreen(): void {
  process.stdout.write('\x1B[2J\x1B[0f');
}

function renderPositions(positions: Position[], iteration: number): void {
  const now = new Date().toLocaleTimeString();

  clearScreen();

  console.log(brand.primary('  ╔═════════════════════════════════════════════════════════════════╗'));
  console.log(brand.primary('  ║') + brand.secondary('  XMARKET PORTFOLIO MONITOR') + '                              ' + brand.muted(now) + brand.primary('  ║'));
  console.log(brand.primary('  ╚═════════════════════════════════════════════════════════════════╝'));

  if (positions.length === 0) {
    console.log();
    console.log(brand.muted('    No open positions'));
    console.log();
    return;
  }

  // Summary
  let totalPnL = 0;
  let totalValue = 0;

  for (const p of positions) {
    totalPnL += p.pnl ?? p.unrealizedPnL ?? 0;
    const qty = p.quantity ?? 0;
    const price = p.currentPrice ?? p.latestPrice ?? 0;
    totalValue += qty * (price >= 1 ? price / 100 : price);
  }

  console.log();
  console.log(
    brand.muted('    Positions: ') + brand.bright(String(positions.length)) +
    brand.muted('    Value: ') + brand.bright(`$${totalValue.toFixed(2)}`) +
    brand.muted('    PnL: ') + formatPnL(totalPnL)
  );
  console.log(brand.muted('    ' + '─'.repeat(60)));
  console.log();

  // Position rows
  for (const p of positions) {
    const marketName = truncate(p.market?.name ?? '—', 35);
    const outcomeName = p.outcome?.name ?? '—';
    const currentPrice = p.currentPrice ?? p.latestPrice ?? 0;
    const pnl = p.pnl ?? p.unrealizedPnL ?? 0;
    const qty = p.quantity ?? 0;

    console.log(
      `    ${brand.bright(marketName)}`
    );
    console.log(
      `      ${brand.muted(outcomeName.padEnd(16))} ` +
      `${formatQuantity(qty).padStart(4)} shares  ` +
      `${formatPrice(currentPrice).padStart(6)}  ` +
      `${probabilityBar(currentPrice, 15)}  ` +
      `${formatPnL(pnl)}`
    );
    console.log();
  }

  console.log(brand.muted('    ' + '─'.repeat(60)));
  console.log(brand.muted(`    Refresh #${iteration}  •  Press Ctrl+C to exit`));
}

export async function watchCommand(options: { interval?: string }): Promise<void> {
  if (!hasApiKey()) {
    error('Not authenticated. Run `xmarket login` first.');
    return;
  }

  const interval = options.interval ? parseInt(options.interval, 10) * 1000 : 10000;

  info('Starting portfolio monitor…');

  let iteration = 0;

  const refresh = async () => {
    try {
      iteration++;
      const data = await api.getPositions({ status: 'open', pageSize: 100 });
      const positions = data.items || data.positions || [];
      renderPositions(positions, iteration);
    } catch (err) {
      // Silently retry on next tick
    }
  };

  await refresh();

  const timer = setInterval(refresh, interval);

  // Graceful exit
  process.on('SIGINT', () => {
    clearInterval(timer);
    console.log();
    info('Monitor stopped');
    process.exit(0);
  });

  // Keep process alive
  await new Promise(() => {});
}
