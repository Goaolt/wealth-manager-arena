import { motion } from 'framer-motion';

interface Props {
  onStart: () => void;
}

export function Welcome({ onStart }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="welcome"
    >
      <div className="welcome-hero">
        <motion.div
          className="welcome-icon"
          animate={{ rotate: [0, -10, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
        >
          🐂
        </motion.div>
        <h1>Wealth Manager Arena</h1>
        <p className="subtitle">The Investing Game — Bull vs Bear Edition</p>
      </div>

      <div className="welcome-pitch">
        <p>
          Think investing is just for Wall Street pros? Think again.
        </p>
        <p>
          In this game, you'll build a portfolio, ride out market storms,
          and learn why <strong>patience beats panic</strong> — all without
          risking a single real franc.
        </p>
      </div>

      <div className="welcome-features">
        <div className="feature">
          <span className="feature-icon">🎯</span>
          <span>Discover your investor personality</span>
        </div>
        <div className="feature">
          <span className="feature-icon">💼</span>
          <span>Build a diversified portfolio</span>
        </div>
        <div className="feature">
          <span className="feature-icon">🎢</span>
          <span>Survive Bull & Bear markets</span>
        </div>
        <div className="feature">
          <span className="feature-icon">🏆</span>
          <span>See how your strategy scored</span>
        </div>
      </div>

      <div className="welcome-note">
        <p>⏱️ Takes about 5–10 minutes &bull; No real money involved &bull; Zero jargon</p>
      </div>

      <motion.button
        className="btn btn-primary btn-large"
        onClick={onStart}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        Start Playing →
      </motion.button>
    </motion.div>
  );
}
