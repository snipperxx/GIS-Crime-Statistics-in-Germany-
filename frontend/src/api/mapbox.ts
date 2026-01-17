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
export const useStats = (level: string) => {
  return useQuery({
    queryKey: ["stats", level],
    queryFn: async () => axios.get(`/api/stats/${level}`).then((r) => r.data),
    staleTime: 2 * 60 * 1000, // 2min cache
    placeholderData: (prev) => prev,
    gcTime: 5 * 60 * 1000, // clear cache after 5min to prevent big local storage.
  });
};
