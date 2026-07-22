import React, { useState } from 'react';
import { StudentNode, Edge, SimulationConfig } from '../types';
import {
  Users,
  Search,
  Edit3,
  Dices,
  Shield,
  Check,
  Sparkles,
  UserCheck,
  AlertTriangle,
} from 'lucide-react';

interface StudentRosterProps {
  nodes: StudentNode[];
  edges: Edge[];
  config: SimulationConfig;
  stepNumber: number;
  onUpdateStudentName: (id: number, newName: string) => void;
  onSetPatientZero: (id: number) => void;
  onChangeStudentState: (id: number, newState: 'S' | 'I' | 'R') => void;
  onManualRollForStudent: (studentId: number) => void;
}

export const StudentRoster: React.FC<StudentRosterProps> = ({
  nodes,
  edges,
  config,
  stepNumber,
  onUpdateStudentName,
  onSetPatientZero,
  onChangeStudentState,
  onManualRollForStudent,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterState, setFilterState] = useState<'ALL' | 'S' | 'I' | 'R'>('ALL');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');

  // Count current SIR populations
  const sCount = nodes.filter((n) => n.state === 'S').length;
  const iCount = nodes.filter((n) => n.state === 'I').length;
  const rCount = nodes.filter((n) => n.state === 'R').length;

  // Epidemic ends when at least 1 step has run and no sick students remain
  const isEpidemicOver = stepNumber > 0 && iCount === 0;

  // Degree calculation map
  const degreeMap = new Map<number, number>();
  nodes.forEach((n) => degreeMap.set(n.id, 0));
  edges.forEach((e) => {
    degreeMap.set(e.source, (degreeMap.get(e.source) || 0) + 1);
    degreeMap.set(e.target, (degreeMap.get(e.target) || 0) + 1);
  });

  const filteredNodes = nodes.filter((n) => {
    const matchesSearch =
      n.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.id.toString().includes(searchTerm);
    const matchesFilter = filterState === 'ALL' || n.state === filterState;
    return matchesSearch && matchesFilter;
  });

  const handleSaveName = (id: number) => {
    if (editingName.trim()) {
      onUpdateStudentName(id, editingName.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="bg-white border border-[#ece4db] rounded-2xl p-5 shadow-xs space-y-4 text-[#3d3834]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ece4db]">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-[#7c8d7c]" />
          <h3 className="font-bold text-[#3d3834] text-base">
            Student Roster ({nodes.length} Students)
          </h3>
          <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-[#f5efea] text-[#7c8d7c]">
            Day {stepNumber}
          </span>
        </div>

        {/* Filters & Search */}
        <div className="flex items-center gap-2 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[#a09489]" />
            <input
              type="text"
              placeholder="Search student..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-[#fdfbf7] border border-[#ece4db] rounded-lg text-xs text-[#3d3834]"
            />
          </div>

          <select
            value={filterState}
            onChange={(e) => setFilterState(e.target.value as any)}
            className="bg-[#fdfbf7] border border-[#ece4db] rounded-lg py-1.5 px-2 text-xs font-semibold text-[#3d3834]"
          >
            <option value="ALL">All Students ({nodes.length})</option>
            <option value="S">
              {isEpidemicOver ? `🛡️ Never Infected (${sCount})` : `Healthy (${sCount})`}
            </option>
            <option value="I">Sick ({iCount})</option>
            <option value="R">All Better ({rCount})</option>
          </select>
        </div>
      </div>

      {/* Outbreak Ended Celebration Callout Banner */}
      {isEpidemicOver && (
        <div className="p-3.5 bg-[#faf5ff] border-2 border-[#8b5cf6] rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#8b5cf6] text-white rounded-xl shadow-xs shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-[#6b21a8] text-sm flex items-center gap-2">
                <span>🎉 Outbreak Finished!</span>
                <span className="px-2 py-0.5 bg-[#8b5cf6] text-white text-[10px] font-black rounded-full shadow-2xs">
                  {sCount} / {nodes.length} Never Got Virus
                </span>
              </h4>
              <p className="text-xs text-[#7e22ce] mt-0.5">
                {sCount === 0
                  ? 'The virus reached every student in the classroom!'
                  : `Calling out the ${sCount} ${
                      sCount === 1 ? 'student' : 'students'
                    } highlighted in purple below who dodged the cold through the entire outbreak!`}
              </p>
            </div>
          </div>
          {sCount > 0 && filterState !== 'S' && (
            <button
              onClick={() => setFilterState('S')}
              className="px-3 py-1.5 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-extrabold rounded-xl shadow-xs transition-colors shrink-0 flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 fill-current" />
              <span>Show Never Infected Kids Only</span>
            </button>
          )}
        </div>
      )}

      {/* Roster Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {filteredNodes.map((student) => {
          const degree = degreeMap.get(student.id) || 0;
          const isEditing = editingId === student.id;
          const isNeverInfected = isEpidemicOver && student.state === 'S';

          // Determine card styling based on student status & epidemic state
          let cardBgClass = '';
          let avatarClass = '';
          let selectClass = '';

          if (student.state === 'I') {
            cardBgClass = 'bg-[#fef2f2] border-2 border-[#dc2626] shadow-sm';
            avatarClass = 'bg-[#dc2626] text-white ring-2 ring-[#dc2626]/30 animate-pulse';
            selectClass = 'bg-[#dc2626] text-white font-extrabold border-[#b91c1c]';
          } else if (student.state === 'R') {
            cardBgClass = 'bg-[#f0fdf4] border-2 border-[#16a34a]';
            avatarClass = 'bg-[#16a34a] text-white font-bold';
            selectClass = 'bg-[#16a34a] text-white font-extrabold border-[#15803d]';
          } else if (isNeverInfected) {
            // High-visibility Purple highlight for Never Infected kids at end of simulation!
            cardBgClass =
              'bg-[#faf5ff] border-2 border-[#8b5cf6] shadow-md ring-2 ring-[#8b5cf6]/30';
            avatarClass = 'bg-[#8b5cf6] text-white font-black ring-2 ring-[#8b5cf6]/40';
            selectClass =
              'bg-[#8b5cf6] text-white font-black border-[#7c3aed] ring-1 ring-[#8b5cf6]/50';
          } else {
            // Healthy (S) during active simulation - Blue
            cardBgClass = 'bg-[#eff6ff] border-2 border-[#3b82f6]/60';
            avatarClass = 'bg-[#2563eb] text-white font-bold';
            selectClass = 'bg-[#2563eb] text-white font-bold border-[#1d4ed8]';
          }

          return (
            <div
              key={student.id}
              className={`p-3 rounded-xl border transition-all flex flex-col justify-between space-y-2.5 ${cardBgClass}`}
            >
              {/* Top row: ID, Name, Edit, Badges */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-full font-bold text-xs flex items-center justify-center transition-all ${avatarClass}`}
                  >
                    {student.id}
                  </span>

                  {isEditing ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveName(student.id);
                        }}
                        placeholder="Name or initials (e.g. JC)"
                        className="px-2 py-0.5 text-xs bg-white border border-[#ece4db] rounded w-28 font-bold"
                        autoFocus
                      />
                      <button
                        onClick={() => handleSaveName(student.id)}
                        className="p-1 bg-[#2563eb] text-white rounded hover:bg-[#1d4ed8]"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 font-bold text-[#3d3834] text-xs">
                      <span>{student.name}</span>
                      <button
                        onClick={() => {
                          setEditingId(student.id);
                          setEditingName(student.name);
                        }}
                        className="text-[#a09489] hover:text-[#3d3834]"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Patient Zero or Never Infected Badge */}
                {student.isPatientZero ? (
                  <span className="px-2 py-0.5 bg-[#dc2626] text-white text-[10px] font-black rounded-full flex items-center gap-1 shadow-2xs">
                    ⭐ Patient 0
                  </span>
                ) : isNeverInfected ? (
                  <span className="px-2 py-0.5 bg-[#7c3aed] text-white text-[10px] font-black rounded-full flex items-center gap-1 shadow-2xs">
                    <Sparkles className="w-3 h-3 fill-current" /> Survivor
                  </span>
                ) : (
                  <button
                    onClick={() => onSetPatientZero(student.id)}
                    className="text-[10px] text-[#a09489] hover:text-[#dc2626] underline font-medium"
                  >
                    Make Patient 0
                  </button>
                )}
              </div>

              {/* Middle row: Status Selector & Friend Degree */}
              <div className="flex items-center justify-between text-[11px] text-[#5a524c]">
                <div className="flex items-center gap-1.5">
                  <select
                    value={student.state}
                    onChange={(e) => onChangeStudentState(student.id, e.target.value as any)}
                    className={`rounded px-2 py-1 text-[11px] shadow-2xs transition-all ${selectClass}`}
                  >
                    <option value="S">
                      {isNeverInfected ? '🛡️ Never Got Virus' : 'Healthy (S)'}
                    </option>
                    <option value="I">Sick (I)</option>
                    <option value="R">All Better (R)</option>
                  </select>

                  {student.state === 'I' && (
                    <span className="text-[#dc2626] font-extrabold text-[10px] bg-white px-1.5 py-0.5 rounded border border-[#dc2626]/30">
                      Sick Day {student.infectionTimer}/{config.recoveryPeriod}
                    </span>
                  )}
                </div>

                <div className="text-[10px] font-bold text-[#7a6f68]">
                  {degree} {degree === 1 ? 'friend' : 'friends'}
                </div>
              </div>

              {/* Bottom row: Special Never Infected Callout or Manual Roll Button */}
              {isNeverInfected ? (
                <div className="py-1 px-2.5 bg-[#8b5cf6] text-white font-extrabold text-[11px] rounded-lg flex items-center justify-center gap-1.5 shadow-xs">
                  <Shield className="w-3.5 h-3.5 fill-current" />
                  <span>Never Got Virus! (100% Healthy)</span>
                </div>
              ) : student.state === 'I' ? (
                <button
                  onClick={() => onManualRollForStudent(student.id)}
                  className="w-full py-1.5 px-2 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold text-[11px] rounded-lg flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                >
                  <Dices className="w-3.5 h-3.5 animate-spin-slow" />
                  <span>Pass Virus (Roll Dice for Friends)</span>
                </button>
              ) : student.state === 'R' ? (
                <div className="py-0.5 px-2 bg-[#16a34a]/10 text-[#16a34a] font-bold text-[10px] rounded flex items-center justify-center gap-1">
                  <UserCheck className="w-3 h-3" />
                  <span>Immune & Recovered</span>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};
