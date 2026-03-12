#!/usr/bin/env node

import { Command } from 'commander';
import { printBanner, heading, info, brand, error as uiError } from './lib/ui.js';
import { loginCommand, logoutCommand, statusCommand } from './commands/auth.js';
import { listMarketsCommand, viewMarketCommand } from './commands/markets.js';
import { orderbookCommand } from './commands/orderbook.js';
import { listOrdersCommand, createOrderCommand, cancelOrderCommand, cancelBatchCommand, cancelByMarketCommand } from './commands/orders.js';
import { listPositionsCommand } from './commands/positions.js';
import { interactiveCommand } from './commands/interactive.js';
import { watchCommand } from './commands/watch.js';

const program = new Command();

program
  .name('xmarket')
  .description('CLI for the xmarket.app prediction market platform')
  .version('1.0.0')
  .hook('preAction', () => {
    printBanner();
  });

// ─── Auth Commands ──────────────────────────────────────────────────────

program
  .command('login')
  .description('Configure your Xmarket API key')
  .action(loginCommand);

program
  .command('logout')
  .description('Remove your stored API key')
  .action(logoutCommand);

program
  .command('status')
  .description('Show authentication status')
  .action(statusCommand);

// ─── Markets ────────────────────────────────────────────────────────────

const markets = program
  .command('markets')
  .description('Browse and search prediction markets');

markets
  .command('list')
  .alias('ls')
  .description('List prediction markets')
  .option('-p, --page <number>', 'Page number', '1')
  .option('-n, --page-size <number>', 'Results per page', '20')
  .option('-s, --search <query>', 'Search by name')
  .option('-c, --category <category>', 'Filter by category')
  .option('--status <status>', 'Filter by status (live, approved, closed, resolved)')
  .option('--sort <field>', 'Sort by field')
  .action(listMarketsCommand);

markets
  .command('view <marketId>')
  .alias('v')
  .description('View market details and outcomes')
  .action(viewMarketCommand);

// ─── Orderbook ──────────────────────────────────────────────────────────

program
  .command('orderbook <outcomeId>')
  .alias('ob')
  .description('View orderbook depth for an outcome')
  .action(orderbookCommand);

// ─── Orders ─────────────────────────────────────────────────────────────

const orders = program
  .command('orders')
  .description('Manage your orders');

orders
  .command('list')
  .alias('ls')
  .description('List your orders')
  .option('--status <status>', 'Filter by status (all, open, filled, cancelled)')
  .option('-p, --page <number>', 'Page number', '1')
  .option('-n, --page-size <number>', 'Results per page', '20')
  .action(listOrdersCommand);

orders
  .command('create')
  .alias('buy')
  .description('Create a new order')
  .requiredOption('-m, --market <id>', 'Market ID')
  .requiredOption('-o, --outcome <id>', 'Outcome ID')
  .requiredOption('-s, --side <side>', 'Order side (buy or sell)')
  .option('-t, --type <type>', 'Order type (limit or market)', 'limit')
  .requiredOption('--price <cents>', 'Price in cents (1-99)')
  .requiredOption('-q, --quantity <num>', 'Number of shares')
  .option('-y, --yes', 'Skip confirmation prompt')
  .action(createOrderCommand);

orders
  .command('cancel <orderId>')
  .description('Cancel an open order')
  .option('-y, --yes', 'Skip confirmation prompt')
  .action(cancelOrderCommand);

orders
  .command('cancel-batch <orderIds...>')
  .description('Cancel multiple orders at once')
  .option('-y, --yes', 'Skip confirmation prompt')
  .action(cancelBatchCommand);

orders
  .command('cancel-market <marketId>')
  .description('Cancel all open orders for a market')
  .option('-y, --yes', 'Skip confirmation prompt')
  .action(cancelByMarketCommand);

// ─── Positions ──────────────────────────────────────────────────────────

program
  .command('positions')
  .alias('pos')
  .description('View your trading positions')
  .option('--status <status>', 'Filter by status (open, closed)')
  .option('-n, --page-size <number>', 'Results per page', '50')
  .option('--sort <field>', 'Sort by (pnl, quantity, value, latestPrice, market, expiration, latestTrade)')
  .option('-s, --search <query>', 'Search positions by market name')
  .action(listPositionsCommand);

// ─── Quick Trade Shortcuts ──────────────────────────────────────────────

program
  .command('buy')
  .description('Quick buy — shorthand for orders create --side buy')
  .requiredOption('-m, --market <id>', 'Market ID')
  .requiredOption('-o, --outcome <id>', 'Outcome ID')
  .requiredOption('--price <cents>', 'Price in cents (1-99)')
  .requiredOption('-q, --quantity <num>', 'Number of shares')
  .option('-t, --type <type>', 'Order type (limit or market)', 'limit')
  .option('-y, --yes', 'Skip confirmation prompt')
  .action((opts: any) => createOrderCommand({ ...opts, side: 'buy' }));

program
  .command('sell')
  .description('Quick sell — shorthand for orders create --side sell')
  .requiredOption('-m, --market <id>', 'Market ID')
  .requiredOption('-o, --outcome <id>', 'Outcome ID')
  .requiredOption('--price <cents>', 'Price in cents (1-99)')
  .requiredOption('-q, --quantity <num>', 'Number of shares')
  .option('-t, --type <type>', 'Order type (limit or market)', 'limit')
  .option('-y, --yes', 'Skip confirmation prompt')
  .action((opts: any) => createOrderCommand({ ...opts, side: 'sell' }));

// ─── Interactive Mode ───────────────────────────────────────────────────

program
  .command('interactive')
  .alias('i')
  .description('Interactive trading mode — browse, trade, and manage from a menu')
  .action(interactiveCommand);

// ─── Search Shortcut ────────────────────────────────────────────────────

program
  .command('search <query>')
  .description('Quick search for markets by name')
  .option('-n, --page-size <number>', 'Results per page', '20')
  .action((query: string, opts: any) => listMarketsCommand({ ...opts, search: query }));

// ─── Watch / Monitor ────────────────────────────────────────────────────

program
  .command('watch')
  .alias('w')
  .description('Live portfolio monitor — auto-refreshing position dashboard')
  .option('--interval <seconds>', 'Refresh interval in seconds', '10')
  .action(watchCommand);

// ─── Error Handling ─────────────────────────────────────────────────────

// ─── Default: show overview when no command given ───────────────────────

if (process.argv.length <= 2) {
  printBanner();
  heading('Getting Started');
  console.log();
  console.log(brand.muted('  Auth'));
  console.log(`    ${brand.secondary('xmarket login')}                   Configure your API key`);
  console.log(`    ${brand.secondary('xmarket status')}                  Check authentication`);
  console.log();
  console.log(brand.muted('  Markets'));
  console.log(`    ${brand.secondary('xmarket markets ls')}              Browse open markets`);
  console.log(`    ${brand.secondary('xmarket markets ls -s "bitcoin"')} Search markets`);
  console.log(`    ${brand.secondary('xmarket search "bitcoin"')}        Quick search shortcut`);
  console.log(`    ${brand.secondary('xmarket markets view <id>')}       View market details`);
  console.log(`    ${brand.secondary('xmarket ob <outcomeId>')}          View orderbook depth`);
  console.log();
  console.log(brand.muted('  Trading'));
  console.log(`    ${brand.secondary('xmarket buy')}  ${brand.muted('-m <market> -o <outcome> --price 50 -q 10')}`);
  console.log(`    ${brand.secondary('xmarket sell')} ${brand.muted('-m <market> -o <outcome> --price 60 -q 5')}`);
  console.log(`    ${brand.secondary('xmarket orders ls')}               Your open orders`);
  console.log(`    ${brand.secondary('xmarket orders cancel <id>')}      Cancel an order`);
  console.log();
  console.log(brand.muted('  Portfolio'));
  console.log(`    ${brand.secondary('xmarket positions')}               View positions & PnL`);
  console.log(`    ${brand.secondary('xmarket watch')}                   Live portfolio monitor`);
  console.log();
  console.log(brand.muted('  Interactive'));
  console.log(`    ${brand.secondary('xmarket interactive')}             Guided trading menu`);
  console.log();
  info('Run `xmarket <command> --help` for detailed usage');
  console.log();
  process.exit(0);
}

// ─── Error Handling ─────────────────────────────────────────────────────

program.exitOverride();

try {
  await program.parseAsync(process.argv);
} catch (err: unknown) {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code: string }).code;
    if (code === 'commander.helpDisplayed' || code === 'commander.version') {
      process.exit(0);
    }
  }
  // Unhandled errors
  if (err instanceof Error && err.message) {
    uiError(err.message);
  }
  process.exit(1);
}
