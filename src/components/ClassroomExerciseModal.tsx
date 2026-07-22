import React from 'react';
import { X, BookOpen, Dices, Network, Lightbulb, CheckCircle2 } from 'lucide-react';

interface ClassroomExerciseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyExerciseTopology: (topology: 'line' | 'lattice' | 'random' | 'small_world' | 'scale_free') => void;
}

export const ClassroomExerciseModal: React.FC<ClassroomExerciseModalProps> = ({
  isOpen,
  onClose,
  onApplyExerciseTopology,
}) => {
  if (!isOpen) return null;

  const exercises = [
    {
      title: 'Experiment 1: The Circle of Friends (Ring)',
      topology: 'line' as const,
      description: '25 students stand in a giant circle holding hands with 2 neighbors. Student #13 is Patient Zero (the first sick student). Watch the cold travel kid-by-kid around the ring!',
      question: 'If you get all better in 3 days, can the cold make it all the way around all 25 kids, or will it run out of sick kids and stop early?',
    },
    {
      title: 'Experiment 2: Classroom Desk Grid (2D Grid)',
      topology: 'lattice' as const,
      description: '25 desks arranged in 5 rows of 5. Each kid talks to their desk neighbors (front, back, left, and right).',
      question: 'With up to 4 desk neighbors instead of 2, how much faster does the cold spread across the class?',
    },
    {
      title: 'Experiment 3: Secret Shortcuts (Small World)',
      topology: 'small_world' as const,
      description: 'Take the circle of friends and add a couple of secret long-distance shortcut friends across the room!',
      question: 'Notice how just 2 or 3 shortcut friends let the cold leap across the whole classroom in a flash!',
    },
    {
      title: 'Experiment 4: Popular Super-Spreaders (Scale Free)',
      topology: 'scale_free' as const,
      description: 'A playground where popular "hub" students have TONS of friends, while others have only 1 or 2 friends.',
      question: 'What happens if the first sick kid is a popular hub student with 10 friends versus a kid with only 1 friend?',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3d3834]/40 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white border border-[#ece4db] rounded-2xl max-w-2xl w-full p-6 shadow-lg space-y-5 my-8 text-[#3d3834]">
        <div className="flex items-center justify-between border-b border-[#ece4db] pb-3">
          <div className="flex items-center gap-2 text-[#7c8d7c] font-bold text-lg">
            <BookOpen className="w-5 h-5" />
            <span>Classroom Science Experiments & Activities</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#f5efea] text-[#a09489] hover:text-[#3d3834]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="p-3.5 bg-[#fdfbf7] border border-[#ece4db] rounded-xl text-xs text-[#5a524c] leading-relaxed">
            <strong className="text-[#3d3834]">How the Game Works:</strong> In each turn, every sick student rolls a 6-sided die for each healthy friend they talk to. Rolling a <strong className="text-[#d97757]">5 or 6 (33% chance)</strong> means their friend catches the cold! After <strong className="text-[#7c8d7c]">3 turns</strong>, the sick kid gets all better and stays immune!
          </div>

          <div className="grid grid-cols-1 gap-3">
            {exercises.map((ex, idx) => (
              <div
                key={idx}
                className="p-4 bg-[#fdfbf7] border border-[#ece4db] rounded-xl flex flex-col justify-between space-y-3"
              >
                <div>
                  <h4 className="font-bold text-[#3d3834] text-sm flex items-center justify-between">
                    <span>{ex.title}</span>
                    <button
                      onClick={() => {
                        onApplyExerciseTopology(ex.topology);
                        onClose();
                      }}
                      className="px-3 py-1 bg-[#7c8d7c] hover:bg-[#6b7c6b] text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                    >
                      Load Network ➔
                    </button>
                  </h4>
                  <p className="text-xs text-[#5a524c] mt-1">
                    {ex.description}
                  </p>
                </div>

                <div className="flex items-start gap-2 p-2.5 bg-[#f5efea] border border-[#ece4db] rounded-lg text-xs text-[#5a524c]">
                  <Lightbulb className="w-4 h-4 text-[#d97757] shrink-0 mt-0.5" />
                  <span><strong className="text-[#3d3834]">Discussion Question:</strong> {ex.question}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-[#ece4db] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#3d3834] text-white hover:bg-[#2e2a27] rounded-xl font-semibold text-xs"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
