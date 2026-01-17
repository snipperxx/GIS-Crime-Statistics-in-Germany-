import { AggregationLevel, ViewMode, CrimeOption } from "./types";

interface ControlPanelProps {
  level: AggregationLevel;
  mode: ViewMode;
  year1: number;
  year2: number;
  selectedCrime: string;
  // 🔥 新增 Props
  metric: string;

  crimeOptions: CrimeOption[];
  isLoading: boolean;

  setLevel: (val: AggregationLevel) => void;
  setMode: (val: ViewMode) => void;
  setYear1: (val: number) => void;
  setYear2: (val: number) => void;
  setSelectedCrime: (val: string) => void;
  // 🔥 新增 Setter
  setMetric: (val: string) => void;
}

const ControlPanel = ({
  level,
  mode,
  year1,
  year2,
  selectedCrime,
  metric, // 🔥
  crimeOptions,
  setLevel,
  setMode,
  setYear1,
  setYear2,
  setSelectedCrime,
  setMetric, // 🔥
  isLoading,
}: ControlPanelProps) => {
  const years = Array.from({ length: 10 }, (_, i) => 2024 - i);

  // 🔥 定义可用指标
  const metrics = [
    { value: "cases_per_100k", label: "Crime Rate (Cases/100k)" },
    { value: "clearance_rate", label: "Clearance Rate (Aufklärungsquote)" },
    { value: "suspects_male_share", label: "Male Suspects Share (%)" },
    { value: "non_german_share", label: "Non-German Suspects Share (%)" },
    { value: "gun_share", label: "Gun Crime Share (%)" },
  ];

  return (
    <div className="min-w-[300px] max-w-[350px] rounded-xl border border-slate-200 bg-white/95 px-5 py-5 shadow-lg backdrop-blur">
      <div className="mb-4">
        <h2 className="text-sm font-bold text-slate-800">Germany Crime Analysis</h2>
        <p className="text-[10px] text-slate-500 font-medium">Source: PKS (BKA)</p>
      </div>

      {/* 1. Map Level & View Mode (保持不变，省略部分代码...) */}
      <div className="flex gap-2 mb-4">
         <div className="flex-1">
            <label className="mb-1 block text-xs font-semibold text-slate-600">Level</label>
            <div className="flex rounded-lg bg-slate-100 p-1">
                <button onClick={() => setLevel("state")} className={`flex-1 rounded-md py-1 text-xs ${level==="state"?"bg-white shadow":"text-slate-500"}`}>States</button>
                <button onClick={() => setLevel("kreis")} className={`flex-1 rounded-md py-1 text-xs ${level==="kreis"?"bg-white shadow":"text-slate-500"}`}>Kreis</button>
            </div>
         </div>
         <div className="flex-1">
            <label className="mb-1 block text-xs font-semibold text-slate-600">Mode</label>
            <div className="flex rounded-lg bg-slate-100 p-1">
                <button onClick={() => setMode("single")} className={`flex-1 rounded-md py-1 text-xs ${mode==="single"?"bg-white shadow":"text-slate-500"}`}>Single</button>
                <button onClick={() => setMode("compare")} className={`flex-1 rounded-md py-1 text-xs ${mode==="compare"?"bg-white shadow":"text-slate-500"}`}>Compare</button>
            </div>
         </div>
      </div>

      {/* 2. Color By (Metric) 🔥 新增部分 */}
      <div className="mb-4">
        <label className="mb-1 block text-xs font-semibold text-slate-600">Color By (Metric)</label>
        <select
          value={metric}
          onChange={(e) => setMetric(e.target.value)}
          className="w-full rounded-md border border-slate-200 bg-white py-1.5 px-2 text-sm focus:border-blue-500 focus:outline-none"
        >
          {metrics.map((m) => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
      </div>

      {/* 3. Year Selection */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Target Year</label>
          <select value={year1} onChange={(e) => setYear1(Number(e.target.value))} className="w-full rounded border bg-white py-1 text-sm">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        {mode === "compare" && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Base Year</label>
            <select value={year2} onChange={(e) => setYear2(Number(e.target.value))} className="w-full rounded border bg-white py-1 text-sm">
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* 4. Crime Type */}
      <div className="mb-4">
        <label className="mb-1 block text-xs font-semibold text-slate-600">Crime Type</label>
        <select
          value={selectedCrime}
          onChange={(e) => setSelectedCrime(e.target.value)}
          className="w-full rounded-md border border-slate-200 bg-white py-1.5 px-2 text-sm text-ellipsis overflow-hidden"
        >
          {crimeOptions.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.code === "------" ? "Total Offenses" : `${opt.code} - ${opt.label.substring(0, 30)}...`}
            </option>
          ))}
        </select>
      </div>

      {isLoading && <div className="text-xs text-blue-600 text-center">Updating...</div>}
    </div>
  );
};

export default ControlPanel;