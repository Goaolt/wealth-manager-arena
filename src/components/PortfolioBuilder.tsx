import { useState } from 'react';
import { motion } from 'framer-motion';
import { ASSETS, PortfolioAllocation, RiskProfile } from '../types';

interface Props {
  profile: RiskProfile;
  onComplete: (allocation: PortfolioAllocation) => void;
}

export function PortfolioBuilder({ profile, onComplete }: Props) {
  const [allocation, setAllocation] = useState<PortfolioAllocation>(
    Object.fromEntries(ASSETS.map(a => [a.id, 0]))
  );

  const total = Object.values(allocation).reduce((s, v) => s + v, 0);
  const remaining = 100 - total;
  const isValid = total === 100;

  function setAssetPct(assetId: string, value: number) {
    const clamped = Math.max(0, Math.min(100, value));
    const otherTotal = total - (allocation[assetId] || 0);
    if (otherTotal + clamped > 100) return;
    setAllocation({ ...allocation, [assetId]: clamped });
  }

  function autoBalance() {
    const pct = Math.floor(100 / ASSETS.length);
    const remainder = 100 - pct * ASSETS.length;
    const bal: PortfolioAllocation = {};
    ASSETS.forEach((a, i) => {
      bal[a.id] = pct + (i === 0 ? remainder : 0);
    });
    setAllocation(bal);
  }

  // Suggested allocation based on profile
  function suggestForProfile() {
    const suggestions: Record<string, PortfolioAllocation> = {
      'steady-saver': { bonds: 40, etfs: 25, 'real-estate': 15, cash: 15, stocks: 5, crypto: 0 },
      'balanced-builder': { etfs: 35, bonds: 20, stocks: 20, 'real-estate': 15, cash: 10, crypto: 0 },
      'growth-hunter': { stocks: 35, etfs: 30, 'real-estate': 15, bonds: 10, crypto: 10, cash: 0 },
      'bold-adventurer': { stocks: 30, crypto: 25, etfs: 25, 'real-estate': 10, bonds: 10, cash: 0 },
    };
    setAllocation(suggestions[profile.archetype] || {});
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="portfolio-builder"
    >
      <div className="portfolio-header">
        <h2>💼 Build Your Portfolio</h2>
        <p>
          You have <strong>CHF 100'000</strong> to invest. Allocate it across asset classes.
          <br />
          <span className="hint">Tip: Diversification means not putting all your eggs in one basket!</span>
        </p>
      </div>

      <div className="allocation-controls">
        <div className="allocation-summary">
          <div className={`allocation-total ${isValid ? 'valid' : remaining < 0 ? 'over' : ''}`}>
            <span className="total-pct">{total}%</span>
            <span className="total-label">allocated</span>
          </div>
          {remaining > 0 && <span className="remaining">{remaining}% remaining</span>}
          {isValid && <span className="check">✓ Ready to invest!</span>}
        </div>

        <div className="quick-actions">
          <button className="btn btn-small" onClick={autoBalance}>Equal Split</button>
          <button className="btn btn-small" onClick={suggestForProfile}>
            Suggest for {profile.emoji} {profile.label}
          </button>
          <button className="btn btn-small" onClick={() => setAllocation(Object.fromEntries(ASSETS.map(a => [a.id, 0])))}>
            Reset
          </button>
        </div>
      </div>

      <div className="asset-list">
        {ASSETS.map((asset) => (
          <motion.div
            key={asset.id}
            className="asset-card"
            style={{ borderLeftColor: asset.color }}
            whileHover={{ x: 3 }}
          >
            <div className="asset-info">
              <div className="asset-header">
                <span className="asset-emoji">{asset.emoji}</span>
                <span className="asset-name">{asset.label}</span>
                <span className="asset-risk" style={{ color: asset.color }}>
                  Risk: {'●'.repeat(Math.ceil(asset.riskLevel / 2))}{'○'.repeat(5 - Math.ceil(asset.riskLevel / 2))}
                </span>
              </div>
              <p className="asset-desc">{asset.description}</p>
            </div>
            <div className="asset-slider">
              <input
                type="range"
                min={0}
                max={100}
                value={allocation[asset.id] || 0}
                onChange={(e) => setAssetPct(asset.id, parseInt(e.target.value))}
                style={{ accentColor: asset.color }}
              />
              <div className="asset-pct-input">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={allocation[asset.id] || 0}
                  onChange={(e) => setAssetPct(asset.id, parseInt(e.target.value) || 0)}
                />
                <span>%</span>
              </div>
            </div>
            {(allocation[asset.id] || 0) > 0 && (
              <div className="asset-value" style={{ color: asset.color }}>
                CHF {((allocation[asset.id] || 0) * 1000).toLocaleString()}
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Visual pie representation */}
      {total > 0 && (
        <div className="portfolio-preview">
          <div className="pie-bars">
            {ASSETS.filter(a => (allocation[a.id] || 0) > 0).map(asset => (
              <motion.div
                key={asset.id}
                className="pie-segment"
                style={{
                  backgroundColor: asset.color,
                  width: `${allocation[asset.id]}%`,
                }}
                initial={{ width: 0 }}
                animate={{ width: `${allocation[asset.id]}%` }}
                title={`${asset.label}: ${allocation[asset.id]}%`}
              />
            ))}
          </div>
        </div>
      )}

      <motion.button
        className={`btn btn-primary btn-large ${!isValid ? 'btn-disabled' : ''}`}
        onClick={() => isValid && onComplete(allocation)}
        whileHover={isValid ? { scale: 1.05 } : {}}
        whileTap={isValid ? { scale: 0.95 } : {}}
        disabled={!isValid}
      >
        {isValid ? 'Start Simulation →' : `Allocate ${remaining}% more to continue`}
      </motion.button>
    </motion.div>
  );
}
