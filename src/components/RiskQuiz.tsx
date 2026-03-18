import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RiskArchetype, RiskProfile, RISK_PROFILES } from '../types';

interface Props {
  onComplete: (profile: RiskProfile) => void;
}

interface Question {
  text: string;
  options: { label: string; scores: Record<RiskArchetype, number> }[];
}

const QUESTIONS: Question[] = [
  {
    text: 'Your investment drops 20% in one month. What do you do?',
    options: [
      { label: 'Sell everything immediately — I can\'t take this!', scores: { 'steady-saver': 3, 'balanced-builder': 1, 'growth-hunter': 0, 'bold-adventurer': 0 } },
      { label: 'Sell half to be safe, keep the rest', scores: { 'steady-saver': 1, 'balanced-builder': 3, 'growth-hunter': 1, 'bold-adventurer': 0 } },
      { label: 'Hold and wait for recovery', scores: { 'steady-saver': 0, 'balanced-builder': 1, 'growth-hunter': 3, 'bold-adventurer': 1 } },
      { label: 'Buy more — it\'s on sale!', scores: { 'steady-saver': 0, 'balanced-builder': 0, 'growth-hunter': 1, 'bold-adventurer': 3 } },
    ],
  },
  {
    text: 'You have CHF 10\'000 to invest. What sounds most appealing?',
    options: [
      { label: 'A savings account that earns 1% guaranteed', scores: { 'steady-saver': 3, 'balanced-builder': 1, 'growth-hunter': 0, 'bold-adventurer': 0 } },
      { label: 'A mix of bonds and stock funds', scores: { 'steady-saver': 1, 'balanced-builder': 3, 'growth-hunter': 1, 'bold-adventurer': 0 } },
      { label: 'A diversified stock portfolio', scores: { 'steady-saver': 0, 'balanced-builder': 1, 'growth-hunter': 3, 'bold-adventurer': 1 } },
      { label: 'Bitcoin and high-growth tech stocks', scores: { 'steady-saver': 0, 'balanced-builder': 0, 'growth-hunter': 1, 'bold-adventurer': 3 } },
    ],
  },
  {
    text: 'How long can you leave your money invested?',
    options: [
      { label: 'Less than 1 year — I might need it soon', scores: { 'steady-saver': 3, 'balanced-builder': 1, 'growth-hunter': 0, 'bold-adventurer': 0 } },
      { label: '1–5 years', scores: { 'steady-saver': 1, 'balanced-builder': 3, 'growth-hunter': 1, 'bold-adventurer': 0 } },
      { label: '5–15 years', scores: { 'steady-saver': 0, 'balanced-builder': 1, 'growth-hunter': 3, 'bold-adventurer': 1 } },
      { label: '15+ years — I\'m playing the long game', scores: { 'steady-saver': 0, 'balanced-builder': 0, 'growth-hunter': 1, 'bold-adventurer': 3 } },
    ],
  },
  {
    text: 'A friend tells you about a "guaranteed" 50% return opportunity. Your reaction?',
    options: [
      { label: 'If it sounds too good to be true, it probably is', scores: { 'steady-saver': 3, 'balanced-builder': 2, 'growth-hunter': 1, 'bold-adventurer': 0 } },
      { label: 'I\'d research it carefully first', scores: { 'steady-saver': 1, 'balanced-builder': 3, 'growth-hunter': 1, 'bold-adventurer': 0 } },
      { label: 'I\'d put a small amount in to test it', scores: { 'steady-saver': 0, 'balanced-builder': 1, 'growth-hunter': 3, 'bold-adventurer': 1 } },
      { label: 'I\'m in! You only live once', scores: { 'steady-saver': 0, 'balanced-builder': 0, 'growth-hunter': 1, 'bold-adventurer': 3 } },
    ],
  },
  {
    text: 'What best describes your investing experience?',
    options: [
      { label: 'None — this is all new to me', scores: { 'steady-saver': 2, 'balanced-builder': 2, 'growth-hunter': 1, 'bold-adventurer': 0 } },
      { label: 'I have a savings account and maybe a pension fund', scores: { 'steady-saver': 2, 'balanced-builder': 3, 'growth-hunter': 1, 'bold-adventurer': 0 } },
      { label: 'I\'ve bought some stocks or ETFs', scores: { 'steady-saver': 0, 'balanced-builder': 1, 'growth-hunter': 3, 'bold-adventurer': 1 } },
      { label: 'I actively trade or invest in crypto', scores: { 'steady-saver': 0, 'balanced-builder': 0, 'growth-hunter': 1, 'bold-adventurer': 3 } },
    ],
  },
];

export function RiskQuiz({ onComplete }: Props) {
  const [currentQ, setCurrentQ] = useState(0);
  const [scores, setScores] = useState<Record<RiskArchetype, number>>({
    'steady-saver': 0,
    'balanced-builder': 0,
    'growth-hunter': 0,
    'bold-adventurer': 0,
  });

  const question = QUESTIONS[currentQ];
  const progress = ((currentQ) / QUESTIONS.length) * 100;

  function handleAnswer(optionScores: Record<RiskArchetype, number>) {
    const newScores = { ...scores };
    for (const [key, val] of Object.entries(optionScores)) {
      newScores[key as RiskArchetype] += val;
    }
    setScores(newScores);

    if (currentQ < QUESTIONS.length - 1) {
      setCurrentQ(currentQ + 1);
    } else {
      // Determine archetype
      const best = Object.entries(newScores).sort((a, b) => b[1] - a[1])[0][0] as RiskArchetype;
      onComplete(RISK_PROFILES[best]);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="quiz"
    >
      <div className="quiz-header">
        <h2>🎯 Risk Profile Quiz</h2>
        <p>Answer honestly — there are no wrong answers!</p>
        <div className="progress-bar">
          <motion.div
            className="progress-fill"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
        <span className="progress-label">Question {currentQ + 1} of {QUESTIONS.length}</span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentQ}
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -50 }}
          transition={{ duration: 0.3 }}
          className="quiz-question"
        >
          <h3>{question.text}</h3>
          <div className="quiz-options">
            {question.options.map((opt, i) => (
              <motion.button
                key={i}
                className="quiz-option"
                onClick={() => handleAnswer(opt.scores)}
                whileHover={{ scale: 1.02, x: 5 }}
                whileTap={{ scale: 0.98 }}
              >
                {opt.label}
              </motion.button>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
