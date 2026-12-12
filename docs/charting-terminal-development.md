# Charting Terminal — Development Notes

## Current foundation

The Charting workspace is mounted at `/charting` and remains isolated from Strategy Lab and Quant Lab.

- Chart renderer: `@luxalgo/vela` pinned to `0.11.2`.
- Renderer input: normalized OHLCV bars supplied to Vela through its offline `data` option.
- Data API: `GET /api/v1/charting/bars`.
- Data source: deterministic synthetic fixture only.
- Supported demonstration asset classes: stocks, forex, crypto and commodities.
- Supported timeframes: 1m, 5m, 15m, 1h, 4h, 1d and 1w.
- The API response includes `dataMode: simulated`, the provider ID and a plain-language synthetic-data notice.

## Boundaries

No external market-data provider is connected. No broker connections, real-time market feed, order execution or copy trading are implemented. Synthetic chart values must never be represented as actual or historical market prices.

## Renderer lifecycle

The React chart component requests a fresh fixture series when the asset class, symbol or timeframe changes. It creates a Vela chart from the returned OHLCV bars and destroys the previous chart instance on refresh or unmount.

Vela attribution remains visible in the chart workspace in accordance with its Apache-2.0 notice.

## Next development stages

1. Verify this chart renderer in a real browser at desktop and mobile sizes.
2. Add user-controlled chart layouts and supported chart styles.
3. Add a curated native-indicator panel only after each control is wired to the engine.
4. Add drawing tools and workspace persistence with tests.
5. Build the News Calendar as an independent module with its own data provenance and timezone handling.
