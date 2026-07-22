import React, { useRef, useEffect, useState, useCallback } from 'react';
import { StudentNode, Edge, SimulationConfig, DiceRollResult } from '../types';
import { Shield, Biohazard, UserCheck, Play, ZoomIn, ZoomOut, RotateCcw, Sparkles } from 'lucide-react';

interface NetworkCanvasProps {
  nodes: StudentNode[];
  edges: Edge[];
  config: SimulationConfig;
  onNodeClick: (nodeId: number) => void;
  onNodeDragEnd: (nodeId: number, x: number, y: number) => void;
  latestRolls: DiceRollResult[];
  isAnimatingStep: boolean;
  stepNumber: number;
}

interface MessageParticle {
  id: string;
  fromId: number;
  toId: number;
  progress: number; // 0 to 1
  roll: number;
  success: boolean;
}

// Helper to calculate node radius (reduced by 50%+ from original 22-44px)
export function getNodeRadius(degree: number, isHovered = false): number {
  const baseRadius = 10 + Math.min(degree * 1.0, 10);
  return isHovered ? baseRadius + 3 : baseRadius;
}

// Helper to get node label to display in diagram circle (Number or edited Initials like "JC")
export function getNodeDisplayLabel(node: StudentNode): string {
  if (!node.name) return String(node.id);
  const trimmed = node.name.trim();

  // If matches default student name format like "Student #13", "Student 13", "#13", or "13"
  if (
    trimmed === String(node.id) ||
    trimmed === `#${node.id}` ||
    /^Student\s*#?\s*\d+$/i.test(trimmed)
  ) {
    return String(node.id);
  }

  // Student has custom-edited the label!
  // 1. If 1-3 characters (e.g., "JC", "A", "JD", "13A"), return as-is (upper-cased)
  if (trimmed.length <= 3) {
    return trimmed.toUpperCase();
  }

  // 2. If it contains multiple words or dots (e.g. "John Connor", "Jane C.", "J.C."), extract initials
  const cleanStr = trimmed.replace(/\./g, ' ');
  const words = cleanStr.split(/\s+/).filter(Boolean);
  if (words.length > 1) {
    const initials = words.map((w) => w[0]).join('').toUpperCase();
    return initials.slice(0, 3);
  }

  // 3. Single long word (e.g., "Alexander")
  return trimmed.slice(0, 3).toUpperCase();
}

export const NetworkCanvas: React.FC<NetworkCanvasProps> = ({
  nodes,
  edges,
  config,
  onNodeClick,
  onNodeDragEnd,
  latestRolls,
  isAnimatingStep,
  stepNumber,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [draggedNodeId, setDraggedNodeId] = useState<number | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [startPan, setStartPan] = useState({ x: 0, y: 0 });

  // Animated message particles
  const [particles, setParticles] = useState<MessageParticle[]>([]);

  // Trigger message passing particle animation when latestRolls update
  useEffect(() => {
    if (latestRolls.length > 0) {
      const newParticles: MessageParticle[] = latestRolls.map((roll, idx) => ({
        id: `${stepNumber}-${roll.fromId}-${roll.toId}-${idx}`,
        fromId: roll.fromId,
        toId: roll.toId,
        progress: 0,
        roll: roll.roll,
        success: roll.success,
      }));
      setParticles(newParticles);
    }
  }, [latestRolls, stepNumber]);

  // Animate message particles frame by frame
  useEffect(() => {
    if (particles.length === 0) return;

    let animId: number;
    const updateParticles = () => {
      setParticles((prev) => {
        if (prev.length === 0) return prev;
        const next = prev
          .map((p) => ({
            ...p,
            progress: p.progress + 0.035, // speed
          }))
          .filter((p) => p.progress < 1);
        if (next.length > 0) {
          animId = requestAnimationFrame(updateParticles);
        }
        return next;
      });
    };

    animId = requestAnimationFrame(updateParticles);
    return () => cancelAnimationFrame(animId);
  }, [particles.length > 0]);

  // Helper map for quick node lookup and degree calculations
  const nodeMap = new Map<number, StudentNode>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  const degreeMap = new Map<number, number>();
  edges.forEach((e) => {
    degreeMap.set(e.source, (degreeMap.get(e.source) || 0) + 1);
    degreeMap.set(e.target, (degreeMap.get(e.target) || 0) + 1);
  });

  // Auto-fit calculate scale & pan to ensure all nodes fit in canvas
  const fitView = useCallback(
    (currentNodes: StudentNode[], currentEdges: Edge[], containerW: number, containerH: number) => {
      if (!currentNodes || currentNodes.length === 0 || containerW <= 0 || containerH <= 0) return;

      const degMap = new Map<number, number>();
      currentEdges.forEach((e) => {
        degMap.set(e.source, (degMap.get(e.source) || 0) + 1);
        degMap.set(e.target, (degMap.get(e.target) || 0) + 1);
      });

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      currentNodes.forEach((n) => {
        const degree = degMap.get(n.id) || 0;
        const radius = getNodeRadius(degree) + 12; // Includes label & glow padding
        if (n.x - radius < minX) minX = n.x - radius;
        if (n.x + radius > maxX) maxX = n.x + radius;
        if (n.y - radius < minY) minY = n.y - radius;
        if (n.y + radius > maxY) maxY = n.y + radius;
      });

      if (!isFinite(minX) || maxX <= minX || maxY <= minY) {
        minX = 0;
        maxX = 800;
        minY = 0;
        maxY = 600;
      }

      const contentW = Math.max(120, maxX - minX);
      const contentH = Math.max(120, maxY - minY);
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;

      const padding = 50;
      const scaleX = (containerW - padding * 2) / contentW;
      const scaleY = (containerH - padding * 2) / contentH;
      const fittedZoom = Math.max(0.2, Math.min(2.0, Math.min(scaleX, scaleY)));

      const fittedPanX = containerW / 2 - centerX * fittedZoom;
      const fittedPanY = containerH / 2 - centerY * fittedZoom;

      setZoom(fittedZoom);
      setPan({ x: fittedPanX, y: fittedPanY });
    },
    []
  );

  // Compute a layout key derived from node positions so auto-fit only runs when layout/positions change
  const nodePositionsKey = nodes.map((n) => `${n.id}:${Math.round(n.x)},${Math.round(n.y)}`).join(';');

  // Auto-fit whenever node layout or student count changes
  useEffect(() => {
    const container = containerRef.current;
    if (container && container.clientWidth > 0 && container.clientHeight > 0) {
      fitView(nodes, edges, container.clientWidth, container.clientHeight);
    }
  }, [nodePositionsKey, fitView]);

  // Canvas drawing loop
  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear background
    ctx.clearRect(0, 0, width, height);

    ctx.save();
    // Apply pan & zoom
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    // 1. DRAW EDGES (Curved organic mindmap branches)
    edges.forEach((edge) => {
      const source = nodeMap.get(edge.source);
      const target = nodeMap.get(edge.target);
      if (!source || !target) return;

      const isSourceInfected = source.state === 'I';
      const isTargetInfected = target.state === 'I';

      ctx.beginPath();
      // Midpoint control point for organic mindmap curve
      const midX = (source.x + target.x) / 2;
      const midY = (source.y + target.y) / 2;
      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const offset = 18 * Math.sin((source.id + target.id) * 0.8);
      const ctrlX = midX - dy * 0.12 + offset;
      const ctrlY = midY + dx * 0.12 + offset;

      ctx.moveTo(source.x, source.y);
      ctx.quadraticCurveTo(ctrlX, ctrlY, target.x, target.y);

      // Edge Styling
      if (isSourceInfected && isTargetInfected) {
        ctx.strokeStyle = '#dc2626'; // Vibrant red virus path
        ctx.lineWidth = 3.5;
        ctx.shadowColor = 'rgba(220, 38, 38, 0.4)';
        ctx.shadowBlur = 8;
      } else if (isSourceInfected || isTargetInfected) {
        ctx.strokeStyle = '#f87171'; // Lighter red virus path
        ctx.lineWidth = 2.5;
        ctx.shadowColor = 'rgba(248, 113, 113, 0.3)';
        ctx.shadowBlur = 6;
      } else {
        ctx.strokeStyle = '#d1c7bc'; // Warm natural branch line
        ctx.lineWidth = 1.8;
        ctx.shadowBlur = 0;
      }

      ctx.stroke();
      ctx.shadowBlur = 0;
    });

    // 2. DRAW MESSAGE PARTICLES (Virus passing animation)
    particles.forEach((p) => {
      const source = nodeMap.get(p.fromId);
      const target = nodeMap.get(p.toId);
      if (!source || !target) return;

      const midX = (source.x + target.x) / 2;
      const midY = (source.y + target.y) / 2;
      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const offset = 18 * Math.sin((source.id + target.id) * 0.8);
      const ctrlX = midX - dy * 0.12 + offset;
      const ctrlY = midY + dx * 0.12 + offset;

      // Quadratic bezier point calculation at progress t
      const t = Math.min(1, Math.max(0, p.progress));
      const px = (1 - t) * (1 - t) * source.x + 2 * (1 - t) * t * ctrlX + t * t * target.x;
      const py = (1 - t) * (1 - t) * source.y + 2 * (1 - t) * t * ctrlY + t * t * target.y;

      // Draw particle orb
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, p.success ? 9 : 6, 0, 2 * Math.PI);
      ctx.fillStyle = p.success ? '#dc2626' : '#10b981';
      ctx.shadowColor = p.success ? 'rgba(220, 38, 38, 0.8)' : 'rgba(16, 185, 129, 0.8)';
      ctx.shadowBlur = 10;
      ctx.fill();

      // Draw dice roll badge over traveling particle
      ctx.fillStyle = '#3d3834';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`🎲${p.roll}`, px, py - 14);
      ctx.restore();
    });

    // Check if outbreak is finished (at least 1 step run and 0 infected nodes remain)
    const isEpidemicOver = stepNumber > 0 && nodes.every((n) => n.state !== 'I');

    // 3. DRAW NODES (Sized proportional to degree)
    nodes.forEach((node) => {
      const degree = degreeMap.get(node.id) || 0;
      const isHovered = hoveredNodeId === node.id;
      const radius = getNodeRadius(degree, isHovered);
      const isNeverInfected = isEpidemicOver && node.state === 'S';

      ctx.save();

      // Node Colors based on SIR State (S: Vivid Blue, I: Red, R: Emerald Green)
      let fillColor = '#2563eb'; // S: Vivid Royal Blue
      let strokeColor = '#1d4ed8';
      let shadowColor = 'rgba(37, 99, 235, 0.35)';
      let badgeText = 'S';

      if (node.state === 'I') {
        fillColor = '#dc2626'; // I: Red
        strokeColor = '#b91c1c';
        shadowColor = 'rgba(220, 38, 38, 0.45)';
        badgeText = `I (${node.infectionTimer}/${config.recoveryPeriod})`;
      } else if (node.state === 'R') {
        fillColor = '#10b981'; // R: Emerald Green
        strokeColor = '#059669';
        shadowColor = 'rgba(16, 185, 129, 0.35)';
        badgeText = 'R (Immune)';
      } else if (isNeverInfected) {
        // Special Escaped / Never Infected styling - Vibrant Purple
        fillColor = '#8b5cf6'; // Purple
        strokeColor = '#6d28d9'; // Deep Purple
        shadowColor = 'rgba(139, 92, 246, 0.5)';
        badgeText = '🛡️ Escaped Virus';
      }

      // Infected Pulsing Glow Aura
      if (node.state === 'I') {
        const pulse = 1 + 0.15 * Math.sin(Date.now() * 0.005 + node.id);
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius * pulse * 1.35, 0, 2 * Math.PI);
        ctx.fillStyle = 'rgba(220, 38, 38, 0.2)';
        ctx.fill();
      }

      // Escaped Virus / Never Infected Purple Halo Treatment at Simulation End!
      if (isNeverInfected) {
        const pulse = 1 + 0.12 * Math.sin(Date.now() * 0.004 + node.id);

        // 1. Radiant Glowing Purple Outer Aura
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius * pulse * 1.6, 0, 2 * Math.PI);
        ctx.fillStyle = 'rgba(139, 92, 246, 0.22)';
        ctx.fill();

        // 2. Purple Shield Halo Ring
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius + 5, 0, 2 * Math.PI);
        ctx.strokeStyle = '#8b5cf6';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = 'rgba(139, 92, 246, 0.8)';
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Patient Zero Star Ring
      if (node.isPatientZero) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius + 4, 0, 2 * Math.PI);
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Node Circle
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI);
      ctx.fillStyle = fillColor;
      ctx.shadowColor = shadowColor;
      ctx.shadowBlur = isHovered ? 14 : 6;
      ctx.fill();

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = strokeColor;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Node Number or Initial Label inside circle
      const displayLabel = getNodeDisplayLabel(node);
      let fontSize = 11;
      if (displayLabel.length === 3) {
        fontSize = 9;
      } else if (displayLabel.length >= 4) {
        fontSize = 7.5;
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${fontSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(displayLabel, node.x, node.y);

      // State Badge Pill (top of node)
      if (node.state !== 'S' || node.isPatientZero || isNeverInfected) {
        const badgeY = node.y - radius - 10;
        ctx.font = 'bold 8.5px sans-serif';
        const displayBadge = isNeverInfected
          ? '🛡️ Escaped Virus'
          : node.isPatientZero
          ? '⭐ Patient 0'
          : badgeText;

        const bW = ctx.measureText(displayBadge).width + 10;
        ctx.fillStyle = isNeverInfected
          ? '#7c3aed'
          : node.state === 'I'
          ? '#dc2626'
          : '#10b981';

        ctx.beginPath();
        ctx.roundRect(node.x - bW / 2, badgeY - 6, bW, 13, 6);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.fillText(displayBadge, node.x, badgeY);
      }

      // Hover Tooltip: Show full student name tag below node
      if (isHovered && node.name) {
        ctx.font = 'bold 9.5px sans-serif';
        const nameTag = node.name;
        const nW = ctx.measureText(nameTag).width + 10;
        const nameY = node.y + radius + 11;
        ctx.fillStyle = 'rgba(61, 56, 52, 0.9)';
        ctx.beginPath();
        ctx.roundRect(node.x - nW / 2, nameY - 6, nW, 14, 4);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.fillText(nameTag, node.x, nameY);
      }

      ctx.restore();
    });

    ctx.restore();
  }, [nodes, edges, hoveredNodeId, particles, config.recoveryPeriod, pan.x, pan.y, zoom]);

  // Canvas size resize observer
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (canvas && container) {
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        drawCanvas();
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [drawCanvas]);

  useEffect(() => {
    let animId: number;
    const renderLoop = () => {
      drawCanvas();
      animId = requestAnimationFrame(renderLoop);
    };
    animId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animId);
  }, [drawCanvas]);

  // Mouse interaction handlers (Drag node or Pan/Zoom canvas)
  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { worldX: 0, worldY: 0, clientX: 0, clientY: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    const worldX = (clientX - pan.x) / zoom;
    const worldY = (clientY - pan.y) / zoom;
    return { worldX, worldY, clientX, clientY };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { worldX, worldY, clientX, clientY } = getCanvasCoords(e);

    // Check if clicked on a node (using degree-scaled hit target)
    const clickedNode = nodes.find((n) => {
      const degree = degreeMap.get(n.id) || 0;
      const nodeRadius = getNodeRadius(degree);
      const dist = Math.sqrt((n.x - worldX) ** 2 + (n.y - worldY) ** 2);
      return dist <= nodeRadius + 5;
    });

    if (clickedNode) {
      setDraggedNodeId(clickedNode.id);
    } else {
      setIsPanning(true);
      setStartPan({ x: clientX - pan.x, y: clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { worldX, worldY, clientX, clientY } = getCanvasCoords(e);

    if (draggedNodeId !== null) {
      onNodeDragEnd(draggedNodeId, worldX, worldY);
    } else if (isPanning) {
      setPan({ x: clientX - startPan.x, y: clientY - startPan.y });
    } else {
      const hoverNode = nodes.find((n) => {
        const degree = degreeMap.get(n.id) || 0;
        const nodeRadius = getNodeRadius(degree);
        const dist = Math.sqrt((n.x - worldX) ** 2 + (n.y - worldY) ** 2);
        return dist <= nodeRadius + 5;
      });
      setHoveredNodeId(hoverNode ? hoverNode.id : null);
    }
  };

  const handleMouseUp = () => {
    if (draggedNodeId !== null) {
      const node = nodes.find((n) => n.id === draggedNodeId);
      if (node) {
        onNodeClick(node.id);
      }
      setDraggedNodeId(null);
    }
    setIsPanning(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom((prevZoom) => {
      const newZoom = Math.min(3.5, Math.max(0.2, prevZoom * zoomFactor));
      setPan((prevPan) => ({
        x: mouseX - (mouseX - prevPan.x) * (newZoom / prevZoom),
        y: mouseY - (mouseY - prevPan.y) * (newZoom / prevZoom),
      }));
      return newZoom;
    });
  };

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[520px] bg-[#fdfbf7] rounded-2xl overflow-hidden border border-[#ece4db] shadow-xs group bg-canvas">
      {/* Canvas */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className={`w-full h-full ${isPanning ? 'cursor-grabbing' : draggedNodeId !== null ? 'cursor-grabbing' : hoveredNodeId !== null ? 'cursor-pointer' : 'cursor-grab'}`}
      />

      {/* Mindmap Legend Overlay */}
      <div className="absolute top-4 left-4 flex flex-wrap items-center gap-3 bg-white/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-[#ece4db] text-xs shadow-xs text-[#3d3834]">
        <div className="flex items-center gap-1.5 text-[#6a8ea1] font-semibold">
          <span className="w-3 h-3 rounded-full bg-[#6a8ea1]" />
          <span>Susceptible (S)</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#d97757] font-semibold">
          <span className="w-3 h-3 rounded-full bg-[#d97757] animate-pulse" />
          <span>Infected (I)</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#7c8d7c] font-semibold">
          <span className="w-3 h-3 rounded-full bg-[#7c8d7c]" />
          <span>Recovered (R)</span>
        </div>
        <div className="pl-2 border-l border-[#ece4db] text-[#a09489] italic">
          Node size = Connection Degree • Drag nodes to reposition • Scroll/Pan canvas
        </div>
      </div>

      {/* Floating Canvas Zoom & Auto-Fit Controls */}
      <div className="absolute bottom-4 right-4 flex items-center gap-1 bg-white/90 backdrop-blur-md p-1.5 rounded-xl border border-[#ece4db] shadow-xs text-[#5a524c]">
        <button
          onClick={() => {
            const container = containerRef.current;
            if (!container) return;
            const w = container.clientWidth;
            const h = container.clientHeight;
            setZoom((z) => {
              const newZ = Math.min(3.5, z * 1.25);
              setPan((p) => ({
                x: w / 2 - (w / 2 - p.x) * (newZ / z),
                y: h / 2 - (h / 2 - p.y) * (newZ / z),
              }));
              return newZ;
            });
          }}
          title="Zoom In"
          className="p-2 hover:bg-[#f5efea] rounded-lg transition-colors text-[#3d3834]"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        <span className="text-[11px] font-mono font-bold text-[#3d3834] px-1.5 min-w-[38px] text-center">
          {Math.round(zoom * 100)}%
        </span>

        <button
          onClick={() => {
            const container = containerRef.current;
            if (!container) return;
            const w = container.clientWidth;
            const h = container.clientHeight;
            setZoom((z) => {
              const newZ = Math.max(0.2, z / 1.25);
              setPan((p) => ({
                x: w / 2 - (w / 2 - p.x) * (newZ / z),
                y: h / 2 - (h / 2 - p.y) * (newZ / z),
              }));
              return newZ;
            });
          }}
          title="Zoom Out"
          className="p-2 hover:bg-[#f5efea] rounded-lg transition-colors text-[#3d3834]"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        <div className="w-[1px] h-4 bg-[#ece4db] mx-1" />

        <button
          onClick={() => {
            const container = containerRef.current;
            if (container) {
              fitView(nodes, edges, container.clientWidth, container.clientHeight);
            }
          }}
          title="Fit All Nodes in View"
          className="p-2 hover:bg-[#f5efea] text-[#7c8d7c] hover:text-[#536353] rounded-lg transition-colors font-bold flex items-center gap-1.5 text-xs"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Fit View</span>
        </button>
      </div>
    </div>
  );
};
