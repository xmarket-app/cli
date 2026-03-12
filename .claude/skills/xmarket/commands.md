# Xmarket CLI — Command Reference

Complete flag and option reference for every CLI command. All commands are run as `node dist/index.js <command>` from the project root.

## Auth

| Command | Description |
|---------|-------------|
| `login` | Interactively set API key (masked prompt). Stores in OS config dir. |
| `logout` | Remove stored API key and clear config. |
| `status` | Show whether an API key is configured and its masked value. |

## Markets

### `markets ls` (alias: `markets list`)

Browse and search prediction markets.

| Flag | Description | Default |
|------|-------------|---------|
| `-p, --page <n>` | Page number | `1` |
| `-n, --page-size <n>` | Results per page | `20` |
| `-s, --search <query>` | Search by market name | — |
| `-c, --category <cat>` | Filter by category | — |
| `--status <status>` | `live`, `approved`, `closed`, or `resolved` | `live` |
| `--sort <field>` | Sort field | — |

### `markets view <marketId>` (alias: `markets v`)

Show full details for a single market: name, description, category, status, volume, liquidity, expiry, and all outcomes with prices and probability bars.

### `search <query>`

Top-level shortcut. Equivalent to `markets ls -s "<query>"`.

| Flag | Description | Default |
|------|-------------|---------|
| `-n, --page-size <n>` | Results per page | `20` |

## Orderbook

### `orderbook <outcomeId>` (alias: `ob`)

Display the orderbook for a specific outcome. Shows asks (sell side, highest first), spread, and bids (buy side, highest first), with depth bars and quantities.

## Orders

### `orders ls` (alias: `orders list`)

List your orders.

| Flag | Description | Default |
|------|-------------|---------|
| `--status <status>` | `all`, `open`, `filled`, `cancelled` | `all` |
| `-p, --page <n>` | Page number | `1` |
| `-n, --page-size <n>` | Results per page | `20` |

### `orders create` (alias: `orders buy`)

Create a new order.

| Flag | Description | Required |
|------|-------------|----------|
| `-m, --market <id>` | Market ID | Yes |
| `-o, --outcome <id>` | Outcome ID | Yes |
| `-s, --side <side>` | `buy` or `sell` | Yes |
| `--price <cents>` | Price in cents (1–99) | Yes |
| `-q, --quantity <n>` | Number of shares | Yes |
| `-t, --type <type>` | `limit` or `market` | No (`limit`) |
| `-y, --yes` | Skip confirmation | No |

### `orders cancel <orderId>`

Cancel a single open order.

| Flag | Description |
|------|-------------|
| `-y, --yes` | Skip confirmation |

### `orders cancel-batch <id1> <id2> ...`

Cancel multiple orders in one request.

| Flag | Description |
|------|-------------|
| `-y, --yes` | Skip confirmation |

### `orders cancel-market <marketId>`

Cancel all open orders for a given market.

| Flag | Description |
|------|-------------|
| `-y, --yes` | Skip confirmation |

## Quick Trade

### `buy`

Top-level shortcut. Same flags as `orders create` but side is fixed to `buy`.

| Flag | Description | Required |
|------|-------------|----------|
| `-m, --market <id>` | Market ID | Yes |
| `-o, --outcome <id>` | Outcome ID | Yes |
| `--price <cents>` | Price in cents (1–99) | Yes |
| `-q, --quantity <n>` | Number of shares | Yes |
| `-t, --type <type>` | `limit` or `market` | No (`limit`) |
| `-y, --yes` | Skip confirmation | No |

### `sell`

Same as `buy` but side is fixed to `sell`. Identical flags.

## Positions

### `positions` (alias: `pos`)

View your trading positions with PnL.

| Flag | Description | Default |
|------|-------------|---------|
| `--status <status>` | `open` or `closed` | `open` |
| `-n, --page-size <n>` | Results per page | `50` |
| `--sort <field>` | `pnl`, `quantity`, `value`, `latestPrice`, `market`, `expiration`, `latestTrade` | `latestTrade` |
| `-s, --search <query>` | Search by market name | — |

## Interactive & Monitor

### `interactive` (alias: `i`)

Menu-driven guided mode. **Do not use from non-interactive contexts** — it requires stdin for prompts.

### `watch` (alias: `w`)

Auto-refreshing portfolio dashboard. Clears the terminal and redraws every tick.

| Flag | Description | Default |
|------|-------------|---------|
| `--interval <seconds>` | Refresh interval | `10` |

**Do not use from non-interactive contexts** — it runs indefinitely until Ctrl+C.

## API Endpoint Mapping

| CLI Command | HTTP Method | API Path |
|-------------|-------------|----------|
| `markets ls` | GET | `/api/v1/markets` |
| `markets view <id>` | GET | `/api/v1/markets/:id` |
| `ob <outcomeId>` | GET | `/api/v1/orderbook/:outcomeId` |
| `orders ls` | GET | `/openapi/v1/order/my-orders` |
| `buy` / `sell` / `orders create` | POST | `/openapi/v1/order` |
| `orders cancel <id>` | POST | `/openapi/v1/order/:id/cancel` |
| `orders cancel-batch` | POST | `/openapi/v1/order/cancel-batch` |
| `orders cancel-market <id>` | POST | `/openapi/v1/order/cancel-by-market/:id` |
| `positions` | GET | `/api/v1/positions` |

## Exit Codes

| Code | Meaning |
|------|---------|
| `0` | Success |
| `1` | Error (API failure, validation, auth) |
