import { StudentNode, Edge, NetworkTopology, NetworkStats, TopologyParams } from '../types';

export const INITIAL_STUDENT_NAMES = Array.from({ length: 500 }, (_, i) => `Student #${i + 1}`);

// Helper to calculate circular layout
export function applyCircleLayout(nodes: StudentNode[], width = 800, height = 600, radius = 220): StudentNode[] {
  const cx = width / 2;
  const cy = height / 2;
  const count = nodes.length;

  return nodes.map((node, i) => {
    const angle = (i / count) * 2 * Math.PI - Math.PI / 2;
    return {
      ...node,
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    };
  });
}

// Helper for dynamic grid layout
export function applyGrid3DLayout(nodes: StudentNode[], width = 800, height = 600): StudentNode[] {
  const count = nodes.length;
  const cols = Math.ceil(Math.sqrt(count)) || 1;
  const rows = Math.ceil(count / cols) || 1;
  const paddingX = width * 0.15;
  const paddingY = height * 0.15;
  const stepX = cols > 1 ? (width - 2 * paddingX) / (cols - 1) : 0;
  const stepY = rows > 1 ? (height - 2 * paddingY) / (rows - 1) : 0;

  return nodes.map((node, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    // Add slight organic offset for mindmap feel
    const offsetX = Math.sin(i * 1.5) * 10;
    const offsetY = Math.cos(i * 1.5) * 10;

    return {
      ...node,
      x: paddingX + col * stepX + offsetX,
      y: paddingY + row * stepY + offsetY,
    };
  });
}

// Mindmap organic tree / radial layout calculation
export function applyMindmapOrganicLayout(nodes: StudentNode[], edges: Edge[], width = 800, height = 600): StudentNode[] {
  const count = nodes.length;
  const cx = width / 2;
  const cy = height / 2;

  // Simple force-directed relaxation step to spread nodes organically
  const positions = nodes.map((n, i) => {
    const angle = (i / count) * 2 * Math.PI;
    const dist = 140 + (i % 3) * 60;
    return { x: cx + Math.cos(angle) * dist, y: cy + Math.sin(angle) * dist };
  });

  // Run 60 force iterations
  const k = Math.sqrt((width * height) / count);
  for (let iter = 0; iter < 60; iter++) {
    const disp = positions.map(() => ({ x: 0, y: 0 }));

    // Repulsion between all node pairs
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const dx = positions[i].x - positions[j].x;
        const dy = positions[i].y - positions[j].y;
        const delta = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = (k * k) / delta;
        disp[i].x += (dx / delta) * force;
        disp[i].y += (dy / delta) * force;
        disp[j].x -= (dx / delta) * force;
        disp[j].y -= (dy / delta) * force;
      }
    }

    // Attraction along edges
    edges.forEach((edge) => {
      const i = nodes.findIndex((n) => n.id === edge.source);
      const j = nodes.findIndex((n) => n.id === edge.target);
      if (i !== -1 && j !== -1) {
        const dx = positions[i].x - positions[j].x;
        const dy = positions[i].y - positions[j].y;
        const delta = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = (delta * delta) / k;
        disp[i].x -= (dx / delta) * force;
        disp[i].y -= (dy / delta) * force;
        disp[j].x += (dx / delta) * force;
        disp[j].y += (dy / delta) * force;
      }
    });

    // Gravity pull toward center
    positions.forEach((pos, i) => {
      const dx = cx - pos.x;
      const dy = cy - pos.y;
      disp[i].x += dx * 0.05;
      disp[i].y += dy * 0.05;

      // Dampened move
      const dist = Math.sqrt(disp[i].x ** 2 + disp[i].y ** 2);
      if (dist > 0) {
        const maxMove = 15;
        const actualMove = Math.min(dist, maxMove);
        pos.x += (disp[i].x / dist) * actualMove;
        pos.y += (disp[i].y / dist) * actualMove;
      }

      // Constrain within bounding box
      pos.x = Math.max(70, Math.min(width - 70, pos.x));
      pos.y = Math.max(70, Math.min(height - 70, pos.y));
    });
  }

  return nodes.map((node, idx) => ({
    ...node,
    x: positions[idx].x,
    y: positions[idx].y,
  }));
}

// Default 25 base nodes
export function createBaseNodes(numNodes = 25): StudentNode[] {
  return Array.from({ length: numNodes }, (_, i) => ({
    id: i + 1,
    name: INITIAL_STUDENT_NAMES[i] || `Student ${i + 1}`,
    state: 'S',
    x: 0,
    y: 0,
    infectionTimer: 0,
    isPatientZero: false,
    avatarSeed: `student_${i + 1}`,
  }));
}

// Line / Ring Network (1-2, 2-3, ... 24-25, 25-1 as in CSV)
export function generateLineNetwork(numNodes = 25): { nodes: StudentNode[]; edges: Edge[] } {
  let nodes = createBaseNodes(numNodes);
  const edges: Edge[] = [];

  for (let i = 1; i <= numNodes; i++) {
    const next = i === numNodes ? 1 : i + 1;
    edges.push({ source: i, target: next });
  }

  nodes = applyCircleLayout(nodes);
  return { nodes, edges };
}

// Grid Lattice Network
export function generateLatticeNetwork(numNodes = 25): { nodes: StudentNode[]; edges: Edge[] } {
  let nodes = createBaseNodes(numNodes);
  const edges: Edge[] = [];
  const cols = Math.ceil(Math.sqrt(numNodes)) || 1;
  const rows = Math.ceil(numNodes / cols) || 1;

  const edgeSet = new Set<string>();

  const addEdge = (u: number, v: number) => {
    if (u > v) [u, v] = [v, u];
    const key = `${u}-${v}`;
    if (!edgeSet.has(key)) {
      edgeSet.add(key);
      edges.push({ source: u, target: v });
    }
  };

  for (let i = 0; i < numNodes; i++) {
    const id = i + 1;
    const col = i % cols;
    const row = Math.floor(i / cols);

    // Right neighbor
    if (col < cols - 1 && i + 1 < numNodes) addEdge(id, id + 1);
    // Down neighbor
    if (row < rows - 1 && i + cols < numNodes) addEdge(id, id + cols);
  }

  nodes = applyGrid3DLayout(nodes);
  return { nodes, edges };
}

// Random Network (Erdős–Rényi model)
export function generateRandomNetwork(numNodes = 25, p = 0.16): { nodes: StudentNode[]; edges: Edge[] } {
  let nodes = createBaseNodes(numNodes);
  const edges: Edge[] = [];

  for (let i = 1; i <= numNodes; i++) {
    for (let j = i + 1; j <= numNodes; j++) {
      if (Math.random() < p) {
        edges.push({ source: i, target: j });
      }
    }
  }

  // Ensure graph is connected by adding a spanning line if needed
  for (let i = 1; i < numNodes; i++) {
    const connected = edges.some(
      (e) => (e.source === i && e.target === i + 1) || (e.source === i + 1 && e.target === i)
    );
    if (!connected && Math.random() < 0.5) {
      edges.push({ source: i, target: i + 1 });
    }
  }

  nodes = applyMindmapOrganicLayout(nodes, edges);
  return { nodes, edges };
}

// Small World Network (Watts–Strogatz model)
export function generateSmallWorldNetwork(numNodes = 25, k = 4, beta = 0.25): { nodes: StudentNode[]; edges: Edge[] } {
  let nodes = createBaseNodes(numNodes);
  const edgeSet = new Set<string>();
  const rawEdges: [number, number][] = [];

  const getKey = (u: number, v: number) => (u < v ? `${u}-${v}` : `${v}-${u}`);

  // Step 1: Create regular ring lattice with k nearest neighbors (k/2 on each side)
  const halfK = Math.floor(k / 2);
  for (let i = 1; i <= numNodes; i++) {
    for (let j = 1; j <= halfK; j++) {
      let target = ((i + j - 1) % numNodes) + 1;
      const key = getKey(i, target);
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        rawEdges.push([i, target]);
      }
    }
  }

  // Step 2: Rewire edges with probability beta
  const finalEdges: Edge[] = [];
  rawEdges.forEach(([u, v]) => {
    if (Math.random() < beta) {
      // Rewire target to a random node not equal to u and not already connected
      let newTarget = Math.floor(Math.random() * numNodes) + 1;
      let attempts = 0;
      while (
        (newTarget === u || edgeSet.has(getKey(u, newTarget))) &&
        attempts < 50
      ) {
        newTarget = Math.floor(Math.random() * numNodes) + 1;
        attempts++;
      }
      if (attempts < 50) {
        edgeSet.delete(getKey(u, v));
        edgeSet.add(getKey(u, newTarget));
        finalEdges.push({ source: u, target: newTarget });
      } else {
        finalEdges.push({ source: u, target: v });
      }
    } else {
      finalEdges.push({ source: u, target: v });
    }
  });

  nodes = applyCircleLayout(nodes);
  return { nodes, edges: finalEdges };
}

// Scale-Free Network (Barabási–Albert model)
export function generateScaleFreeNetwork(numNodes = 25, m = 2): { nodes: StudentNode[]; edges: Edge[] } {
  let nodes = createBaseNodes(numNodes);
  const edges: Edge[] = [];
  const degrees = new Array(numNodes + 1).fill(0);

  // Start with a small clique of m0 = m + 1 nodes
  const m0 = m + 1;
  for (let i = 1; i <= m0; i++) {
    for (let j = i + 1; j <= m0; j++) {
      edges.push({ source: i, target: j });
      degrees[i]++;
      degrees[j]++;
    }
  }

  // Preferentially attach remaining nodes
  for (let i = m0 + 1; i <= numNodes; i++) {
    const totalDegree = degrees.reduce((sum, d) => sum + d, 0);
    const addedTargets = new Set<number>();

    while (addedTargets.size < m) {
      // Pick node with probability proportional to degree
      let rand = Math.random() * totalDegree;
      let targetNode = 1;
      let cumSum = 0;

      for (let j = 1; j < i; j++) {
        cumSum += degrees[j];
        if (rand <= cumSum) {
          targetNode = j;
          break;
        }
      }

      if (!addedTargets.has(targetNode)) {
        addedTargets.add(targetNode);
        edges.push({ source: i, target: targetNode });
        degrees[i]++;
        degrees[targetNode]++;
      }
    }
  }

  nodes = applyMindmapOrganicLayout(nodes, edges);
  return { nodes, edges };
}

// Parse CSV text (e.g., student A, student B \n 1,2 \n 2,3 ...)
export function parseCSVToEdges(csvText: string, numNodes = 25): { nodes: StudentNode[]; edges: Edge[] } {
  const lines = csvText.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  const edges: Edge[] = [];
  const edgeSet = new Set<string>();

  lines.forEach((line) => {
    // Skip headers
    if (line.toLowerCase().includes('student') || line.toLowerCase().includes('a,b')) return;

    const parts = line.split(/[,;\t]+/).map((p) => p.trim());
    if (parts.length >= 2) {
      const src = parseInt(parts[0], 10);
      const tgt = parseInt(parts[1], 10);
      if (!isNaN(src) && !isNaN(tgt) && src >= 1 && src <= numNodes && tgt >= 1 && tgt <= numNodes && src !== tgt) {
        const u = Math.min(src, tgt);
        const v = Math.max(src, tgt);
        const key = `${u}-${v}`;
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push({ source: u, target: v });
        }
      }
    }
  });

  let nodes = createBaseNodes(numNodes);
  nodes = applyMindmapOrganicLayout(nodes, edges);
  return { nodes, edges };
}

// Generate topology launcher function
export function generateTopology(
  topology: NetworkTopology,
  numNodes = 25,
  topologyParams?: Partial<TopologyParams>
): { nodes: StudentNode[]; edges: Edge[] } {
  switch (topology) {
    case 'line':
      return generateLineNetwork(numNodes);
    case 'lattice':
      return generateLatticeNetwork(numNodes);
    case 'random':
      return generateRandomNetwork(numNodes, topologyParams?.randomP ?? 0.16);
    case 'small_world':
      return generateSmallWorldNetwork(numNodes, 4, topologyParams?.smallWorldP ?? 0.25);
    case 'scale_free':
      return generateScaleFreeNetwork(numNodes, topologyParams?.scaleFreeM ?? 2);
    default:
      return generateLineNetwork(numNodes);
  }
}

// Calculate basic network statistics
export function calculateNetworkStats(nodes: StudentNode[], edges: Edge[]): NetworkStats {
  const n = nodes.length;
  const m = edges.length;
  if (n === 0) {
    return { numNodes: 0, numEdges: 0, avgDegree: 0, maxDegree: 0, clusteringCoeff: 0, density: 0 };
  }

  const degrees = new Array(n + 1).fill(0);
  const adj = Array.from({ length: n + 1 }, () => new Set<number>());

  edges.forEach((e) => {
    degrees[e.source]++;
    degrees[e.target]++;
    adj[e.source].add(e.target);
    adj[e.target].add(e.source);
  });

  const avgDegree = (2 * m) / n;
  const maxDegree = Math.max(...degrees.slice(1));
  const density = n > 1 ? (2 * m) / (n * (n - 1)) : 0;

  // Local clustering coefficient average
  let totalClustering = 0;
  for (let i = 1; i <= n; i++) {
    const neighbors = Array.from(adj[i]);
    const k = neighbors.length;
    if (k < 2) continue;

    let linksBetweenNeighbors = 0;
    for (let u = 0; u < k; u++) {
      for (let v = u + 1; v < k; v++) {
        if (adj[neighbors[u]].has(neighbors[v])) {
          linksBetweenNeighbors++;
        }
      }
    }
    const possibleLinks = (k * (k - 1)) / 2;
    totalClustering += linksBetweenNeighbors / possibleLinks;
  }
  const clusteringCoeff = totalClustering / n;

  return {
    numNodes: n,
    numEdges: m,
    avgDegree: Number(avgDegree.toFixed(2)),
    maxDegree,
    clusteringCoeff: Number(clusteringCoeff.toFixed(3)),
    density: Number(density.toFixed(3)),
  };
}
