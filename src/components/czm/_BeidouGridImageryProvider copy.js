import { GeographicTilingScheme, Event } from "cesium";
import { getGridLevelStep } from "./beidou-grid-2d";

function BeidouGridImageryProvider(options = {}) {
  this._tileSize = options.tileSize ?? 256;
  this._debug = options.debug ?? false;
  this._lineColor = options.lineColor ?? "rgba(255,120,0,0.7)";
  this._lineWidth = options.lineWidth ?? 1;
  this._lineDash = options.lineDash;
  this._onRequestImage = options.onRequestImage;

  this._tilingScheme = new GeographicTilingScheme({ ellipsoid: options.ellipsoid });
  this._errorEvent = new Event();
  this._ready = true;
}

Object.defineProperties(BeidouGridImageryProvider.prototype, {
  ready: {
    get: function () {
      return this._ready;
    },
  },

  tileWidth: {
    get: function () {
      return this._tileSize;
    },
  },

  tileHeight: {
    get: function () {
      return this._tileSize;
    },
  },

  maximumLevel: {
    get: function () {
      return undefined;
    },
  },

  minimumLevel: {
    get: function () {
      return undefined;
    },
  },

  tilingScheme: {
    get: function () {
      return this._tilingScheme;
    },
  },

  rectangle: {
    get: function () {
      return this._tilingScheme.rectangle;
    },
  },

  tileDiscardPolicy: {
    get: function () {
      return undefined;
    },
  },

  errorEvent: {
    get: function () {
      return this._errorEvent;
    },
  },

  credit: {
    get: function () {
      return undefined;
    },
  },

  hasAlphaChannel: {
    get: function () {
      return true;
    },
  },
});

BeidouGridImageryProvider.prototype.requestImage = function (x, y, zoom) {
  const rect = this._tilingScheme.tileXYToRectangle(x, y, zoom);
  const level = this._zoomToLevel(zoom);

  if (this._onRequestImage) {
    this._onRequestImage(rect, zoom, level);
  }

  const [stepLon, stepLat] = getGridLevelStep(level);
  const {
    west: minLng,
    south: minLat,
    east: maxLng,
    north: maxLat,
  } = this._tilingScheme.rectangleToNativeRectangle(rect);

  const minCol = Math.floor(minLng / stepLon) - 1;
  const maxCol = Math.floor(maxLng / stepLon) + 1;

  const minRow = Math.floor(minLat / stepLat) - 1;
  const maxRow = Math.floor(maxLat / stepLat) + 1;

  const grids = [];
  for (let col = minCol; col <= maxCol; col++) {
    for (let row = minRow; row <= maxRow; row++) {
      const west = col * stepLon;
      const east = west + stepLon;

      const south = row * stepLat;
      const north = south + stepLat;

      const xWest = ((west - minLng) / (maxLng - minLng)) * this._tileSize;
      const xEast = ((east - minLng) / (maxLng - minLng)) * this._tileSize;

      const yNorth = ((maxLat - north) / (maxLat - minLat)) * this._tileSize;
      const ySouth = ((maxLat - south) / (maxLat - minLat)) * this._tileSize;

      const grid = {
        x: xWest,
        y: yNorth,
        w: xEast - xWest,
        h: ySouth - yNorth,
      };

      grids.push(grid);
    }
  }
  const canvas = this._drawGrid(grids, { zoom, level, x, y });
  return Promise.resolve(canvas);
};

BeidouGridImageryProvider.prototype._zoomToLevel = function (zoom) {
  let level = 1;
  if (zoom >= 25) level = 10;
  else if (zoom >= 23) level = 9;
  else if (zoom >= 20) level = 8;
  else if (zoom >= 18) level = 7;
  else if (zoom >= 14) level = 6;
  else if (zoom >= 13) level = 5;
  else if (zoom >= 9) level = 4;
  else if (zoom >= 7) level = 3;
  else if (zoom >= 4) level = 2;

  return level;
};

BeidouGridImageryProvider.prototype._drawGrid = function (grids, args) {
  const canvas = document.createElement("canvas");
  canvas.width = this._tileSize;
  canvas.height = this._tileSize;
  const ctx = canvas.getContext("2d");
  ctx.strokeStyle = this._lineColor;
  ctx.lineWidth = this._lineWidth;

  if (this._lineDash) ctx.setLineDash(this._lineDash);

  for (const g of grids) {
    const { x, y, w, h } = g;
    ctx.strokeRect(x, y, w, h);
  }

  if (this._debug) {
    const { level, zoom, x, y } = args;
    ctx.strokeStyle = "white";
    ctx.strokeRect(0, 0, this._tileSize, this._tileSize);
    ctx.textAlign = "center";
    ctx.font = "24px sans-serif";
    const lineHeight = 30;
    ctx.fillStyle = "white";
    const half = this._tileSize / 2;
    ctx.fillText(`level:${zoom} - ${level}`, half, half - lineHeight);
    ctx.fillText(`x: ${x}`, half, half);
    ctx.fillText(`y: ${y}`, half, half + lineHeight);
  }

  return canvas;
};

export default BeidouGridImageryProvider;
