import { StudentNode, Edge, SimulationConfig, SimulationStepLog, DiceRollResult, SIRHistoryPoint } from '../types';

export function runSIRStep(
  nodes: StudentNode[],
  edges: Edge[],
  currentStep: number,
  config: SimulationConfig,
  manualRolls?: Map<string, number> // key: `${fromId}-${toId}`, val: roll (1-6)
): {
  updatedNodes: StudentNode[];
  log: SimulationStepLog;
} {
  const updatedNodes = nodes.map((node) => ({ ...node }));
  const rolls: DiceRollResult[] = [];
  const newInfectionsSet = new Set<number>();
  const newRecoveriesSet = new Set<number>();

  // Map node id to current state & node ref
  const nodeMap = new Map<number, StudentNode>();
  updatedNodes.forEach((n) => nodeMap.set(n.id, n));

  // Find all edges with one 'I' node and one 'S' neighbor
  const transmissionPairs: Array<{ infectedId: number; susceptibleId: number }> = [];

  edges.forEach((edge) => {
    const nodeA = nodeMap.get(edge.source);
    const nodeB = nodeMap.get(edge.target);

    if (nodeA && nodeB) {
      if (nodeA.state === 'I' && nodeB.state === 'S') {
        transmissionPairs.push({ infectedId: nodeA.id, susceptibleId: nodeB.id });
      } else if (nodeB.state === 'I' && nodeA.state === 'S') {
        transmissionPairs.push({ infectedId: nodeB.id, susceptibleId: nodeA.id });
      }
    }
  });

  // Evaluate transmission for each pair
  transmissionPairs.forEach(({ infectedId, susceptibleId }) => {
    const key = `${infectedId}-${susceptibleId}`;
    const keyAlt = `${susceptibleId}-${infectedId}`;

    let rollVal = manualRolls?.get(key) || manualRolls?.get(keyAlt);
    if (rollVal === undefined) {
      // Roll a standard 6-sided die (1 to 6)
      rollVal = Math.floor(Math.random() * 6) + 1;
    }

    const success = rollVal >= config.infectThreshold; // 5 or 6 -> >= 5
    rolls.push({
      fromId: infectedId,
      toId: susceptibleId,
      roll: rollVal,
      threshold: config.infectThreshold,
      success,
    });

    if (success) {
      newInfectionsSet.add(susceptibleId);
    }
  });

  // Apply new infections
  newInfectionsSet.forEach((sId) => {
    const node = nodeMap.get(sId);
    if (node && node.state === 'S') {
      node.state = 'I';
      node.infectionTimer = 0; // Starts at 0, turns 1 on next step
      node.infectedAtStep = currentStep + 1;
    }
  });

  // Age existing infections & check for recovery (recovery period = 3 steps)
  updatedNodes.forEach((node) => {
    // Note: If the node was ALREADY infected before this step
    if (node.state === 'I' && !newInfectionsSet.has(node.id)) {
      node.infectionTimer += 1;
      if (node.infectionTimer >= config.recoveryPeriod) {
        node.state = 'R';
        newRecoveriesSet.add(node.id);
      }
    }
  });

  // Count S, I, R totals
  let sCount = 0;
  let iCount = 0;
  let rCount = 0;

  updatedNodes.forEach((n) => {
    if (n.state === 'S') sCount++;
    else if (n.state === 'I') iCount++;
    else if (n.state === 'R') rCount++;
  });

  const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const log: SimulationStepLog = {
    step: currentStep + 1,
    timestamp: timeString,
    rolls,
    newInfections: Array.from(newInfectionsSet),
    newRecoveries: Array.from(newRecoveriesSet),
    sCount,
    iCount,
    rCount,
  };

  return { updatedNodes, log };
}

export function computeSIRCounts(nodes: StudentNode[]) {
  let S = 0;
  let I = 0;
  let R = 0;
  nodes.forEach((n) => {
    if (n.state === 'S') S++;
    if (n.state === 'I') I++;
    if (n.state === 'R') R++;
  });
  return { S, I, R };
}
