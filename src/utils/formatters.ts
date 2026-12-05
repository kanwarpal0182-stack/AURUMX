import type { OhlcPoint } from '../shared/types.ts';

export function formatINR(value: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatUSD(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatCurrency(value: number, currency: 'USD' | 'INR' | 'EUR' | 'GBP'): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const decimals = currency === 'INR' ? 0 : 2;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatSignedPct(pct: number): string {
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

export function formatTimestampIST(iso: string): string {
  try {
    const d = new Date(iso);
    return (
      d.toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }) + ' IST'
    );
  } catch {
    return iso;
  }
}

export interface IndicatorSeriesPoint {
  time: string;
  value: number;
}

export function computeSMA(points: OhlcPoint[], period: number): IndicatorSeriesPoint[] {
  const out: IndicatorSeriesPoint[] = [];
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    sum += points[i].close;
    if (i >= period) sum -= points[i - period].close;
    if (i >= period - 1) {
      out.push({ time: points[i].time, value: Number((sum / period).toFixed(2)) });
    }
  }
  return out;
}

export function computeEMA(points: OhlcPoint[], period: number): IndicatorSeriesPoint[] {
  if (points.length < period) return [];
  const k = 2 / (period + 1);
  const out: IndicatorSeriesPoint[] = [];
  let ema = points.slice(0, period).reduce((acc, p) => acc + p.close, 0) / period;
  out.push({ time: points[period - 1].time, value: Number(ema.toFixed(2)) });
  for (let i = period; i < points.length; i++) {
    ema = points[i].close * k + ema * (1 - k);
    out.push({ time: points[i].time, value: Number(ema.toFixed(2)) });
  }
  return out;
}

export function computeBollingerBands(points: OhlcPoint[], period = 20, mult = 2) {
  const upper: IndicatorSeriesPoint[] = [];
  const lower: IndicatorSeriesPoint[] = [];
  const middle: IndicatorSeriesPoint[] = [];
  for (let i = period - 1; i < points.length; i++) {
    const slice = points.slice(i - period + 1, i + 1);
    const mean = slice.reduce((a, b) => a + b.close, 0) / period;
    const variance = slice.reduce((a, b) => a + (b.close - mean) ** 2, 0) / period;
    const std = Math.sqrt(variance);
    upper.push({ time: points[i].time, value: Number((mean + mult * std).toFixed(2)) });
    middle.push({ time: points[i].time, value: Number(mean.toFixed(2)) });
    lower.push({ time: points[i].time, value: Number((mean - mult * std).toFixed(2)) });
  }
  return { upper, middle, lower };
}

export function computeRSI(points: OhlcPoint[], period = 14): IndicatorSeriesPoint[] {
  if (points.length <= period) return [];
  const out: IndicatorSeriesPoint[] = [];
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = points[i].close - points[i - 1].close;
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  const firstRsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  out.push({ time: points[period].time, value: Number(firstRsi.toFixed(2)) });

  for (let i = period + 1; i < points.length; i++) {
    const diff = points[i].close - points[i - 1].close;
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    const rsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
    out.push({ time: points[i].time, value: Number(rsi.toFixed(2)) });
  }
  return out;
}

export function computeMACD(points: OhlcPoint[]) {
  const ema12 = computeEMA(points, 12);
  const ema26 = computeEMA(points, 26);
  const ema26Map = new Map(ema26.map((p) => [p.time, p.value]));
  const macdLine: IndicatorSeriesPoint[] = [];
  for (const p of ema12) {
    const slow = ema26Map.get(p.time);
    if (slow !== undefined) {
      macdLine.push({ time: p.time, value: Number((p.value - slow).toFixed(2)) });
    }
  }
  if (macdLine.length < 9) return { macdLine, signalLine: [] as IndicatorSeriesPoint[] };
  const k = 2 / (9 + 1);
  let sig = macdLine.slice(0, 9).reduce((a, b) => a + b.value, 0) / 9;
  const signalLine: IndicatorSeriesPoint[] = [{ time: macdLine[8].time, value: Number(sig.toFixed(2)) }];
  for (let i = 9; i < macdLine.length; i++) {
    sig = macdLine[i].value * k + sig * (1 - k);
    signalLine.push({ time: macdLine[i].time, value: Number(sig.toFixed(2)) });
  }
  return { macdLine, signalLine };
}
