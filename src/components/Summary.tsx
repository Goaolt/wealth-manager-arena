import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ASSETS, MonthSnapshot, PortfolioAllocation, RiskProfile, ScoreBreakdown, TradeAction } from '../types';
import { calculateScore } from '../engine';
import { calculateScore as calculateScoreRemote } from '../api';

interface Props {
  profile: RiskProfile;
  allocation: PortfolioAllocation;
  history: MonthSnapshot[];
  trades: TradeAction[];
  startingCapital: number;
  onPlayAgain: () => void;
}

export function Summary({ profile, allocation, history, trades, startingCapital, onPlayAgain }: Props) {
  // Calculate locally first for instant display, then try n8n backend
  const localScore = calculateScore(allocation, history, trades, profile, startingCapital);
  const [score, setScore] = useState<ScoreBreakdown>(localScore);

  useEffect(() => {
    calculateScoreRemote(allocation, history, trades, profile, startingCapital)
      .then(remoteScore => {
        setScore({
          totalReturn: remoteScore.totalReturn,
          diversificationScore: remoteScore.diversificationScore,
          patienceScore: remoteScore.patienceScore,
          riskAlignmentScore: remoteScore.riskAlignmentScore,
          totalScore: remoteScore.totalScore,
          grade: remoteScore.grade,
          lessons: remoteScore.lessons,
        });
      })
      .catch(() => { /* keep local score */ });
  }, []);

  const finalValue = history[history.length - 1]?.portfolioValue ?? startingCapital;

  const gradeColors: Record<string, string> = {
    'A+': '#10B981', 'A': '#10B981', 'B': '#3B82F6',
    'C': '#F59E0B', 'D': '#F97316', 'F': '#EF4444',
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="summary">
      <div className="summary-hero">
        <motion.div
          className="grade-circle"
          style={{ borderColor: gradeColors[score.grade] || '#6B7280' }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.3 }}
        >
          <span className="grade-letter" style={{ color: gradeColors[score.grade] }}>{score.grade}</span>
          <span className="grade-score">{score.totalScore}/100</span>
        </motion.div>
        <h2>Round Complete!</h2>
        <p className="summary-profile">{profile.emoji} {profile.label}</p>
      </div>

      {/* Financial results */}
      <div className="summary-results">
        <div className="result-card">
          <span className="result-label">Starting Capital</span>
          <span className="result-value">CHF {startingCapital.toLocaleString()}</span>
        </div>
        <div className="result-card">
          <span className="result-label">Final Value</span>
          <span className={`result-value ${finalValue >= startingCapital ? 'up' : 'down'}`}>
            CHF {finalValue.toLocaleString('de-CH', { maximumFractionDigits: 0 })}
          </span>
        </div>
        <div className="result-card">
          <span className="result-label">Total Return</span>
          <span className={`result-value ${score.totalReturn >= 0 ? 'up' : 'down'}`}>
            {score.totalReturn >= 0 ? '+' : ''}{score.totalReturn.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Score breakdown */}
      <div className="score-breakdown">
        <h3>📊 Score Breakdown</h3>
        <div className="score-bars">
          {[
            { label: '🌈 Diversification', value: score.diversificationScore, max: 25 },
            { label: '🧘 Patience', value: score.patienceScore, max: 25 },
            { label: '🎯 Risk Alignment', value: score.riskAlignmentScore, max: 25 },
            { label: '📈 Returns', value: Math.round(score.totalReturn >= 0 ? Math.min(25, score.totalReturn * 0.5 + 10) : Math.max(0, score.totalReturn * 0.5 + 10)), max: 25 },
          ].map(({ label, value, max }) => (
            <div key={label} className="score-row">
              <span className="score-label">{label}</span>
              <div className="score-bar">
                <motion.div
                  className="score-fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${(value / max) * 100}%` }}
                  transition={{ delay: 0.5, duration: 0.8 }}
                />
              </div>
              <span className="score-value">{value}/{max}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Portfolio recap */}
      <div className="portfolio-recap">
        <h3>💼 Your Portfolio</h3>
        <div className="recap-assets">
          {ASSETS.filter(a => (allocation[a.id] || 0) > 0).map(asset => {
            const startVal = startingCapital * ((allocation[asset.id] || 0) / 100);
            const endVal = history[history.length - 1]?.assetValues[asset.id] ?? startVal;
            const change = ((endVal - startVal) / startVal) * 100;
            return (
              <div key={asset.id} className="recap-asset">
                <span>{asset.emoji} {asset.label} ({allocation[asset.id]}%)</span>
                <span className={change >= 0 ? 'up' : 'down'}>
                  {change >= 0 ? '+' : ''}{change.toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Lessons */}
      <div className="lessons">
        <h3>🎓 What You Learned</h3>
        {score.lessons.map((lesson, i) => (
          <motion.div
            key={i}
            className="lesson-card"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.8 + i * 0.2 }}
          >
            {lesson}
          </motion.div>
        ))}
      </div>

      {/* Key takeaways */}
      <div className="takeaways">
        <h3>💡 Key Takeaways</h3>
        <div className="takeaway-grid">
          <div className="takeaway">
            <strong>Investing ≠ Gambling</strong>
            <p>Gambling is a zero-sum game with a house edge. Investing in diversified assets has historically grown wealth over decades.</p>
          </div>
          <div className="takeaway">
            <strong>Time in Market &gt; Timing the Market</strong>
            <p>Patient investors who hold through crashes almost always come out ahead. The market has recovered from every crash in history.</p>
          </div>
          <div className="takeaway">
            <strong>Diversification = Protection</strong>
            <p>When stocks crash, bonds often rise. Spreading your money across different assets smooths out the ride.</p>
          </div>
          <div className="takeaway">
            <strong>Start Early, Start Small</strong>
            <p>Thanks to compound growth, even small amounts invested early grow significantly over time. The best time to start is now.</p>
          </div>
        </div>
      </div>

      <div className="summary-disclaimer">
        <p>⚠️ <em>This game uses simulated data for educational purposes only. It is not financial advice. Past performance does not guarantee future results. Consider consulting a licensed financial advisor before making real investment decisions.</em></p>
      </div>

      <motion.button
        className="btn btn-primary btn-large"
        onClick={onPlayAgain}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        🔄 Play Again
      </motion.button>
    </motion.div>
  );
}
