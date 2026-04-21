<script setup>
import { onMounted, ref, markRaw } from "vue";
import {
  Cartesian3,
  SceneMode,
  Viewer,
  Color,
  ScreenSpaceEventType,
  TileMapServiceImageryProvider,
  buildModuleUrl,
} from "cesium";
import { provideCzmMap } from "./useCzmMap";

const defaultCenter = [125.055297, 23.26725];
const divRef = ref();

const { viewerRef } = provideCzmMap();
onMounted(async () => {
  const viewer = new Viewer(divRef.value, {
    animation: false,
    selectionIndicator: false,
    infoBox: false,
    timeline: false,
    geocoder: false,
    homeButton: false,
    fullscreenButton: false,
    baseLayer: false,
    baseLayerPicker: false,
    creditContainer: document.createElement("div"),
    sceneMode: SceneMode.SCENE3D,
    sceneModePicker: false,
    navigationHelpButton: false,
    imageryProvider: new TileMapServiceImageryProvider({
      url: buildModuleUrl("Assets/Textures/NaturalEarthII"),
    }),
  });

  viewer.camera.setView({
    destination: Cartesian3.fromDegrees(defaultCenter[0], defaultCenter[1], 20000000),
  });

  viewer.scene.sun.show = false;
  viewer.scene.moon.show = false;
  viewer.scene.skyBox.show = false;
  viewer.scene.backgroundColor = Color.fromCssColorString("#000");

  viewer.screenSpaceEventHandler?.removeInputAction(ScreenSpaceEventType.LEFT_CLICK);
  viewer.screenSpaceEventHandler?.removeInputAction(ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
  viewer.scene.screenSpaceCameraController.enableTilt = false;

  viewerRef.value = markRaw(viewer);
});
</script>

<template>
  <div ref="divRef" class="czmmap">
    <slot />
  </div>
</template>

<style lang="scss" scoped>
.czmmap {
  position: absolute;
  inset: 0;
}
</style>
