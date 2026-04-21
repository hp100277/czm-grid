<script setup>
import { watch, onMounted, onUnmounted } from "vue";
import {
  Cartographic,
  Cartesian3,
  Cartesian2,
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
import { encode, getGridExtent, getCodeLevel } from "./beidou-grid-2d";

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

watch(viewerRef, (viewer, oldViewer) => {
  destroyLayer(oldViewer);
  destroyHandler();
  destroySource(oldViewer);
  // destroyCameraChange(oldViewer);
  initLayer(viewer);
  initHandler(viewer);
  initSource(viewer);
  // initCameraChange(viewer);
});

watch([selected, level], ([code, lvl]) => {
  if (source) {
    source.entities.removeAll();

    if (code && getCodeLevel(code) === lvl) {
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
  }
});

let currentZoom = 0;

watch(
  level,
  (val) => {
    const { camera } = viewerRef.value ?? {};
    if (camera) {
      if (val === 1 && currentZoom >= 0 && currentZoom < 4) return;
      else if (val === 2 && currentZoom >= 4 && currentZoom < 7) return;
      else if (val === 3 && currentZoom >= 7 && currentZoom < 9) return;
      else if (val === 4 && currentZoom >= 9 && currentZoom < 13) return;
      else if (val === 5 && currentZoom >= 13 && currentZoom < 14) return;
      else if (val === 6 && currentZoom >= 14 && currentZoom < 18) return;
      else if (val === 7 && currentZoom >= 18 && currentZoom < 20) return;
      else if (val === 8 && currentZoom >= 20 && currentZoom < 23) return;
      else if (val === 9 && currentZoom >= 23 && currentZoom < 25) return;
      else if (val === 10 && currentZoom >= 25) return;

      let zoom = 3;
      if (val === 1) zoom = 3;
      else if (val === 2) zoom = 6;
      else if (val === 3) zoom = 8;
      else if (val === 4) zoom = 12;
      else if (val === 5) zoom = 13;
      else if (val === 6) zoom = 17;
      else if (val === 7) zoom = 19;
      else if (val === 8) zoom = 22;
      else if (val === 9) zoom = 24;
      else if (val === 10) zoom = 26;

      if (zoom !== undefined) {
        const { longitude, latitude } = camera.positionCartographic;
        camera.setView({
          destination: Cartesian3.fromRadians(longitude, latitude, zoomToHeight(zoom)),
        });
      }
    }
  },
  { immediateL: true },
);

onMounted(() => {
  initLayer(viewerRef.value);
  initHandler(viewerRef.value);
  initSource(viewerRef.value);
  // initCameraChange(viewerRef.value);
});

onUnmounted(() => {
  destroyLayer(viewerRef.value);
  destroyHandler();
  destroySource(viewerRef.value);
  // destroyCameraChange(viewerRef.value);
});

function initLayer(viewer) {
  const { imageryLayers, canvas, camera, scene } = viewer ?? {};
  if (imageryLayers) {
    const provider = new BeidouGridImageryProvider({
      debug: true,
      lineWidth,
      lineColor,
      lineDash,
      onRequestImage(rect, vZoom, vLevel) {
        level.value = vLevel;
        currentZoom = vZoom;
      },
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

function initHandler(viewer) {
  if (viewer) {
    const { scene } = viewer;
    handler = new ScreenSpaceEventHandler(scene.canvas);

    handler.setInputAction((evt) => {
      const position = scene.camera.pickEllipsoid(evt.position);
      if (position) {
        const { longitude, latitude } = Cartographic.fromCartesian(position);
        let lng = CzmMath.toDegrees(longitude);
        const lat = CzmMath.toDegrees(latitude);
        if (Math.abs(lng) > 360) {
          lng = lng % 360;
        }

        if (lng < 0) lng += 360;
        selected.value = encode({ lngDegree: lng, latDegree: lat }, level.value);
      }
    }, ScreenSpaceEventType.LEFT_CLICK);
  }
}

function destroyHandler() {
  handler?.destroy();
  handler = null;
}

function initSource(viewer) {
  if (viewer) {
    source = new CustomDataSource("beidou-grid-selected");
    viewer.dataSources.add(source);
  }
}

function destroySource(viewer) {
  if (viewer && source) {
    viewer.dataSources.remove(source);
  }
  source = null;
}

function onCameraChange() {
  const { scene, camera } = viewerRef.value ?? {};

  if (scene && camera) {
    const ellipsoid = scene.globe.ellipsoid;
    const height = camera.positionCartographic.height;

    const latitude = camera.positionCartographic.latitude;

    const metersPerPixel = (height * Math.cos(latitude)) / scene.canvas.clientHeight;

    const zoom = Math.log2((2 * Math.PI * ellipsoid.maximumRadius) / (256 * metersPerPixel));

    let val = 1;
    if (zoom >= 25) val = 10;
    else if (zoom >= 23) val = 9;
    else if (zoom >= 20) val = 8;
    else if (zoom >= 18) val = 7;
    else if (zoom >= 14) val = 6;
    else if (zoom >= 13) val = 5;
    else if (zoom >= 9) val = 4;
    else if (zoom >= 7) val = 3;
    else if (zoom >= 4) val = 2;

    level.value = val;
    currentZoom = Math.floor(zoom);
  }
}

function initCameraChange(viewer) {
  if (viewer) {
    viewer.camera.changed.addEventListener(onCameraChange);
    viewer.camera.moveEnd.addEventListener(onCameraChange);
  }
}

function destroyCameraChange(viewer) {
  if (viewer) {
    viewer.camera.changed.removeEventListener(onCameraChange);
    viewer.camera.moveEnd.removeEventListener(onCameraChange);
  }
}

const HEIGHT_LEVEL = 20; // 约 0 级
const HEIGHT_MAX = 2e7; // 约 0 级
const HEIGHT_MIN = 100; // 约 20 级
function heightToZoom(h) {
  const ratio =
    (Math.log(HEIGHT_MAX) - Math.log(h)) / (Math.log(HEIGHT_MAX) - Math.log(HEIGHT_MIN));
  return ratio * HEIGHT_LEVEL;
}
function zoomToHeight(lvl) {
  const ratio = lvl / HEIGHT_LEVEL;
  const val = HEIGHT_MAX * Math.pow(HEIGHT_MIN / HEIGHT_MAX, ratio);
  return Number(val.toFixed(1));
}
</script>

<template></template>

<style scoped></style>
