<script setup>
import { watch, ref, onMounted } from "vue";
import { ElSelect, ElOption } from "element-plus";
import { getTrajectories, getDatasets } from "../panel/api";
import MapPanel from "./base/MapPanel.vue";
import NationsForViewGrid from "./grid-statistics/NationsForViewGrid.vue";
import TargetsForViewGrid from "./grid-statistics/TargetsForViewGrid.vue";

const { gridTrajectories } = defineProps({
  gridTrajectories: Map,
});

const selectedDataset = defineModel("selectedDataset", { default: () => [] });

const dtOptions = ref([]);
const viewData = ref(new Map());

watch(selectedDataset, async (val, oldVal = []) => {
  const delIds = oldVal.filter((d) => !val.includes(d));
  for (const id of delIds) {
    viewData.value.delete(id);
  }

  const newIds = val.filter((d) => !oldVal.includes(d));
  for (const id of newIds) {
    const data = await getTrajectories(id);
    const items = [];

    for (const { nation, type, kind } of data) {
      items.push({ nation, type, kind });
    }

    const { name = id } = dtOptions.value.find((d) => d.id === id) ?? {};
    viewData.value.set(id, { name, items });
  }
});

onMounted(async () => {
  dtOptions.value = await getDatasets();
});
</script>

<template>
  <div class="grid-statistics-panel">
    <MapPanel title="网格数据集">
      <div class="content">
        <div class="header">
          <el-select v-model="selectedDataset" multiple placeholder="请选择数据集">
            <el-option
              v-for="item in dtOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </div>
      </div>
    </MapPanel>

    <div class="charts-content" v-motion-slide-visible-once-left v-if="selectedDataset.length > 0">
      <NationsForViewGrid :data="viewData" :gridTrajectories="gridTrajectories" />
      <TargetsForViewGrid :data="viewData" :gridTrajectories="gridTrajectories" />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.grid-statistics-panel {
  position: relative;
  display: flex;
  flex-flow: column;
  gap: 24px;
  .app-map-panel {
    display: flex;
    .content {
      position: relative;
      overflow: hidden;
      flex: 1;
      z-index: 0;
      display: flex;
      flex-flow: column;
      padding-bottom: 12px;

      .header {
        position: relative;
        padding: 12px;
      }
    }
  }

  .charts-content {
    position: relative;
    display: flex;
    flex-flow: column;
    gap: 24px;
  }
}
</style>
