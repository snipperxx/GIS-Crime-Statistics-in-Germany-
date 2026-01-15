import { useState, useEffect, useMemo } from "react";
import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import axios from "axios";
import ControlPanel from "./ControlPanel";
import { AggregationLevel, CrimeStatsDict, CrimeStats } from "./types";
import L from "leaflet";

export default function Map() {
  const [level, setLevel] = useState<AggregationLevel>("state");
  const [geoData, setGeoData] = useState<any>(null);
  const [statsData, setStatsData] = useState<CrimeStatsDict | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // === 1. 加载数据 ===
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setGeoData(null);
      setStatsData(null); // 切换时清空，避免数据错乱

      try {
        console.log(`📡 Fetching data for level: ${level}...`);
        const [geoResponse, statsResponse] = await Promise.all([
          axios.get(`/api/geo/${level}`),
          axios.get(`/api/stats/${level}`)
        ]);
        setGeoData(geoResponse.data);
        setStatsData(statsResponse.data);
      } catch (error) {
        console.error("❌ Error fetching data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [level]);

  // === 辅助函数：统一获取核心指标 (每1万人案件数) ===
  // 数据库给的是 per 100k，我们除以 10 得到 per 10k
  const getDensity = (data: CrimeStats | undefined): number => {
    if (!data || data.hz_per_100k === undefined || data.hz_per_100k === null) return 0;
    return data.hz_per_100k / 10;
  };

  // === 辅助函数：智能获取地区名称 ===
  // 解决 "undefined" 问题：依次查找 kreis_name -> state -> name
  const getRegionName = (data: CrimeStats | undefined, feature?: any): string => {
    if (!data) return feature?.properties?.name || "Unknown";
    return data.kreis_name || data.state || data.name || feature?.properties?.name || "Unknown";
  };

  // === 2. 计算最大值 (基于密度 Density) ===
  const maxDensity = useMemo(() => {
    if (!statsData) return 0;
    // 提取所有区域的 Density，找出最大值
    const values = Object.values(statsData).map((d) => getDensity(d));
    return Math.max(...values);
  }, [statsData]);

  // === 3. 颜色生成 (基于密度 Density) ===
  const getNormalizedColor = (density: number) => {
    if (density === 0 || maxDensity === 0) return "#cccccc"; // 无数据或0用灰色

    let ratio = density / maxDensity;
    if (ratio > 1) ratio = 1;

    // 颜色算法: 120(绿) -> 0(红)
    // 密度越高 -> ratio越大 -> hue越接近0 (红)
    const hue = (1 - ratio) * 120;
    return `hsl(${hue}, 100%, 45%)`;
  };

  // === 4. 样式函数 ===
  const styleFunction = (feature: any) => {
    const defaultStyle = {
      fillColor: "#ccc",
      weight: 1,
      opacity: 1,
      color: "white",
      dashArray: "3",
      fillOpacity: 0.7,
    };

    if (!statsData || !feature.properties) return defaultStyle;

    const regionId = String(feature.properties.id);
    const dataEntry = statsData[regionId];

    if (!dataEntry) return defaultStyle;

    // 使用密度来决定颜色
    const density = getDensity(dataEntry);
    return {
      ...defaultStyle,
      fillColor: getNormalizedColor(density),
    };
  };

  // === 5. 弹窗信息 (Popup) ===
  const onEachFeature = (feature: any, layer: L.Layer) => {
    if (!statsData) return;

    const regionId = String(feature.properties.id);
    const data = statsData[regionId];
    const regionName = getRegionName(data, feature);

    if (data) {
        const density = getDensity(data); // 每1万人

        // 计算相对强度 (基于密度)
        const percentage = maxDensity > 0 ? ((density / maxDensity) * 100).toFixed(1) : "0";

        // 格式化数字
        const totalCasesStr = data.cases_total ? data.cases_total.toLocaleString() : "N/A";
        // 如果 hz_per_100k 不存在 (比如 State 数据缺失)，则显示 N/A
        const densityStr = (data.hz_per_100k !== undefined) ? density.toLocaleString(undefined, {minimumFractionDigits: 1, maximumFractionDigits: 1}) : "N/A";

        layer.bindPopup(`
            <div style="font-family: sans-serif; font-size: 13px; min-width: 200px;">
                <h3 style="margin: 0 0 8px 0; font-weight: bold; font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px;">
                  ${regionName}
                </h3>
                <div style="margin-bottom: 4px; color: #666; font-size: 11px;">
                  ID: ${regionId}
                </div>

                <div style="margin-bottom: 6px; font-size: 14px; color: #d32f2f;">
                  <strong>Cases per 10k: ${densityStr}</strong>
                </div>

                <div style="margin-bottom: 4px;">
                  Total Cases: ${totalCasesStr}
                </div>

                <div style="margin-bottom: 4px;">
                  Clearance Rate: ${data.clearance_rate}%
                </div>

                <div style="margin-top: 8px; font-size: 11px; color: #888; border-top: 1px dashed #eee; padding-top: 4px;">
                  Safety Ranking: Top ${100 - Number(percentage)}% <br/>
                  (Intensity: ${percentage}% of nation's max)
                </div>
            </div>
        `);
    } else {
        layer.bindPopup(`<strong>${feature.properties.name}</strong><br/>No statistics available.`);
    }
  };

  return (
    <div className="relative w-full h-screen">
      <div className="absolute top-4 right-4 z-[1000]">
         <ControlPanel
            level={level}
            setLevel={setLevel}
            isLoading={isLoading}
         />

         {/* 动态图例 (Legend) - 显示 Per 10k */}
         {statsData && maxDensity > 0 && (
             <div className="mt-2 bg-white/95 p-3 rounded shadow backdrop-blur-sm text-xs border border-slate-200">
                 <div className="font-bold mb-1.5 text-slate-700">Crime Density (per 10k)</div>
                 <div className="flex items-center justify-between mb-1 text-[10px] text-slate-500 font-mono">
                     <span>Low (0)</span>
                     {/* 显示最大密度值 */}
                     <span>High ({maxDensity.toFixed(1)})</span>
                 </div>
                 <div
                   className="h-3 w-full rounded shadow-inner"
                   style={{
                       background: "linear-gradient(to right, hsl(120,100%,45%), hsl(60,100%,45%), hsl(0,100%,45%))"
                   }}
                 ></div>
             </div>
         )}
      </div>

      {isLoading && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[1000] bg-white px-6 py-4 rounded-lg shadow-xl flex items-center gap-3 border border-slate-100">
          <div className="animate-spin h-5 w-5 border-2 border-blue-600 rounded-full border-t-transparent"></div>
          <span className="font-medium text-slate-700">Loading Datasets...</span>
        </div>
      )}

      <MapContainer
        center={[51.1657, 10.4515]}
        zoom={6}
        className="w-full h-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />

        {geoData && statsData && (
          <GeoJSON
            key={level}
            data={geoData}
            style={styleFunction}
            onEachFeature={onEachFeature}
          />
        )}
      </MapContainer>
    </div>
  );
}