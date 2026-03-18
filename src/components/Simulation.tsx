import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ASSETS, AssetClass, MonthSnapshot, PortfolioAllocation, RiskProfile, TradeAction } from '../types';
import { runFullSimulation } from '../engine';
import { simulateMarket } from '../api';

interface Props {
  profile: RiskProfile;
  allocation: PortfolioAllocation;
  startingCapital: number;
  onComplete: (history: MonthSnapshot[], trades: TradeAction[]) => void;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PHASE_COLORS: Record<string, string> = {
  bull: '#10B981',
  bear: '#EF4444',
  correction: '#F59E0B',
  recovery: '#3B82F6',
  stable: '#6B7280',
};
const PHASE_LABELS: Record<string, string> = {
  bull: '🐂 Bull Market',
  bear: '🐻 Bear Market',
  correction: '📉 Correction',
  recovery: '🌱 Recovery',
  stable: '📋 Stable',
};

export function Simulation({ allocation, startingCapital, onComplete }: Props) {
  const [history, setHistory] = useState<MonthSnapshot[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [speed, setSpeed] = useState<'slow' | 'normal' | 'fast'>('normal');
  const [paused, setPaused] = useState(false);
  const [activeEvent, setActiveEvent] = useState<MonthSnapshot['event'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [showTradePanel, setShowTradePanel] = useState(false);
  const [trades, setTrades] = useState<TradeAction[]>([]);
  const [tradeFrom, setTradeFrom] = useState<AssetClass | ''>('');
  const [tradeTo, setTradeTo] = useState<AssetClass | ''>('');
  const [tradePercent, setTradePercent] = useState(25);
  const fullHistory = useRef<MonthSnapshot[]>([]);
  const timerRef = useRef<number>(0);

  const TOTAL_MONTHS = 36;

  useEffect(() => {
    setLoading(true);
    simulateMarket(allocation, startingCapital, TOTAL_MONTHS)
      .then(data => {
        fullHistory.current = data.history;
        setHistory([data.history[0]]);
        setCurrentIndex(0);
        setLoading(false);
      })
      .catch(() => {
        fullHistory.current = runFullSimulation(allocation, startingCapital, TOTAL_MONTHS);
        setHistory([fullHistory.current[0]]);
        setCurrentIndex(0);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (paused || currentIndex >= TOTAL_MONTHS || showTradePanel) return;

    const speeds = { slow: 800, normal: 400, fast: 100 };
    timerRef.current = window.setTimeout(() => {
      const nextIndex = currentIndex + 1;
      const nextSnapshot = fullHistory.current[nextIndex];
      if (!nextSnapshot) return;

      setHistory(prev => [...prev, nextSnapshot]);
      setCurrentIndex(nextIndex);

      if (nextSnapshot.event) {
        setActiveEvent(nextSnapshot.event);
        setPaused(true);
      }
    }, speeds[speed]);

    return () => clearTimeout(timerRef.current);
  }, [currentIndex, paused, speed, showTradePanel]);

  const current = history[history.length - 1];
  if (loading) return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="simulation" style={{ textAlign: 'center', padding: '60px 20px' }}>
      <h2>Connecting to n8n simulation engine...</h2>
      <p style={{ color: '#9ca3af', marginTop: 8 }}>Running market simulation on n8n.luciq.ch</p>
    </motion.div>
  );
  if (!current) return null;

  const yearMonth = (m: number) => {
    const year = Math.floor(m / 12) + 1;
    const month = m % 12;
    return `Year ${year}, ${MONTH_NAMES[month]}`;
  };

  const returnPct = ((current.portfolioValue - startingCapital) / startingCapital * 100);
  const isUp = returnPct >= 0;
  const isDone = currentIndex >= TOTAL_MONTHS;

  const maxVal = Math.max(...history.map(h => h.portfolioValue), startingCapital * 1.5);
  const minVal = Math.min(...history.map(h => h.portfolioValue), startingCapital * 0.5);
  const range = maxVal - minVal;

  // Get assets that have value > 0 right now
  const activeAssets = ASSETS.filter(a => (current.assetValues[a.id] || 0) > 10);

  function handleOpenTrade() {
    setPaused(true);
    setShowTradePanel(true);
    setTradeFrom('');
    setTradeTo('');
    setTradePercent(25);
  }

  function handleExecuteTrade() {
    if (!tradeFrom || !tradeTo || tradeFrom === tradeTo) return;
    const fromValue = current.assetValues[tradeFrom] || 0;
    const moveAmount = fromValue * (tradePercent / 100);
    if (moveAmount < 1) return;

    // Record the trade
    const trade: TradeAction = {
      month: current.month,
      type: 'rebalance',
      from: tradeFrom,
      to: tradeTo,
      amount: moveAmount,
    };
    setTrades(prev => [...prev, trade]);

    // Apply trade to all future snapshots in fullHistory
    for (let i = currentIndex; i < fullHistory.current.length; i++) {
      const snap = fullHistory.current[i];
      const fromVal = snap.assetValues[tradeFrom] || 0;
      const toVal = snap.assetValues[tradeTo] || 0;
      // Scale the move proportionally based on current month's ratio
      const ratio = i === currentIndex ? 1 : (snap.assetValues[tradeFrom] || 0) / Math.max(1, fromValue);
      const scaledMove = i === currentIndex ? moveAmount : moveAmount * ratio;
      snap.assetValues[tradeFrom] = Math.max(0, fromVal - scaledMove);
      snap.assetValues[tradeTo] = toVal + scaledMove;
      snap.portfolioValue = ASSETS.reduce((sum, a) => sum + (snap.assetValues[a.id] || 0), 0);
    }

    // Update current history display
    setHistory(prev => {
      const updated = [...prev];
      const last = { ...updated[updated.length - 1] };
      last.assetValues = { ...fullHistory.current[currentIndex].assetValues };
      last.portfolioValue = fullHistory.current[currentIndex].portfolioValue;
      updated[updated.length - 1] = last;
      return updated;
    });

    setShowTradePanel(false);
    setPaused(false);
  }

  function handleCancelTrade() {
    setShowTradePanel(false);
    if (!activeEvent) setPaused(false);
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="simulation">
      <div className="sim-header">
        <h2>🎢 Market Simulation</h2>
        <div className="sim-time">
          <span className="sim-month">{yearMonth(current.month)}</span>
          <span className="sim-phase" style={{ color: PHASE_COLORS[current.phase] }}>
            {PHASE_LABELS[current.phase]}
          </span>
        </div>
      </div>

      {/* Event popup */}
      <AnimatePresence>
        {activeEvent && paused && !showTradePanel && (
          <motion.div
            className="event-popup"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
          >
            <div className="event-content">
              <span className="event-emoji">{activeEvent.emoji}</span>
              <h3>{activeEvent.title}</h3>
              <p>{activeEvent.description}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-primary"
                  onClick={() => { setActiveEvent(null); setPaused(false); }}
                >
                  Continue →
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => { setActiveEvent(null); handleOpenTrade(); }}
                >
                  📊 Trade
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Trade Panel */}
      <AnimatePresence>
        {showTradePanel && (
          <motion.div
            className="trade-panel"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >
            <h3>📊 Trade Assets</h3>
            <p className="trade-hint">Move funds between your asset classes. Frequent trading reduces your patience score!</p>

            <div className="trade-selectors">
              <div className="trade-select-group">
                <label>Sell from:</label>
                <div className="trade-asset-buttons">
                  {activeAssets.map(asset => (
                    <button
                      key={asset.id}
                      className={`trade-asset-btn ${tradeFrom === asset.id ? 'selected' : ''}`}
                      onClick={() => setTradeFrom(asset.id)}
                      style={tradeFrom === asset.id ? { borderColor: asset.color, backgroundColor: asset.color + '22' } : {}}
                    >
                      <span>{asset.emoji}</span>
                      <span className="trade-asset-label">{asset.label}</span>
                      <span className="trade-asset-value">
                        CHF {(current.assetValues[asset.id] || 0).toLocaleString('de-CH', { maximumFractionDigits: 0 })}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="trade-select-group">
                <label>Buy into:</label>
                <div className="trade-asset-buttons">
                  {ASSETS.filter(a => a.id !== tradeFrom).map(asset => (
                    <button
                      key={asset.id}
                      className={`trade-asset-btn ${tradeTo === asset.id ? 'selected' : ''}`}
                      onClick={() => setTradeTo(asset.id)}
                      style={tradeTo === asset.id ? { borderColor: asset.color, backgroundColor: asset.color + '22' } : {}}
                    >
                      <span>{asset.emoji}</span>
                      <span className="trade-asset-label">{asset.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="trade-amount-group">
                <label>Amount: {tradePercent}% of {tradeFrom ? ASSETS.find(a => a.id === tradeFrom)?.label : '...'}</label>
                {tradeFrom && (
                  <span className="trade-amount-value">
                    ≈ CHF {((current.assetValues[tradeFrom as AssetClass] || 0) * tradePercent / 100).toLocaleString('de-CH', { maximumFractionDigits: 0 })}
                  </span>
                )}
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={tradePercent}
                  onChange={e => setTradePercent(Number(e.target.value))}
                  className="trade-slider"
                />
                <div className="trade-quick-amounts">
                  {[25, 50, 75, 100].map(pct => (
                    <button
                      key={pct}
                      className={`btn btn-small ${tradePercent === pct ? 'active' : ''}`}
                      onClick={() => setTradePercent(pct)}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="trade-actions">
              <button
                className="btn btn-primary"
                onClick={handleExecuteTrade}
                disabled={!tradeFrom || !tradeTo || tradeFrom === tradeTo}
              >
                Execute Trade
              </button>
              <button className="btn btn-secondary" onClick={handleCancelTrade}>
                Cancel
              </button>
            </div>

            {trades.length > 0 && (
              <div className="trade-history">
                <span className="trade-count">Trades this round: {trades.length}</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Portfolio value */}
      <div className="sim-portfolio">
        <div className="portfolio-value">
          <span className="value-label">Portfolio Value</span>
          <motion.span
            className={`value-amount ${isUp ? 'up' : 'down'}`}
            key={current.portfolioValue.toFixed(0)}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
          >
            CHF {current.portfolioValue.toLocaleString('de-CH', { maximumFractionDigits: 0 })}
          </motion.span>
          <span className={`value-return ${isUp ? 'up' : 'down'}`}>
            {isUp ? '▲' : '▼'} {returnPct.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Chart */}
      <div className="sim-chart">
        <div className="chart-baseline" style={{ bottom: `${((startingCapital - minVal) / range) * 100}%` }}>
          <span>CHF {startingCapital.toLocaleString()}</span>
        </div>
        <div className="chart-bars">
          {history.map((snap, i) => (
            <div
              key={i}
              className="chart-bar"
              style={{
                height: `${((snap.portfolioValue - minVal) / range) * 100}%`,
                backgroundColor: PHASE_COLORS[snap.phase],
                opacity: i === history.length - 1 ? 1 : 0.6,
              }}
              title={`Month ${snap.month}: CHF ${snap.portfolioValue.toFixed(0)}`}
            />
          ))}
        </div>
      </div>

      {/* Asset breakdown */}
      <div className="sim-assets">
        {ASSETS.filter(a => (allocation[a.id] || 0) > 0 || (current.assetValues[a.id] || 0) > 0).map(asset => {
          const val = current.assetValues[asset.id] || 0;
          const ret = current.returns[asset.id] || 0;
          return (
            <div key={asset.id} className="sim-asset-row">
              <span className="sim-asset-name">{asset.emoji} {asset.label}</span>
              <span className="sim-asset-value">
                CHF {val.toLocaleString('de-CH', { maximumFractionDigits: 0 })}
              </span>
              <span className={`sim-asset-return ${ret >= 0 ? 'up' : 'down'}`}>
                {ret >= 0 ? '+' : ''}{(ret * 100).toFixed(1)}%
              </span>
            </div>
          );
        })}
      </div>

      {/* Controls */}
      <div className="sim-controls">
        {!isDone ? (
          <>
            <button
              className={`btn btn-small ${speed === 'slow' ? 'active' : ''}`}
              onClick={() => setSpeed('slow')}
            >🐢 Slow</button>
            <button
              className={`btn btn-small ${speed === 'normal' ? 'active' : ''}`}
              onClick={() => setSpeed('normal')}
            >▶️ Normal</button>
            <button
              className={`btn btn-small ${speed === 'fast' ? 'active' : ''}`}
              onClick={() => setSpeed('fast')}
            >⚡ Fast</button>
            <button
              className="btn btn-small"
              onClick={() => setPaused(!paused)}
            >{paused ? '▶️ Resume' : '⏸️ Pause'}</button>
            <button
              className="btn btn-small btn-trade"
              onClick={handleOpenTrade}
              disabled={showTradePanel}
            >📊 Trade</button>
          </>
        ) : (
          <motion.button
            className="btn btn-primary btn-large"
            onClick={() => onComplete(fullHistory.current, trades)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            See Your Results →
          </motion.button>
        )}
      </div>

      {/* Progress bar */}
      <div className="sim-progress">
        <div className="progress-bar">
          <motion.div
            className="progress-fill"
            animate={{ width: `${(currentIndex / TOTAL_MONTHS) * 100}%` }}
            style={{ backgroundColor: PHASE_COLORS[current.phase] }}
          />
        </div>
        <span className="progress-label">
          Month {currentIndex} of {TOTAL_MONTHS} (3 years)
          {trades.length > 0 && ` · ${trades.length} trade${trades.length > 1 ? 's' : ''}`}
        </span>
      </div>
    </motion.div>
  );
}
