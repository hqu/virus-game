import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Dices, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';
import { DiceRollResult } from '../types';

interface DiceRollAnimationProps {
  rolls: DiceRollResult[];
  isOpen: boolean;
  onClose: () => void;
  getStudentName: (id: number) => string;
}

export const DiceRollAnimation: React.FC<DiceRollAnimationProps> = ({
  rolls,
  isOpen,
  onClose,
  getStudentName,
}) => {
  const [currentRollIndex, setCurrentRollIndex] = useState(0);
  const [rollingDiceValue, setRollingDiceValue] = useState(1);
  const [isRolling, setIsRolling] = useState(true);

  useEffect(() => {
    if (!isOpen || rolls.length === 0) return;

    setCurrentRollIndex(0);
    setIsRolling(true);

    // Animate current dice roll
    const interval = setInterval(() => {
      setRollingDiceValue(Math.floor(Math.random() * 6) + 1);
    }, 80);

    const timer = setTimeout(() => {
      setIsRolling(false);
      clearInterval(interval);
    }, 600);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [isOpen, rolls]);

  if (!isOpen || rolls.length === 0) return null;

  const currentRoll = rolls[currentRollIndex] || rolls[0];

  const handleNextRoll = () => {
    if (currentRollIndex < rolls.length - 1) {
      setCurrentRollIndex((prev) => prev + 1);
      setIsRolling(true);
      const interval = setInterval(() => {
        setRollingDiceValue(Math.floor(Math.random() * 6) + 1);
      }, 80);
      setTimeout(() => {
        setIsRolling(false);
        clearInterval(interval);
      }, 500);
    } else {
      onClose();
    }
  };

  // Render dice dots
  const renderDiceFace = (value: number) => {
    const dotsMap: Record<number, number[]> = {
      1: [4],
      2: [0, 8],
      3: [0, 4, 8],
      4: [0, 2, 6, 8],
      5: [0, 2, 4, 6, 8],
      6: [0, 2, 3, 5, 6, 8],
    };
    const activeDots = dotsMap[value] || [4];

    return (
      <div className="grid grid-cols-3 grid-rows-3 gap-1.5 w-16 h-16 p-2 bg-white dark:bg-slate-800 rounded-xl border-2 border-slate-300 dark:border-slate-600 shadow-inner">
        {Array.from({ length: 9 }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-center">
            {activeDots.includes(idx) && (
              <span className="w-2.5 h-2.5 rounded-full bg-slate-900 dark:bg-slate-100 shadow-sm" />
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3d3834]/40 backdrop-blur-sm p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="bg-white border border-[#ece4db] rounded-2xl p-6 max-w-md w-full shadow-lg overflow-hidden text-[#3d3834]"
        >
          <div className="flex items-center justify-between pb-4 border-b border-[#ece4db]">
            <div className="flex items-center gap-2 text-[#7c8d7c] font-semibold text-lg">
              <Dices className="w-6 h-6 animate-spin-slow" />
              <span>Infection Dice Roll ({currentRollIndex + 1} / {rolls.length})</span>
            </div>
            <button
              onClick={onClose}
              className="text-xs font-medium px-2.5 py-1 rounded-lg text-[#a09489] hover:bg-[#f5efea]"
            >
              Skip All Rolls
            </button>
          </div>

          <div className="py-6 flex flex-col items-center justify-center text-center">
            <div className="text-sm font-medium text-[#a09489] mb-2">
              Will the Virus Jump Between Friends?
            </div>

            <div className="flex items-center gap-3 text-base font-semibold text-[#3d3834] mb-6">
              <span className="px-3 py-1 bg-[#f5efea] text-[#d97757] rounded-lg border border-[#ece4db]">
                {getStudentName(currentRoll.fromId)} (Sick)
              </span>
              <span>➔</span>
              <span className="px-3 py-1 bg-[#fdfbf7] text-[#6a8ea1] rounded-lg border border-[#ece4db]">
                {getStudentName(currentRoll.toId)} (Healthy)
              </span>
            </div>

            {/* Dice Visual */}
            <motion.div
              animate={isRolling ? { rotate: [0, 90, 180, 270, 360], scale: [1, 1.1, 1] } : { scale: 1 }}
              transition={{ duration: 0.5, repeat: isRolling ? Infinity : 0 }}
              className="my-3"
            >
              {renderDiceFace(isRolling ? rollingDiceValue : currentRoll.roll)}
            </motion.div>

            {!isRolling && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 flex flex-col items-center gap-2"
              >
                <div className="flex items-center gap-2 text-2xl font-black text-[#3d3834]">
                  <span>Rolled: {currentRoll.roll}</span>
                  <span className="text-xs font-normal text-[#a09489]">
                    (Need {currentRoll.threshold}+ to catch cold)
                  </span>
                </div>

                {currentRoll.success ? (
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#f5efea] border border-[#d97757]/40 text-[#d97757] rounded-full font-bold text-sm">
                    <AlertCircle className="w-4 h-4" />
                    <span>Infection Passed! (Rolled {currentRoll.roll})</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#fdfbf7] border border-[#7c8d7c]/40 text-[#7c8d7c] rounded-full font-bold text-sm">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Infection Resisted! (Rolled below {currentRoll.threshold})</span>
                  </div>
                )}
              </motion.div>
            )}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#ece4db]">
            <div className="text-xs text-[#a09489]">
              Rule: Sick kids roll a die for each friend. Roll {currentRoll.threshold}+ = Cold Passed!
            </div>
            <button
              onClick={handleNextRoll}
              className="px-5 py-2.5 bg-[#7c8d7c] hover:bg-[#6b7c6b] text-white rounded-xl font-semibold text-sm shadow-sm transition-all"
            >
              {currentRollIndex < rolls.length - 1 ? 'Next Dice Roll ➔' : 'Finish Turn'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
