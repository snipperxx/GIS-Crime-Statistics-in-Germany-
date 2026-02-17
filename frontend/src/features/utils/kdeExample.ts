/**
 * KDE 示例：核密度估计 (Kernel Density Estimation)
 *
 * 用高斯核把离散的一维数据变成连续密度曲线，便于看分布形状。
 * 用法见文件末尾的 runExample() 和 Plotly 示例。
 */

/** 高斯核函数 K(u) = (1/√2π) exp(-u²/2) */
function gaussianKernel(u: number): number {
  return Math.exp(-0.5 * u * u) / Math.sqrt(2 * Math.PI);
}

/**
 * 对一维数据做 KDE，得到可绘图的 (x, y) 点列
 * @param values 原始数据（如各地区的 value）
 * @param options nPoints: 输出曲线点数; bandwidth: 核带宽，不传则用 Silverman 经验公式
 */
export function kde(
  values: number[],
  options?: { nPoints?: number; bandwidth?: number },
): { x: number[]; y: number[] } {
  const n = values.length;
  if (n === 0) return { x: [], y: [] };

  const { nPoints = 100, bandwidth: hGiven } = options ?? {};
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const padding = span * 0.1;
  // 数据非负时不让横轴出现负值
  const xMin = min >= 0 ? Math.max(0, min - padding) : min - padding;
  const xMax = max + padding;

  // Silverman's rule of thumb: h = 1.06 * σ * n^(-1/5)
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
  const sigma = Math.sqrt(variance);
  const h = hGiven ?? (1.06 * sigma * Math.pow(n, -0.2) || span * 0.1);

  const x = Array.from(
    { length: nPoints },
    (_, i) => xMin + (i / (nPoints - 1)) * (xMax - xMin),
  );
  const y = x.map((xi) => {
    let sum = 0;
    for (let j = 0; j < n; j++) {
      sum += gaussianKernel((xi - values[j]) / h);
    }
    return (1 / (n * h)) * sum;
  });

  return { x, y };
}

/**
 * 示例：从 crimeData 那样的结构里抽 value，做 KDE，并标出选中地区的位置
 */
export function runExample() {
  // 模拟 16 个地区的 value（类似 crimeData 的 value）
  const values = [
    120, 95, 140, 88, 156, 102, 131, 77, 145, 92, 168, 110, 99, 124, 83, 137,
  ];
  const selectedValue = 131; // 选中的地区对应的 value

  const { x, y } = kde(values, { nPoints: 120 });

  console.log("KDE 曲线点数:", x.length);
  console.log("x 范围:", [Math.min(...x), Math.max(...x)]);
  console.log("y 范围:", [Math.min(...y), Math.max(...y)]);
  console.log("选中地区的 value 在分布中的位置:", selectedValue);

  return { x, y, selectedValue, allValues: values };
}

/**
 * 在 Plotly 里画 KDE + 选中值竖线的数据示例
 *
 * 用法：
 *   const { x, y } = kde(allValues, { nPoints: 150 });
 *   const traces = [
 *     { x, y, type: 'scatter', mode: 'lines', name: '分布', fill: 'tozeroy' },
 *     { x: [selectedValue, selectedValue], y: [0, max(y)], type: 'scatter', mode: 'lines', name: '选中地区' }
 *   ];
 */
/**
 * 纵坐标使用「相对比例」：把密度归一化到 0~1，峰值=1。
 * 展示时可以说：横轴=指标取值，纵轴=相对比例（曲线越高表示该取值越常见）。
 */
export function getPlotlyKdeTraces(
  allValues: number[],
  selectedValue: number | null,
  options?: { nPoints?: number; xHoverFormat?: string },
): Array<Record<string, unknown>> {
  const { nPoints, xHoverFormat } = options ?? {};
  const { x, y } = kde(allValues, { nPoints });
  const maxY = Math.max(...y, 1e-9);
  const yNormalized = y.map((yi) => yi / maxY);
  const xFmt = xHoverFormat ? `%{x:${xHoverFormat}}` : "%{x}";

  const traces: Array<Record<string, unknown>> = [
    {
      x,
      y: yNormalized,
      type: "scatter",
      mode: "lines",
      name: "Distribution",
      fill: "tozeroy",
      line: { shape: "spline", width: 2 },
      hovertemplate: `Value: ${xFmt}<br>Relative proportion: %{y:.0%}<extra></extra>`,
    },
  ];

  if (selectedValue != null && allValues.length > 0) {
    const [xMin, xMax] = [Math.min(...x), Math.max(...x)];
    if (selectedValue >= xMin && selectedValue <= xMax) {
      traces.push({
        x: [selectedValue, selectedValue],
        y: [0, 1],
        type: "scatter",
        mode: "lines",
        name: "Selected region",
        line: { color: "red", width: 2, dash: "dash" },
        hovertemplate: `Selected value: ${xFmt}<extra></extra>`,
      });
    }
  }

  return traces;
}
