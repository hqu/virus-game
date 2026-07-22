import React, { useState } from 'react';
import { X, GitFork, Play, BarChart3, CheckCircle, RefreshCw } from 'lucide-react';
import { NetworkTopology, SimulationConfig, NetworkComparisonResult } from '../types';
import { generateTopology } from '../utils/graphGenerators';
import { runSIRStep } from '../utils/sirEngine';

interface NetworkComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: SimulationConfig;
}

export const NetworkComparisonModal: React.FC<NetworkComparisonModalProps> = ({
  isOpen,
  onClose,
  config,
}) => {
  const [results, setResults] = useState<NetworkComparisonResult[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);

  if (!isOpen) return null;

  const topologiesToCompare: Array<{ id: NetworkTopology; label: string }> = [
    { id: 'line', label: 'Ring Network' },
    { id: 'small_world', label: 'Small World' },
    { id: 'lattice', label: '2D Grid Lattice' },
    { id: 'random', label: 'Random Graph' },
    { id: 'scale_free', label: 'Scale Free (Hubs)' },
  ];

  const handleRunBatchComparison = () => {
    setIsSimulating(true);

    setTimeout(() => {
      const compResults: NetworkComparisonResult[] = [];

      topologiesToCompare.forEach((top) => {
        // Run 5 trials and average the results for accuracy
        let totalPeak = 0;
        let totalAttack = 0;
        let totalSteps = 0;

        const numTrials = 8;
        for (let trial = 0; trial < numTrials; trial++) {
          const { nodes: initNodes, edges } = generateTopology(top.id, 25);
          // Set Patient Zero as node 13
          const targetZeroId = initNodes.some((n) => n.id === 13) ? 13 : (initNodes[0]?.id ?? 1);
          let nodes = initNodes.map((n) => (n.id === targetZeroId ? { ...n, state: 'I' as const, isPatientZero: true } : n));

          let history = [{ step: 0, S: 24, I: 1, R: 0, newlyInfected: 0 }];
          let step = 0;
          let maxI = 1;

          while (step < 40) {
            const hasInfected = nodes.some((n) => n.state === 'I');
            if (!hasInfected) break;

            const res = runSIRStep(nodes, edges, step, config);
            nodes = res.updatedNodes;
            step++;

            if (res.log.iCount > maxI) maxI = res.log.iCount;
            history.push({
              step,
              S: res.log.sCount,
              I: res.log.iCount,
              R: res.log.rCount,
              newlyInfected: res.log.newInfections.length,
            });
          }

          const finalState = history[history.length - 1];
          totalPeak += maxI;
          totalAttack += 25 - finalState.S;
          totalSteps += step;
        }

        compResults.push({
          topology: top.id,
          topologyLabel: top.label,
          peakInfected: Math.round(totalPeak / numTrials),
          totalInfected: Math.round(totalAttack / numTrials),
          timeToExtinction: Math.round(totalSteps / numTrials),
          history: [],
        });
      });

      setResults(compResults);
      setIsSimulating(false);
    }, 100);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3d3834]/40 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white border border-[#ece4db] rounded-2xl max-w-2xl w-full p-6 shadow-lg space-y-5 my-8 text-[#3d3834]">
        <div className="flex items-center justify-between border-b border-[#ece4db] pb-3">
          <div className="flex items-center gap-2 text-[#7c8d7c] font-bold text-lg">
            <GitFork className="w-5 h-5" />
            <span>Network Battle: Compare All 5 Classroom Patterns</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#f5efea] text-[#a09489] hover:text-[#3d3834]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#a09489]">
          Run 8 test simulations across all 5 classroom shapes for 25 students using a dice roll threshold of {config.infectThreshold}+ to catch the cold and recovery time = {config.recoveryPeriod} days.
        </p>

        <div className="flex justify-center">
          <button
            onClick={handleRunBatchComparison}
            disabled={isSimulating}
            className="px-6 py-2.5 bg-[#7c8d7c] hover:bg-[#6b7c6b] text-white rounded-xl font-bold text-sm shadow-xs flex items-center gap-2 transition-all disabled:opacity-50"
          >
            {isSimulating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
            <span>{isSimulating ? 'Simulating Battles...' : 'Run Network Battle'}</span>
          </button>
        </div>

        {/* Results Grid */}
        {results.length > 0 && (
          <div className="grid grid-cols-1 gap-3 pt-2">
            {results.map((res, i) => (
              <div
                key={i}
                className="p-3.5 bg-[#fdfbf7] border border-[#ece4db] rounded-xl flex items-center justify-between text-xs text-[#3d3834]"
              >
                <div>
                  <div className="font-bold text-[#3d3834] text-sm">{res.topologyLabel}</div>
                  <div className="text-[11px] text-[#a09489]">Average of 8 test games</div>
                </div>

                <div className="flex items-center gap-4 text-center">
                  <div>
                    <div className="text-[10px] text-[#a09489] font-medium">Max Sick at Once</div>
                    <div className="font-black text-[#d97757] text-sm">{res.peakInfected} / 25 kids</div>
                  </div>

                  <div>
                    <div className="text-[10px] text-[#a09489] font-medium">Total Kids Infected</div>
                    <div className="font-black text-[#6a8ea1] text-sm">
                      {Math.round((res.totalInfected / 25) * 100)}% ({res.totalInfected} kids)
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] text-[#a09489] font-medium">Days Lasted</div>
                    <div className="font-black text-[#3d3834] text-sm">
                      {res.timeToExtinction} days
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="pt-3 border-t border-[#ece4db] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#3d3834] text-white hover:bg-[#2e2a27] rounded-xl font-semibold text-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
