<script setup lang="ts">
import { ElSpace } from "element-plus";
const { title } = defineProps({ title: String });
</script>

<template>
  <div class="app-map-panel">
    <div class="container">
      <el-space :wrap="false" class="header" justify="space-between">
        <div class="title">{{ title }}</div>
        <el-space :wrap="false">
          <slot name="action" />
        </el-space>
      </el-space>
      <slot />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.app-map-panel {
  position: relative;
  overflow: hidden;
  pointer-events: none;
  z-index: 9;

  .container {
    position: relative;
    width: 320px;
    background: #fffa;
    backdrop-filter: blur(4px);
    z-index: 9;
    border-radius: 6px;
    display: flex;
    flex-flow: column nowrap;
    overflow: hidden;
    pointer-events: all;
    max-height: 100%;

    .header {
      position: relative;
      z-index: 0;
      padding: 12px 12px 10px 12px;
      background: #fffa;
      color: var(--el-text-color-primary);

      .title {
        font-size: 16px;
        font-weight: bold;
      }
    }
  }
}
</style>
