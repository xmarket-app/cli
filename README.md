# xmarket-cli

![Tests](https://img.shields.io/badge/tests-122%20passed-brightgreen)
![Coverage](https://img.shields.io/badge/coverage-84%25-green)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)
![Node](https://img.shields.io/badge/node-%3E%3D18-339933)
![License](https://img.shields.io/badge/license-MIT-blue)

A terminal client for the [xmarket.app](https://xmarket.app) prediction market platform. Browse markets, place trades, manage orders, and monitor your portfolio — all from the command line.

```
  ╔══════════════════════════════════════════════════════════════════════╗
  ║  ██╗  ██╗ ███╗   ███╗  █████╗  ██████╗  ██╗  ██╗ ███████╗ ████████╗  ║
  ║  ╚██╗██╔╝ ████╗ ████║ ██╔══██╗ ██╔══██╗ ██║ ██╔╝ ██╔════╝ ╚══██╔══╝  ║
  ║   ╚███╔╝  ██╔████╔██║ ███████║ ██████╔╝ █████╔╝  █████╗      ██║     ║
  ║   ██╔██╗  ██║╚██╔╝██║ ██╔══██║ ██╔══██╗ ██╔═██╗  ██╔══╝      ██║     ║
  ║  ██╔╝ ██╗ ██║ ╚═╝ ██║ ██║  ██║ ██║  ██║ ██║  ██╗ ███████╗    ██║     ║
  ║  ╚═╝  ╚═╝ ╚═╝     ╚═╝ ╚═╝  ╚═╝ ╚═╝  ╚═╝ ╚═╝  ╚═╝ ╚══════╝    ╚═╝     ║
  ║                        Prediction Market CLI                         ║
  ╚══════════════════════════════════════════════════════════════════════╝
```

## Quick Start

```bash
# Install from a release tarball (recommended)
pnpm install -g xmarket-cli-1.0.0.tgz

# Authenticate
xmarket login

# Browse markets
xmarket markets ls
xmarket search "bitcoin"

# Start the interactive trading menu
xmarket interactive
```

## Installation

Requires **Node.js 18+**.

### From release (recommended)

Download the latest `.tgz` from [Releases](../../releases), then:

```bash
pnpm install -g xmarket-cli-1.0.0.tgz
```

This installs the `xmarket` command globally — no build step needed.

### From source

```bash
git clone <repo-url> && cd xmarket-cli
pnpm install
pnpm run build

# Link globally so `xmarket` works anywhere
pnpm link --global
```

Or run directly without linking:

```bash
node dist/index.js <command>
```

## Authentication

The CLI needs an API key from [xmarket.app](https://xmarket.app). Your key is stored in your OS config directory via [conf](https://github.com/sindresorhus/conf) and never written to the project.

```bash
xmarket login          # Prompted securely (masked input)
xmarket status         # Check current auth state
xmarket logout         # Remove stored key
```

You can also set the key via environment variable:

```bash
export XMARKET_API_KEY="your-key-here"
```

The env variable takes precedence over the stored config.

### API Base URLs

The CLI requires two environment variables for the API endpoints:

```bash
export XMARKET_BASE_URL="https://api.xmarket.app/api/v1"
export XMARKET_OPENAPI_URL="https://api.xmarket.app/openapi/v1"
```

These are stored in your OS config on first run. If not set, API calls will fail until configured.

## Commands

### Markets

```bash
# List live markets (paginated)
xmarket markets ls
xmarket markets ls --page 2 --page-size 10

# Search by name
xmarket markets ls -s "election"
xmarket search "election"          # shortcut

# Filter by category or status
xmarket markets ls -c politics
xmarket markets ls --status approved

# View a specific market with outcome probabilities
xmarket markets view <marketId>
```

### Orderbook

```bash
# View bid/ask depth for an outcome
xmarket orderbook <outcomeId>
xmarket ob <outcomeId>             # alias
```

Displays a depth-chart style table with bid/ask quantities, prices, spread, and visual depth bars.

### Trading

```bash
# Quick buy/sell (top-level shortcuts)
xmarket buy  -m <marketId> -o <outcomeId> --price 45 -q 10
xmarket sell -m <marketId> -o <outcomeId> --price 60 -q 5

# Full form via orders subcommand
xmarket orders create -m <marketId> -o <outcomeId> -s buy --price 45 -q 10 -t limit
```

Every trade shows an order summary box and asks for confirmation before submitting. Pass `-y` to skip the prompt (useful for scripting).

**Options:**

| Flag | Description |
|------|-------------|
| `-m, --market <id>` | Market ID (required) |
| `-o, --outcome <id>` | Outcome ID (required) |
| `--price <cents>` | Price in cents, 1–99 (required) |
| `-q, --quantity <num>` | Number of shares (required) |
| `-t, --type <type>` | `limit` (default) or `market` |
| `-y, --yes` | Skip confirmation |

### Order Management

```bash
# List your orders
xmarket orders ls
xmarket orders ls --status open
xmarket orders ls --status filled

# Cancel a single order
xmarket orders cancel <orderId>

# Cancel multiple orders at once
xmarket orders cancel-batch <id1> <id2> <id3>

# Cancel all orders for a specific market
xmarket orders cancel-market <marketId>
```

All cancel operations require confirmation (bypass with `-y`).

### Positions

```bash
# View open positions with PnL
xmarket positions
xmarket pos                        # alias

# Filter and sort
xmarket positions --status closed
xmarket positions --sort pnl
xmarket positions -s "crypto"      # search by market name
```

Displays a summary line with total position count, portfolio value, and aggregate PnL, followed by a detailed table with per-position probability bars.

### Live Portfolio Monitor

```bash
# Auto-refreshing dashboard (default: every 10s)
xmarket watch
xmarket w                          # alias

# Custom refresh interval
xmarket watch --interval 5
```

Full-screen terminal dashboard that clears and redraws on each tick. Shows all open positions with current prices, probability bars, and PnL. Press `Ctrl+C` to exit.

### Interactive Mode

```bash
xmarket interactive
xmarket i                          # alias
```

A menu-driven interface that walks you through:

1. **Browsing/searching** markets
2. **Viewing** outcomes with probability bars
3. **Placing** buy/sell orders with guided prompts
4. **Checking** your open orders and positions

Ideal for exploring the platform without memorizing command flags.

## For AI Agents

If you are an AI coding assistant or agent, see **[SKILL.md](SKILL.md)** for a complete reference on how to operate this CLI non-interactively — including all commands, flags, output interpretation, trading safety rules, and workflow patterns.

A Claude Code skill is also available at `.claude/skills/xmarket/SKILL.md` for use as a [slash command](https://docs.anthropic.com/en/docs/claude-code/skills).

## Project Structure

```
src/
├── index.ts               Entry point and command registration
├── lib/
│   ├── api.ts             API client — all xmarket endpoints, retry logic
│   ├── config.ts          Persistent config (API key, base URLs)
│   └── ui.ts              TUI primitives — colors, tables, spinners, bars
└── commands/
    ├── auth.ts            login, logout, status
    ├── markets.ts         markets list, markets view
    ├── orderbook.ts       orderbook depth display
    ├── orders.ts          create, cancel, batch cancel
    ├── positions.ts       positions list with PnL
    ├── interactive.ts     guided trading menu
    └── watch.ts           live portfolio monitor
```

## API Reference

The CLI wraps the [Xmarket API](https://docs.xmarket.app):

| Endpoint | CLI Command |
|----------|-------------|
| `GET /api/v1/markets` | `xmarket markets ls` |
| `GET /api/v1/markets/:id` | `xmarket markets view <id>` |
| `GET /api/v1/orderbook/:outcomeId` | `xmarket ob <outcomeId>` |
| `GET /openapi/v1/order/my-orders` | `xmarket orders ls` |
| `POST /openapi/v1/order` | `xmarket buy` / `xmarket sell` |
| `POST /openapi/v1/order/batch` | (available via API client) |
| `POST /openapi/v1/order/:id/cancel` | `xmarket orders cancel <id>` |
| `POST /openapi/v1/order/cancel-batch` | `xmarket orders cancel-batch` |
| `POST /openapi/v1/order/cancel-by-market/:id` | `xmarket orders cancel-market <id>` |
| `GET /api/v1/positions` | `xmarket positions` |

**Base URLs** (configured via environment variables):
- Public (markets, orderbook): `XMARKET_BASE_URL`
- Authenticated (orders, positions): `XMARKET_OPENAPI_URL`

## Safety

- All trading actions (buy, sell, cancel) require explicit confirmation
- API key is stored in your OS config directory, never in the repo
- Rate-limited requests are automatically retried with exponential backoff (up to 3 retries)
- Price validation enforces the 1–99 cent range before any API call
- The `-y` flag for skipping confirmations must be explicitly passed

## Development

```bash
# Run in dev mode (no build step, uses tsx)
pnpm run dev -- markets ls

# Build
pnpm run build

# Run built version
pnpm start -- markets ls
```

## Testing

```bash
pnpm test                # run all tests
pnpm run test:watch      # watch mode
pnpm run test:coverage   # full coverage report
```

**122 tests** across 8 test suites using [Vitest](https://vitest.dev) with [v8 coverage](https://v8.dev/blog/javascript-code-coverage).

| Module | Statements | Branches | Functions | Lines |
|--------|:----------:|:--------:|:---------:|:-----:|
| **src/lib/api.ts** | 100% | 87.5% | 100% | 100% |
| **src/lib/config.ts** | 100% | 100% | 100% | 100% |
| **src/lib/ui.ts** | 100% | 100% | 100% | 100% |
| **src/commands/auth.ts** | 90% | 66.7% | 75% | 89.7% |
| **src/commands/markets.ts** | 100% | 75% | 100% | 100% |
| **src/commands/orderbook.ts** | 100% | 61.5% | 100% | 100% |
| **src/commands/orders.ts** | 93% | 84.1% | 100% | 93.4% |
| **src/commands/positions.ts** | 100% | 61.5% | 100% | 100% |
| **Overall** | **84.4%** | **76.1%** | **93.3%** | **83.8%** |

> `interactive.ts` and `watch.ts` are excluded from coverage — they require stdin and run indefinitely.

## License

MIT
