<script setup>
import { computed, inject } from "vue";
import { use } from "echarts/core";
import { BarChart } from "echarts/charts";
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  DatasetComponent,
} from "echarts/components";
import EChartPanel from "../base/EChartPanel.vue";

const { data } = defineProps({ data: Map, gridTrajectories: Map });

use([BarChart, TitleComponent, TooltipComponent, GridComponent, DatasetComponent]);

const getNationColor = inject("getNationColor");

const option = computed(() => {
  const option = {
    title: {
      text: `网格数据集国籍`,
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
    dataset: {
      dimensions: ["dataset"],
      source: [],
    },
    series: [],
  };

  for (const [, { name, items }] of data) {
    const src = { dataset: name };

    for (const { nation } of items) {
      if (src[nation] === undefined) {
        src[nation] = 1;

        if (!option.dataset.dimensions.includes(nation)) option.dataset.dimensions.push(nation);
      } else {
        src[nation]++;
      }
    }
    option.dataset.source.push(src);
  }

  for (const name of option.dataset.dimensions) {
    if (name !== "dataset") {
      for (const src of option.dataset.source) {
        if (src[name] === undefined) src[name] = 0;
      }
      option.series.push({
        type: "bar",
        barMaxWidth: 50,
        barMinWidth: 30,
        itemStyle: {
          color: (param) => getNationColor(param.seriesName),
        },
      });
    }
  }

  return option;
});
</script>

<template>
  <EChartPanel :option="option" />
</template>

<style lang="scss" scoped></style>
