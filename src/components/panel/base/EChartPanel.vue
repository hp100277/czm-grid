<script setup>
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import VChart from "vue-echarts";

defineProps({ option: Object });
use([CanvasRenderer]);
</script>

<template>
  <div class="echarts-panel">
    <VChart :option="option" autoresize />
  </div>
</template>

<style lang="scss" scoped>
.echarts-panel {
  position: relative;
  width: 320px;
  height: 280px;
  overflow: hidden;

  & > .echarts {
    position: relative;
    background: #fffa;
    backdrop-filter: blur(4px);
    border-radius: 6px;
    box-shadow: none;
  }
}
</style>
