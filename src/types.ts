export type NodeState = 'S' | 'I' | 'R';

export type NetworkTopology = 'line' | 'small_world' | 'lattice' | 'random' | 'scale_free' | 'custom';

export interface StudentNode {
  id: number; // 1 to 25
  name: string; // "Student 1" or custom name
  state: NodeState;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  infectionTimer: number; // counts steps spent infected (0 to recoveryPeriod)
  infectedAtStep?: number;
  isPatientZero?: boolean;
  avatarSeed?: string;
}

export interface Edge {
  source: number; // node id
  target: number; // node id
}

export interface DiceRollResult {
  fromId: number;
  toId: number;
  roll: number;
  threshold: number;
  success: boolean;
}

export interface SimulationStepLog {
  step: number;
  timestamp: string;
  rolls: DiceRollResult[];
  newInfections: number[];
  newRecoveries: number[];
  sCount: number;
  iCount: number;
  rCount: number;
}

export interface SIRHistoryPoint {
  step: number;
  S: number;
  I: number;
  R: number;
  newlyInfected: number;
}

export interface SimulationConfig {
  infectThreshold: number; // e.g. 5 (means 5 or 6 infects) -> roll >= 5
  recoveryPeriod: number;  // default 3 time steps
  autoPlaySpeed: number;  // ms per step (e.g. 1000ms)
  interactiveDiceMode: boolean; // whether manual student dice roll required
  mindmapTheme: 'emerald' | 'sunset' | 'cosmic' | 'classic';
}

export interface TopologyParams {
  randomP: number;      // Erdős–Rényi edge probability p (0.01 - 0.50)
  smallWorldP: number;  // Watts–Strogatz rewiring probability p (0.00 - 1.00)
  scaleFreeM: number;   // Barabási–Albert edges per new node m (1 - 8)
}

export interface NetworkStats {
  numNodes: number;
  numEdges: number;
  avgDegree: number;
  maxDegree: number;
  clusteringCoeff: number;
  density: number;
}

export interface NetworkComparisonResult {
  topology: NetworkTopology;
  topologyLabel: string;
  peakInfected: number;
  totalInfected: number;
  timeToExtinction: number;
  history: SIRHistoryPoint[];
}
