# SKILL.md — xmarket-cli for AI Agents

You are operating the `xmarket` CLI, a command-line tool for the [xmarket.app](https://xmarket.app) prediction market platform. This document tells you everything you need to run commands, interpret output, and trade on behalf of a user.

## Quick Start

```bash
# Install globally
npm install -g xmarket-cli

# Or run from source
pnpm install && pnpm run build
node dist/index.js <command>
```

Once installed globally, all commands use `xmarket <command>`.

## Authentication

An API key is required for trading, orders, and positions. Public commands (market browsing, orderbook) work without auth.

```bash
# Check if authenticated
xmarket status

# Login (interactive — requires stdin)
xmarket login

# Or set via environment variable (preferred for non-interactive use)
export XMARKET_API_KEY="<key>"
```

**Never ask the user to paste their API key into chat.** Direct them to `xmarket login` or the environment variable.

## Commands

### Browse Markets

```bash
xmarket markets ls                          # List live markets
xmarket markets ls -s "bitcoin"             # Search by name
xmarket markets ls -c politics              # Filter by category
xmarket markets ls --status approved         # Filter by status (live|approved|closed|resolved)
xmarket markets ls --sort volume            # Sort results
xmarket markets ls -p 2 -n 10              # Page 2, 10 per page
xmarket search "election"                   # Shortcut for markets ls -s
```

### View Market Details

```bash
xmarket markets view <marketId>             # Full details + outcomes with probabilities
```

Output includes: name, description, category, status, volume, liquidity, expiry, and a table of outcomes with prices and probability bars.

### View Orderbook

```bash
xmarket ob <outcomeId>                      # Bid/ask depth for an outcome
```

Shows price levels, quantities, spread, and visual depth bars.

### Place Orders

```bash
# Buy shares
xmarket buy -m <marketId> -o <outcomeId> --price <cents> -q <quantity> -y

# Sell shares
xmarket sell -m <marketId> -o <outcomeId> --price <cents> -q <quantity> -y

# Full form
xmarket orders create -m <marketId> -o <outcomeId> -s buy --price 45 -q 10 -t limit -y
```

| Flag | Description | Required |
|------|-------------|----------|
| `-m, --market <id>` | Market ID | Yes |
| `-o, --outcome <id>` | Outcome ID | Yes |
| `--price <cents>` | Price in cents, 1–99 | Yes |
| `-q, --quantity <n>` | Number of shares | Yes |
| `-t, --type <type>` | `limit` (default) or `market` | No |
| `-y, --yes` | Skip confirmation prompt | No |

**Always pass `-y`** when running non-interactively (no stdin).

### Manage Orders

```bash
xmarket orders ls                           # List all orders
xmarket orders ls --status open             # Filter: all|open|filled|cancelled
xmarket orders cancel <orderId> -y          # Cancel one order
xmarket orders cancel-batch <id1> <id2> -y  # Cancel multiple
xmarket orders cancel-market <marketId> -y  # Cancel all orders for a market
```

### View Positions

```bash
xmarket positions                           # Open positions with PnL
xmarket pos --status closed                 # Closed positions
xmarket pos --sort pnl                      # Sort: pnl|quantity|value|latestPrice|market
xmarket pos -s "crypto"                     # Search by market name
```

### Interactive & Watch (NOT for agents)

These commands require persistent stdin or a terminal and should **not** be used by AI agents:

- `xmarket interactive` — Menu-driven guided mode
- `xmarket watch --interval 10` — Auto-refreshing portfolio dashboard

## Interpreting Output

- **Prices** are in cents. `45` means $0.45 per share and implies 45% probability.
- **Cost** of an order: `(price / 100) * quantity` in dollars. Example: 10 shares at 45¢ = $4.50.
- **PnL** is in dollars. `+` prefix = gain, `-` prefix = loss.
- **Order statuses:** `open`, `filled`, `partially_filled`, `cancelled`, `pending`, `failed`.
- **Probability bars** (`█░`) visualize the implied probability.

## Trading Safety Rules

These rules are **mandatory** when executing trades on behalf of a user:

1. **Always confirm before trading.** State the market name, outcome, side (buy/sell), price, quantity, and estimated cost. Wait for explicit user approval.
2. **Resolve ambiguity first.** If the user says "buy bitcoin", search for matching markets, show them, and ask which specific market and outcome they mean.
3. **Show cost estimates.** Before any buy: `(price / 100) * quantity`. Before any sell: explain the shares being sold and at what price.
4. **Confirm cancellations.** Before cancelling orders, list which orders will be cancelled.
5. **Never fabricate IDs.** Market IDs, outcome IDs, and order IDs must come from actual CLI output. Always look them up first.

## Workflow Examples

### User wants to find and trade a market

```bash
xmarket search "bitcoin"                          # 1. Find markets
xmarket markets view <marketId>                   # 2. Check details + outcomes
xmarket ob <outcomeId>                            # 3. Check orderbook/spread
# 4. Confirm with user: "Buy 10 shares of 'Yes' at 45¢ ($4.50). Proceed?"
xmarket buy -m <marketId> -o <outcomeId> --price 45 -q 10 -y  # 5. Execute
```

### User asks "what's my portfolio?"

```bash
xmarket positions                                 # Show positions + PnL
xmarket orders ls --status open                   # Show pending orders
```

### User wants to exit a position

```bash
xmarket positions                                 # 1. Find the position
xmarket ob <outcomeId>                            # 2. Check current prices
# 3. Confirm sell details with user
xmarket sell -m <marketId> -o <outcomeId> --price 60 -q 5 -y  # 4. Place sell
```

### User wants to cancel everything

```bash
xmarket orders ls --status open                   # 1. Show what's open
# 2. Confirm with user
xmarket orders cancel-market <marketId> -y        # 3. Cancel all for that market
```

## Error Handling

| Error | Meaning | Action |
|-------|---------|--------|
| "Not authenticated" | No API key configured | Run `xmarket login` or set `XMARKET_API_KEY` |
| HTTP 401 | Invalid or expired API key | Re-authenticate |
| HTTP 400 | Invalid parameters | Check market/outcome IDs, price (1–99), quantity (> 0) |
| HTTP 429 | Rate limited | CLI retries automatically (3 attempts with backoff) |
| Network error | Connectivity issue | CLI retries with exponential backoff |

## API Endpoints (for reference)

| Command | Method | Endpoint |
|---------|--------|----------|
| `markets ls` | GET | `/api/v1/markets` |
| `markets view` | GET | `/api/v1/markets/:id` |
| `ob` | GET | `/api/v1/orderbook/:outcomeId` |
| `positions` | GET | `/api/v1/positions` |
| `orders ls` | GET | `/openapi/v1/order/my-orders` |
| `buy` / `sell` | POST | `/openapi/v1/order` |
| `orders cancel` | POST | `/openapi/v1/order/:id/cancel` |
| `orders cancel-batch` | POST | `/openapi/v1/order/cancel-batch` |
| `orders cancel-market` | POST | `/openapi/v1/order/cancel-by-market/:id` |

Base URLs: `https://api.xmarket.app/api/v1` (public), `https://api.xmarket.app/openapi/v1` (authenticated).
