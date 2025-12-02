// src/ControlPanel.tsx
import type {
  AggregationLevel,
  MetricKey,
  MetricConfig,
} from "./types";

interface ControlPanelProps {
  level: AggregationLevel;
  metricKey: MetricKey;
  metrics: MetricConfig[];
  onLevelChange: (lvl: AggregationLevel) => void;
  onMetricChange: (metric: MetricKey) => void;
  loading?: boolean;
  hasError?: boolean;
}

const ControlPanel = ({
  level,
  metricKey,
  metrics,
  onLevelChange,
  onMetricChange,
  loading,
  hasError,
}: ControlPanelProps) => {
  return (
    <div className="fixed right-4 top-4 z-[1000]">
      <div className="rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-800">
            Crime statistics (2024)
          </h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
            prototype
          </span>
        </div>

        {/* 层级切换 */}
        <div className="mb-3">
          <div className="mb-1 text-xs font-medium text-slate-500">
            Aggregation level
          </div>
          <div className="inline-flex overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
            <button
              type="button"
              className={`px-3 py-1 text-xs font-medium transition ${
                level === "state"
                  ? "bg-white text-slate-900"
                  : "text-slate-500 hover:bg-slate-100"
              }`}
              onClick={() => onLevelChange("state")}
            >
              State
            </button>
            <button
              type="button"
              className={`px-3 py-1 text-xs font-medium transition ${
                level === "kreis"
                  ? "bg-white text-slate-900"
                  : "text-slate-500 hover:bg-slate-100"
              }`}
              onClick={() => onLevelChange("kreis")}
            >
              County
            </button>
          </div>
        </div>

        <div className="mb-3">
          <div className="mb-1 text-xs font-medium text-slate-500">
            Metric
          </div>
          <select
            className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 shadow-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
            value={metricKey}
            onChange={(e) => onMetricChange(e.target.value as MetricKey)}
          >
            {metrics.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {loading && (
          <div className="mb-1 text-xs text-slate-400">Loading GeoJSON…</div>
        )}
        {hasError && (
          <div className="mb-1 text-xs text-red-500">
            Failed to load data. Check /public/data paths.
          </div>
        )}

        {metricKey === "cases" && (
          <div className="mt-1">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-500">
                Color scale (total cases)
              </span>
            </div>

            <div className="mb-0.5 h-3 w-full rounded-full border border-slate-200">
              <div
                className="h-full w-full rounded-full"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, " +
                    "#FFEDA0 0%, " +
                    "#FED976 14%, " +
                    "#FEB24C 28%, " +
                    "#FD8D3C 42%, " +
                    "#FC4E2A 57%, " +
                    "#E31A1C 71%, " +
                    "#BD0026 85%, " +
                    "#800026 100%" +
                    ")",
                }}
              />
            </div>

            <div className="flex justify-between text-[9px] text-slate-400">
              <span>Less cases</span>
              <span>More cases</span>
            </div>

          </div>
        )}
      </div>
    </div>
  );
};

export default ControlPanel;