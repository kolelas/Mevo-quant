import express, { Request, Response, Router } from 'express';
import { ChartingDataGateway } from './chartingDataGateway';
import { createSimulatedChartingGateway } from './chartingSimulatedProvider';

const ASSET_CLASSES = ['stocks', 'forex', 'crypto', 'commodities'] as const;
const TIMEFRAMES = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'] as const;

export type ChartingAssetClassParam = (typeof ASSET_CLASSES)[number];
export type ChartingTimeframe = (typeof TIMEFRAMES)[number];

export interface ParsedChartingBarsQuery {
  assetClass: ChartingAssetClassParam;
  symbol: string;
  timeframe: ChartingTimeframe;
  from?: number;
  to?: number;
  limit: number;
}

function optionalTimestamp(value: unknown): number | undefined | null {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function parseChartingBarsQuery(query: Request['query']): ParsedChartingBarsQuery | null {
  const assetClass = typeof query.assetClass === 'string' ? query.assetClass : '';
  const symbol = typeof query.symbol === 'string' ? query.symbol.trim().toUpperCase() : '';
  const timeframe = typeof query.timeframe === 'string' ? query.timeframe : '1h';
  const from = optionalTimestamp(query.from);
  const to = optionalTimestamp(query.to);
  const limitValue = query.limit === undefined ? 240 : Number(query.limit);
  const limit = Number.isSafeInteger(limitValue) ? limitValue : 0;

  if (!ASSET_CLASSES.includes(assetClass as ChartingAssetClassParam)) return null;
  if (!/^[A-Z0-9:._-]{1,24}$/.test(symbol)) return null;
  if (!TIMEFRAMES.includes(timeframe as ChartingTimeframe)) return null;
  if (from === null || to === null || limit < 1 || limit > 500) return null;
  if (from !== undefined && to !== undefined && from >= to) return null;

  return {
    assetClass: assetClass as ChartingAssetClassParam,
    symbol,
    timeframe: timeframe as ChartingTimeframe,
    ...(from === undefined ? {} : { from }),
    ...(to === undefined ? {} : { to }),
    limit,
  };
}

const INTERVAL_MS: Record<ChartingTimeframe, number> = {
  '1m': 60_000,
  '5m': 300_000,
  '15m': 900_000,
  '1h': 3_600_000,
  '4h': 14_400_000,
  '1d': 86_400_000,
  '1w': 604_800_000,
};

export function createChartingRouter(
  gateway: ChartingDataGateway = createSimulatedChartingGateway()
): Router {
  const router = express.Router();

  router.get('/bars', async (req: Request, res: Response) => {
    const parsed = parseChartingBarsQuery(req.query);
    if (!parsed) {
      res.status(400).json({
        error: 'Invalid chart request.',
        allowedAssetClasses: ASSET_CLASSES,
        allowedTimeframes: TIMEFRAMES,
        maxBars: 500,
      });
      return;
    }

    const intervalMs = INTERVAL_MS[parsed.timeframe];
    const to = Math.floor((parsed.to ?? Date.now()) / intervalMs) * intervalMs;
    const oldestAllowed = to - intervalMs * (parsed.limit - 1);
    const from = Math.max(parsed.from ?? oldestAllowed, oldestAllowed);

    try {
      const result = await gateway.getHistoricalBars({
        assetClass: parsed.assetClass,
        symbol: parsed.symbol,
        mode: 'simulated',
        from,
        to,
        interval: parsed.timeframe,
      });

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        symbol: parsed.symbol,
        assetClass: parsed.assetClass,
        timeframe: parsed.timeframe,
        dataMode: 'simulated',
        providerId: result.providerId,
        notice: 'Synthetic demonstration values. These are not live or historical market prices.',
        bars: result.bars,
      });
    } catch (error) {
      res.status(502).json({
        error: error instanceof Error ? error.message : 'Chart data could not be generated.',
      });
    }
  });

  return router;
}
