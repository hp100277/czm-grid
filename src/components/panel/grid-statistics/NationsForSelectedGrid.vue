<script setup>
import { computed, inject } from "vue";
import { use } from "echarts/core";
import { BarChart } from "echarts/charts";
import { TitleComponent, TooltipComponent, GridComponent } from "echarts/components";
import EChartPanel from "../base/EChartPanel.vue";

const { grid, gridTrajectories } = defineProps({ grid: String, gridTrajectories: Map });

use([BarChart, TitleComponent, TooltipComponent, GridComponent]);

const getNationColor = inject("getNationColor");

const option = computed(() => {
  const option = {
    title: {
      text: `网格 ${grid} 国籍`,
      textStyle: {
        fontSize: 16,
      },
    },
    tooltip: {
      trigger: "item",
    },
    grid: {
      bottom: 40,
    },
    xAxis: {
      type: "category",
      data: [],
      axisLabel: {
        color: (name) => getNationColor(name),
      },
      axisLine: {
        lineStyle: { color: "#909399" },
      },
    },
    yAxis: {
      type: "value",
      minInterval: 1,
      min: 0,
      max: "dataMax",
      axisLabel: { color: "#606266" },
      splitLine: {
        lineStyle: { type: "dashed", color: "#909399" },
      },
    },
    series: {
      data: [],
      type: "bar",
      barWidth: 50,
      itemStyle: {
        color: (param) => getNationColor(param.name),
      },
    },
  };

  const data = gridTrajectories.get(grid) ?? [];

  for (const d of data) {
    const { nation } = d;
    const i = option.xAxis.data.indexOf(nation);

    if (i >= 0) {
      option.series.data[i]++;
    } else {
      option.xAxis.data.push(nation);
      option.series.data.push(1);
    }
  }

  return option;
});
</script>

<template>
  <EChartPanel :option="option" />
</template>

<style lang="scss" scoped></style>
