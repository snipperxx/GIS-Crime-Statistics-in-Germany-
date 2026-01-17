export type AggregationLevel = "state" | "kreis";
export type ViewMode = "single" | "compare"; // 新增：视角模式

// 下拉菜单选项结构
export interface CrimeOption {
  code: string;
  label: string;
}

// 统一的数据结构
export interface CrimeStats {
  id: string;   // 区域ID (补0后的)
  name?: string; // 区域名称

  // 核心数值：在单年模式下是犯罪率，在对比模式下是差值
  value: number;

  // 额外信息 (用于 Tooltip)
  cases_total?: number;      // 案件总数
  value_current?: number;    // 今年数值 (对比模式用)
  value_prev?: number;       // 去年数值 (对比模式用)
}

export type CrimeStatsDict = Record<string, CrimeStats>;

// change to tree
export interface CrimeTreeNode {
  code: string;
  label: string;
  children?: CrimeTreeNode[];
}