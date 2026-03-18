import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ASSETS, MonthSnapshot, PortfolioAllocation, RiskProfile } from '../types';
import { runFullSimulation } from '../engine';
import { simulateMarket } from '../api';

interface Props {
  profile: RiskProfile;
  allocation: PortfolioAllocation;
  startingCapital: number;
  onComplete: (history: MonthSnapshot[]) => void;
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
  const fullHistory = useRef<MonthSnapshot[]>([]);
  const timerRef = useRef<number>(0);

  const TOTAL_MONTHS = 36;

  useEffect(() => {
    // Try n8n backend first, fallback to local engine
    setLoading(true);
    simulateMarket(allocation, startingCapital, TOTAL_MONTHS)
      .then(data => {
        fullHistory.current = data.history;
        setHistory([data.history[0]]);
        setCurrentIndex(0);
        setLoading(false);
      })
      .catch(() => {
        // Fallback to local simulation engine
        fullHistory.current = runFullSimulation(allocation, startingCapital, TOTAL_MONTHS);
        setHistory([fullHistory.current[0]]);
        setCurrentIndex(0);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (paused || currentIndex >= TOTAL_MONTHS) return;

    const speeds = { slow: 800, normal: 400, fast: 100 };
    timerRef.current = window.setTimeout(() => {
      const nextIndex = currentIndex + 1;
      const nextSnapshot = fullHistory.current[nextIndex];
      if (!nextSnapshot) return;

      setHistory(prev => [...prev, nextSnapshot]);
      setCurrentIndex(nextIndex);

      if (nextSnapshot.event) {
        setActiveEvent(nextSnapshot.event);
        setPaused(true); // Pause on events for player to read
      }
    }, speeds[speed]);

    return () => clearTimeout(timerRef.current);
  }, [currentIndex, paused, speed]);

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

  // Chart: simplified bar chart of portfolio value over time
  const maxVal = Math.max(...history.map(h => h.portfolioValue), startingCapital * 1.5);
  const minVal = Math.min(...history.map(h => h.portfolioValue), startingCapital * 0.5);
  const range = maxVal - minVal;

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
        {activeEvent && paused && (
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
              <button
                className="btn btn-primary"
                onClick={() => { setActiveEvent(null); setPaused(false); }}
              >
                Continue →
              </button>
            </div>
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
        {ASSETS.filter(a => (allocation[a.id] || 0) > 0).map(asset => {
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
          </>
        ) : (
          <motion.button
            className="btn btn-primary btn-large"
            onClick={() => onComplete(fullHistory.current)}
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
        <span className="progress-label">Month {currentIndex} of {TOTAL_MONTHS} (3 years)</span>
      </div>
    </motion.div>
  );
}
