export type Vars = Record<string, string | number>;

// We defined a formatter, so users can use this to define display ways.
type Formatter = (v: string | number, digits?: number, vars?: Vars) => string;
export const substituteParams = (
  template: string,
  vars: Vars,
  customFormatters: Record<string, Formatter> = {},
) => {
  // Because we may want to show different formats of the numbers, so we need the formatters to help us
  // Built-In formatter
  // Percents:  ${rate|percent}  ${rate|percent:1}
  // Fixed: ${value|fixed}  ${value|fixed:2}
  const fmts: Record<string, Formatter> = {
    ...tooltipFormatters,
    ...customFormatters,
  };

  return template.replace(
    /\{(\w+)(?:\|(\w+)(?::([^}]+))?)?\}/g,
    (_, key: string, fmtName?: string, fmtArg?: string) => {
      if (!(key in vars)) return "";
      const val = vars[key];

      const fmt = fmtName ? fmts[fmtName] : undefined;
      //   No formatter
      if (!fmt) return String(val);

      const arg =
        fmtArg != null && fmtArg !== "" && !Number.isNaN(Number(fmtArg))
          ? Number(fmtArg)
          : undefined;

      return fmt(val, arg, vars);
    },
  );
};

// ===== types =====
export type HtmlFormatter = (
  v: string | number,
  digits?: number,
  vars?: Vars,
) => string;

// ===== helpers =====
type NegStyle = (
  absText: string,
  suffix?: string,
  isNegative?: boolean,
) => string;

const normalizeNegZero = (n: number) => (Object.is(n, -0) ? 0 : n);

// 避免出现 -0.00 / -0.00%
const avoidNegZero = (n: number, digits: number) => {
  const threshold = 0.5 * Math.pow(10, -digits);
  if (Math.abs(n) < threshold) return 0;
  return normalizeNegZero(n);
};

// ===== preset negative styles (Tailwind) =====
export const tooltipNegStyles: Record<string, NegStyle> = {
  // 默认：仅对负数做红色粗体负号；正数不加符号
  default: (abs, suffix = "", isNegative = false) =>
    isNegative
      ? `<span class="text-rose-600 font-semibold">-${abs}${suffix}</span>`
      : `${abs}${suffix}`,

  // 符号风格：正数 +，负数 -
  symbol: (abs, suffix = "", isNegative = false) =>
    `<span class="font-semibold ${isNegative ? "text-green-600" : "text-rose-600"}">${isNegative ? "-" : "+"}${abs}${suffix}</span>`,

  // 灰色负号（仅负数）
  gray: (abs, suffix = "", isNegative = false) =>
    isNegative
      ? `<span class="text-slate-500">-</span>${abs}${suffix}`
      : `${abs}${suffix}`,

  // 会计风格括号（仅负数）：(12.3%)
  paren: (abs, suffix = "", isNegative = false) =>
    isNegative ? `(${abs}${suffix})` : `${abs}${suffix}`,

  // 箭头风格（仅负数）：▼12.3%
  arrowDown: (abs, suffix = "", isNegative = false) =>
    isNegative
      ? `<span class="text-rose-600 font-semibold">▼</span>${abs}${suffix}`
      : `${abs}${suffix}`,
};

// ===== formatter factories =====
function makePercentFormatter(negStyleKey: string | null): HtmlFormatter {
  return (v, digits = 2) => {
    const n = avoidNegZero(Number(v) * 100, digits);
    const abs = Math.abs(n).toFixed(digits);
    const isNeg = n < 0;

    // 不做样式化：只返回带 % 的字符串
    if (!negStyleKey) return `${isNeg ? "-" : ""}${abs}%`;

    const style = tooltipNegStyles[negStyleKey];
    if (!style) return `${isNeg ? "-" : ""}${abs}%`;

    // symbol 风格：0 不做样式；正负数都应用（显示 +/- 且上色）
    if (negStyleKey === "symbol") {
      if (n === 0) return `${abs}%`;
      return style(abs, "%", isNeg);
    }

    // 其它风格：正数不加符号/不做样式；负数才做样式
    if (!isNeg) return `${abs}%`;
    return style(abs, "%", true);
  };
}

function makeFixedFormatter(negStyleKey: string | null): HtmlFormatter {
  return (v, digits = 2) => {
    const n = avoidNegZero(Number(v), digits);
    const abs = Math.abs(n).toFixed(digits);
    const isNeg = n < 0;

    // 不做样式化
    if (!negStyleKey) return `${isNeg ? "-" : ""}${abs}`;

    const style = tooltipNegStyles[negStyleKey];
    if (!style) return `${isNeg ? "-" : ""}${abs}`;

    // symbol 风格：0 不做样式；正负数都应用（显示 +/- 且上色）
    if (negStyleKey === "symbol") {
      if (n === 0) return `${abs}`;
      return style(abs, "", isNeg);
    }

    // 其它风格：正数不加符号/不做样式；负数才做样式
    if (!isNeg) return `${abs}`;
    return style(abs, "", true);
  };
}

// ===== tooltip formatters (用户在模板里选择) =====
// 模板里写 ${rate|percent:1} 或 ${rate|percentParen:1} 等等
export const tooltipFormatters: Record<string, HtmlFormatter> = {
  // 默认：红色粗体负号
  percent: makePercentFormatter("default"),
  fixed: makeFixedFormatter("default"),
  // With symbols
  percents: makePercentFormatter("symbol"),
  fixedSymbol: makeFixedFormatter("symbol"),

  // 不做负号样式化（普通 -）
  percentNS: makePercentFormatter(null),
  fixedNS: makeFixedFormatter(null),

  // 其它预置风格（用户可选）
  percentGray: makePercentFormatter("gray"),
  fixedGray: makeFixedFormatter("gray"),

  percentParen: makePercentFormatter("paren"),
  fixedParen: makeFixedFormatter("paren"),

  percentDown: makePercentFormatter("arrowDown"),
  fixedDown: makeFixedFormatter("arrowDown"),

  raw: (v) => String(v),
};
