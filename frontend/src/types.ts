export type AggregationLevel = "state" | "kreis";
export type ViewMode = "single" | "compare"; // 新增：视角模式

// 下拉菜单选项结构
export interface Option {
  value: string;
  label: string;
}

// 统一的数据结构
export interface CrimeStats {
  id: string; // 区域ID (补0后的)
  name?: string; // 区域名称

  // 核心数值：在单年模式下是犯罪率，在对比模式下是差值
  value: number;

  // 额外信息 (用于 Tooltip)
  cases_total?: number; // 案件总数
  clearance_rate?: number; // 破案率
  hz_per_100k?: number; // 每10万人案件数
  state?: string; // 州名
  kreis_name?: string; // 区名
  value_current?: number; // 今年数值 (对比模式用)
  value_prev?: number; // 去年数值 (对比模式用)
}

export type CrimeStatsDict = Record<string, CrimeStats>;

export interface StatsQuery {
  mode: ViewMode;
  year1: number;
  year2: number;
  crime: string;
}

// Panel filters
export type PanelFilterType = "button" | "select";
export interface PanelButtonConfig {
  // type: PanelFilterType;
  // Component name
  name: string;
  type: "button";
  // Button title 按钮标题
  label: string;
  // Button Key, for filter
  key: string;
}
// Switch like single Year / compare Year
export interface PanelSwitchsConfig {
  id: number;
  name: string;
  key: string;
  type: "switch";
  // Equal as button groups
  buttons: PanelButtonConfig[];
}
export interface PanelSelectConfig {
  id: number;
  name: string;
  // The key for query, and name for display.
  // 请求要用的
  key: string;
  type: "select";
  options: Option[];
}
export interface PanelOptionConfig {
  name: string;
  type: "option";
  // 需要label和value
  label: string;
  value: string;
}
export interface PanelOptionGroupConfig {
  id: number;
  name: string;
  key: string;
  type: "options";
  options: Array<PanelOptionConfig>;
}
export type PanelFilterComponent =
  | PanelButtonConfig
  | PanelSwitchsConfig
  | PanelSelectConfig
  | PanelOptionGroupConfig;
export interface PanelFilterConfig {
  components: Array<PanelFilterComponent>;
}
export type PanelValue = string | boolean | null;
export type panelState = Record<number, PanelValue>;
// Control Panel

export interface ControlPanelProps {
  config: PanelFilterConfig; // 父传：组件结构、options、buttons
  values: panelState; // 父传：当前选择结果（状态）
  onValueChange: (id: number, value: PanelValue) => void; // 子回：id + value
}
