import {
  Asset, ASSETS, AssetClass, MarketEvent, MarketPhase,
  MonthSnapshot, PortfolioAllocation, ScoreBreakdown, TradeAction,
  RiskProfile,
} from './types';

// ── Market Event Generator ──────────────────────────────

const EVENT_TEMPLATES: Omit<MarketEvent, 'month'>[] = [
  { phase: 'bull', title: 'Tech Boom', emoji: '💻',
    description: 'A new wave of tech innovation drives markets up. Stocks and crypto soar!',
    multipliers: { stocks: 1.8, bonds: 0.8, etfs: 1.4, 'real-estate': 1.1, cash: 1.0, crypto: 2.5 } },
  { phase: 'stable', title: 'Steady Quarter', emoji: '📋',
    description: 'Markets take a breather. Everything moves as expected.',
    multipliers: { stocks: 1.0, bonds: 1.0, etfs: 1.0, 'real-estate': 1.0, cash: 1.0, crypto: 1.0 } },
  { phase: 'correction', title: 'Market Jitters', emoji: '😰',
    description: 'Rising interest rates cause a correction. Risky assets dip 10-20%.',
    multipliers: { stocks: 0.6, bonds: 1.2, etfs: 0.7, 'real-estate': 0.9, cash: 1.0, crypto: 0.4 } },
  { phase: 'bear', title: 'Global Recession', emoji: '🐻',
    description: 'Economic downturn hits hard. Most assets decline. Cash and bonds hold steady.',
    multipliers: { stocks: 0.4, bonds: 1.3, etfs: 0.5, 'real-estate': 0.7, cash: 1.0, crypto: 0.3 } },
  { phase: 'bear', title: 'Panic Selling', emoji: '📉',
    description: 'Fear spreads. Headlines scream doom. Many investors panic and sell at the bottom.',
    multipliers: { stocks: 0.5, bonds: 1.1, etfs: 0.6, 'real-estate': 0.8, cash: 1.0, crypto: 0.2 } },
  { phase: 'recovery', title: 'Signs of Recovery', emoji: '🌱',
    description: 'Green shoots appear. Patient investors start to see rebounds.',
    multipliers: { stocks: 1.5, bonds: 0.9, etfs: 1.3, 'real-estate': 1.2, cash: 1.0, crypto: 1.8 } },
  { phase: 'bull', title: 'Bull Run Returns', emoji: '🐂',
    description: 'Markets roar back. Those who held through the crash are rewarded handsomely.',
    multipliers: { stocks: 2.0, bonds: 0.7, etfs: 1.6, 'real-estate': 1.3, cash: 1.0, crypto: 3.0 } },
  { phase: 'stable', title: 'New Normal', emoji: '🏖️',
    description: 'Markets stabilize at new highs. A calm period for reflection.',
    multipliers: { stocks: 1.1, bonds: 1.0, etfs: 1.1, 'real-estate': 1.1, cash: 1.0, crypto: 1.2 } },
];

function randomizeEventMonths(templates: Omit<MarketEvent, 'month'>[], totalMonths: number): MarketEvent[] {
  const events: MarketEvent[] = [];
  const spacing = Math.floor(totalMonths / templates.length);
  for (let i = 0; i < templates.length; i++) {
    const base = i * spacing + 1;
    const jitter = Math.floor(Math.random() * Math.max(1, spacing - 2));
    const month = Math.min(base + jitter, totalMonths - 1);
    events.push({ ...templates[i], month });
  }
  events.sort((a, b) => a.month - b.month);
  return events;
}

function getPhaseForMonth(month: number, events: MarketEvent[], totalMonths: number): { phase: MarketPhase; event?: MarketEvent } {
  for (const event of events) {
    if (month >= event.month && month < event.month + 3) {
      return { phase: event.phase, event };
    }
  }
  const cycle = month / totalMonths;
  if (cycle < 0.15) return { phase: 'stable' };
  if (cycle < 0.35) return { phase: 'bull' };
  if (cycle < 0.55) return { phase: 'correction' };
  if (cycle < 0.7) return { phase: 'bear' };
  if (cycle < 0.85) return { phase: 'recovery' };
  return { phase: 'bull' };
}

// ── Simulation Engine ───────────────────────────────────

function monthlyReturn(asset: Asset, phase: MarketPhase, event?: MarketEvent): number {
  const monthlyBase = asset.baseReturn / 12;
  const monthlyVol = asset.volatility / Math.sqrt(12);

  // Random component
  const randomFactor = (Math.random() - 0.5) * 2 * monthlyVol;

  // Phase modifier
  let phaseMultiplier = 1.0;
  if (event) {
    phaseMultiplier = event.multipliers[asset.id] ?? 1.0;
    // Blend: event multiplier influences the monthly return
    const eventEffect = (phaseMultiplier - 1) * 0.15; // 15% of the event effect per month
    return monthlyBase + eventEffect + randomFactor;
  }

  // Default phase effects
  switch (phase) {
    case 'bull': phaseMultiplier = 1.5; break;
    case 'bear': phaseMultiplier = -0.5; break;
    case 'correction': phaseMultiplier = 0.3; break;
    case 'recovery': phaseMultiplier = 1.3; break;
    default: phaseMultiplier = 1.0;
  }

  return monthlyBase * phaseMultiplier + randomFactor;
}

export function simulateMonth(
  currentValues: Record<AssetClass, number>,
  allocation: PortfolioAllocation,
  month: number,
  events?: MarketEvent[],
  totalMonths: number = 36,
): MonthSnapshot {
  const { phase, event } = getPhaseForMonth(month, events || [], totalMonths);
  const returns: Record<string, number> = {};
  const assetValues: Record<string, number> = {};
  let portfolioValue = 0;
  let totalReturn = 0;

  for (const asset of ASSETS) {
    const currentValue = currentValues[asset.id] || 0;
    if (currentValue <= 0) {
      assetValues[asset.id] = 0;
      returns[asset.id] = 0;
      continue;
    }

    const ret = monthlyReturn(asset, phase, event);
    const newValue = currentValue * (1 + ret);
    assetValues[asset.id] = Math.max(0, newValue);
    returns[asset.id] = ret;
    portfolioValue += assetValues[asset.id];
    totalReturn += (newValue - currentValue);
  }

  return {
    month,
    phase,
    event: event && month === event.month ? event : undefined,
    portfolioValue,
    assetValues: assetValues as Record<AssetClass, number>,
    returns: returns as Record<AssetClass, number>,
    totalReturn,
  };
}

export function initializePortfolio(
  allocation: PortfolioAllocation,
  capital: number,
): Record<AssetClass, number> {
  const values: Record<string, number> = {};
  for (const asset of ASSETS) {
    values[asset.id] = capital * ((allocation[asset.id] || 0) / 100);
  }
  return values as Record<AssetClass, number>;
}

export function runFullSimulation(
  allocation: PortfolioAllocation,
  capital: number,
  totalMonths: number = 36,
): MonthSnapshot[] {
  const history: MonthSnapshot[] = [];
  let currentValues = initializePortfolio(allocation, capital);
  const events = randomizeEventMonths(EVENT_TEMPLATES, totalMonths);

  // Month 0 snapshot
  let portfolioValue = 0;
  for (const asset of ASSETS) portfolioValue += currentValues[asset.id] || 0;
  history.push({
    month: 0,
    phase: 'stable',
    portfolioValue,
    assetValues: { ...currentValues } as Record<AssetClass, number>,
    returns: Object.fromEntries(ASSETS.map(a => [a.id, 0])) as Record<AssetClass, number>,
    totalReturn: 0,
  });

  for (let m = 1; m <= totalMonths; m++) {
    const snapshot = simulateMonth(currentValues, allocation, m, events, totalMonths);
    history.push(snapshot);
    currentValues = { ...snapshot.assetValues };
  }

  return history;
}

// ── Scoring ─────────────────────────────────────────────

export function calculateScore(
  allocation: PortfolioAllocation,
  history: MonthSnapshot[],
  trades: TradeAction[],
  riskProfile: RiskProfile,
  startingCapital: number,
): ScoreBreakdown {
  const finalValue = history[history.length - 1]?.portfolioValue ?? startingCapital;
  const totalReturnPct = ((finalValue - startingCapital) / startingCapital) * 100;

  // 1. Diversification Score (0-25): How many asset classes used, how balanced
  const allocatedAssets = ASSETS.filter(a => (allocation[a.id] || 0) > 0);
  const numAssets = allocatedAssets.length;
  const evenSpread = 100 / ASSETS.length;
  const spreadDeviation = allocatedAssets.reduce((sum, a) => {
    return sum + Math.abs((allocation[a.id] || 0) - evenSpread);
  }, 0);
  const maxDeviation = 100 * 2; // worst case: all in one
  const diversificationScore = Math.round(
    (numAssets / ASSETS.length) * 15 + (1 - Math.min(spreadDeviation / maxDeviation, 1)) * 10
  );

  // 2. Patience Score (0-25): Fewer trades = higher score
  const tradeCount = trades.length;
  const patienceScore = Math.round(Math.max(0, 25 - tradeCount * 5));

  // 3. Risk Alignment Score (0-25): Did portfolio risk match profile?
  const portfolioRisk = allocatedAssets.reduce((sum, a) => {
    return sum + a.riskLevel * ((allocation[a.id] || 0) / 100);
  }, 0);
  const riskDiff = Math.abs(portfolioRisk - riskProfile.riskScore);
  const riskAlignmentScore = Math.round(Math.max(0, 25 - riskDiff * 4));

  // 4. Return Score (0-25): Based on total return
  const returnScore = Math.round(Math.min(25, Math.max(0, totalReturnPct * 0.5 + 10)));

  const totalScore = diversificationScore + patienceScore + riskAlignmentScore + returnScore;

  // Grade
  let grade = 'F';
  if (totalScore >= 90) grade = 'A+';
  else if (totalScore >= 80) grade = 'A';
  else if (totalScore >= 70) grade = 'B';
  else if (totalScore >= 60) grade = 'C';
  else if (totalScore >= 50) grade = 'D';

  // Lessons
  const lessons: string[] = [];

  if (numAssets <= 2) {
    lessons.push('🥚 Don\'t put all your eggs in one basket! Diversifying across more asset classes reduces risk.');
  } else if (numAssets >= 4) {
    lessons.push('🌈 Great diversification! Spreading investments across multiple assets protects you from big losses.');
  }

  if (tradeCount === 0) {
    lessons.push('🧘 Perfect patience! Buy-and-hold often beats frequent trading because you avoid transaction costs and emotional decisions.');
  } else if (tradeCount > 3) {
    lessons.push('⚡ Too much trading! Studies show that frequent traders underperform patient investors. Time in the market beats timing the market.');
  }

  if (totalReturnPct > 20) {
    lessons.push('📈 Strong returns! Long-term investing pays off — your patience through the Bear market was rewarded.');
  } else if (totalReturnPct < 0) {
    lessons.push('📉 Negative returns this round. Remember: real investing spans decades, not months. Stay the course!');
  }

  if (riskDiff > 3) {
    lessons.push('⚠️ Your portfolio risk didn\'t match your risk profile. Aligning investments with your comfort level helps you stay invested during tough times.');
  }

  const allInCrypto = (allocation['crypto'] || 0) > 50;
  const allInCash = (allocation['cash'] || 0) > 50;
  if (allInCrypto) {
    lessons.push('🎰 Going heavy on crypto is more like gambling than investing. Real wealth-building comes from diversified, long-term strategies.');
  }
  if (allInCash) {
    lessons.push('💸 Too much cash? Inflation erodes your purchasing power over time. Even conservative investors benefit from some bonds or ETFs.');
  }

  if (lessons.length === 0) {
    lessons.push('👏 Solid performance! You demonstrated the key principles of smart investing.');
  }

  return {
    totalReturn: totalReturnPct,
    diversificationScore,
    patienceScore,
    riskAlignmentScore,
    totalScore,
    grade,
    lessons,
  };
}

export function getMarketEvents(): MarketEvent[] {
  return randomizeEventMonths(EVENT_TEMPLATES, 36);
}
