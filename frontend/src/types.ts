export type AggregationLevel = "state" | "kreis";
export type ViewMode = "single" | "compare"; // 新增：视角模式

// 下拉菜单选项结构
export interface Option {
  value: string | number;
  label: string;
}

// 统一的数据结构
export interface CrimeStats {
  id: string; // 区域ID (补0后的)
  name?: string; // 区域名称

  // 核心数值：在单年模式下是犯罪率，在对比模式下是差值
  value: number;
  // 缩放过的数据
  value_n: number;

  // 额外信息 (用于 Tooltip)
  cases_total?: number; // 案件总数
  clearance_rate?: number; // 破案率
  cases_per_100k?: number; // 每10万人案件数
  state?: string; // 州名
  kreis_name?: string; // 区名
  value_current?: number; // 今年数值 (对比模式用)
  value_prev?: number; // 去年数值 (对比模式用)
  value_current_n?: number;
  value_prev_n?: number;
  //
}

export type CrimeStatsDict = Record<string, CrimeStats>;

export interface StatsQuery {
  mode: ViewMode;
  year1: number;
  year2: number;
  crime: string;
}
export type PanelValue = string | boolean | null;
// Set a condition key to control components status
// 设置组件状态的
// Id only used for nested rules, but name for query
export type VisibleWhen =
  | { key: string; op: "eq"; value: PanelValue }
  | { key: string; op: "neq"; value: PanelValue }
  | { key: string; op: "in"; values: PanelValue[] }
  | { key: string; op: "exists" }
  | { all: VisibleWhen[] }
  | { any: VisibleWhen[] }
  | { not: VisibleWhen };
export interface FilterBaseComponent {
  // Component id, unique
  id?: number;
  // Component name
  name: string;
  // Component key, for query
  key: string;
  type: string;
  // value?: string | number;
  visibleWhen?: VisibleWhen;
  disabledWhen?: VisibleWhen; // 可选：同理还能控制禁用
  // 是否为group
  isGroup?: boolean;
}
// Panel filters
export interface PanelButtonConfig extends FilterBaseComponent {
  type: "button";
  // Button Key, for filter
}
// Switch like single Year / compare Year
export interface PanelSwitchsConfig extends FilterBaseComponent {
  type: "switch";
  // Equal as button groups
  buttons: PanelButtonConfig[];
}
export interface PanelSelectConfig extends FilterBaseComponent {
  type: "select";
  options: Option[];
}
export interface PanelOptionConfig extends FilterBaseComponent {
  type: "option";
  // 需要label和value
  label: string;
  value: string;
}
export interface PanelOptionGroupConfig extends FilterBaseComponent {
  type: "options";
  options: Array<PanelOptionConfig>;
}
// switch组，一行放几个那种
export interface PanelGroupConfig extends FilterBaseComponent {
  type: "group";
  children: PanelFilterComponent[];
}
export type PanelFilterComponent =
  | PanelButtonConfig
  | PanelSwitchsConfig
  | PanelSelectConfig
  | PanelOptionGroupConfig
  | PanelGroupConfig;
export interface PanelFilterConfig {
  components: Array<PanelFilterComponent>;
}

export type panelState = Record<string, PanelValue>;
// Control Panel

export interface ControlPanelProps {
  config: PanelFilterConfig; // 父传：组件结构、options、buttons
  values: panelState; // 父传：当前选择结果（状态）
  // 貌似用不上啊
  onValueChange: (nextValue: panelState) => void; // 子回：id + value
}
export function evalVisible(
  rule: VisibleWhen | undefined,
  values: Record<string, PanelValue>,
): boolean {
  if (!rule) return true;

  if ("all" in rule) return rule.all.every((r) => evalVisible(r, values));
  if ("any" in rule) return rule.any.some((r) => evalVisible(r, values));
  if ("not" in rule) return !evalVisible(rule.not, values);
  // console.log("FUCKED", rule, values[rule.key], rule.key);
  if ("key" in rule) {
    const v = values[rule.key];
    switch (rule.op) {
      case "eq":
        return v === rule.value;
      case "neq":
        return v !== rule.value;
      case "in":
        return rule.values.includes(v);
      case "exists":
        return v !== undefined && v !== null && v !== "";
    }
  }

  return true;
}

export type PropertiesType = {
  id: string;
  name: string;
  // color: string;
};
// change to tree
export interface CrimeTreeNode {
  value: string;
  label: string;
  children?: CrimeTreeNode[];
}

// Legend settings
export type LegendColors = { min: string; max: string; via: string };
// Tooltip template
// Because single and compare mode are not uniformed, so we need to define it for both modes.
// And we need a fallback default for didn't set metrics.
export type toolTipTemplateType = {
  single: { default: string;[key: string]: string };
  compare: { default: string;[key: string]: string };
};
