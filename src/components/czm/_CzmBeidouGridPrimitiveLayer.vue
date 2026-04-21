<script setup>
import { watch, onMounted, onUnmounted } from "vue";
import {
  PolylineCollection,
  Cartesian3,
  Material,
  Color,
  Math as CzmMath,
  Cartesian2,
  Cartographic,
} from "cesium";
import { throttle } from "lodash-es";
import { getGridLevelStep } from "./beidou-grid-2d";
import { useCzmMap } from "./useCzmMap";

const {
  selectedColor = "#009E0F",
  lineColor = "rgba(255,120,0,0.7)",
  lineWidth = 1,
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

const blockSize = 2000;
const polylineCollections = [];
const polylines = [];
const freePolylines = [];
const pendingUpdateData = [];

watch(viewerRef, (viewer, oldViewer) => {
  destroyLayer(oldViewer);
  initLayer(viewer);
});

onMounted(() => {
  initLayer(viewerRef.value);
});
onUnmounted(() => {
  destroyLayer(viewerRef.value);
});

function onPreRender() {
  const viewer = viewerRef.value;
  if (viewer) {
    const len = pendingUpdateData.length;
    while (pendingUpdateData.length > 0) {
      const data = pendingUpdateData.shift();

      if (freePolylines.length === 0) {
        addNewBillboardBlock(viewer);
      }

      let polyline = polylines.length > len ? polylines.pop() : undefined;
      if (!polyline) {
        polyline = freePolylines.shift();
        polyline.show = true;
      }

      polyline.positions = Cartesian3.fromDegreesArray(data);
      polyline.width = lineWidth;

      if (lineDash) {
        polyline.material = Material.fromType("PolylineDash", {
          color: Color.fromCssColorString(lineColor),
          gapColor: Color.TRANSPARENT,
          dashLength: 16.0,
          dashPattern: 255,
        });
      } else {
        polyline.material = Material.fromType("Color", {
          color: Color.fromCssColorString(lineColor),
        });
      }

      polylines.unshift(polyline);
    }

    if (len > 0 && polylines.length > len) {
      for (let i = len; i < polylines.length; i++) {
        polylines[i].show = false;
        polylines[i].positions = [Cartesian3.ZERO];
      }
    }
  }
}

const throttleUpdateData = throttle((rect) => updateData(rect), 500);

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

    const rect = getViewRectangle(viewerRef.value);
    throttleUpdateData(rect);
  }
}

function updateData(rect) {
  const [stepLon, stepLat] = getGridLevelStep(rect ? level.value : 1);
  let minLng = -180;
  let minLat = -90;
  let maxLng = 180;
  let maxLat = 90;
  let trail = 0;
  if (rect) {
    trail = 1;
    minLng = rect.west;
    maxLng = rect.east;
    minLat = rect.south;
    maxLat = rect.north;
  }

  const minCol = Math.floor(minLng / stepLon) - trail;
  const maxCol = Math.floor(maxLng / stepLon) + trail;

  const minRow = Math.floor(minLat / stepLat) - trail;
  const maxRow = Math.floor(maxLat / stepLat) + trail;

  pendingUpdateData.splice(0, pendingUpdateData.length);
  for (let col = minCol; col <= maxCol; col++) {
    const west = col * stepLon;

    pendingUpdateData.push([west, minLat, west, maxLat]);
  }

  for (let row = minRow; row <= maxRow; row++) {
    const south = row * stepLat;
    pendingUpdateData.push([minLat, south, maxLat, south]);
  }

  // for (let col = minCol; col <= maxCol; col++) {
  //   for (let row = minRow; row <= maxRow; row++) {
  //     const west = col * stepLon;
  //     const east = west + stepLon;

  //     const south = row * stepLat;
  //     const north = south + stepLat;

  //     pendingUpdateData.push([west, south, west, north]);
  //     pendingUpdateData.push([west, north, east, north]);
  //     // pendingUpdateData.push([east, north, east, south]);
  //   }
  // }
}

function getViewRectangle(viewer) {
  const { canvas } = viewer;

  const corners = [
    new Cartesian2(0, 0),
    new Cartesian2(canvas.clientWidth, 0),
    new Cartesian2(canvas.clientWidth, canvas.clientHeight),
    new Cartesian2(0, canvas.clientHeight),
  ];

  const positions = corners.map((p) => pickGlobe(viewer, p)).filter((p) => p);

  if (positions.length < 2) return null;

  const cartographics = positions.map((p) => Cartographic.fromCartesian(p));

  let west = Number.POSITIVE_INFINITY;
  let east = Number.NEGATIVE_INFINITY;
  let south = Number.POSITIVE_INFINITY;
  let north = Number.NEGATIVE_INFINITY;

  cartographics.forEach((c) => {
    west = Math.min(west, c.longitude);
    east = Math.max(east, c.longitude);
    south = Math.min(south, c.latitude);
    north = Math.max(north, c.latitude);
  });

  return {
    west: CzmMath.toDegrees(west),
    south: CzmMath.toDegrees(south),
    east: CzmMath.toDegrees(east),
    north: CzmMath.toDegrees(north),
  };
}

function pickGlobe(viewer, windowPosition) {
  const scene = viewer.scene;
  const ray = viewer.camera.getPickRay(windowPosition);
  return scene.globe.pick(ray, scene);
}

function addNewBillboardBlock(viewer) {
  const { scene } = viewer;
  if (scene) {
    const polylineCollection = new PolylineCollection();
    for (let j = 0; j < blockSize; j++) {
      const polyline = polylineCollection.add({
        positions: [Cartesian3.ZERO],
        width: 1,
        show: false,
      });

      freePolylines.push(polyline);
    }
    scene.primitives.add(polylineCollection);
    polylineCollections.push(polylineCollection);
  }
}

function initLayer(viewer) {
  const { scene, camera } = viewer ?? {};

  if (scene) {
    scene.preRender.addEventListener(onPreRender);
  }

  if (camera) {
    camera.changed.addEventListener(onCameraChange);
    camera.moveEnd.addEventListener(onCameraChange);
  }
}

function destroyLayer(viewer) {
  const { scene, camera } = viewer ?? {};
  if (scene) {
    scene.preRender.removeEventListener(onPreRender);
    for (const b of polylineCollections) {
      scene.primitives.remove(b);
    }

    polylineCollections.splice(0, polylineCollections.length);
    freePolylines.splice(0, freePolylines.length);
    pendingUpdateData.splice(0, pendingUpdateData.length);
  }

  if (camera) {
    camera.changed.removeEventListener(onCameraChange);
    camera.moveEnd.removeEventListener(onCameraChange);
  }
}
</script>

<template></template>

<style lang="scss" scoped></style>
