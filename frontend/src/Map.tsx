import { useState, useEffect, useMemo } from "react";
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import axios from "axios";
import * as d3Scale from "d3-scale";
import { interpolateReds, interpolateBlues, interpolateGreens } from "d3-scale-chromatic"; // 可以引入更多色阶
import L from "leaflet";
import ControlPanel from "./ControlPanel";
import { AggregationLevel, ViewMode, CrimeStatsDict, CrimeOption } from "./types";

// (STATE_MAPPING 和 MapUpdater 代码保持不变，此处省略...)
const STATE_MAPPING: Record<string, string> = { "Schleswig-Holstein": "01", "Hamburg": "02", "Niedersachsen": "03", "Bremen": "04", "Nordrhein-Westfalen": "05", "Hessen": "06", "Rheinland-Pfalz": "07", "Baden-Württemberg": "08", "Bayern": "09", "Saarland": "10", "Berlin": "11", "Brandenburg": "12", "Mecklenburg-Vorpommern": "13", "Sachsen": "14", "Sachsen-Anhalt": "15", "Thüringen": "16" };
function MapUpdater({ geoData }: { geoData: any }) { const map = useMap(); useEffect(() => { if (geoData) { const bounds = L.geoJSON(geoData).getBounds(); if (bounds.isValid()) { map.fitBounds(bounds); } } }, [geoData, map]); return null; }

export default function Map() {
  const [level, setLevel] = useState<AggregationLevel>("state");
  const [mode, setMode] = useState<ViewMode>("single");
  const [year1, setYear1] = useState<number>(2023);
  const [year2, setYear2] = useState<number>(2015);
  const [selectedCrime, setSelectedCrime] = useState<string>("------");

  // 🔥 新增 Metric 状态
  const [metric, setMetric] = useState<string>("cases_per_100k");

  const [geoData, setGeoData] = useState<any>(null);
  const [statsData, setStatsData] = useState<CrimeStatsDict>({});
  const [crimeOptions, setCrimeOptions] = useState<CrimeOption[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // 1. 初始化 (保持不变)
  useEffect(() => {
    axios.get("/api/crimes").then(res => {
        setCrimeOptions(res.data.map((item: any) => ({ code: item.crime_code, label: item.crime_label })));
    });
  }, []);

  // 2. GeoJSON (保持不变)
  useEffect(() => {
    axios.get(`/api/geo/${level}`).then(res => setGeoData(res.data));
  }, [level]);

  // === 3. 加载统计数据 (已更新) ===
  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          level, mode,
          year1: year1.toString(),
          year2: year2.toString(),
          crime: selectedCrime,
          metric // 🔥 传给后端
        });

        const res = await axios.get(`/api/map-data?${params.toString()}`);

        const dict: CrimeStatsDict = {};
        res.data.forEach((item: any) => {
          const rawId = String(item.id);
          const normalizedId = level === 'kreis' ? rawId.padStart(5, '0') : rawId.padStart(2, '0');

          // 🔥 核心：数值标准化
          // 我们的目标是把所有数据转成 "Rate" (0.0 - 1.0) 或者是同量级的小数，方便 ColorScale 处理
          let scaleFactor = 1;

          if (metric === 'cases_per_100k') {
             // 10万分率 -> 转成 0-1 (例如 12785 -> 0.127)
             scaleFactor = 100000;
          } else {
             // 其他都是百分比 (0-100) -> 转成 0-1 (例如 60.2 -> 0.602)
             scaleFactor = 100;
          }

          const val = item.value / scaleFactor;
          const valPrev = item.value_prev ? item.value_prev / scaleFactor : null;
          const valCurr = item.value_current ? item.value_current / scaleFactor : null;

          dict[normalizedId] = {
            ...item,
            value: val,
            value_prev: valPrev,
            value_current: valCurr,
          };
        });
        setStatsData(dict);
      } finally { setIsLoading(false); }
    };
    if (selectedCrime) fetchStats();
  }, [level, mode, year1, year2, selectedCrime, metric]); // 🔥 依赖 metric

  // === 4. 动态色阶 ===
  const colorScale = useMemo(() => {
    const values = Object.values(statsData).map(d => d.value);
    if (values.length === 0) return () => "#cbd5e1";

    if (mode === "single") {
      // 动态获取最大值，避免硬编码
      // 正常 Crime Rate 可能是 0.15, Clearance Rate 可能是 0.9, Gun Share 可能是 0.005
      const maxVal = Math.max(...values) || 0.1;

      // 可以根据 metric 换颜色 (可选)
      if (metric === 'clearance_rate') return d3Scale.scaleSequential(interpolateGreens).domain([0, maxVal]); // 破案率用绿色
      if (metric === 'suspects_male_share') return d3Scale.scaleSequential(interpolateBlues).domain([0, maxVal]); // 男性比例用蓝色

      return d3Scale.scaleSequential(interpolateReds).domain([0, maxVal]);
    } else {
      const maxChange = Math.max(...values.map(Math.abs)) || 0.01;
      return d3Scale.scaleLinear<string>().domain([-maxChange, 0, maxChange]).range(["#10b981", "#ffffff", "#ef4444"]);
    }
  }, [statsData, mode, metric]);

  // (getNormalizedId 和 style 保持不变...)
  const getNormalizedId = (feature: any) => { /*...略...*/
    const rawId = feature.properties.id || feature.properties.name || feature.properties.GEN;
    if (!rawId) return "UNKNOWN";
    let strId = String(rawId).trim();
    if (level === "state" && isNaN(Number(strId))) {
      const mappedId = STATE_MAPPING[strId];
      if (mappedId) return mappedId;
    }
    if (level === "state") {
        strId = strId.replace(/\.0+$/, "");
        return strId.padStart(2, "0");
    }
    return strId.padStart(5, "0");
  };

  const style = (feature: any) => {
    const id = getNormalizedId(feature);
    const stat = statsData[id];
    return {
      fillColor: stat ? colorScale(stat.value) : "#cbd5e1",
      weight: 1, opacity: 1, color: "white", dashArray: "3", fillOpacity: 0.8,
    };
  };

  // === 7. Tooltip (已更新) ===
  const onEachFeature = (feature: any, layer: L.Layer) => {
    const id = getNormalizedId(feature);
    const name = feature.properties.GEN || feature.properties.name || "Unknown";
    const stat = statsData[id];

    let content = `<div class="font-sans text-sm p-1 min-w-[150px]"><div class="font-bold border-b pb-1 mb-1 border-gray-200">${name}</div>`;

    if (stat) {
      // 显示百分比 (统一逻辑: 0.123 -> 12.3%)
      const fmt = (v: number) => (v * 100).toFixed(2) + "%";

      if (mode === "single") {
        content += `
          <div class="flex justify-between"><span class="text-gray-600">${metric}:</span><span class="font-bold">${fmt(stat.value)}</span></div>
          <div class="flex justify-between text-xs mt-1 text-gray-500"><span>Total Cases:</span><span>${stat.cases_total?.toLocaleString() ?? 0}</span></div>
        `;
      } else {
        const sign = stat.value > 0 ? "+" : "";
        content += `
          <div class="flex justify-between items-center mb-1"><span class="text-gray-600">Change:</span><span class="font-bold">${sign}${fmt(stat.value)}</span></div>
          <div class="text-xs text-gray-500 border-t pt-1 mt-1">
            <div class="flex justify-between"><span>${year2}:</span> <span>${stat.value_prev ? fmt(stat.value_prev) : 'N/A'}</span></div>
            <div class="flex justify-between"><span>${year1}:</span> <span>${stat.value_current ? fmt(stat.value_current) : 'N/A'}</span></div>
          </div>
        `;
      }
    } else { content += `<div class="text-gray-400 text-xs">No data</div>`; }
    content += `</div>`;
    layer.bindTooltip(content, { sticky: true, className: "custom-tooltip" });
    // (mouseover 逻辑不变...)
    layer.on({ mouseover: (e) => { e.target.setStyle({ weight: 3, color: "#666", fillOpacity: 1 }); e.target.bringToFront(); }, mouseout: (e) => {
        // @ts-ignore
        e.target.setStyle(style(feature));
    }});
  };

  return (
    <div className="relative h-screen w-full overflow-hidden">

      <div className="absolute top-4 left-4 z-[1000]">
        <ControlPanel
          level={level} setLevel={setLevel}
          mode={mode} setMode={setMode}
          year1={year1} setYear1={setYear1}
          year2={year2} setYear2={setYear2}
          selectedCrime={selectedCrime} setSelectedCrime={setSelectedCrime}
          metric={metric} setMetric={setMetric} // 🔥
          crimeOptions={crimeOptions}
          isLoading={isLoading}
        />
      {/*    change red process bar to left bottom*/}
      </div>
        <div className="absolute bottom-4 left-4 z-[1000]">
        <div className="rounded-xl bg-white/90 p-3 shadow-lg backdrop-blur text-xs border border-slate-200">
             <div className="mb-1 font-bold">{metric}</div>
             <div className="h-2 w-full rounded-full bg-gradient-to-r from-white to-red-500"></div>
             <div className="flex justify-between text-[10px] text-gray-500"><span>Low</span><span>High</span></div>
        </div>
      </div>
      <MapContainer center={[51.1657, 10.4515]} zoom={6} className="h-full w-full bg-slate-50" zoomControl={false}>
        <TileLayer attribution='&copy; CARTO' url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
        {geoData && <><MapUpdater geoData={geoData} /><GeoJSON key={`${level}-${mode}-${year1}-${year2}-${selectedCrime}-${metric}-${isLoading}`} data={geoData} style={style} onEachFeature={onEachFeature} /></>}
      </MapContainer>
    </div>
  );
}