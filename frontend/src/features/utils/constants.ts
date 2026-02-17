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
export const defaultMetricsValues: { [key: string]: string } = {
  cases_per_100k: "Crime Rate (Cases/100k)",
  clearance_rate: "Clearance Rate (Aufklärungsquote)",
  suspects_male_share: "Male Suspects Share (%)",
  non_german_share: "Non-German Suspects Share (%)",
  gun_share: "Gun Crime Share (%)",
  population: "Population",
  gdp: "GDP",
};
export const defaultMetricsOption: Option[] = [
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
      options: defaultMetricsOption,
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

// Side-by-side panel config - uses same structure as defaultPanelConfig
export const sideBySidePanelConfig: PanelFilterConfig = {
  components: [
    {
      id: 100,
      type: "switch",
      name: "Comparison Mode",
      key: "comparisonMode",
      buttons: [
        {
          id: 101,
          name: "Years",
          type: "button",
          key: "years",
        },
        {
          id: 102,
          name: "Metrics",
          type: "button",
          key: "metrics",
        },
      ],
    },
    {
      id: 103,
      name: "group",
      key: "group",
      type: "group",
      isGroup: true,
      children: [
        {
          id: 104,
          type: "switch",
          name: "Level",
          key: "level",
          buttons: [
            {
              id: 105,
              name: "States",
              type: "button",
              key: "state",
            },
            {
              id: 106,
              name: "Kreis",
              type: "button",
              key: "kreis",
            },
          ],
        },
      ],
    },
    {
      id: 107,
      type: "select",
      name: "Crime Type",
      key: "crime",
      options: [],
    },
    {
      id: 108,
      type: "select",
      name: "Color By (Metric)",
      key: "metric",
      options: defaultMetricsOption,
      visibleWhen: {
        key: "comparisonMode",
        op: "eq",
        value: "years",
      },
    },
  ],
};

// Tooltip template default（single 模式不展示比较相关：无 Change、无 year2）
export const defaultTooltipTemplate = {
  single: {
    default: `<div class="flex flex-col gap-2">
    <div class="flex justify-between items-center">
      <div class="font-bold text-lg">{name}</div>
      <div class="text-sm text-gray-500">Year: {year1}</div>
    </div>

    <div class="flex flex-col gap-0.5 items-stretch w-full">
      <div class="flex justify-between items-center">
        <div class="font-semibold">View by:</div>
        <div>{metric}</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">Cases Total:</div>
        <div class="text-amber-600">{cases_total}</div>
      </div>
       <div class="flex justify-between items-center">
        <div class="font-semibold">Rate:</div>
        <div class="text-gray-700">{value_n|percent}</div>
      </div>

    </div>

  </div>`,
    cases_per_100k: `
      <div class="flex flex-col gap-2">
      <div class="flex justify-between items-center">
        <div class="font-bold text-lg">{name}</div>
        <div class="text-sm text-gray-500">Year: {year1}</div>
      </div>

      <div class="flex flex-col gap-0.5 items-stretch w-full">
        <div class="flex justify-between items-center">
          <div class="font-semibold">View by:</div>
          <div>{metric}</div>
        </div>
        <div class="flex justify-between items-center">
          <div class="font-semibold">Cases Total:</div>
          <div class="text-amber-600">{cases_total}</div>
        </div>
        <div class="flex justify-between items-center">
          <div class="font-semibold">Value:</div>
          <div class="text-gray-700">{value|fixed:1}</div>
        </div>

      </div>

      </div>
  `,
    population: `
      <div class="flex flex-col gap-2">
      <div class="flex justify-between items-center">
        <div class="font-bold text-lg">{name}</div>
        <div class="text-sm text-gray-500">Year: {year1}</div>
      </div>

      <div class="flex flex-col gap-0.5 items-stretch w-full">
        <div class="flex justify-between items-center">
          <div class="font-semibold">View by:</div>
          <div>{metric}</div>
        </div>
        <div class="flex justify-between items-center">
          <div class="font-semibold">Population:</div>
          <div class="text-gray-700">{value_n|fixed:0}</div>
        </div>

      </div>

      </div>
  `,
    gdp: `
      <div class="flex flex-col gap-2">
      <div class="flex justify-between items-center">
        <div class="font-bold text-lg">{name}</div>
        <div class="text-sm text-gray-500">Year: {year1}</div>
      </div>

      <div class="flex flex-col gap-0.5 items-stretch w-full">
        <div class="flex justify-between items-center">
          <div class="font-semibold">View by:</div>
          <div>{metric}</div>
        </div>
        <div class="flex justify-between items-center">
          <div class="font-semibold">GDP:</div>
          <div class="text-gray-700">€{value_n|fixed:0}m</div>
        </div>

      </div>

      </div>
  `,
  },
  compare: {
    default: `<div class="flex flex-col gap-2">
    <div class="flex justify-between items-center">
      <div class="font-bold text-lg">{name}</div>
      <div class="text-sm text-gray-500">{year1}-{year2}</div>
    </div>

<div class="flex flex-col gap-0.5 items-stretch w-full">
      <div class="flex justify-between items-center">
        <div class="font-semibold">View by:</div>
        <div>{metric}</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">Cases Total:</div>
        <div class="text-amber-600">{cases_total}</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">{year1} value:</div>
        <div class="text-gray-700">{value_current|fixed:1}%</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">{year2} value:</div>
        <div class="text-gray-700">{value_prev|fixed:1}%</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">Change:</div>
        <div class="text-gray-700">{value_n|percents:1}</div>
      </div>
    </div>

  </div>`,
    cases_per_100k: `<div class="flex flex-col gap-2">
    <div class="flex justify-between items-center">
      <div class="font-bold text-lg">{name}</div>
      <div class="text-sm text-gray-500">{year1}-{year2}</div>
    </div>

<div class="flex flex-col gap-0.5 items-stretch w-full">
      <div class="flex justify-between items-center">
        <div class="font-semibold">View by:</div>
        <div>{metric}</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">Cases Total:</div>
        <div class="text-amber-600">{cases_total}</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">{year1} value:</div>
        <div class="text-gray-700">{value_current|fixed:1}</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">{year2} value:</div>
        <div class="text-gray-700">{value_prev|fixed:1}</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">Change:</div>
        <div class="text-gray-700">{value_n|percents:1}</div>
      </div>
    </div>

  </div>`,
    population: `<div class="flex flex-col gap-2">
    <div class="flex justify-between items-center">
      <div class="font-bold text-lg">{name}</div>
      <div class="text-sm text-gray-500">{year1}-{year2}</div>
    </div>

<div class="flex flex-col gap-0.5 items-stretch w-full">
      <div class="flex justify-between items-center">
        <div class="font-semibold">View by:</div>
        <div>{metric}</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">{year1} value:</div>
        <div class="text-gray-700">{value_current|fixed:0}</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">{year2} value:</div>
        <div class="text-gray-700">{value_prev|fixed:0}</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">Change:</div>
        <div class="text-gray-700">{value_n|fixedSymbol:0}</div>
      </div>
    </div>

  </div>`,
    gdp: `<div class="flex flex-col gap-2">
    <div class="flex justify-between items-center">
      <div class="font-bold text-lg">{name}</div>
      <div class="text-sm text-gray-500">{year1}-{year2}</div>
    </div>

<div class="flex flex-col gap-0.5 items-stretch w-full">
      <div class="flex justify-between items-center">
        <div class="font-semibold">View by:</div>
        <div>{metric}</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">{year1} value:</div>
        <div class="text-gray-700">€{value_current|fixed:0}m</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">{year2} value:</div>
        <div class="text-gray-700">€{value_prev|fixed:0}m</div>
      </div>
      <div class="flex justify-between items-center">
        <div class="font-semibold">Change:</div>
        <div class="text-gray-700">{value_n|fixedSymbol:0}</div>
      </div>
    </div>

  </div>`,
  },
};
