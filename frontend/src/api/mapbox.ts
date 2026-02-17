import {
  PanelFilterConfig,
  PanelFilterComponent,
  panelState,
  PanelValue,
  CrimeStatsDict,
} from "@/types";
import { useQuery } from "@tanstack/react-query";
// 地图相关请求统一放到这里
import axios from "axios";
export const useGeoData = () => {
  return useQuery({
    queryKey: ["geo"],
    queryFn: async () => {
      const [geoStateRes, geoKreisRes] = await Promise.all([
        // state / kreis
        axios.get(`/api/geo/state`).then((r) => r.data),
        axios.get(`/api/geo/kreis`).then((r) => r.data),
      ]);
      return { geoStateRes, geoKreisRes };
    },
    staleTime: Infinity, // Never refetch because it won't change...
    refetchOnWindowFocus: false,
    placeholderData: (previousData) => previousData, // Keep previous data to prevent 闪烁
  });
};
const constructStatsParams = (filter: panelState) => {
  if (!filter) return {};
  let entries = Object.entries(filter);

  // console.log(entries);
  const params: { [key: string]: PanelValue } = {};
  for (const [key, value] of entries) {
    if (value == null) continue;
    params[key] = value;
  }
  // 太绝了....。。。为啥请求不成功啊woc
  params["crime"] &&
    (params["crime"] == "All" ? (params["crime"] = "------") : "");
  return params;
};
export const preprocessStatsData = (filter: panelState, data: any): any => {
  const level = (filter && filter.level) || "kreis";
  const dict: CrimeStatsDict = {};
  data.forEach((item: any) => {
    // 先解析出来原始id，这个id也就是邮编，用于feature.id字典匹配
    const data_id = String(item.id).padStart(level === "kreis" ? 5 : 2, "0");
    const val = item.value,
      val_n = item.value_n;
    const valYear1 = item.value_prev ?? null,
      valYear1_n = item.value_prev_v ?? null;
    const valYear2 = item.value_current ?? null,
      valYear2_n = item.value_current_n ?? null;
    // console.log(data.id, data, data_id);
    dict[data_id] = {
      ...item,
      value: val,
      value_prev: valYear1,
      value_current: valYear2,
      value_n: val_n,
      value_prev_n: valYear1_n,
      value_current_n: valYear2_n,
    };
  });
  return dict;
};
export const useStats = (filter: panelState) => {
  // console.log("filter", filter);
  return useQuery({
    queryKey: ["/api/map-data", filter],
    queryFn: async () =>
      axios
        .post(`/api/map-data`, constructStatsParams(filter))
        .then((r) => preprocessStatsData(filter, r.data)),
    staleTime: 2 * 60 * 1000, // 2min cache
    placeholderData: (prev) => prev,
    // 15s内连续请求同样数据不用改变捏
    gcTime: 15_000, // clear cache after 1min to prevent big local storage.
  });
};

// Get crime data
export const useCrime = () => {
  return useQuery({
    queryKey: ["crimes"],
    queryFn: async () => axios.get(`/api/crimes`).then((r) => r.data),
    staleTime: Infinity, // Never refetch because it won't change...
    refetchOnWindowFocus: false,
    placeholderData: (previousData) => previousData, // Keep previous data to prevent 闪烁
  });
};

// Preprocess GDP/Population data into the same format as crime stats
const preprocessMetricData = (level: string, data: any[], valueKey: string): CrimeStatsDict => {
  const dict: CrimeStatsDict = {};
  data.forEach((item: any) => {
    const data_id = String(item.id).padStart(level === "kreis" ? 5 : 2, "0");
    const val = item[valueKey] ?? 0;
    dict[data_id] = {
      id: data_id,
      value: val,
      value_n: val, // Normalized value (same for now, can add scaling later)
      // Don't set cases_total for population and GDP as they don't have crime cases
      cases_total: undefined,
    };
  });
  return dict;
};

// Get GDP data for a specific year and level
export const useGdp = (level: string, year: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: ["gdp", level, year],
    queryFn: async () => {
      const response = await axios.get(`/api/gdp/${level}`, { params: { year } });
      return preprocessMetricData(level, response.data, "gdp");
    },
    enabled,
    staleTime: 5 * 60 * 1000, // 5min cache
    placeholderData: (prev) => prev,
  });
};

// Get Population data for a specific year and level
export const usePopulation = (level: string, year: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: ["population", level, year],
    queryFn: async () => {
      const response = await axios.get(`/api/population/${level}`, { params: { year } });
      return preprocessMetricData(level, response.data, "population");
    },
    enabled,
    staleTime: 5 * 60 * 1000, // 5min cache
    placeholderData: (prev) => prev,
  });
};
