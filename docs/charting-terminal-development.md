# Charting Terminal — Development Notes

## Current renderer foundation

The Charting workspace is mounted at \`/charting\` and remains isolated from Strategy Lab and Quant Lab.

- Renderer: MEVO-authored React/SVG chart renderer; no third-party chart engine is installed or embedded.
- Chart presentation: candlesticks and close-line mode, OHLC price axis, time labels, grid, pointer crosshair and synthetic volume bars.
- Visible chart studies currently include EMA 20, SMA 50, Bollinger Bands and VWAP overlays, plus configurable RSI and MACD subpanels. RSI period is adjustable from 2–100; MACD fast/slow/signal periods are adjustable within validated ranges, with fast always below slow.\n- Indicator calculation foundation: a separate typed engine and metadata catalogue cover SMA, EMA, SMMA, LWMA, Bollinger Bands, Envelopes, RSI, MACD, Stochastic, CCI, ATR, Momentum, Rate of Change, Williams %R, OBV, MFI, ADX and Standard Deviation. Parabolic SAR, Ichimoku, Awesome Oscillator, Acceleration Oscillator, Alligator and Fractals are explicitly marked in development and are not represented as implemented.\n- Indicator calculations return bar-aligned nullable series, preserve warm-up gaps and are independently unit-tested. The calculation engine is not yet fully connected to the visible chart catalogue.
- Layouts: single, two-chart and four-chart responsive grids.
- Chart controls: symbol selection per panel and shared timeframe selection.
- Chart navigation: zoom controls, mouse-wheel zoom anchored to the cursor, drag-to-pan, touch/pointer panning, and reset-to-latest view. The viewport keeps indicator series, candles, session overlays, calendar markers, volume and time labels aligned to the same visible bar range.
- Drawing tools: per-panel horizontal price levels, two-point trendlines, right-extending rays and price/time rectangles, with a clear-drawings control. New drawings store price and bar-time anchors rather than screen pixels, so they remain attached to the same chart data while zooming and panning. Legacy screen-coordinate drawings continue to render for backward compatibility. Drawings are isolated by chart panel, symbol and timeframe, and are included in saved workspace presets.
- Workspace persistence: named workspaces stored in browser local storage, capped at 20; load, rename, duplicate and delete actions are available in the manager. RSI/MACD parameter settings and per-chart drawings are included in saved workspaces. Older workspace records load with default indicator settings.
- Watchlists: create named symbol lists, select an active list, add/remove supported symbols, and load a selected symbol into a chosen visible chart. Watchlists persist in browser local storage independently of chart workspaces.
- Data API: \`GET /api/v1/charting/bars\`, with bounded range requests.
- Data source: deterministic synthetic fixture only.
- Demonstration asset classes: stocks, forex, crypto and commodities.
- Demonstration timeframes: 1m, 5m, 15m, 1h, 4h, 1d and 1w.

## White-label and dependency policy

The chart display is rendered by MEVO-owned application code. No third-party chart vendor logo, watermark, external attribution mark or chart-engine link is displayed in the workspace.

The renderer uses native browser SVG and React already present in the application. It does not embed a third-party chart engine. Required notices for unrelated dependencies elsewhere in the website remain governed by their own licences; this does not grant permission to remove legal notices from those components.

## Data provenance and product boundaries

All candle values are synthetic demonstration values, not actual market prices and not historical market data. The chart requests the explicit simulated endpoint and displays the simulated-data state in the interface.

No external market-data provider is connected. No broker connection, real-time market feed, trading signals, order execution or copy trading is implemented.

## Current implementation limits

This is the first MEVO-native renderer foundation, not yet a complete professional charting suite. It currently provides the core chart display, a first set of visible studies, symbol/timeframe selection, responsive multi-chart layouts and local workspace presets. The broader indicator calculation engine is a separate foundation stage; its full catalogue UI integration and remaining formulas are still outstanding.

Not yet implemented: chart replay, server-synced layouts, alerting, historical provider integration, and a verified live data service. These must be built and tested as separate stages rather than represented as already available.

## Verification requirements

Before calling this production-ready:
1. Run the repository's full test suite, TypeScript check and production build.
2. Verify desktop and mobile chart rendering in a real browser.
3. Test all symbol/timeframe combinations against the simulated API and validate chronological OHLCV data.
4. Verify saved workspace persistence and multi-chart interactions.
5. Audit any future library or data-provider licence, attribution, redistribution and commercial terms before integration.


## Searchable indicator library — current implementation

- The Studies action opens the searchable Indicator Library with category filtering, active-study counts, and clear availability states.
- The library is generated from the typed indicator catalogue rather than a hard-coded short list. Available entries can be enabled or disabled across visible chart panels; development entries remain visible but disabled so incomplete calculations are not presented as working features.
- Implemented calculation outputs are connected to chart rendering: moving-average and volatility overlays render on the price chart, while supported oscillators and measures render in separate indicator panels.
- Period settings for supported indicators and the MACD fast/slow/signal settings are configurable and saved with named workspaces.
- Multi-output calculations now render every populated line in stable order. Moving-average envelopes display centre, upper and lower bands; the same renderer supports future multi-line overlays without indicator-specific SVG code. Separate panels scale to each indicator's observed range rather than forcing every series to include zero.
- Current limitation: indicators are still selected once per type, so duplicate instances with independent parameters are not yet supported. Remaining catalogue definitions and advanced drawing tools are planned for subsequent stages.


## Session overlays and calendar markers

- The Sessions & news drawer controls session shading/boundary lines, the next-session countdown, and calendar event markers independently.
- London, New York and Tokyo windows are selectable. Session windows use their own named time zones so daylight-saving changes are reflected in chart overlays and countdowns.
- Session display preferences and manually entered calendar events persist in browser local storage.
- Calendar events support a title, date/time and low/medium/high impact marker. Events are drawn only when they fall within the visible chart's time range.
- Important limitation: there is no verified external economic-news calendar connected. Markers are user-entered only and must not be interpreted as a live news feed. The chart itself still uses synthetic demonstration bars; historical event placement is illustrative until a real market-data feed is integrated.


## Custom session configuration and calendar import

- Session hours can be edited per named session and stored as browser preferences. Supported time zones include Johannesburg, London, New York, Chicago, Los Angeles, Tokyo, Singapore, Sydney and UTC. IANA time-zone identifiers handle daylight-saving changes where applicable.
- Session overlays and countdown use the same saved custom hours and time zone. Overnight windows are supported; weekly weekend closures remain in effect.
- Calendar events can be entered manually or imported from CSV. The CSV format requires a header row followed by `time,title,impact`; impact must be `high`, `medium` or `low`. Date/time values should include an explicit time zone or UTC offset to avoid ambiguity.
- CSV import is local browser import, not a live external news feed. It does not validate event accuracy or fetch announcements. Imported records are stored with the same local calendar events.

- The session configuration and CSV-import implementation is tracked in the current `main` revision; full CI verification is required after the syntax correction commit.


## Drawing selection and history refinement

- Existing chart drawings can be selected from the Drawing Manager and by clicking their visible chart geometry. Selected price levels, trendlines, rays, rectangles and Fibonacci groups receive a distinct highlight; selecting an object in the manager keeps it identifiable on the chart.
- Undo and redo now update the drawing history state separately from the parent drawing update, avoiding parent-state updates from inside a React state updater.
- Drawing editing: select drawings from the manager or chart; rename and recolour; hide/show; lock/unlock; duplicate unlocked drawings; delete unlocked drawings; and drag complete drawings, horizontal levels or individual endpoint handles; and delete the selected unlocked drawing with Delete/Backspace (Escape cancels an active drawing tool). Locked drawings are protected from dragging, duplication, editing and deletion. Undo/redo tracks drawing changes.


## Per-drawing colours and names

- Each newly created drawing receives a distinct colour from a rotating palette and a default editable name.
- Selecting a drawing on the chart opens the Drawing Manager and selects that object. Its name and line colour can be changed in the manager; locked drawings cannot be edited.
- Colour and name are stored on the drawing object and persist with saved chart workspaces.
- Existing drawings without a saved colour retain the default violet appearance until changed.


## Quick Studies presets and saved-layout navigation

- Quick Studies adds curated Trend, Momentum, Volatility and Volume study sets from the implemented indicator catalogue. It adds to the current selection rather than silently replacing it; Clear studies is a separate explicit action.
- Presets only request indicators marked available by the indicator engine. The UI does not enable catalogue entries that remain in development.
- The Charting workspace sidebar's Saved layouts item opens the existing local Saved Workspaces manager. Saved workspaces include symbols, timeframe, panel layout, studies, indicator parameters/instances/styles, drawings and per-chart hidden indicator lines.
- Persistence remains browser-local and device-specific; there is no account or server synchronization.


## Drawing and workspace management refinements

- The Drawing Manager can duplicate an unlocked drawing. The copy is offset from the original and is immediately selected so it can be renamed, recoloured or repositioned.
- Saved Workspaces now support inline rename, duplicate and delete in addition to load. Duplicates preserve the saved chart configuration and use a new ID and timestamp.
- The 20-workspace cap is enforced when saving or duplicating; existing workspaces are never silently evicted to make room. Users must delete a saved item before making room.
- All drawing and workspace persistence remains local to the current browser. No cloud synchronization or account-level storage is implied.
