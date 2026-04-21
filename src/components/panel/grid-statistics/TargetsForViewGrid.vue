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

const { data, gridTrajectories } = defineProps({ data: Map, gridTrajectories: Map });

use([PieChart, TitleComponent, TooltipComponent, GridComponent, LegendComponent]);

const option = computed(() => {
  const option = {
    title: {
      text: `网格数据集目标类型`,
      textStyle: {
        fontSize: 16,
      },
    },
    tooltip: {
      trigger: "item",
    },
    series: [
      {
        name: "Type",
        type: "pie",
        radius: [0, "30%"],
        center: ["50%", "55%"],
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
        center: ["50%", "55%"],
        radius: ["40%", "55%"],
        padAngle: 3,
        itemStyle: {
          borderRadius: 2,
        },
        labelLine: {
          length: 8,
          length2: 8,
        },
        data: [],
      },
    ],
  };

  const typeSeries = option.series[0];
  const kindSeries = option.series[1];

  for (const [, { items }] of data) {
    for (const { type, kind } of items) {
      const typeIdx = typeSeries.data.findIndex((d) => d.name === type);

      if (typeIdx >= 0) typeSeries.data[typeIdx].value++;
      else typeSeries.data.push({ value: 1, name: type });

      const kindIdx = kindSeries.data.findIndex((d) => d.name === kind);
      if (kindIdx >= 0) kindSeries.data[kindIdx].value++;
      else kindSeries.data.push({ value: 1, name: kind });
    }
  }

  return option;
});
</script>

<template>
  <EChartPanel :option="option" />
</template>

<style lang="scss" scoped></style>
