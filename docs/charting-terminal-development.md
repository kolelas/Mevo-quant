# Charting Terminal — Development Notes

## Current foundation

The Charting workspace is mounted at `/charting` and remains isolated from Strategy Lab and Quant Lab.

- Chart application: `VelaWorkspace` from `@luxalgo/vela/workspace`, pinned to `0.11.2`.
- Renderer: Vela's native chart renderer, using the dark MEVO palette.
- Workspace layouts: single, two side-by-side, two stacked and four-chart grid through Vela's built-in layout picker.
- Shared workspace controls: symbol search, timeframe, chart style, indicators, drawing toolbar, crosshair and layout selection.
- Data provider: MEVO's Vela-compatible `DataProvider`, registered as `mevo`.
- Data API: `GET /api/v1/charting/bars`, with bounded range requests.
- Data source: deterministic synthetic fixture only.
- Supported demonstration asset classes: stocks, forex, crypto and commodities.
- Supported timeframes: 1m, 5m, 15m, 1h, 4h, 1d and 1w.
- The provider enumerates the supported symbols so the native symbol picker can resolve them.
- Four named chart cells are seeded; the initial layout is one chart and the built-in picker can reveal two- and four-chart arrangements.
- Workspace state is saved locally under the dedicated key `mevo-charting-workspace-v1`.
- Named workspace snapshots are managed separately under `mevo-charting-saved-layouts-v1`, capped at 20 entries per browser.
- Named snapshots use Vela's documented `getState()` / `applyState()` state document, preserving the layout and chart content rather than storing only the visible symbols.

## Saved layout manager

The MEVO preset manager supports save, load, rename and delete. It stores complete workspace snapshots in browser local storage and clearly indicates that presets are browser-local, not account-synced. Storage failures are caught and reported in the workspace status line. This is a local-first development feature; account sync and server-side persistence are not implemented.

## Data provenance and boundaries

All candle values are synthetic demonstration values, not actual market prices and not historical market data. The provider maps Vela's canonical timeframe values to the API's explicit timeframe vocabulary and returns epoch-millisecond OHLCV bars.

No external market-data provider is connected. No broker connections, real-time market feed, order execution or copy trading are implemented.

## Renderer lifecycle

The React component creates one Vela workspace in a client-side effect and destroys it on unmount. Vela owns its chart cells, layout switching, shared chrome and chart cleanup. The MEVO provider fetches only synthetic bars through the server gateway.

Vela attribution remains visible in the chart workspace in accordance with its Apache-2.0 notice.

## Next development stages

1. Verify the workspace and saved-layout flows in a real browser at desktop and mobile sizes.
2. Add a curated native-indicator panel only after each control is wired to the engine.
3. Validate drawing tools and saved drawing state through browser interaction tests.
4. Build the News Calendar as an independent module with its own data provenance and timezone handling.
