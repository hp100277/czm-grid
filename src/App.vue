<script setup>
import { ref, provide } from "vue";
import CzmMap from "./components/czm/CzmMap.vue";
import CzmBeidouGridLayer from "./components/czm/CzmBeidouGridLayer.vue";
import CzmBeidouGridLevelSlider from "./components/czm/CzmBeidouGridLevelSlider.vue";
import GridPanel from "./components/panel/GridPanel.vue";
import GridStatisticsPanel from "./components/panel/GridStatisticsPanel.vue";
import CzmTrajectoryLayer from "./components/czm/CzmTrajectoryLayer.vue";

const gridLevel = ref(1);
const grid = ref();
const selectedDataset = ref([]);
const gridTrajectories = ref(new Map());

provide("getNationColor", getNationColor);

function getNationColor(nation) {
  switch (nation) {
    case "中国":
      return "#ef4444";
    case "英国":
      return "#d946ef";
    case "日本":
      return "#f97316";
    case "俄罗斯":
      return "#14b8a6";
    case "台湾":
      return "#22c55e";
    case "美国":
      return "#3b82f6";
  }
}
</script>

<template>
  <CzmMap>
    <CzmBeidouGridLayer v-model:level="gridLevel" v-model:selected="grid" />

    <CzmTrajectoryLayer :dataset="selectedDataset" :gridTrajectories="gridTrajectories" />

    <CzmBeidouGridLevelSlider v-model:value="gridLevel" />

    <GridPanel :selectedGrid="grid" :gridTrajectories="gridTrajectories" />

    <GridStatisticsPanel
      v-model:selectedDataset="selectedDataset"
      :gridTrajectories="gridTrajectories"
      :selectedGrid="grid"
    />
  </CzmMap>
</template>

<style lang="scss" scoped>
.czmmap {
  position: absolute;
  inset: 0;

  .zoom-slider {
    position: absolute;
    left: 24px;
    top: 24px;
    bottom: 24px;
    z-index: 99;
  }

  .grid-panel {
    position: absolute;
    right: 24px;
    top: 24px;
    bottom: 24px;
    z-index: 99;
  }

  .grid-statistics-panel {
    position: absolute;
    top: 24px;
    bottom: 24px;
    left: 120px;
    z-index: 99;
  }
}
</style>
