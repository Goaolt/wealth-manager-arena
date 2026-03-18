// n8n Backend API Client

const N8N_BASE = 'https://n8n.luciq.ch/webhook';

export async function simulateMarket(
  allocation: Record<string, number>,
  capital: number = 100_000,
  totalMonths: number = 36,
) {
  const res = await fetch(`${N8N_BASE}/wma-simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ allocation, capital, totalMonths }),
  });
  if (!res.ok) throw new Error(`Simulation failed: ${res.status}`);
  return res.json();
}

export async function calculateScore(
  allocation: Record<string, number>,
  history: any[],
  trades: any[],
  riskProfile: { riskScore: number },
  startingCapital: number = 100_000,
) {
  const res = await fetch(`${N8N_BASE}/wma-score`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ allocation, history, trades, riskProfile, startingCapital }),
  });
  if (!res.ok) throw new Error(`Scoring failed: ${res.status}`);
  return res.json();
}

export async function saveToLeaderboard(entry: {
  playerName: string;
  archetype: string;
  score: number;
  grade: string;
  totalReturn: number;
}) {
  const res = await fetch(`${N8N_BASE}/wma-leaderboard`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'save', ...entry }),
  });
  if (!res.ok) throw new Error(`Leaderboard save failed: ${res.status}`);
  return res.json();
}
