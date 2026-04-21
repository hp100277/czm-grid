<script setup>
import { ElSlider } from "element-plus";

const level = defineModel("value");

const marks = {
  1: "1级",
  2: "2级",
  3: "3级",
  4: "4级",
  5: "5级",
  6: "6级",
  7: "7级",
  8: "8级",
  9: "9级",
  10: "10级",
};
</script>

<template>
  <div class="zoom-slider">
    <el-slider v-model="level" vertical :marks="marks" :min="1" :max="10" :show-tooltip="false" />
  </div>
</template>

<style lang="scss" scoped>
.zoom-slider {
  position: relative;
  display: flex;
  align-items: center;
  background-color: #fffa;
  padding: 32px 0px 32px 32px;
  border-radius: 6px;

  .el-slider {
    position: relative;
    height: 100%;

    &::v-deep(.el-slider__marks) {
      --el-color-info: var(--el-color-primary);
      position: relative;
      margin-left: -64px;
    }
  }
}
</style>
