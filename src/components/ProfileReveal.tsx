import { motion } from 'framer-motion';
import { RiskProfile } from '../types';

interface Props {
  profile: RiskProfile;
  onContinue: () => void;
}

export function ProfileReveal({ profile, onContinue }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="profile-reveal"
    >
      <motion.div
        className="profile-card"
        style={{ borderColor: profile.color }}
        initial={{ rotateY: 180 }}
        animate={{ rotateY: 0 }}
        transition={{ duration: 0.6, type: 'spring' }}
      >
        <div className="profile-emoji">{profile.emoji}</div>
        <h2 style={{ color: profile.color }}>You're a {profile.label}!</h2>
        <p className="profile-description">{profile.description}</p>
        <div className="risk-meter">
          <span className="risk-label">Risk Tolerance</span>
          <div className="risk-bar">
            <motion.div
              className="risk-fill"
              initial={{ width: 0 }}
              animate={{ width: `${profile.riskScore * 10}%` }}
              transition={{ delay: 0.5, duration: 0.8 }}
              style={{ backgroundColor: profile.color }}
            />
          </div>
          <div className="risk-scale">
            <span>Conservative</span>
            <span>Aggressive</span>
          </div>
        </div>
      </motion.div>

      <div className="profile-tip">
        <p>💡 <strong>Pro tip:</strong> Your risk profile helps guide your investment choices.
        There's no "best" profile — the right one is the one that lets you sleep at night!</p>
      </div>

      <motion.button
        className="btn btn-primary btn-large"
        onClick={onContinue}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        Build Your Portfolio →
      </motion.button>
    </motion.div>
  );
}
