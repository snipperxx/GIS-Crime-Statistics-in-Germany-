import { PanelFilterConfig } from "@/types";

export const panelConfig: PanelFilterConfig = {
  components: [
    {
      id: 1,
      type: "switch",
      name: "Level",
      key: "level",
      buttons: [
        {
          name: "state",
          type: "button",
          label: "States",
          key: "state",
        },
        {
          name: "kreis",
          type: "button",
          label: "Kreis",
          key: "kreis",
        },
      ],
    },
    {
      id: 2,
      type: "switch",
      name: "Mode",
      key: "mode",
      buttons: [
        {
          name: "single",
          type: "button",
          label: "Single",
          key: "single",
        },
        {
          name: "compare",
          type: "button",
          label: "Compare",
          key: "compare",
        },
      ],
    },
    {
      id: 3,
      type: "select",
      name: "Color By (Metric)",
      key: "",
    },
  ],
};
