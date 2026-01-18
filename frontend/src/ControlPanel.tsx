import { AggregationLevel, ViewMode, CrimeOption } from "./types";
import { useState } from 'react';
import { crimeTree } from './crimeTree';
import { CrimeTreeNode } from './types';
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
  // add tree-node const
  const [isOpen, setIsOpen] = useState(false);
  const [showChildren, setShowChildren] = useState(true);
  const getLabel = () => {
    if (selectedCrime === '------') return 'Total Offenses (Gesamt)';
    const opt = crimeOptions.find(o => o.code === selectedCrime);
    return opt ? `${opt.code} - ${opt.label.substring(0, 30)}...` : 'Select...';
  }
  // 管理展开的节点
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  // 切换节点展开/收起
  const toggleNode = (code: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(code)) {
      newExpanded.delete(code);
    } else {
      newExpanded.add(code);
    }
    setExpandedNodes(newExpanded);
  };

  // 递归渲染树形结构
  const renderTreeNode = (node: CrimeTreeNode, level: number = 0) => {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expandedNodes.has(node.code);

    return (
      <div key={node.code}>
        {/* 当前节点 */}
        <div
          className={`py-2 hover:bg-blue-50 cursor-pointer text-sm flex items-center ${selectedCrime === node.code ? 'bg-blue-50 text-blue-600 font-medium' : ''
            }`}
          style={{ paddingLeft: `${level * 16 + 12}px` }}
        >
          {/* 展开/收起按钮 */}
          {hasChildren && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                toggleNode(node.code);
              }}
              className="mr-2 w-4"
            >
              {isExpanded ? '▼' : '▶'}
            </span>
          )}
          {!hasChildren && <span className="mr-2 w-4"></span>}

          {/* 节点文本 */}
          <span
            onClick={() => {
              setSelectedCrime(node.code);
              setIsOpen(false);
            }}
            className="flex-1"
          >
            {level === 0 ? node.label : level === 1 ? `${node.label}` : `--${node.label}`}
          </span>

        </div>

        {/* 子节点 */}
        {hasChildren && isExpanded && (
          <div>
            {node.children!.map(child => renderTreeNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };


  // 🔥 定义可用指标
  const metrics = [
    { value: "cases_per_100k", label: "Crime Rate (Cases/100k)" },
    { value: "clearance_rate", label: "Clearance Rate (Aufklärungsquote)" },
    { value: "suspects_male_share", label: "Male Suspects Share (%)" },
    { value: "non_german_share", label: "Non-German Suspects Share (%)" },
    { value: "gun_share", label: "Gun Crime Share (%)" },
  ];

  return (
    <div className="min-w-[300px] max-w-[350px] rounded-xl border border-slate-200 bg-white/95 px-5 py-5 shadow-lg backdrop-blur group">
      <div className="mb-4">
        <h2 className="text-sm font-bold text-slate-800">Germany Crime Analysis</h2>
        <p className="text-[10px] text-slate-500 font-medium">Source: PKS (BKA)</p>
      </div>

      {/* 1. Map Level & View Mode (保持不变，省略部分代码...) */}
      <div className="flex gap-2 mb-4">
        <div className="flex-1">
          <label className="mb-1 block text-xs font-semibold text-slate-600">Level</label>
          <div className="flex rounded-lg bg-slate-100 p-1">
            <button onClick={() => setLevel("state")} className={`flex-1 rounded-md py-1 text-xs ${level === "state" ? "bg-white shadow" : "text-slate-500"}`}>States</button>
            <button onClick={() => setLevel("kreis")} className={`flex-1 rounded-md py-1 text-xs ${level === "kreis" ? "bg-white shadow" : "text-slate-500"}`}>Kreis</button>
          </div>
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-xs font-semibold text-slate-600">Mode</label>
          <div className="flex rounded-lg bg-slate-100 p-1">
            <button onClick={() => setMode("single")} className={`flex-1 rounded-md py-1 text-xs ${mode === "single" ? "bg-white shadow" : "text-slate-500"}`}>Single</button>
            <button onClick={() => setMode("compare")} className={`flex-1 rounded-md py-1 text-xs ${mode === "compare" ? "bg-white shadow" : "text-slate-500"}`}>Compare</button>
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

      {/* 4. 犯罪类型下拉框 */}
      <div className="mb-4 relative">
        <label className="mb-1 block text-xs font-semibold text-slate-600">Crime Type</label>

        {/* 点击显示/隐藏 */}
        <div
          onClick={() => crimeOptions.length > 0 && setIsOpen(!isOpen)}
          className="w-full rounded-md border border-slate-200 bg-white py-1.5 px-2 text-sm cursor-pointer focus:border-blue-500 text-ellipsis overflow-hidden"
        >
          {crimeOptions.length === 0 ? 'Loading...' : getLabel()}
        </div>

        {/* 下拉菜单 */}
        {isOpen && crimeOptions.length > 0 && (
          <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-md shadow-lg max-h-96 overflow-auto">
            {renderTreeNode(crimeTree, 0)}
          </div>
        )}
      </div>

      {isLoading && <div className="text-xs text-blue-600 text-center">Updating...</div>}
    </div>
  );
};

export default ControlPanel;