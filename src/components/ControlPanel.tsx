import React from 'react';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Network,
  Upload,
  Dices,
  Check,
  Users,
  HelpCircle,
  Sliders,
} from 'lucide-react';
import { NetworkTopology, SimulationConfig, NetworkStats, TopologyParams } from '../types';

interface ControlPanelProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onReset: () => void;
  topology: NetworkTopology;
  onChangeTopology: (top: NetworkTopology) => void;
  topologyParams: TopologyParams;
  onChangeTopologyParams: (newParams: Partial<TopologyParams>) => void;
  numStudents: number;
  onChangeNumStudents: (count: number) => void;
  config: SimulationConfig;
  onChangeConfig: (newConfig: Partial<SimulationConfig>) => void;
  stats: NetworkStats;
  stepNumber: number;
  iCount: number;
  onOpenCSVModal: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  isPlaying,
  onTogglePlay,
  onStepForward,
  onReset,
  topology,
  onChangeTopology,
  topologyParams,
  onChangeTopologyParams,
  numStudents,
  onChangeNumStudents,
  config,
  onChangeConfig,
  stats,
  stepNumber,
  iCount,
  onOpenCSVModal,
}) => {
  const studentPresets = [10, 15, 20, 25, 30, 40, 50];
  const [customInput, setCustomInput] = React.useState<string>(String(numStudents));

  React.useEffect(() => {
    setCustomInput(String(numStudents));
  }, [numStudents]);

  const handleCustomInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    setCustomInput(rawVal);
    const num = parseInt(rawVal, 10);
    if (!isNaN(num) && num >= 5 && num <= 500) {
      onChangeNumStudents(num);
    }
  };

  const handleCustomInputBlur = () => {
    let num = parseInt(customInput, 10);
    if (isNaN(num) || num < 5) num = 5;
    if (num > 500) num = 500;
    setCustomInput(String(num));
    if (num !== numStudents) {
      onChangeNumStudents(num);
    }
  };

  const handleCustomInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleCustomInputBlur();
    }
  };

  return (
    <div className="bg-white border border-[#ece4db] rounded-2xl p-5 shadow-xs space-y-5 text-[#3d3834]">
      {/* Primary Action Row: Play, Step, Reset, Step Counter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {/* Play/Pause Button */}
          <button
            onClick={onTogglePlay}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm transition-all ${
              isPlaying
                ? 'bg-[#d97757] hover:bg-[#c66849] text-white shadow-[#d97757]/20'
                : 'bg-[#7c8d7c] hover:bg-[#6b7c6b] text-white shadow-[#7c8d7c]/20'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            <span>{isPlaying ? 'Pause' : 'Auto Play'}</span>
          </button>

          {/* Step Forward (1 Turn) */}
          <button
            onClick={onStepForward}
            disabled={isPlaying}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#3d3834] hover:bg-[#2e2a27] text-white rounded-xl font-semibold text-sm shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            title="Advance 1 Time Step & Roll Dice for Transmission"
          >
            <SkipForward className="w-4 h-4" />
            <span>Step (1 Turn)</span>
          </button>

          {/* Reset Simulation */}
          <button
            onClick={onReset}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-[#f5efea] hover:bg-[#ece4db] text-[#5a524c] rounded-xl font-medium text-sm transition-colors"
            title="Reset infection state back to initial"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>
        </div>

        {/* Step Indicator & Speed */}
        <div className="flex items-center gap-4 text-xs font-semibold text-[#5a524c]">
          <div className="px-3 py-1.5 bg-[#f5efea] rounded-xl border border-[#ece4db] flex items-center gap-2">
            <span className="text-[#a09489]">Time Step:</span>
            <span className="text-[#7c8d7c] text-sm font-bold">t = {stepNumber}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[#a09489]">Speed:</span>
            <input
              type="range"
              min={300}
              max={2500}
              step={100}
              value={config.autoPlaySpeed}
              onChange={(e) => onChangeConfig({ autoPlaySpeed: Number(e.target.value) })}
              className="w-20 accent-[#7c8d7c] cursor-pointer"
            />
            <span>{(1000 / config.autoPlaySpeed).toFixed(1)}s/tick</span>
          </div>
        </div>
      </div>

      {/* Number of Students Selector */}
      <div className="bg-[#fdfbf7] p-3.5 rounded-xl border border-[#ece4db] space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-[#3d3834]">
          <span className="flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#7c8d7c]" />
            <span>Number of Students ({numStudents})</span>
          </span>
          <span className="text-[11px] text-[#a09489] font-normal">
            Type any number between 5 and 500
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {studentPresets.map((count) => (
            <button
              key={count}
              onClick={() => onChangeNumStudents(count)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                numStudents === count
                  ? 'bg-[#7c8d7c] text-white border-[#7c8d7c] shadow-xs'
                  : 'bg-white text-[#5a524c] border-[#ece4db] hover:bg-[#f5efea]'
              }`}
            >
              {count}
            </button>
          ))}

          {/* Custom Input Field */}
          <div className="flex items-center gap-1.5 ml-auto">
            <span className="text-[11px] font-semibold text-[#a09489]">Custom:</span>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={5}
                max={500}
                value={customInput}
                onChange={handleCustomInputChange}
                onBlur={handleCustomInputBlur}
                onKeyDown={handleCustomInputKeyDown}
                placeholder="5-500"
                className="w-20 bg-white border border-[#ece4db] rounded-lg text-xs font-bold text-[#3d3834] px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#7c8d7c] focus:border-[#7c8d7c] text-center"
              />
              <span className="text-[11px] text-[#a09489] font-medium hidden sm:inline">students</span>
            </div>
          </div>
        </div>
      </div>

      {/* Network Topology Selection Tabs */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-[#a09489] uppercase tracking-wider">
          <span className="flex items-center gap-1.5">
            <Network className="w-3.5 h-3.5 text-[#7c8d7c]" />
            <span>Classroom Friendship Network ({numStudents} Students)</span>
          </span>
          <button
            onClick={onOpenCSVModal}
            className="text-[#7c8d7c] hover:underline flex items-center gap-1 font-semibold normal-case"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Custom Network</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2">
          {[
            { id: 'line', label: 'Ring', desc: 'Circle of friends holding hands' },
            { id: 'small_world', label: 'Small World', desc: 'Circle + secret shortcut friends' },
            { id: 'lattice', label: 'Grid Lattice', desc: 'Desks in rows & columns' },
            { id: 'random', label: 'Random', desc: 'Random playground buddies' },
            { id: 'scale_free', label: 'Scale Free', desc: 'Popular super-spreader hubs' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => onChangeTopology(item.id as NetworkTopology)}
              className={`p-2.5 text-left rounded-xl border text-xs transition-all ${
                topology === item.id
                  ? 'bg-[#f5efea] border-[#7c8d7c] text-[#3d3834] font-bold ring-2 ring-[#7c8d7c]/20'
                  : 'bg-[#fdfbf7] border-[#ece4db] text-[#5a524c] hover:bg-[#f5efea]'
              }`}
            >
              <div className="font-semibold text-[#3d3834] flex items-center justify-between">
                <span>{item.label}</span>
                {topology === item.id && <Check className="w-3.5 h-3.5 text-[#7c8d7c]" />}
              </div>
              <div className="text-[10px] text-[#a09489] mt-0.5">{item.desc}</div>
            </button>
          ))}
        </div>

        {/* Dynamic Parameter Slider & Tooltip Panel */}
        {(topology === 'random' || topology === 'small_world' || topology === 'scale_free') && (
          <div className="mt-3 bg-[#fdfbf7] border border-[#7c8d7c]/30 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[#3d3834]">
                <Sliders className="w-3.5 h-3.5 text-[#7c8d7c]" />
                <span>
                  {topology === 'random' && 'Friendship Chance (p)'}
                  {topology === 'small_world' && 'Shortcut Chance (p)'}
                  {topology === 'scale_free' && 'Friends per New Student (m)'}
                </span>

                {/* Popover Tooltip */}
                <div className="relative group inline-block">
                  <button
                    type="button"
                    className="text-[#7c8d7c] hover:text-[#3d3834] transition-colors focus:outline-none flex items-center"
                    aria-label="Parameter explanation"
                  >
                    <HelpCircle className="w-3.5 h-3.5 cursor-pointer" />
                  </button>

                  <div className="absolute left-0 sm:left-1/2 sm:-translate-x-1/2 bottom-full mb-2 hidden group-hover:block group-focus-within:block w-72 p-3 bg-[#2d2825] text-white text-[11px] leading-relaxed rounded-xl shadow-xl z-50 pointer-events-none">
                    {topology === 'random' && (
                      <div className="space-y-1">
                        <p className="font-bold text-[#d97757]">Random Playground Friendship Chance (p):</p>
                        <p>How likely any two kids in the class are to be playground friends! We set a chance percentage <code className="bg-white/20 px-1 rounded font-mono">p</code>.</p>
                        <ul className="list-disc list-inside space-y-0.5 text-white/90 pt-1">
                          <li><strong>Low p (&lt;8%):</strong> Very few friend links. The virus spreads super slowly or stops!</li>
                          <li><strong>Medium p (~16%):</strong> Normal friendly class where the bug moves at a steady pace.</li>
                          <li><strong>High p (&gt;30%):</strong> Tons of connections! The virus zooms through almost everyone fast.</li>
                        </ul>
                      </div>
                    )}

                    {topology === 'small_world' && (
                      <div className="space-y-1">
                        <p className="font-bold text-[#d97757]">Shortcut Secret Friend Chance (p):</p>
                        <p>Kids start in a big circle. Then with chance <code className="bg-white/20 px-1 rounded font-mono">p</code>, we swap a circle link for a long-distance shortcut friend across the room!</p>
                        <ul className="list-disc list-inside space-y-0.5 text-white/90 pt-1">
                          <li><strong>p = 0.00:</strong> Pure circle ring. The virus has to travel kid by kid in line.</li>
                          <li><strong>p = 0.10 - 0.30:</strong> "Small World"! Just a few shortcut friends let the virus jump across the room in a flash!</li>
                          <li><strong>p = 1.00:</strong> Totally scrambled random friend web.</li>
                        </ul>
                      </div>
                    )}

                    {topology === 'scale_free' && (
                      <div className="space-y-1">
                        <p className="font-bold text-[#d97757]">New Student Friends Count (m):</p>
                        <p>When a new student joins the class, they pick <code className="bg-white/20 px-1 rounded font-mono">m</code> friends. Kids who ALREADY have lots of friends are much more likely to be picked!</p>
                        <ul className="list-disc list-inside space-y-0.5 text-white/90 pt-1">
                          <li><strong>m = 1:</strong> Simple friend tree with few connections.</li>
                          <li><strong>m = 2:</strong> Popular "hub" students appear! If a hub catches the virus, it spreads to lots of kids quickly.</li>
                          <li><strong>m = 4+:</strong> Super-hubs everywhere! Almost the whole class gets infected instantly.</li>
                        </ul>
                      </div>
                    )}
                    <div className="absolute top-full left-4 sm:left-1/2 sm:-translate-x-1/2 border-4 border-transparent border-t-[#2d2825]" />
                  </div>
                </div>
              </div>

              <span className="font-mono font-bold text-[#7c8d7c] bg-white px-2 py-0.5 rounded-md border border-[#ece4db] shadow-2xs text-xs">
                {topology === 'random' && `p = ${topologyParams.randomP.toFixed(2)} (${Math.round(topologyParams.randomP * 100)}% chance)`}
                {topology === 'small_world' && `p = ${topologyParams.smallWorldP.toFixed(2)} (${Math.round(topologyParams.smallWorldP * 100)}% shortcuts)`}
                {topology === 'scale_free' && `m = ${topologyParams.scaleFreeM} friends/student`}
              </span>
            </div>

            {/* Slider */}
            <div className="flex items-center gap-2.5 pt-1">
              <span className="text-[10px] text-[#a09489] font-bold">
                {topology === 'random' && '2%'}
                {topology === 'small_world' && '0%'}
                {topology === 'scale_free' && '1'}
              </span>

              <input
                type="range"
                min={topology === 'random' ? 0.02 : topology === 'small_world' ? 0.00 : 1}
                max={topology === 'random' ? 0.50 : topology === 'small_world' ? 1.00 : 6}
                step={topology === 'random' ? 0.01 : topology === 'small_world' ? 0.05 : 1}
                value={
                  topology === 'random'
                    ? topologyParams.randomP
                    : topology === 'small_world'
                    ? topologyParams.smallWorldP
                    : topologyParams.scaleFreeM
                }
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (topology === 'random') onChangeTopologyParams({ randomP: val });
                  else if (topology === 'small_world') onChangeTopologyParams({ smallWorldP: val });
                  else if (topology === 'scale_free') onChangeTopologyParams({ scaleFreeM: Math.round(val) });
                }}
                className="w-full h-1.5 bg-[#ece4db] rounded-lg appearance-none cursor-pointer accent-[#7c8d7c]"
              />

              <span className="text-[10px] text-[#a09489] font-bold">
                {topology === 'random' && '50%'}
                {topology === 'small_world' && '100%'}
                {topology === 'scale_free' && '6'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Rules Config Parameters */}
      <div className="pt-3 border-t border-[#ece4db]">
        <div className="bg-[#fdfbf7] p-3.5 rounded-xl border border-[#ece4db] space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-[#3d3834]">
            <span className="flex items-center gap-1.5">
              <Dices className="w-4 h-4 text-[#d97757]" />
              <span>Virus Game Rules</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Infection Dice Threshold */}
            <div>
              <label className="text-[#5a524c] font-medium block mb-1">
                Dice Roll to Catch Virus
              </label>
              <select
                value={config.infectThreshold}
                onChange={(e) => onChangeConfig({ infectThreshold: Number(e.target.value) })}
                className="w-full bg-white border border-[#ece4db] rounded-lg p-1.5 font-bold text-[#3d3834]"
              >
                <option value={6}>Roll 6 Only (1 in 6 chance - 16.7%)</option>
                <option value={5}>Roll 5 or 6 (2 in 6 chance - 33.3% Default)</option>
                <option value={4}>Roll 4, 5, or 6 (3 in 6 chance - 50.0%)</option>
                <option value={3}>Roll 3 or higher (4 in 6 chance - 66.7%)</option>
              </select>
            </div>

            {/* Recovery Period */}
            <div>
              <label className="text-[#5a524c] font-medium block mb-1">
                Days Until All Better (Immune)
              </label>
              <select
                value={config.recoveryPeriod}
                onChange={(e) => onChangeConfig({ recoveryPeriod: Number(e.target.value) })}
                className="w-full bg-white border border-[#ece4db] rounded-lg p-1.5 font-bold text-[#3d3834]"
              >
                <option value={1}>1 Day (Super Fast Recovery)</option>
                <option value={2}>2 Days</option>
                <option value={3}>3 Days (Standard Cold Default)</option>
                <option value={4}>4 Days</option>
                <option value={5}>5 Days (Long Sick Day)</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
