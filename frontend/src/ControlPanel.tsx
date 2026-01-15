import { AggregationLevel } from "./types";

interface ControlPanelProps {
  level: AggregationLevel;
  setLevel: (lvl: AggregationLevel) => void;
  isLoading?: boolean;
}

const ControlPanel = ({ level, setLevel, isLoading }: ControlPanelProps) => {
  return (
    <div className="min-w-[260px] rounded-xl border border-slate-200 bg-white/95 px-5 py-5 shadow-lg backdrop-blur">
      <div className="mb-4 flex items-center justify-between">
        <div>
            <h2 className="text-sm font-bold text-slate-800">
              Crime Statistics Germany
            </h2>
            <p className="text-[10px] text-slate-500 font-medium">
              Source: PKS 2024 (BKA)
            </p>
        </div>
      </div>

      <div className="mb-2 text-xs font-semibold text-slate-600">
        Aggregation Level:
      </div>

      {/* Toggle Buttons */}
      <div className="flex rounded-lg bg-slate-100 p-1 mb-1">
        <button
          onClick={() => setLevel("state")}
          disabled={isLoading}
          className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-all ${
            level === "state"
              ? "bg-white text-slate-800 shadow-sm border border-slate-200"
              : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
          }`}
        >
          Federal States
        </button>
        <button
          onClick={() => setLevel("kreis")}
          disabled={isLoading}
          className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-all ${
            level === "kreis"
              ? "bg-white text-slate-800 shadow-sm border border-slate-200"
              : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
          }`}
        >
          Districts (Kreise)
        </button>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3">
        <div className="flex items-start gap-2">
           <div className="w-2 h-2 rounded-full bg-blue-500 mt-1"></div>
           <p className="text-[10px] text-slate-400 leading-tight">
             Visualizing total recorded cases (Straftaten insgesamt) across administrative boundaries.
           </p>
        </div>
      </div>
    </div>
  );
};

export default ControlPanel;