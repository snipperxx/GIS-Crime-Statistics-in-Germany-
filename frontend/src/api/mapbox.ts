import {
  PanelFilterConfig,
  PanelFilterComponent,
  panelState,
  PanelValue,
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

  console.log(entries);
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
export const useStats = (filter: panelState) => {
  // console.log("filter", filter);
  return useQuery({
    queryKey: ["/api/map-data", filter],
    queryFn: async () =>
      axios
        .post(`/api/map-data`, constructStatsParams(filter))
        .then((r) => r.data),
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
