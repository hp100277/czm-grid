<script setup>
import { watch, onUnmounted, inject } from "vue";
import {
  CustomDataSource,
  Entity,
  Cartesian3,
  ArcType,
  Color,
  ImageryLayer,
  Rectangle,
  Math as CzmMath,
  Cartographic,
} from "cesium";
import { getTrajectories } from "../panel/api";
import { useCzmMap } from "./useCzmMap";
import TrajectoryImageryProvider from "./TrajectoryImageryProvider";
import { getGridLevelStep, encode } from "./beidou-grid-2d";

const { dataset, gridTrajectories } = defineProps({ dataset: Array, gridTrajectories: Map });

const getNationColor = inject("getNationColor");

let layer = null;
const { viewerRef } = useCzmMap();
const loaded = new Map();
const source = new CustomDataSource();
watch(
  () => dataset,
  async (val, oldVal = []) => {
    const delIds = oldVal.filter((d) => !val.includes(d));
    removeDataset(delIds);

    const newIds = val.filter((d) => !oldVal.includes(d));
    await addDataset(newIds);

    reloadLayer();
  },
);

watch(viewerRef, (viewer, oldViewer) => {
  destroySource(oldViewer);
  destroyLayer(oldViewer);
  initSource(viewer);
  initLayer(viewer);
});

onUnmounted(() => {
  destroySource(viewerRef.value);
  destroyLayer(viewerRef.value);
});

async function addDataset(newIds) {
  const { entities } = source;
  entities.suspendEvents();

  for (const id of newIds) {
    const data = await getTrajectories(id);
    const trajs = [];
    for (const d of data) {
      const coordinates = parseWKTLineString(d.geom);
      const positions = coordinates.map((coord) => Cartesian3.fromRadians(coord[0], coord[1]));
      const entity = new Entity({
        id: d.id,
        polyline: {
          positions,
          width: 2,
          material: Color.fromCssColorString(getNationColor(d.nation)),
          clampToGround: true,
          arcType: ArcType.GEODESIC,
        },
      });

      entities.add(entity);
      trajs.push({ data: d, rect: Rectangle.fromCartesianArray(positions), coordinates });
    }

    loaded.set(id, trajs);
  }

  entities.resumeEvents();
}

function removeDataset(delIds) {
  const { entities } = source;
  entities.suspendEvents();

  for (const id of delIds) {
    const trajs = loaded.get(id) ?? [];

    for (const t of trajs) {
      entities.removeById(t.data.id);
    }

    loaded.delete(id);
  }

  entities.resumeEvents();
}

function initSource(viewer) {
  if (viewer) {
    viewer.dataSources.add(source);
  }
}

function destroySource(viewer) {
  if (viewer) {
    viewer.dataSources.remove(source);
  }
}

function reloadLayer() {
  gridTrajectories.clear();
  if (layer) {
    layer.show = false;
    requestAnimationFrame(() => {
      layer.show = true;
    });
  }
}

function initLayer(viewer) {
  const { imageryLayers } = viewer ?? {};
  if (imageryLayers) {
    const provider = new TrajectoryImageryProvider({
      onRequestImage(tileRect, level) {
        for (const [, trajs] of loaded) {
          for (const t of trajs) {
            if (Rectangle.intersection(t.rect, tileRect)) {
              const [stepLon, stepLat] = getGridLevelStep(level);
              const { west: minLng, south: minLat, east: maxLng, north: maxLat } = tileRect;

              const minCol = Math.floor(CzmMath.toDegrees(minLng) / stepLon) - 1;
              const maxCol = Math.floor(CzmMath.toDegrees(maxLng) / stepLon) + 1;

              const minRow = Math.floor(CzmMath.toDegrees(minLat) / stepLat) - 1;
              const maxRow = Math.floor(CzmMath.toDegrees(maxLat) / stepLat) + 1;

              for (let col = minCol; col <= maxCol; col++) {
                for (let row = minRow; row <= maxRow; row++) {
                  const west = col * stepLon;
                  const east = west + stepLon;

                  const south = row * stepLat;
                  const north = south + stepLat;

                  const gridRect = new Rectangle(
                    CzmMath.toRadians(west),
                    CzmMath.toRadians(south),
                    CzmMath.toRadians(east),
                    CzmMath.toRadians(north),
                  );

                  if (Rectangle.intersection(t.rect, gridRect)) {
                    if (polylineIntersectsRectangle(t.coordinates, gridRect)) {
                      const lngDegree = (west + east) / 2;
                      const latDegree = (south + north) / 2;
                      const code = encode({ lngDegree, latDegree }, level);

                      const trajs = gridTrajectories.get(code) ?? [];

                      if (!trajs.some((d) => d.id === t.data.id)) {
                        trajs.push(t.data);
                      }

                      gridTrajectories.set(code, trajs);
                    }
                  }
                }
              }
            }
          }
        }
      },
    });
    layer = new ImageryLayer(provider);
    layer.show = true;
    layer.name = "trajectory-layer";
    imageryLayers.add(layer);
  }
}

function destroyLayer(viewer) {
  const { imageryLayers } = viewer ?? {};
  if (imageryLayers && layer) {
    imageryLayers.remove(layer, true);
  }
}

function parseWKTLineString(wktString) {
  const match = wktString.match(/LINESTRING\s*\(\s*(.*?)\s*\)/i);
  if (!match) {
    throw new Error("Invalid WKT LINESTRING format");
  }

  const coordPairs = match[1].split(",");
  const coordinates = coordPairs.map((pair) => {
    const [lng, lat] = pair.trim().split(/\s+/).map(Number);
    return [CzmMath.toRadians(lng), CzmMath.toRadians(lat)];
  });

  return coordinates;
}

function isPointInRectangle(cartographic, rectangle) {
  return (
    cartographic.longitude >= rectangle.west &&
    cartographic.longitude <= rectangle.east &&
    cartographic.latitude >= rectangle.south &&
    cartographic.latitude <= rectangle.north
  );
}

function lineIntersectsRect(pos1, pos2, rect) {
  const p1 = new Cartographic(pos1[0], pos1[1]);
  const p2 = new Cartographic(pos2[0], pos2[1]);

  const minLon = Math.min(p1.longitude, p2.longitude);
  const maxLon = Math.max(p1.longitude, p2.longitude);
  const minLat = Math.min(p1.latitude, p2.latitude);
  const maxLat = Math.max(p1.latitude, p2.latitude);

  if (maxLon < rect.west || minLon > rect.east || maxLat < rect.south || minLat > rect.north) {
    return false;
  }

  // 任一端点在矩形内
  if (isPointInRectangle(p1, rect) || isPointInRectangle(p2, rect)) {
    return true;
  }

  // 与四条边求交（线段相交检测）
  const rectEdges = [
    [
      [rect.west, rect.south],
      [rect.east, rect.south],
    ],
    [
      [rect.east, rect.south],
      [rect.east, rect.north],
    ],
    [
      [rect.east, rect.north],
      [rect.west, rect.north],
    ],
    [
      [rect.west, rect.north],
      [rect.west, rect.south],
    ],
  ];

  function intersects(a, b, c, d) {
    function cross(p, q, r) {
      return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    }
    return cross(a, b, c) * cross(a, b, d) <= 0 && cross(c, d, a) * cross(c, d, b) <= 0;
  }

  const A = [p1.longitude, p1.latitude];
  const B = [p2.longitude, p2.latitude];

  return rectEdges.some(([C, D]) => intersects(A, B, C, D));
}

function polylineIntersectsRectangle(positions, rectangle) {
  for (let i = 0; i < positions.length - 1; i++) {
    if (lineIntersectsRect(positions[i], positions[i + 1], rectangle)) {
      return true;
    }
  }
  return false;
}
</script>

<template></template>

<style lang="scss" scoped></style>
