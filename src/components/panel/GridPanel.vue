<script setup>
import { onMounted, ref, computed } from "vue";
import { ElRow, ElCol, ElScrollbar } from "element-plus";
import { Cartesian3, Cartographic, Math as CzmMath } from "cesium";
import { getCodeLevel, getGridExtent } from "../czm/beidou-grid-2d";
import MapPanel from "./base/MapPanel.vue";
import { getDatasets } from "./api";
import TrajectoryItem from "./base/TrajectoryItem.vue";
import NationsForSelectedGrid from "./grid-statistics/NationsForSelectedGrid.vue";
import TargetsForSelectedGrid from "./grid-statistics/TargetsForSelectedGrid.vue";

const { selectedGrid, gridTrajectories } = defineProps({
  selectedGrid: String,
  gridTrajectories: Map,
});

const selectedTrajectories = computed(() => gridTrajectories.get(selectedGrid) ?? []);

const dtOptions = ref([]);
const gridSize = computed(() => {
  if (selectedGrid) {
    const [west, south, east, north] = getGridExtent(selectedGrid);

    const width = Cartesian3.distance(
      Cartographic.toCartesian(new Cartographic(CzmMath.toRadians(west), CzmMath.toRadians(south))),
      Cartographic.toCartesian(new Cartographic(CzmMath.toRadians(east), CzmMath.toRadians(south))),
    );

    const height = Cartesian3.distance(
      Cartographic.toCartesian(new Cartographic(CzmMath.toRadians(west), CzmMath.toRadians(south))),
      Cartographic.toCartesian(new Cartographic(CzmMath.toRadians(west), CzmMath.toRadians(north))),
    );

    return `${toLengthString(width)} X ${toLengthString(height)}`;
  }

  return "--";
});

onMounted(async () => {
  dtOptions.value = await getDatasets();
});

function toLengthString(length) {
  let output;
  if (length > 100) {
    output = `${Math.round((length / 1000) * 100) / 100} km`;
  } else {
    output = `${Math.round(length * 100) / 100} m`;
  }
  return output;
}
</script>

<template>
  <div class="grid-panel">
    <MapPanel title="网格详情">
      <div class="content">
        <div class="details">
          <el-row>
            <el-col :span="24">
              <div class="label">网格编码</div>
              <div class="value">{{ selectedGrid ?? "--" }}</div>
            </el-col>
          </el-row>

          <el-row>
            <el-col :span="16">
              <div class="label">网格大小</div>
              <div class="value">{{ gridSize }}</div>
            </el-col>

            <el-col :span="8">
              <div class="label">网格层级</div>
              <div class="value">{{ selectedGrid ? getCodeLevel(selectedGrid) : "--" }}</div>
            </el-col>
          </el-row>

          <div v-if="selectedTrajectories.length > 0" class="label" style="margin-top: 8px">
            {{ `网格轨迹列表（数量：${selectedTrajectories.length} 个）` }}
          </div>
        </div>

        <div class="scroll-content" v-if="selectedTrajectories.length > 0">
          <el-scrollbar>
            <div class="list">
              <TrajectoryItem v-for="d in selectedTrajectories" :key="d.id" :data="d" />
            </div>
          </el-scrollbar>
        </div>
      </div>
    </MapPanel>

    <div
      class="charts-content"
      v-motion-slide-visible-once-right
      v-if="selectedTrajectories.length > 0"
    >
      <NationsForSelectedGrid :gridTrajectories="gridTrajectories" :grid="selectedGrid" />
      <TargetsForSelectedGrid :gridTrajectories="gridTrajectories" :grid="selectedGrid" />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.grid-panel {
  position: relative;
  display: flex;
  flex-flow: column;
  gap: 24px;
  overflow: hidden;

  .charts-content {
    position: relative;
    display: flex;
    flex-flow: column;
    gap: 24px;
  }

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

      .details {
        position: relative;
        padding: 12px;
        font-size: 14px;
        .label {
          color: var(--el-text-color-regular);
        }

        .value {
          font-weight: bold;
          color: var(--el-text-color-primary);
          white-space: nowrap;
        }
      }

      .scroll-content {
        position: relative;
        flex: 1 1 auto;
        overflow: hidden;
        min-height: 100px;

        .list {
          position: relative;
          display: flex;
          flex-flow: column;
          gap: 12px;
          padding: 0 12px;
        }
      }
    }
  }
}
</style>
