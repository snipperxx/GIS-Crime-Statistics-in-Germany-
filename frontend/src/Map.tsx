import { useState, useEffect, useMemo } from "react";
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import axios from "axios";
import * as d3Scale from "d3-scale";
import { interpolateReds } from "d3-scale-chromatic";
import L from "leaflet";

import ControlPanel from "./ControlPanel";
import { AggregationLevel, ViewMode, CrimeStatsDict, CrimeOption } from "./types";
// === 德国联邦州名称 -> ID 映射表 ===
// 必须严格匹配 GeoJSON 里的 properties.id 或 properties.name
const STATE_MAPPING: Record<string, string> = {
  "Schleswig-Holstein": "01",
  "Hamburg": "02",
  "Niedersachsen": "03",
  "Bremen": "04",
  "Nordrhein-Westfalen": "05",
  "Hessen": "06",
  "Rheinland-Pfalz": "07",
  "Baden-Württemberg": "08",
  "Bayern": "09",
  "Saarland": "10",
  "Berlin": "11",
  "Brandenburg": "12",
  "Mecklenburg-Vorpommern": "13",
  "Sachsen": "14",
  "Sachsen-Anhalt": "15",
  "Thüringen": "16"
};
// 辅助组件：自动调整视野
function MapUpdater({ geoData }: { geoData: any }) {
  const map = useMap();
  useEffect(() => {
    if (geoData) {
      const bounds = L.geoJSON(geoData).getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds);
      }
    }
  }, [geoData, map]);
  return null;
}

export default function Map() {
  // === 状态管理 ===
  const [level, setLevel] = useState<AggregationLevel>("state");
  const [mode, setMode] = useState<ViewMode>("single");
  const [year1, setYear1] = useState<number>(2023);
  const [year2, setYear2] = useState<number>(2015);
  const [selectedCrime, setSelectedCrime] = useState<string>("------");

  const [geoData, setGeoData] = useState<any>(null);
  const [statsData, setStatsData] = useState<CrimeStatsDict>({});
  const [crimeOptions, setCrimeOptions] = useState<CrimeOption[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // === 1. 初始化：获取犯罪类型 ===
  useEffect(() => {
    axios.get("/api/crimes")
      .then(res => {
        const options = res.data.map((item: any) => ({
          code: item.crime_code,
          label: item.crime_label_de
        }));
        setCrimeOptions(options);
      })
      .catch(err => console.error("Failed to fetch crime types:", err));
  }, []);

  // === 2. 加载 GeoJSON (地图轮廓) ===
  useEffect(() => {
    const fetchGeo = async () => {
      try {
        const res = await axios.get(`/api/geo/${level}`);
        setGeoData(res.data);
      } catch (err) {
        console.error("Geo fetch error:", err);
      }
    };
    fetchGeo();
  }, [level]);

  // === 3. 加载统计数据 ===
  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          level,
          mode,
          year1: year1.toString(),
          year2: year2.toString(),
          crime: selectedCrime
        });

        const res = await axios.get(`/api/map-data?${params.toString()}`);

        const dict: CrimeStatsDict = {};
        res.data.forEach((item: any) => {
          // 统一转字符串
          const rawId = String(item.id);
          // State补到2位，Kreis补到5位，确保匹配
          const normalizedId = level === 'kreis'
            ? rawId.padStart(5, '0')
            : rawId.padStart(2, '0');

          dict[normalizedId] = item;
        });

        setStatsData(dict);
      } catch (err) {
        console.error("Stats fetch error:", err);
      } finally {
        setIsLoading(false);
      }
    };

    if (selectedCrime) {
      fetchStats();
    }
  }, [level, mode, year1, year2, selectedCrime]);

  // === 4. 计算动态色阶 ===
  const colorScale = useMemo(() => {
    const values = Object.values(statsData).map(d => d.value);

    if (values.length === 0) return () => "#cbd5e1"; // 默认灰色

    if (mode === "single") {
      const maxVal = Math.max(...values) || 10000;
      return d3Scale.scaleSequential(interpolateReds).domain([0, maxVal]);
    } else {
      const maxChange = Math.max(...values.map(Math.abs)) || 100;
      return d3Scale.scaleLinear<string>()
        .domain([-maxChange, 0, maxChange])
        .range(["#10b981", "#ffffff", "#ef4444"]);
    }
  }, [statsData, mode]);

  // === 5. 核心：ID 标准化辅助函数 ===
// === 5. 核心：ID 标准化辅助函数 (最终修复版) ===
  const getNormalizedId = (feature: any) => {
    // 获取原始值，可能是 "Sachsen" (名字) 也可能是 "14" (数字)
    const rawId = feature.properties.id || feature.properties.name || feature.properties.GEN;

    if (!rawId) return "UNKNOWN";

    let strId = String(rawId).trim();

    // === 新增逻辑：如果是 State 且 ID 是字母开头（说明是名字），查表转换 ===
    if (level === "state" && isNaN(Number(strId))) {
      const mappedId = STATE_MAPPING[strId];
      if (mappedId) {
        // console.log(`Mapping "${strId}" -> "${mappedId}"`); // 调试用
        return mappedId;
      }
      // 如果查不到表（比如拼写不同），返回原始值试试，或者返回 UNKNOWN
      console.warn(`无法映射州名: ${strId}`);
    }

    // 原有逻辑：数字补零
    if (level === "state") {
      // 移除可能存在的 .0
      strId = strId.replace(/\.0+$/, "");
      return strId.padStart(2, "0");
    } else {
      return strId.padStart(5, "0");
    }
  };

  // === 6. 地图样式回调 (修复点：这里也要用 getNormalizedId) ===
  const style = (feature: any) => {
    // 🔥 修复：之前这里没有使用 getNormalizedId，导致 State ID 匹配不上
    const id = getNormalizedId(feature);
    const stat = statsData[id];

    const fillColor = stat ? colorScale(stat.value) : "#cbd5e1";

    return {
      fillColor,
      weight: 1,
      opacity: 1,
      color: "white",
      dashArray: "3",
      fillOpacity: 0.8,
    };
  };

  // === 7. Tooltip 内容回调 ===
  const onEachFeature = (feature: any, layer: L.Layer) => {
    const id = getNormalizedId(feature);
    const name = feature.properties.GEN || feature.properties.name || "Unknown";
    const stat = statsData[id];

    let content = `<div class="font-sans text-sm p-1 min-w-[150px]">
      <div class="font-bold border-b pb-1 mb-1 border-gray-200">
        ${name} <span class="text-xs text-gray-400 font-normal">(${id})</span>
      </div>`;

    if (stat) {
      if (mode === "single") {
        content += `
          <div class="flex justify-between">
            <span class="text-gray-600">Rate:</span>
            <span class="font-bold">${stat.value.toFixed(1)}</span>
          </div>
          <div class="flex justify-between text-xs mt-1">
            <span class="text-gray-500">Cases:</span>
            <span>${stat.cases_total?.toLocaleString() ?? 0}</span>
          </div>
          <div class="flex justify-between text-xs">
            <span class="text-gray-500">Solved:</span>
            <span>${stat.clearance_rate ? stat.clearance_rate.toFixed(1) : 0}%</span>
          </div>
        `;
      } else {
        const sign = stat.value > 0 ? "+" : "";
        const color = stat.value > 0 ? "#ef4444" : "#10b981";

        // 修复 undefined 显示问题
        const valPrev = (stat.value_prev !== null && stat.value_prev !== undefined)
          ? stat.value_prev.toFixed(1) : '<span class="text-gray-300">N/A</span>';
        const valCurr = (stat.value_current !== null && stat.value_current !== undefined)
          ? stat.value_current.toFixed(1) : '<span class="text-gray-300">N/A</span>';

        content += `
          <div class="flex justify-between items-center mb-1">
            <span class="text-gray-600">Change:</span>
            <span style="color:${color}; font-weight:bold; font-size:1.1em">${sign}${stat.value.toFixed(1)}</span>
          </div>
          <div class="text-xs text-gray-500 border-t pt-1 mt-1">
            <div class="flex justify-between">
              <span>${year2}:</span> <span>${valPrev}</span>
            </div>
            <div class="flex justify-between">
              <span>${year1}:</span> <span>${valCurr}</span>
            </div>
          </div>
        `;
      }
    } else {
      content += `<div class="text-gray-400 italic text-xs">No data available</div>`;
    }
    content += `</div>`;

    layer.bindTooltip(content, { sticky: true, direction: "top", className: "custom-tooltip" });

    // 🔥 修复黑边不消失 Bug
    layer.on({
      mouseover: (e) => {
        const l = e.target;
        l.setStyle({ weight: 3, color: "#666", dashArray: "", fillOpacity: 1 });
        l.bringToFront();
      },
      mouseout: (e) => {
        const l = e.target;
        // 重新调用 style 函数恢复颜色
        // @ts-ignore
        l.setStyle(style(feature));
      }
    });
  };

  return (
    <div className="relative h-screen w-full overflow-hidden">
      <div className="absolute top-4 left-4 z-[1000] flex flex-col gap-4">
        <ControlPanel
          level={level} setLevel={setLevel}
          mode={mode} setMode={setMode}
          year1={year1} setYear1={setYear1}
          year2={year2} setYear2={setYear2}
          selectedCrime={selectedCrime} setSelectedCrime={setSelectedCrime}
          crimeOptions={crimeOptions}
          isLoading={isLoading}
        />
        <div className="rounded-xl bg-white/90 p-3 shadow-lg backdrop-blur text-xs border border-slate-200">
          <div className="mb-2 font-bold text-slate-700">
            {mode === "single" ? "Cases per 100k Population" : "Change in Rate"}
          </div>
          <div className="h-3 w-full rounded-full shadow-inner mb-1"
               style={{
                 background: mode === 'single'
                   ? 'linear-gradient(to right, #fff5f0, #ef3b2c, #67000d)'
                   : 'linear-gradient(to right, #10b981, #ffffff, #ef4444)'
               }}>
          </div>
          <div className="flex justify-between text-[10px] text-slate-500 font-medium px-1">
             {mode === 'single'
               ? <><span>Low</span><span>High</span></>
               : <><span>Improved (Green)</span><span>Worsened (Red)</span></>
             }
          </div>
        </div>
      </div>

      <MapContainer
        center={[51.1657, 10.4515]}
        zoom={6}
        className="h-full w-full bg-slate-50"
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; CARTO'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />

        {geoData && (
          <>
            <MapUpdater geoData={geoData} />
            <GeoJSON
              key={`${level}-${mode}-${year1}-${year2}-${selectedCrime}-${isLoading ? 'loading' : 'loaded'}`}              data={geoData}
              style={style}
              onEachFeature={onEachFeature}
            />
          </>
        )}
      </MapContainer>
    </div>
  );
}