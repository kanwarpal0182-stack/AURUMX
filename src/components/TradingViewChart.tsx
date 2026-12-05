import React, { useEffect, useRef, useState } from 'react';
import {
  AreaSeries,
  BarSeries,
  CandlestickSeries,
  ColorType,
  HistogramSeries,
  LineSeries,
  createChart,
  type IChartApi,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import { useAurum } from '../context/AurumContext.tsx';
import type {
  ChartStyleType,
  HistoricalSeriesResponse,
  MetalType,
  OhlcPoint,
  TimeframeType,
} from '../shared/types.ts';
import {
  computeBollingerBands,
  computeEMA,
  computeMACD,
  computeRSI,
  computeSMA,
  formatCurrency,
} from '../utils/formatters.ts';

interface TradingViewChartProps {
  defaultMetal?: MetalType;
  defaultTimeframe?: TimeframeType;
  defaultCurrency?: 'USD' | 'INR';
  defaultCompare?: boolean;
  height?: number;
  title?: string;
}

const TIMEFRAMES: TimeframeType[] = ['1D', '1W', '1M', '3M', '6M', '1Y', '5Y', 'ALL'];
const CHART_STYLES: Array<{ id: ChartStyleType; label: string }> = [
  { id: 'candlestick', label: 'Candlestick' },
  { id: 'line', label: 'Line' },
  { id: 'area', label: 'Area' },
  { id: 'bar', label: 'Bar' },
];

function toChartTime(t: string): Time {
  if (/^\d+$/.test(t)) {
    return Number(t) as UTCTimestamp;
  }
  return t as Time;
}

export const TradingViewChart: React.FC<TradingViewChartProps> = ({
  defaultMetal = 'GOLD',
  defaultTimeframe = '3M',
  defaultCurrency = 'USD',
  defaultCompare = false,
  height = 420,
  title,
}) => {
  const { theme } = useAurum();
  const [metal, setMetal] = useState<MetalType>(defaultMetal);
  const [timeframe, setTimeframe] = useState<TimeframeType>(defaultTimeframe);
  const [currency, setCurrency] = useState<'USD' | 'INR'>(defaultCurrency);
  const [chartStyle, setChartStyle] = useState<ChartStyleType>('candlestick');
  const [compareMetals, setCompareMetals] = useState(defaultCompare);

  const [showSMA, setShowSMA] = useState(true);
  const [showEMA, setShowEMA] = useState(false);
  const [showBB, setShowBB] = useState(false);
  const [showVolume, setShowVolume] = useState(true);
  const [showRSI, setShowRSI] = useState(false);
  const [showMACD, setShowMACD] = useState(false);

  const [seriesData, setSeriesData] = useState<HistoricalSeriesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoverBar, setHoverBar] = useState<OhlcPoint | null>(null);

  const mainContainerRef = useRef<HTMLDivElement | null>(null);
  const oscContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMetal(defaultMetal);
  }, [defaultMetal]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(
      `/api/markets/history?metal=${metal}&timeframe=${timeframe}&currency=${currency}&compare=${compareMetals}`
    )
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load historical chart data');
        return (await res.json()) as HistoricalSeriesResponse;
      })
      .then((data) => {
        if (!cancelled) {
          setSeriesData(data);
          setHoverBar(data.points[data.points.length - 1] ?? null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Chart unavailable');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [metal, timeframe, currency, compareMetals]);

  useEffect(() => {
    const container = mainContainerRef.current;
    if (!container || !seriesData || seriesData.points.length === 0) return;

    const isDark = theme === 'dark';
    const bgColor = isDark ? '#111827' : '#FFFFFF';
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.06)';

    const chart: IChartApi = createChart(container, {
      width: container.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: bgColor },
        textColor,
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: gridColor },
        horzLines: { color: gridColor },
      },
      rightPriceScale: {
        borderColor: isDark ? '#1E293B' : '#E2E8F0',
      },
      timeScale: {
        borderColor: isDark ? '#1E293B' : '#E2E8F0',
        timeVisible: timeframe === '1D' || timeframe === '1W',
      },
      crosshair: {
        vertLine: { color: '#D4AF37', width: 1, labelBackgroundColor: '#D4AF37' },
        horzLine: { color: '#D4AF37', width: 1, labelBackgroundColor: '#D4AF37' },
      },
    });

    const points = seriesData.points;
    const primaryUp = metal === 'GOLD' ? '#10B981' : '#38BDF8';
    const primaryAccent = metal === 'GOLD' ? '#D4AF37' : '#C0C7D1';

    if (compareMetals && seriesData.comparisonSilverPoints?.length) {
      // Normalized % performance comparison for clean dual-asset scale
      const baseMain = points[0].close || 1;
      const compPts = seriesData.comparisonSilverPoints;
      const baseComp = compPts[0].close || 1;

      const mainLine = chart.addSeries(LineSeries, {
        color: metal === 'GOLD' ? '#D4AF37' : '#C0C7D1',
        lineWidth: 2,
        title: `${metal} (% Change)`,
      });
      mainLine.setData(
        points.map((p) => ({
          time: toChartTime(p.time),
          value: Number((((p.close - baseMain) / baseMain) * 100).toFixed(2)),
        }))
      );

      const compLine = chart.addSeries(LineSeries, {
        color: metal === 'GOLD' ? '#94A3B8' : '#D4AF37',
        lineWidth: 2,
        title: `${metal === 'GOLD' ? 'SILVER' : 'GOLD'} (% Change)`,
      });
      compLine.setData(
        compPts.map((p) => ({
          time: toChartTime(p.time),
          value: Number((((p.close - baseComp) / baseComp) * 100).toFixed(2)),
        }))
      );
    } else {
      if (chartStyle === 'candlestick') {
        const mainSeries = chart.addSeries(CandlestickSeries, {
          upColor: primaryUp,
          downColor: '#EF4444',
          borderUpColor: primaryUp,
          borderDownColor: '#EF4444',
          wickUpColor: primaryUp,
          wickDownColor: '#EF4444',
        });
        mainSeries.setData(
          points.map((p) => ({
            time: toChartTime(p.time),
            open: p.open,
            high: p.high,
            low: p.low,
            close: p.close,
          }))
        );
      } else if (chartStyle === 'bar') {
        const barSeriesInst = chart.addSeries(BarSeries, {
          upColor: primaryUp,
          downColor: '#EF4444',
        });
        barSeriesInst.setData(
          points.map((p) => ({
            time: toChartTime(p.time),
            open: p.open,
            high: p.high,
            low: p.low,
            close: p.close,
          }))
        );
      } else if (chartStyle === 'area') {
        const areaInst = chart.addSeries(AreaSeries, {
          lineColor: primaryAccent,
          topColor: metal === 'GOLD' ? 'rgba(212, 175, 55, 0.35)' : 'rgba(192, 199, 209, 0.32)',
          bottomColor: 'rgba(17, 24, 39, 0.0)',
          lineWidth: 2,
        });
        areaInst.setData(points.map((p) => ({ time: toChartTime(p.time), value: p.close })));
      } else {
        const lineInst = chart.addSeries(LineSeries, {
          color: primaryAccent,
          lineWidth: 2,
        });
        lineInst.setData(points.map((p) => ({ time: toChartTime(p.time), value: p.close })));
      }

      if (showSMA) {
        const sma = computeSMA(points, 20);
        if (sma.length > 0) {
          const smaLine = chart.addSeries(LineSeries, {
            color: '#F59E0B',
            lineWidth: 1,
            title: 'SMA 20',
          });
          smaLine.setData(sma.map((p) => ({ time: toChartTime(p.time), value: p.value })));
        }
      }

      if (showEMA) {
        const ema = computeEMA(points, 20);
        if (ema.length > 0) {
          const emaLine = chart.addSeries(LineSeries, {
            color: '#38BDF8',
            lineWidth: 1,
            title: 'EMA 20',
          });
          emaLine.setData(ema.map((p) => ({ time: toChartTime(p.time), value: p.value })));
        }
      }

      if (showBB) {
        const bb = computeBollingerBands(points, 20, 2);
        if (bb.upper.length > 0) {
          const upper = chart.addSeries(LineSeries, {
            color: 'rgba(168, 85, 247, 0.75)',
            lineWidth: 1,
            title: 'BB Upper',
          });
          upper.setData(bb.upper.map((p) => ({ time: toChartTime(p.time), value: p.value })));
          const lower = chart.addSeries(LineSeries, {
            color: 'rgba(168, 85, 247, 0.75)',
            lineWidth: 1,
            title: 'BB Lower',
          });
          lower.setData(bb.lower.map((p) => ({ time: toChartTime(p.time), value: p.value })));
        }
      }

      if (showVolume && points.some((p) => p.volume > 0)) {
        const volSeries = chart.addSeries(HistogramSeries, {
          priceFormat: { type: 'volume' },
          priceScaleId: '',
        });
        volSeries.priceScale().applyOptions({
          scaleMargins: { top: 0.82, bottom: 0 },
        });
        volSeries.setData(
          points.map((p) => ({
            time: toChartTime(p.time),
            value: p.volume,
            color: p.close >= p.open ? 'rgba(16, 185, 129, 0.28)' : 'rgba(239, 68, 68, 0.28)',
          }))
        );
      }
    }

    chart.subscribeCrosshairMove((param) => {
      if (!param.time) return;
      const key = String(param.time);
      const found = points.find((pt) => pt.time === key);
      if (found) setHoverBar(found);
    });

    chart.timeScale().fitContent();

    const ro = new ResizeObserver(() => {
      if (container.clientWidth > 0) {
        chart.applyOptions({ width: container.clientWidth });
      }
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      chart.remove();
    };
  }, [seriesData, chartStyle, showSMA, showEMA, showBB, showVolume, compareMetals, theme, metal, timeframe, height]);

  // Oscillator Sub-Chart (RSI or MACD)
  useEffect(() => {
    const oscEl = oscContainerRef.current;
    if (!oscEl || !seriesData || (!showRSI && !showMACD)) return;

    const isDark = theme === 'dark';
    const oscChart = createChart(oscEl, {
      width: oscEl.clientWidth,
      height: 150,
      layout: {
        background: { type: ColorType.Solid, color: isDark ? '#111827' : '#FFFFFF' },
        textColor: isDark ? '#94A3B8' : '#475569',
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 10,
      },
      grid: {
        vertLines: { color: isDark ? 'rgba(148,163,184,0.06)' : 'rgba(15,23,42,0.05)' },
        horzLines: { color: isDark ? 'rgba(148,163,184,0.06)' : 'rgba(15,23,42,0.05)' },
      },
      rightPriceScale: { borderColor: isDark ? '#1E293B' : '#E2E8F0' },
      timeScale: { borderColor: isDark ? '#1E293B' : '#E2E8F0' },
    });

    const points = seriesData.points;
    if (showRSI) {
      const rsiData = computeRSI(points, 14);
      if (rsiData.length > 0) {
        const rsiLine = oscChart.addSeries(LineSeries, {
          color: '#A855F7',
          lineWidth: 2,
          title: 'RSI (14)',
        });
        rsiLine.setData(rsiData.map((d) => ({ time: toChartTime(d.time), value: d.value })));
      }
    }
    if (showMACD) {
      const { macdLine, signalLine } = computeMACD(points);
      if (macdLine.length > 0) {
        const mLine = oscChart.addSeries(LineSeries, {
          color: '#38BDF8',
          lineWidth: 2,
          title: 'MACD',
        });
        mLine.setData(macdLine.map((d) => ({ time: toChartTime(d.time), value: d.value })));
      }
      if (signalLine.length > 0) {
        const sLine = oscChart.addSeries(LineSeries, {
          color: '#F59E0B',
          lineWidth: 1,
          title: 'Signal',
        });
        sLine.setData(signalLine.map((d) => ({ time: toChartTime(d.time), value: d.value })));
      }
    }

    oscChart.timeScale().fitContent();
    const ro = new ResizeObserver(() => {
      if (oscEl.clientWidth > 0) oscChart.applyOptions({ width: oscEl.clientWidth });
    });
    ro.observe(oscEl);

    return () => {
      ro.disconnect();
      oscChart.remove();
    };
  }, [seriesData, showRSI, showMACD, theme]);

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] overflow-hidden">
      {/* Toolbar Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {title || (metal === 'GOLD' ? 'Gold Bullion Chart' : 'Silver Bullion Chart')}
            </h2>
            {hoverBar && (
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                <span>O {formatCurrency(hoverBar.open, currency)}</span>
                <span>H {formatCurrency(hoverBar.high, currency)}</span>
                <span>L {formatCurrency(hoverBar.low, currency)}</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  C {formatCurrency(hoverBar.close, currency)}
                </span>
              </div>
            )}
          </div>
          {seriesData && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {seriesData.symbol} · {currency === 'INR' ? 'India Landed Parity (INR)' : 'USD per Troy Oz'} · Source: {seriesData.source}
              {seriesData.isDemoFallback ? ' (Reference Series)' : ''}
            </p>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#080B12] border border-slate-200 dark:border-slate-800">
            {(['GOLD', 'SILVER'] as MetalType[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetal(m)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  metal === m
                    ? 'bg-[#D4AF37] text-[#080B12]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {m === 'GOLD' ? 'Gold' : 'Silver'}
              </button>
            ))}
          </div>

          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#080B12] border border-slate-200 dark:border-slate-800">
            {(['USD', 'INR'] as const).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrency(cur)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  currency === cur
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {cur}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setCompareMetals((v) => !v)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              compareMetals
                ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-400'
            }`}
          >
            Compare Gold vs Silver
          </button>
        </div>
      </div>

      {/* Timeframes, Styles & Technical Indicators */}
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#0D1320]">
        <div className="flex flex-wrap items-center gap-1">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-2.5 py-1 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap ${
                timeframe === tf
                  ? 'bg-[#D4AF37] text-[#080B12]'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            {CHART_STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                disabled={compareMetals}
                onClick={() => setChartStyle(st.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap disabled:opacity-40 ${
                  chartStyle === st.id && !compareMetals
                    ? 'bg-slate-900 dark:bg-slate-700 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { label: 'MA 20', active: showSMA, toggle: () => setShowSMA((v) => !v) },
              { label: 'EMA 20', active: showEMA, toggle: () => setShowEMA((v) => !v) },
              { label: 'Bollinger', active: showBB, toggle: () => setShowBB((v) => !v) },
              { label: 'Volume', active: showVolume, toggle: () => setShowVolume((v) => !v) },
              { label: 'RSI', active: showRSI, toggle: () => setShowRSI((v) => !v) },
              { label: 'MACD', active: showMACD, toggle: () => setShowMACD((v) => !v) },
            ].map((ind) => (
              <button
                key={ind.label}
                type="button"
                onClick={ind.toggle}
                className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  ind.active
                    ? 'border-[#D4AF37]/70 bg-[#D4AF37]/15 text-[#B48C17] dark:text-[#E5C76B]'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {ind.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart Viewport */}
      <div className="relative">
        {loading && (
          <div
            style={{ height }}
            className="flex items-center justify-center text-xs text-slate-500 dark:text-slate-400"
          >
            Loading market series...
          </div>
        )}
        {error && !loading && (
          <div
            style={{ height }}
            className="flex items-center justify-center text-xs text-red-500"
          >
            {error}
          </div>
        )}
        <div
          ref={mainContainerRef}
          className={loading || error ? 'hidden' : 'w-full'}
          style={{ height }}
        />

        {(showRSI || showMACD) && !loading && !error && (
          <div className="border-t border-slate-200 dark:border-slate-800">
            <div className="px-4 py-1 text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-[#0D1320]">
              Oscillators: {[showRSI ? 'RSI (14)' : null, showMACD ? 'MACD (12, 26, 9)' : null].filter(Boolean).join(' · ')}
            </div>
            <div ref={oscContainerRef} className="w-full" style={{ height: 150 }} />
          </div>
        )}
      </div>
    </section>
  );
};
