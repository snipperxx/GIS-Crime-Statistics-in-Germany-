import { PanelFilterConfig, Option, panelState } from "@/types";
const years: Array<Option> = Array.from({ length: 10 }, (_, i) => 2024 - i).map(
  (y) => {
    return {
      value: y.toString(),
      label: y.toString(),
    };
  },
);
export const defaultPanelValues: panelState = {
  level: "kreis",
  mode: "single",
  metric: "cases_per_100k",
  year1: "2023",
  year2: "2015",
  crime: "All",
};
export const defaultMetrics: Option[] = [
  { value: "cases_per_100k", label: "Crime Rate (Cases/100k)" },
  { value: "clearance_rate", label: "Clearance Rate (Aufklärungsquote)" },
  { value: "suspects_male_share", label: "Male Suspects Share (%)" },
  { value: "non_german_share", label: "Non-German Suspects Share (%)" },
  { value: "gun_share", label: "Gun Crime Share (%)" },
];
export const defaultPanelConfig: PanelFilterConfig = {
  components: [
    {
      id: 0,
      name: "group",
      key: "group",
      type: "group",
      isGroup: true,
      children: [
        {
          id: 1,
          type: "switch",
          name: "Level",
          key: "level",
          buttons: [
            {
              id: 2,
              name: "States",
              type: "button",
              key: "state",
            },
            {
              id: 3,
              name: "Kreis",
              type: "button",
              key: "kreis",
            },
          ],
        },
        {
          id: 4,
          type: "switch",
          name: "Mode",
          key: "mode",
          buttons: [
            {
              id: 5,
              name: "Single",
              type: "button",
              key: "single",
            },
            {
              id: 6,
              name: "Compare",
              type: "button",
              key: "compare",
            },
          ],
        },
      ],
    },
    {
      id: 7,
      type: "select",
      name: "View by",
      key: "metric",
      options: defaultMetrics,
    },
    {
      id: 8,
      name: "group",
      key: "group",
      type: "group",
      isGroup: true,
      children: [
        {
          id: 9,
          type: "select",
          name: "Target Year",
          key: "year1",
          options: years,
        },
        {
          id: 10,
          type: "select",
          name: "Base Year",
          key: "year2",
          options: years,
          visibleWhen: {
            key: "mode",
            op: "eq",
            value: "compare",
          },
        },
      ],
    },
    {
      id: 11,
      type: "select",
      name: "Crime Type",
      key: "crime",
      options: [],
    },
  ],
};

// Tooltip template default
export const defaultTooltipTemplate = {
  single: { default: "" },
  compare: { default: "" },
};
