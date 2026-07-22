/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StudentNode,
  Edge,
  NetworkTopology,
  SimulationConfig,
  SimulationStepLog,
  SIRHistoryPoint,
  DiceRollResult,
  TopologyParams,
} from './types';
import {
  generateTopology,
  parseCSVToEdges,
  calculateNetworkStats,
} from './utils/graphGenerators';
import { runSIRStep, computeSIRCounts } from './utils/sirEngine';

import { NetworkCanvas } from './components/NetworkCanvas';
import { ControlPanel } from './components/ControlPanel';
import { EpidemicChart } from './components/EpidemicChart';
import { StudentRoster } from './components/StudentRoster';
import { DiceRollAnimation } from './components/DiceRollAnimation';
import { ClassroomExerciseModal } from './components/ClassroomExerciseModal';
import { CSVImportModal } from './components/CSVImportModal';
import { NetworkComparisonModal } from './components/NetworkComparisonModal';

import {
  Activity,
  Biohazard,
  Dices,
  Info,
  Sparkles,
  BookOpen,
  GitFork,
  Upload,
  RotateCcw,
  Volume2,
  VolumeX,
  History,
  BarChart3,
} from 'lucide-react';

export default function App() {
  // Topology & Graph State
  const [numStudents, setNumStudents] = useState<number>(25);
  const [topology, setTopology] = useState<NetworkTopology>('line');
  const [topologyParams, setTopologyParams] = useState<TopologyParams>({
    randomP: 0.16,
    smallWorldP: 0.25,
    scaleFreeM: 2,
  });
  const [nodes, setNodes] = useState<StudentNode[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);

  // Simulation Config
  const [config, setConfig] = useState<SimulationConfig>({
    infectThreshold: 5, // 5 or 6 (33.3% chance as in prompt)
    recoveryPeriod: 3,  // 3 time steps as in prompt
    autoPlaySpeed: 1000,
    interactiveDiceMode: false,
    mindmapTheme: 'emerald',
  });

  // Simulation Execution State
  const [isPlaying, setIsPlaying] = useState(false);
  const [stepNumber, setStepNumber] = useState(0);
  const [stepLogs, setStepLogs] = useState<SimulationStepLog[]>([]);
  const [history, setHistory] = useState<SIRHistoryPoint[]>([]);
  const [latestRolls, setLatestRolls] = useState<DiceRollResult[]>([]);

  // Modals & UI Toggles
  const [isDiceModalOpen, setIsDiceModalOpen] = useState(false);
  const [isClassroomModalOpen, setIsClassroomModalOpen] = useState(false);
  const [isCSVModalOpen, setIsCSVModalOpen] = useState(false);
  const [isComparisonModalOpen, setIsComparisonModalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Initialize Line Topology graph on mount (as requested in prompt)
  useEffect(() => {
    initGraph('line', 25, undefined, { randomP: 0.16, smallWorldP: 0.25, scaleFreeM: 2 });
  }, []);

  const initGraph = (
    top: NetworkTopology,
    studentCount = numStudents,
    customCSV?: string,
    params = topologyParams
  ) => {
    setIsPlaying(false);
    let graphData;
    if (top === 'custom' && customCSV) {
      graphData = parseCSVToEdges(customCSV, studentCount);
    } else {
      graphData = generateTopology(top, studentCount, params);
    }

    // Set Student 13 as default Patient Zero
    const targetZeroId = graphData.nodes.some(n => n.id === 13) ? 13 : (graphData.nodes[0]?.id ?? 1);
    const initialNodes = graphData.nodes.map((n) =>
      n.id === targetZeroId
        ? { ...n, state: 'I' as const, isPatientZero: true, infectionTimer: 0 }
        : { ...n, state: 'S' as const, isPatientZero: false, infectionTimer: 0 }
    );

    setNodes(initialNodes);
    setEdges(graphData.edges);
    setTopology(top);
    setStepNumber(0);
    setStepLogs([]);
    setLatestRolls([]);

    const initialCounts = computeSIRCounts(initialNodes);
    setHistory([
      {
        step: 0,
        S: initialCounts.S,
        I: initialCounts.I,
        R: initialCounts.R,
        newlyInfected: 1,
      },
    ]);
  };

  // Perform 1 SIR Step
  const handleStepForward = useCallback(() => {
    setNodes((prevNodes) => {
      const counts = computeSIRCounts(prevNodes);
      if (counts.I === 0) {
        setIsPlaying(false);
        // Reset nodes to initial start state so stepping begins from step 0
        const resetNodes = prevNodes.map((n) =>
          n.isPatientZero
            ? { ...n, state: 'I' as const, infectionTimer: 0 }
            : { ...n, state: 'S' as const, infectionTimer: 0 }
        );
        setStepNumber(0);
        setStepLogs([]);
        setLatestRolls([]);
        const resetCounts = computeSIRCounts(resetNodes);
        setHistory([
          {
            step: 0,
            S: resetCounts.S,
            I: resetCounts.I,
            R: resetCounts.R,
            newlyInfected: resetCounts.I,
          },
        ]);
        return resetNodes;
      }

      const { updatedNodes, log } = runSIRStep(prevNodes, edges, stepNumber, config);

      setStepLogs((prev) => [log, ...prev]);
      setLatestRolls(log.rolls);
      setStepNumber((s) => s + 1);

      setHistory((prev) => [
        ...prev,
        {
          step: log.step,
          S: log.sCount,
          I: log.iCount,
          R: log.rCount,
          newlyInfected: log.newInfections.length,
        },
      ]);

      if (log.iCount === 0) {
        setIsPlaying(false);
      }

      return updatedNodes;
    });
  }, [edges, stepNumber, config]);

  // Handler: Toggle Play / Pause (Restarts from beginning if epidemic finished)
  const handleTogglePlay = () => {
    setIsPlaying((prev) => {
      const nextPlaying = !prev;
      if (nextPlaying) {
        const counts = computeSIRCounts(nodes);
        if (counts.I === 0) {
          handleReset();
        }
      }
      return nextPlaying;
    });
  };

  // Auto Play Simulation Timer Loop
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlaying) {
      timer = setInterval(() => {
        handleStepForward();
      }, config.autoPlaySpeed);
    }
    return () => clearInterval(timer);
  }, [isPlaying, handleStepForward, config.autoPlaySpeed]);

  // Handler: Change Network Topology
  const handleChangeTopology = (newTop: NetworkTopology) => {
    initGraph(newTop, numStudents);
  };

  // Handler: Update Topology Parameters (p, m)
  const handleUpdateTopologyParams = (newParams: Partial<TopologyParams>) => {
    const updated = { ...topologyParams, ...newParams };
    setTopologyParams(updated);
    initGraph(topology, numStudents, undefined, updated);
  };

  // Handler: Change Student Count
  const handleChangeNumStudents = (count: number) => {
    setNumStudents(count);
    initGraph(topology, count);
  };

  // Handler: Update Config (Resets simulation to step 0 when rules are changed)
  const handleUpdateConfig = (newConfig: Partial<SimulationConfig>) => {
    setConfig((prev) => ({ ...prev, ...newConfig }));

    // Reset simulation to start from the beginning if rule settings were modified
    if (newConfig.infectThreshold !== undefined || newConfig.recoveryPeriod !== undefined) {
      setIsPlaying(false);
      setStepNumber(0);
      setStepLogs([]);
      setLatestRolls([]);

      setNodes((prevNodes) => {
        const resetNodes = prevNodes.map((n) =>
          n.isPatientZero
            ? { ...n, state: 'I' as const, infectionTimer: 0 }
            : { ...n, state: 'S' as const, infectionTimer: 0 }
        );
        const counts = computeSIRCounts(resetNodes);
        setHistory([
          {
            step: 0,
            S: counts.S,
            I: counts.I,
            R: counts.R,
            newlyInfected: counts.I,
          },
        ]);
        return resetNodes;
      });
    }
  };

  // Handler: Reset Simulation Keep Structure
  const handleReset = () => {
    setIsPlaying(false);
    setStepNumber(0);
    setStepLogs([]);
    setLatestRolls([]);

    const resetNodes = nodes.map((n) =>
      n.isPatientZero
        ? { ...n, state: 'I' as const, infectionTimer: 0 }
        : { ...n, state: 'S' as const, infectionTimer: 0 }
    );

    setNodes(resetNodes);

    const counts = computeSIRCounts(resetNodes);
    setHistory([
      {
        step: 0,
        S: counts.S,
        I: counts.I,
        R: counts.R,
        newlyInfected: counts.I,
      },
    ]);
  };

  // Handler: Click Node to Toggle Patient Zero or Select
  const handleNodeClick = (nodeId: number) => {
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id === nodeId) {
          const isZero = !n.isPatientZero;
          return {
            ...n,
            isPatientZero: isZero,
            state: isZero ? 'I' : 'S',
            infectionTimer: 0,
          };
        }
        return n;
      })
    );
  };

  // Handler: Drag Node
  const handleNodeDragEnd = (nodeId: number, x: number, y: number) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, x, y } : n))
    );
  };

  // Student Roster Handlers
  const handleUpdateStudentName = (id: number, name: string) => {
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, name } : n)));
  };

  const handleSetPatientZero = (id: number) => {
    setIsPlaying(false);
    setStepNumber(0);
    setStepLogs([]);
    setLatestRolls([]);

    setNodes((prev) => {
      const updatedNodes = prev.map((n) =>
        n.id === id
          ? { ...n, isPatientZero: true, state: 'I' as const, infectionTimer: 0 }
          : { ...n, isPatientZero: false, state: 'S' as const, infectionTimer: 0 }
      );
      const counts = computeSIRCounts(updatedNodes);
      setHistory([
        {
          step: 0,
          S: counts.S,
          I: counts.I,
          R: counts.R,
          newlyInfected: counts.I,
        },
      ]);
      return updatedNodes;
    });
  };

  const handleChangeStudentState = (id: number, state: 'S' | 'I' | 'R') => {
    setNodes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, state, infectionTimer: 0 } : n))
    );
  };

  const handleManualRollForStudent = (studentId: number) => {
    // Single student step trigger
    handleStepForward();
    setIsDiceModalOpen(true);
  };

  const stats = calculateNetworkStats(nodes, edges);
  const sirCounts = computeSIRCounts(nodes);

  return (
    <div className="min-h-screen bg-[#fcfaf7] text-[#3d3834] flex flex-col font-sans antialiased selection:bg-[#7c8d7c] selection:text-white">
      {/* Top Header - Natural Tones Theme */}
      <header className="sticky top-0 z-40 bg-white/70 backdrop-blur-md border-b border-[#ece4db] px-4 lg:px-8 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#7c8d7c] flex items-center justify-center text-white shadow-sm">
            <Biohazard className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-[#3d3834] tracking-tight flex items-center gap-2">
              <span>Virus-Net Lab</span>
              <span className="text-xs font-semibold px-2.5 py-0.5 bg-[#f5efea] text-[#7c8d7c] border border-[#ece4db] rounded-full">
                {numStudents} Students
              </span>
            </h1>
            <p className="text-xs font-medium text-[#a09489] uppercase tracking-wider hidden sm:block">
              Classroom Cold Simulation • Learn How Viruses Spread Through Networks!
            </p>
          </div>
        </div>

        {/* Live SIR State Quick Counters */}
        <div className="hidden md:flex items-center gap-6 bg-[#f5efea] px-5 py-2 rounded-2xl border border-[#ece4db]">
          <div className="text-center">
            <p className="text-[10px] uppercase font-bold text-[#a09489]">Healthy (S)</p>
            <p className="text-lg font-mono font-bold text-[#2563eb]">{String(sirCounts.S).padStart(2, '0')}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] uppercase font-bold text-[#a09489]">Sick (I)</p>
            <p className="text-lg font-mono font-bold text-[#dc2626]">{String(sirCounts.I).padStart(2, '0')}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] uppercase font-bold text-[#a09489]">All Better (R)</p>
            <p className="text-lg font-mono font-bold text-[#10b981]">{String(sirCounts.R).padStart(2, '0')}</p>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-6 space-y-6">
        {/* Top Grid: Organic Network Canvas on Left, Control Panel (Play Buttons & Graph Controls) on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Organic Network Canvas */}
          <div className="lg:col-span-7 flex flex-col space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#3d3834] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#7c8d7c]" />
                <span>Organic Network Canvas ({nodes.length} Nodes)</span>
              </h2>
              {latestRolls.length > 0 && (
                <button
                  onClick={() => setIsDiceModalOpen(true)}
                  className="text-xs font-semibold text-[#d97757] hover:underline flex items-center gap-1"
                >
                  <Dices className="w-3.5 h-3.5" />
                  <span>Inspect Dice Rolls ({latestRolls.length})</span>
                </button>
              )}
            </div>

            <div className="h-[520px] w-full">
              <NetworkCanvas
                nodes={nodes}
                edges={edges}
                config={config}
                onNodeClick={handleNodeClick}
                onNodeDragEnd={handleNodeDragEnd}
                latestRolls={latestRolls}
                isAnimatingStep={isPlaying}
                stepNumber={stepNumber}
              />
            </div>
          </div>

          {/* Control Panel (Play buttons, student count, topology & rules on the right) */}
          <div className="lg:col-span-5 flex flex-col space-y-3">
            <ControlPanel
              isPlaying={isPlaying}
              onTogglePlay={handleTogglePlay}
              onStepForward={handleStepForward}
              onReset={handleReset}
              topology={topology}
              onChangeTopology={handleChangeTopology}
              topologyParams={topologyParams}
              onChangeTopologyParams={handleUpdateTopologyParams}
              numStudents={numStudents}
              onChangeNumStudents={handleChangeNumStudents}
              config={config}
              onChangeConfig={handleUpdateConfig}
              stats={stats}
              stepNumber={stepNumber}
              iCount={sirCounts.I}
              onOpenCSVModal={() => setIsCSVModalOpen(true)}
            />
          </div>
        </div>

        {/* Epidemic Chart & Live Event Feed Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 flex flex-col justify-between">
            <EpidemicChart history={history} totalNodes={numStudents} />
          </div>

          <div className="lg:col-span-5 flex flex-col">
            {/* Live Step Event Logs */}
            <div className="bg-white border border-[#ece4db] rounded-2xl p-4 shadow-sm flex-1 flex flex-col min-h-[220px]">
              <div className="flex items-center justify-between pb-2 border-b border-[#ece4db] text-xs font-bold text-[#3d3834] mb-2">
                <span className="flex items-center gap-1.5">
                  <History className="w-4 h-4 text-[#7c8d7c]" />
                  <span>Simulation Event Feed</span>
                </span>
                <span className="text-[#a09489] font-normal">{stepLogs.length} steps recorded</span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1 font-mono text-xs max-h-[260px]">
                {stepLogs.length === 0 ? (
                  <div className="text-[#a09489] italic py-6 text-center text-xs">
                    Press "Step (1 Turn)" or "Auto Play" to start virus transmission dice rolls.
                  </div>
                ) : (
                  stepLogs.map((log) => (
                    <div
                      key={log.step}
                      className="p-2.5 bg-[#fdfbf7] rounded-xl border border-[#ece4db] space-y-1"
                    >
                      <div className="flex items-center justify-between text-[#5a524c] font-semibold text-[11px]">
                        <span>Step t = {log.step} ({log.timestamp})</span>
                        <span className="text-[#d97757] font-bold">{log.newInfections.length} New Infections</span>
                      </div>
                      <div className="text-[11px] text-[#4a443f]">
                        Rolls: {log.rolls.length} links tested | Counts: S={log.sCount}, I={log.iCount}, R={log.rCount}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Current Network Metrics Section */}
        <div className="bg-white border border-[#ece4db] rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#3d3834] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#6a8ea1]" />
              <span>Current Network Metrics</span>
            </h2>
            <span className="text-xs text-[#a09489]">
              {nodes.length} Students • {edges.length} Connections
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 bg-[#fdfbf7] rounded-xl border border-[#ece4db]">
              <div className="text-xs text-[#a09489] font-medium">Total Connections (Edges)</div>
              <div className="font-extrabold text-[#3d3834] text-lg mt-0.5">{stats.numEdges}</div>
            </div>
            <div className="p-3 bg-[#fdfbf7] rounded-xl border border-[#ece4db]">
              <div className="text-xs text-[#a09489] font-medium">Average Degree</div>
              <div className="font-extrabold text-[#7c8d7c] text-lg mt-0.5">{stats.avgDegree}</div>
            </div>
            <div className="p-3 bg-[#fdfbf7] rounded-xl border border-[#ece4db]">
              <div className="text-xs text-[#a09489] font-medium">Max Degree (Hub)</div>
              <div className="font-extrabold text-[#d97757] text-lg mt-0.5">{stats.maxDegree}</div>
            </div>
            <div className="p-3 bg-[#fdfbf7] rounded-xl border border-[#ece4db]">
              <div className="text-xs text-[#a09489] font-medium">Clustering Coefficient</div>
              <div className="font-extrabold text-[#6a8ea1] text-lg mt-0.5">{stats.clusteringCoeff}</div>
            </div>
          </div>
        </div>

        {/* Student Roster Section */}
        <StudentRoster
          nodes={nodes}
          edges={edges}
          config={config}
          stepNumber={stepNumber}
          onUpdateStudentName={handleUpdateStudentName}
          onSetPatientZero={handleSetPatientZero}
          onChangeStudentState={handleChangeStudentState}
          onManualRollForStudent={handleManualRollForStudent}
        />

        {/* Bottom Classroom Guide & Compare Networks Cards Section */}
        <div className="bg-[#fdfbf7] border border-[#ece4db] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-[#ece4db]">
            <div>
              <h3 className="text-base font-bold text-[#3d3834] flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#7c8d7c]" />
                <span>Fun Classroom Science Activities & Network Comparisons</span>
              </h3>
              <p className="text-xs text-[#a09489]">
                Interactive experiments, cool challenges, and side-by-side network battles
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Classroom Lesson Guide Button */}
            <button
              onClick={() => setIsClassroomModalOpen(true)}
              className="p-4 bg-white hover:bg-[#f5efea] border border-[#ece4db] rounded-xl text-left transition-all shadow-xs group flex items-start gap-3.5"
            >
              <div className="p-3 bg-[#f5efea] group-hover:bg-[#7c8d7c] group-hover:text-white rounded-xl text-[#7c8d7c] transition-colors">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <div className="font-bold text-sm text-[#3d3834] flex items-center gap-1.5">
                  <span>Classroom Lesson Activities</span>
                  <Sparkles className="w-3.5 h-3.5 text-[#d97757]" />
                </div>
                <p className="text-xs text-[#a09489] mt-0.5">
                  Step-by-step cold simulation games, dice rolls, and fun questions to test with your friends.
                </p>
              </div>
            </button>

            {/* Compare Networks Model Button */}
            <button
              onClick={() => setIsComparisonModalOpen(true)}
              className="p-4 bg-white hover:bg-[#f5efea] border border-[#ece4db] rounded-xl text-left transition-all shadow-xs group flex items-start gap-3.5"
            >
              <div className="p-3 bg-[#f5efea] group-hover:bg-[#d97757] group-hover:text-white rounded-xl text-[#d97757] transition-colors">
                <GitFork className="w-6 h-6" />
              </div>
              <div>
                <div className="font-bold text-sm text-[#3d3834] flex items-center gap-1.5">
                  <span>Compare All 5 Networks</span>
                  <BarChart3 className="w-3.5 h-3.5 text-[#6a8ea1]" />
                </div>
                <p className="text-xs text-[#a09489] mt-0.5">
                  See which seating arrangement stops the virus fastest: Ring, Grid, Random, Small World, or Scale Free!
                </p>
              </div>
            </button>
          </div>
        </div>
      </main>

      {/* Modals */}
      <DiceRollAnimation
        rolls={latestRolls}
        isOpen={isDiceModalOpen}
        onClose={() => setIsDiceModalOpen(false)}
        getStudentName={(id) => nodes.find((n) => n.id === id)?.name || `Student ${id}`}
      />

      <ClassroomExerciseModal
        isOpen={isClassroomModalOpen}
        onClose={() => setIsClassroomModalOpen(false)}
        onApplyExerciseTopology={handleChangeTopology}
      />

      <CSVImportModal
        isOpen={isCSVModalOpen}
        onClose={() => setIsCSVModalOpen(false)}
        onImportCSV={(csv) => initGraph('custom', csv)}
      />

      <NetworkComparisonModal
        isOpen={isComparisonModalOpen}
        onClose={() => setIsComparisonModalOpen(false)}
        config={config}
      />
    </div>
  );
}
