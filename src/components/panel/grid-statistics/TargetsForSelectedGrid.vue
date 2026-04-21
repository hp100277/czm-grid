<script setup>
import { computed } from "vue";
import { use } from "echarts/core";
import { PieChart } from "echarts/charts";
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
} from "echarts/components";
import EChartPanel from "../base/EChartPanel.vue";

const { grid, gridTrajectories } = defineProps({ grid: String, gridTrajectories: Map });

use([PieChart, TitleComponent, TooltipComponent, GridComponent, LegendComponent]);

const option = computed(() => {
  const option = {
    title: {
      text: `网格 ${grid} 目标类型`,
      textStyle: {
        fontSize: 16,
      },
    },
    tooltip: {
      trigger: "item",
    },
    legend: {
      top: "18%",
      left: "center",
      data: [],
    },
    series: [
      {
        name: "Type",
        type: "pie",
        radius: [0, "50%"],
        center: ["50%", "85%"],
        startAngle: 180,
        endAngle: 360,
        label: {
          position: "inner",
          fontSize: 14,
        },
        labelLine: {
          show: false,
        },

        data: [],
      },

      {
        name: "Kind",
        type: "pie",
        radius: ["70%", "95%"],
        center: ["50%", "85%"],
        startAngle: 180,
        endAngle: 360,
        padAngle: 3,
        itemStyle: {
          borderRadius: 4,
        },
        label: {
          show: false,
        },
        data: [],
      },
    ],
  };

  const typeSeries = option.series[0];
  const kindSeries = option.series[1];
  const kindLegend = option.legend;

  const data = gridTrajectories.get(grid) ?? [];
  for (const { type, kind } of data) {
    const typeIdx = typeSeries.data.findIndex((d) => d.name === type);

    if (typeIdx >= 0) typeSeries.data[typeIdx].value++;
    else typeSeries.data.push({ value: 1, name: type });

    const kindIdx = kindSeries.data.findIndex((d) => d.name === kind);
    if (kindIdx >= 0) kindSeries.data[kindIdx].value++;
    else kindSeries.data.push({ value: 1, name: kind });

    if (kindLegend.data.indexOf(kind) < 0) kindLegend.data.push(kind);
  }

  return option;
});
</script>

<template>
  <EChartPanel :option="option" />
</template>

<style lang="scss" scoped></style>
