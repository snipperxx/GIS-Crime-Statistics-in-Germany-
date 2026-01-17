import { PanelFilterConfig, PanelFilterComponent } from "@/types";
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
const constructStatsParams = (filter: PanelFilterConfig) => {
  const components = filter.components;
  if (components.length === 0) {
    return {};
  }
  const params: { [key: string]: string } = {};
  components.forEach((comp: PanelFilterComponent) => {
    // No need for button, because we don't need button for filter....only options, radio...
    // 不用按钮，因为只存在选择之类的，暂时没有按钮需求，有的话也只是选择框option, radio什么的，多选框
    if (comp.type === "select") {
      // 如果是select，那就取name和当前的值
      params[comp.name] = comp.selectedValue;
    } else if (comp.type == "switch") {
      params[comp.name] = comp.selectedButton?.key;
    } else if (comp.type == "options") {
      // Only need options which have been selected.
      params[comp.name] = JSON.stringify(
        comp.options
          .filter((option) => option.selected)
          .map((option) => option.value),
      );
    }
  });
  return params;
};
export const useStats = (level: string, filter: PanelFilterConfig) => {
  return useQuery({
    queryKey: ["stats", level, filter],
    queryFn: async () =>
      axios
        .post(`/api/stats/${level}`, constructStatsParams(filter))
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
    queryKey: ["crime"],
    queryFn: async () => axios.get(`/api/crime`).then((r) => r.data),
    staleTime: Infinity, // Never refetch because it won't change...
    refetchOnWindowFocus: false,
    placeholderData: (previousData) => previousData, // Keep previous data to prevent 闪烁
  });
};
