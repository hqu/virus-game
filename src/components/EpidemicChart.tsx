import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { SIRHistoryPoint } from '../types';
import { TrendingUp, Activity, ShieldCheck, AlertTriangle } from 'lucide-react';

interface EpidemicChartProps {
  history: SIRHistoryPoint[];
  totalNodes: number;
}

export const EpidemicChart: React.FC<EpidemicChartProps> = ({ history, totalNodes }) => {
  if (history.length === 0) return null;

  // Compute key stats
  const peakInfected = Math.max(...history.map((h) => h.I));
  const peakStep = history.find((h) => h.I === peakInfected)?.step ?? 0;
  const currentPoint = history[history.length - 1];
  const totalEverInfected = totalNodes - currentPoint.S;
  const attackRatePct = Math.round((totalEverInfected / totalNodes) * 100);

  return (
    <div className="bg-white border border-[#ece4db] rounded-2xl p-5 shadow-xs space-y-4 text-[#3d3834]">
      {/* Header & Live Summary Badges */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ece4db]">
        <div>
          <h3 className="font-bold text-[#3d3834] text-base flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#7c8d7c]" />
            <span>Classroom Virus Spread Chart</span>
          </h3>
          <p className="text-xs text-[#a09489]">
            Watch how the numbers of Healthy, Sick, and Recovered kids change over time
          </p>
        </div>

        {/* Metric Badges */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#fef2f2] border border-[#fecaca] text-[#dc2626] rounded-xl font-semibold">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Max Sick: {peakInfected} kids on Day {peakStep}</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] rounded-xl font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Caught Cold: {attackRatePct}% ({totalEverInfected}/{totalNodes} kids)</span>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="h-64 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={history} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorS" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="colorI" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#dc2626" stopOpacity={0.5} />
                <stop offset="95%" stopColor="#dc2626" stopOpacity={0.05} />
              </linearGradient>
              <linearGradient id="colorR" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" opacity={0.3} stroke="#ece4db" />
            <XAxis dataKey="step" tick={{ fill: '#5a524c', fontSize: 11 }} label={{ value: 'Day (Time Step)', position: 'insideBottom', offset: -5, fill: '#a09489', fontSize: 11 }} />
            <YAxis domain={[0, totalNodes]} tick={{ fill: '#5a524c', fontSize: 11 }} />

            <Tooltip
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-white text-[#3d3834] text-xs p-3 rounded-xl shadow-md border border-[#ece4db] space-y-1">
                      <div className="font-bold border-b border-[#ece4db] pb-1">
                        Day: t = {label}
                      </div>
                      {payload.map((entry) => (
                        <div key={entry.name} className="flex items-center justify-between gap-4">
                          <span style={{ color: entry.color }} className="font-semibold">
                            {entry.name === 'S' ? 'Healthy (S)' : entry.name === 'I' ? 'Sick (I)' : 'All Better (R)'}:
                          </span>
                          <span className="font-bold">{entry.value} kids</span>
                        </div>
                      ))}
                    </div>
                  );
                }
                return null;
              }}
            />

            <Legend verticalAlign="top" height={36} />

            <Area
              type="monotone"
              dataKey="S"
              name="Susceptible"
              stroke="#2563eb"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorS)"
            />
            <Area
              type="monotone"
              dataKey="I"
              name="Infected"
              stroke="#dc2626"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorI)"
            />
            <Area
              type="monotone"
              dataKey="R"
              name="Recovered"
              stroke="#10b981"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorR)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
