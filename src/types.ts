// ── Game Types ──────────────────────────────────────────

export type RiskArchetype = 'steady-saver' | 'balanced-builder' | 'growth-hunter' | 'bold-adventurer';

export interface RiskProfile {
  archetype: RiskArchetype;
  label: string;
  description: string;
  riskScore: number; // 1-10
  color: string;
  emoji: string;
}

export const RISK_PROFILES: Record<RiskArchetype, RiskProfile> = {
  'steady-saver': {
    archetype: 'steady-saver',
    label: 'Steady Saver',
    description: 'You value security and steady growth. You sleep well knowing your money is safe.',
    riskScore: 2,
    color: '#3B82F6',
    emoji: '🛡️',
  },
  'balanced-builder': {
    archetype: 'balanced-builder',
    label: 'Balanced Builder',
    description: 'You like a mix of safety and growth. A little risk for a little reward.',
    riskScore: 5,
    color: '#10B981',
    emoji: '⚖️',
  },
  'growth-hunter': {
    archetype: 'growth-hunter',
    label: 'Growth Hunter',
    description: 'You\'re comfortable with ups and downs if it means higher long-term returns.',
    riskScore: 7,
    color: '#F59E0B',
    emoji: '🚀',
  },
  'bold-adventurer': {
    archetype: 'bold-adventurer',
    label: 'Bold Adventurer',
    description: 'You chase the highest returns and can stomach big swings. Fortune favors the bold!',
    riskScore: 9,
    color: '#EF4444',
    emoji: '🔥',
  },
};

export type AssetClass = 'stocks' | 'bonds' | 'etfs' | 'real-estate' | 'cash' | 'crypto';

export interface Asset {
  id: AssetClass;
  label: string;
  description: string;
  emoji: string;
  riskLevel: number; // 1-10
  baseReturn: number; // annual % (e.g. 0.08 = 8%)
  volatility: number; // standard deviation
  color: string;
}

export const ASSETS: Asset[] = [
  {
    id: 'bonds',
    label: 'Government Bonds',
    description: 'Loans to governments. Very safe, low returns. Like a savings account with a tiny boost.',
    emoji: '🏛️',
    riskLevel: 2,
    baseReturn: 0.03,
    volatility: 0.02,
    color: '#3B82F6',
  },
  {
    id: 'etfs',
    label: 'Index ETFs',
    description: 'A basket of many stocks. Instant diversification! Tracks the whole market.',
    emoji: '📊',
    riskLevel: 5,
    baseReturn: 0.08,
    volatility: 0.12,
    color: '#10B981',
  },
  {
    id: 'stocks',
    label: 'Individual Stocks',
    description: 'Shares of single companies. Higher reward potential, but also higher risk.',
    emoji: '📈',
    riskLevel: 7,
    baseReturn: 0.10,
    volatility: 0.20,
    color: '#F59E0B',
  },
  {
    id: 'real-estate',
    label: 'Real Estate Fund',
    description: 'Invest in property without buying a house. Steady income from rent.',
    emoji: '🏠',
    riskLevel: 4,
    baseReturn: 0.06,
    volatility: 0.08,
    color: '#8B5CF6',
  },
  {
    id: 'cash',
    label: 'Savings Account',
    description: 'Money in the bank. Completely safe but barely grows. Inflation eats into it.',
    emoji: '🏦',
    riskLevel: 1,
    baseReturn: 0.01,
    volatility: 0.0,
    color: '#6B7280',
  },
  {
    id: 'crypto',
    label: 'Cryptocurrency',
    description: 'Digital assets. Extremely volatile — can double or halve in months. Speculative.',
    emoji: '₿',
    riskLevel: 10,
    baseReturn: 0.15,
    volatility: 0.50,
    color: '#F97316',
  },
];

export interface PortfolioAllocation {
  [assetId: string]: number; // percentage 0-100
}

export type MarketPhase = 'bull' | 'bear' | 'correction' | 'recovery' | 'stable';

export interface MarketEvent {
  month: number;
  phase: MarketPhase;
  title: string;
  description: string;
  emoji: string;
  multipliers: Record<AssetClass, number>; // multiplier for that month's return
}

export interface MonthSnapshot {
  month: number;
  phase: MarketPhase;
  event?: MarketEvent;
  portfolioValue: number;
  assetValues: Record<AssetClass, number>;
  returns: Record<AssetClass, number>;
  totalReturn: number;
}

export interface TradeAction {
  month: number;
  type: 'rebalance';
  from: AssetClass;
  to: AssetClass;
  amount: number;
}

export interface GameState {
  phase: 'welcome' | 'quiz' | 'portfolio' | 'simulation' | 'summary';
  riskProfile: RiskProfile | null;
  allocation: PortfolioAllocation;
  startingCapital: number;
  history: MonthSnapshot[];
  trades: TradeAction[];
  currentMonth: number;
  totalMonths: number;
  isSimulating: boolean;
  score: number;
}

export interface ScoreBreakdown {
  totalReturn: number;
  diversificationScore: number;
  patienceScore: number;
  riskAlignmentScore: number;
  totalScore: number;
  grade: string;
  lessons: string[];
}
