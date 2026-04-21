<script setup>
import { computed } from "vue";
import { ElTag } from "element-plus";

const { data } = defineProps({ data: Object });

const nationColor = computed(() => (nation) => {
  switch (nation) {
    case "中国":
      return "danger";
    case "日本":
      return "warning";
    case "台湾":
      return "success";
    case "美国":
      return "primary";
    default:
      return "info";
  }
});
</script>

<template>
  <div class="item">
    <div class="content">
      <div class="name">
        <el-tag :type="nationColor(data.nation)" size="small">
          {{ data.nation }}
        </el-tag>
        {{ data.key }}
      </div>

      <div class="tags">
        <el-tag type="info"> {{ data.type }} </el-tag>
        <el-tag type="info"> {{ data.kind }} </el-tag>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.item {
  position: relative;
  display: flex;
  padding: 10px;
  gap: 12px;
  cursor: pointer;
  border-radius: 4px;
  background: #fffa;
  flex: 1;

  &:hover,
  &.selected {
    background: #fff;
  }

  .content {
    display: flex;
    flex-direction: column;
    gap: 6px;
    justify-content: center;
    flex: 1;

    .name {
      font-size: 15px;
      font-weight: bold;
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--el-text-color-primary);
    }

    .tags {
      position: relative;
      display: flex;
      gap: 4px;
    }
  }
}
</style>
