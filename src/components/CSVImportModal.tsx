import React, { useState } from 'react';
import { X, Upload, FileText, Check } from 'lucide-react';

interface CSVImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportCSV: (csvText: string) => void;
}

const DEFAULT_LINE_CSV = `student 1,student 2
1,2
2,3
3,4
4,5
5,6
6,7
7,8
8,9
9,10
10,11
11,12
12,13
13,14
14,15
15,16
16,17
17,18
18,19
19,20
20,21
21,22
22,23
23,24
24,25
25,1`;

export const CSVImportModal: React.FC<CSVImportModalProps> = ({
  isOpen,
  onClose,
  onImportCSV,
}) => {
  const [csvText, setCsvText] = useState(DEFAULT_LINE_CSV);

  if (!isOpen) return null;

  const handleImport = () => {
    onImportCSV(csvText);
    onClose();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setCsvText(event.target.result as string);
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3d3834]/40 backdrop-blur-sm p-4">
      <div className="bg-white border border-[#ece4db] rounded-2xl max-w-lg w-full p-6 shadow-lg space-y-4 text-[#3d3834]">
        <div className="flex items-center justify-between border-b border-[#ece4db] pb-3">
          <div className="flex items-center gap-2 text-[#7c8d7c] font-bold text-base">
            <Upload className="w-5 h-5" />
            <span>Import Custom Friendship Network (CSV)</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#f5efea] text-[#a09489] hover:text-[#3d3834]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <p className="text-xs text-[#a09489]">
            Paste student friend pairs (e.g. 1, 2) or upload a CSV file to build your own custom classroom setup:
          </p>

          <div className="flex items-center gap-2">
            <label className="px-3 py-1.5 bg-[#f5efea] hover:bg-[#ece4db] text-[#5a524c] rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5 border border-[#ece4db]">
              <FileText className="w-4 h-4" />
              <span>Choose CSV File</span>
              <input type="file" accept=".csv,.txt" onChange={handleFileUpload} className="hidden" />
            </label>
            <button
              onClick={() => setCsvText(DEFAULT_LINE_CSV)}
              className="text-xs text-[#7c8d7c] hover:underline font-semibold"
            >
              Reset to Circle Network
            </button>
          </div>

          <textarea
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            rows={10}
            className="w-full font-mono text-xs p-3 bg-[#fdfbf7] border border-[#ece4db] rounded-xl text-[#3d3834] focus:outline-none focus:ring-2 focus:ring-[#7c8d7c]"
            placeholder="student A,student B&#10;1,2&#10;2,3..."
          />
        </div>

        <div className="pt-3 border-t border-[#ece4db] flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-[#a09489] hover:text-[#3d3834]"
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            className="px-5 py-2 bg-[#7c8d7c] hover:bg-[#6b7c6b] text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>Apply CSV Graph</span>
          </button>
        </div>
      </div>
    </div>
  );
};
