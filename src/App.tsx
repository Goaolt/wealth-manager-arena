import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Welcome } from './components/Welcome';
import { RiskQuiz } from './components/RiskQuiz';
import { ProfileReveal } from './components/ProfileReveal';
import { PortfolioBuilder } from './components/PortfolioBuilder';
import { Simulation } from './components/Simulation';
import { Summary } from './components/Summary';
import { GameState, MonthSnapshot, PortfolioAllocation, RiskProfile, TradeAction } from './types';
import './App.css';

function App() {
  const [game, setGame] = useState<GameState>({
    phase: 'welcome',
    riskProfile: null,
    allocation: {},
    startingCapital: 100_000,
    history: [],
    trades: [],
    currentMonth: 0,
    totalMonths: 36,
    isSimulating: false,
    score: 0,
  });

  const [showProfileReveal, setShowProfileReveal] = useState(false);

  function handleStart() {
    setGame(g => ({ ...g, phase: 'quiz' }));
  }

  function handleQuizComplete(profile: RiskProfile) {
    setGame(g => ({ ...g, riskProfile: profile }));
    setShowProfileReveal(true);
  }

  function handleProfileContinue() {
    setShowProfileReveal(false);
    setGame(g => ({ ...g, phase: 'portfolio' }));
  }

  function handlePortfolioComplete(allocation: PortfolioAllocation) {
    setGame(g => ({ ...g, allocation, phase: 'simulation' }));
  }

  function handleSimulationComplete(history: MonthSnapshot[], trades: TradeAction[]) {
    setGame(g => ({ ...g, history, trades, phase: 'summary' }));
  }

  function handlePlayAgain() {
    setGame({
      phase: 'welcome',
      riskProfile: null,
      allocation: {},
      startingCapital: 100_000,
      history: [],
      trades: [],
      currentMonth: 0,
      totalMonths: 36,
      isSimulating: false,
      score: 0,
    });
    setShowProfileReveal(false);
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="logo">Wealth Manager Arena</div>
        {game.phase !== 'welcome' && game.riskProfile && (
          <div className="header-info">
            <span className="header-profile">
              {game.riskProfile.emoji} {game.riskProfile.label}
            </span>
          </div>
        )}
      </header>

      <main className="app-main">
        <AnimatePresence mode="wait">
          {showProfileReveal && game.riskProfile ? (
            <motion.div key="profile-reveal" exit={{ opacity: 0 }}>
              <ProfileReveal
                profile={game.riskProfile}
                onContinue={handleProfileContinue}
              />
            </motion.div>
          ) : (
            <>
              {game.phase === 'welcome' && (
                <motion.div key="welcome" exit={{ opacity: 0 }}>
                  <Welcome onStart={handleStart} />
                </motion.div>
              )}
              {game.phase === 'quiz' && (
                <motion.div key="quiz" exit={{ opacity: 0 }}>
                  <RiskQuiz onComplete={handleQuizComplete} />
                </motion.div>
              )}
              {game.phase === 'portfolio' && game.riskProfile && (
                <motion.div key="portfolio" exit={{ opacity: 0 }}>
                  <PortfolioBuilder
                    profile={game.riskProfile}
                    onComplete={handlePortfolioComplete}
                  />
                </motion.div>
              )}
              {game.phase === 'simulation' && game.riskProfile && (
                <motion.div key="simulation" exit={{ opacity: 0 }}>
                  <Simulation
                    profile={game.riskProfile}
                    allocation={game.allocation}
                    startingCapital={game.startingCapital}
                    onComplete={handleSimulationComplete}
                  />
                </motion.div>
              )}
              {game.phase === 'summary' && game.riskProfile && (
                <motion.div key="summary" exit={{ opacity: 0 }}>
                  <Summary
                    profile={game.riskProfile}
                    allocation={game.allocation}
                    history={game.history}
                    trades={game.trades}
                    startingCapital={game.startingCapital}
                    onPlayAgain={handlePlayAgain}
                  />
                </motion.div>
              )}
            </>
          )}
        </AnimatePresence>
      </main>

      <footer className="app-footer">
        <p>Wealth Manager Arena &bull; START HACK 2026 &bull; Educational purposes only — not financial advice</p>
      </footer>
    </div>
  );
}

export default App;
