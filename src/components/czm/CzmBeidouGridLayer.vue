<script setup>
import { watch, onMounted, onUnmounted } from "vue";
import {
  Cartographic,
  Cartesian3,
  ImageryLayer,
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  Math as CzmMath,
  CustomDataSource,
  Entity,
  Rectangle,
  Color,
} from "cesium";
import { useCzmMap } from "./useCzmMap";
import BeidouGridImageryProvider from "./BeidouGridImageryProvider";
import { encode, getGridExtent } from "./beidou-grid-2d";

const {
  selectedColor = "#009E0F",
  lineColor,
  lineWidth,
  lineDash,
} = defineProps({
  lineColor: String,
  lineWidth: Number,
  lineDash: Array,
  selectedColor: String,
});

const level = defineModel("level", { default: 1 });
const selected = defineModel("selected");

const { viewerRef } = useCzmMap();

let source = null;
let handler = null;
let layer = null;
let provider = null;

watch(viewerRef, (viewer, oldViewer) => {
  destroyLayer(oldViewer);
  destroyCameraChange(oldViewer);
  destroyGridSelectHandler(oldViewer);
  initLayer(viewer);
  initCameraChange(viewer);
  initGridSelectHandler(viewer);
});

watch(selected, (code) => {
  if (source) {
    source.entities.removeAll();

    const extent = getGridExtent(code);

    if (extent) {
      const entity = new Entity({
        rectangle: {
          coordinates: new Rectangle(...extent.map((v) => CzmMath.toRadians(v))),
          material: Color.fromCssColorString(selectedColor).withAlpha(0.5),
        },
      });

      source.entities.add(entity);
    }
  }
});

watch(level, (val) => {
  if (provider && provider.gridLevel !== val) {
    const { scene, camera, canvas } = viewerRef.value ?? {};
    if (camera) {
      let zoom = 0;

      if (val === 1) zoom = 4;
      else if (val === 2) zoom = 6;
      else if (val === 3) zoom = 9;
      else if (val === 4) zoom = 13;
      else if (val === 5) zoom = 15;
      else if (val === 6) zoom = 17;
      else if (val === 7) zoom = 20;
      else if (val === 8) zoom = 23;
      else if (val === 9) zoom = 26;
      else if (val === 10) zoom = 27;

      const { longitude, latitude } = camera.positionCartographic;
      const ellipsoid = scene.globe.ellipsoid;
      const cosLat = Math.cos(latitude);
      const height =
        (Math.PI * ellipsoid.maximumRadius * canvas.clientHeight) /
        (128 * Math.pow(2, zoom - 1) * cosLat);

      camera.setView({
        destination: Cartesian3.fromRadians(longitude, latitude, height),
      });
    }
  }
});

onMounted(() => {
  initLayer(viewerRef.value);
  initCameraChange(viewerRef.value);
  initGridSelectHandler(viewerRef.value);
});

onUnmounted(() => {
  destroyLayer(viewerRef.value);
  destroyCameraChange(viewerRef.value);
  destroyGridSelectHandler(viewerRef.value);
});

function initLayer(viewer) {
  const { imageryLayers } = viewer ?? {};

  if (imageryLayers) {
    provider = new BeidouGridImageryProvider({
      // debug: true,
      lineWidth,
      lineColor,
      lineDash,
      gridLevel: 1,
    });
    layer = new ImageryLayer(provider);
    layer.show = true;
    layer.name = "Beidou Grid";
    imageryLayers.add(layer);
  }
}

function destroyLayer(viewer) {
  const { imageryLayers } = viewer ?? {};
  if (imageryLayers && layer) {
    imageryLayers.remove(layer, true);
  }
}

function onCameraMoveStart() {
  // if (layer && provider) {
  //   layer.show = false;
  // }
}

function renderGrid(val) {
  provider.gridLevel = val;

  setTimeout(() => {
    if (layer && provider) {
      layer.show = false;

      requestAnimationFrame(() => {
        layer.show = true;
      });
    }
  }, 0);
}

function onCameraMoveEnd() {
  const { scene, camera, canvas } = viewerRef.value ?? {};

  if (scene && camera && canvas) {
    const ellipsoid = scene.globe.ellipsoid;
    const height = camera.positionCartographic.height;
    const latitude = camera.positionCartographic.latitude;
    const metersPerPixel = (height * Math.cos(latitude)) / canvas.clientHeight;
    const zoom = Math.ceil(
      Math.log2((2 * Math.PI * ellipsoid.maximumRadius) / (256 * metersPerPixel)),
    );

    let val = 1;
    if (zoom >= 27) val = 10;
    else if (zoom >= 24) val = 9;
    else if (zoom >= 21) val = 8;
    else if (zoom >= 18) val = 7;
    else if (zoom >= 16) val = 6;
    else if (zoom >= 14) val = 5;
    else if (zoom >= 10) val = 4;
    else if (zoom >= 7) val = 3;
    else if (zoom >= 5) val = 2;

    renderGrid(val);

    level.value = val;
  }
}

function initCameraChange(viewer) {
  if (viewer) {
    viewer.camera.changed.addEventListener(onCameraMoveStart);
    viewer.camera.moveEnd.addEventListener(onCameraMoveEnd);
  }
}

function destroyCameraChange(viewer) {
  if (viewer) {
    viewer.camera.changed.removeEventListener(onCameraMoveStart);
    viewer.camera.moveEnd.removeEventListener(onCameraMoveEnd);
  }
}

function initGridSelectHandler(viewer) {
  if (viewer) {
    source = new CustomDataSource("beidou-grid-selected");
    viewer.dataSources.add(source);

    const { scene } = viewer;
    handler = new ScreenSpaceEventHandler(scene.canvas);

    handler.setInputAction((evt) => {
      const position = scene.camera.pickEllipsoid(evt.position);
      if (position) {
        const { longitude, latitude } = Cartographic.fromCartesian(position);
        const lng = CzmMath.toDegrees(longitude);
        const lat = CzmMath.toDegrees(latitude);

        selected.value = encode({ lngDegree: lng, latDegree: lat }, level.value);
      }
    }, ScreenSpaceEventType.LEFT_CLICK);
  }
}

function destroyGridSelectHandler(viewer) {
  handler?.destroy();
  handler = null;

  if (viewer && source) {
    viewer.dataSources.remove(source);
  }
  source = null;
}
</script>

<template></template>

<style scoped></style>
