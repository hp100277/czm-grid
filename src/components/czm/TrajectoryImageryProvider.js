import { GeographicTilingScheme, Event } from "cesium";

function TrajectoryImageryProvider(options = {}) {
  this._tileSize = options.tileSize ?? 256;
  this._onRequestImage = options.onRequestImage;
  this._tilingScheme = new GeographicTilingScheme({ ellipsoid: options.ellipsoid });
  this._errorEvent = new Event();
  this._ready = true;
}

Object.defineProperties(TrajectoryImageryProvider.prototype, {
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

TrajectoryImageryProvider.prototype.requestImage = function (x, y, zoom) {
  const rect = this._tilingScheme.tileXYToRectangle(x, y, zoom);
  const level = this._zoomToLevel(zoom);
  if (this._onRequestImage) this._onRequestImage(rect, level);

  const canvas = document.createElement("canvas");
  canvas.width = this._tileSize;
  canvas.height = this._tileSize;
  return Promise.resolve(canvas);
};

TrajectoryImageryProvider.prototype._zoomToLevel = function (zoom) {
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

export default TrajectoryImageryProvider;
