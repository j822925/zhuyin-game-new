import test from 'node:test';
import assert from 'node:assert/strict';
import {drawIslandLandscape} from '../adventure-island-sea.js';
import {islandCamera, islandZoomLimits} from '../adventure-map-zoom.js';

test('full-island view fits the coast and paints to every edge without moving landmarks', () => {
  let requested = 0;
  const OriginalImage = globalThis.Image;
  globalThis.Image = class {
    naturalWidth = 1254;
    naturalHeight = 1254;
    complete = true;
    set src(url) { assert.match(url, /xiyu-outer-sea/); requested++; }
  };
  try {
    const size = {width: 5760, height: 3840};
    const map = {}, calls = [];
    const context = {drawImage: (...args) => calls.push(args)};
    drawIslandLandscape(context, map, {camera: {x: 100, y: 100, scale: .8}, width: 900, height: 650}, size);
    assert.equal(requested, 0);
    for (const [width,height] of [[1024,700],[768,1024],[1800,300],[320,1024],[1200,800]]) {
      calls.length = 0;
      const scale = islandZoomLimits(width,height).min;
      const camera = islandCamera({x:0,y:0,scale},width,height);
      drawIslandLandscape(context,map,{width,height,camera},size);
      assert.deepEqual(calls[0], [map,0,0,size.width,size.height]);
      assert.ok(Math.min(width-size.width*scale,height-size.height*scale) < .001);
      const frame = calls.slice(1).map(args=>args.slice(-4));
      for (const u of [.002,.998]) for (const v of [.002,.998]) {
        const x = camera.x+width*u/scale, y = camera.y+height*v/scale;
        const covered = [[0,0,size.width,size.height],...frame].some(([l,t,w,h])=>x>=l&&x<=l+w&&y>=t&&y<=t+h);
        assert.ok(covered,'unpainted corner at '+width+'×'+height);
      }
    }
    assert.equal(requested,1);
  } finally {
    if (OriginalImage) globalThis.Image=OriginalImage;
    else delete globalThis.Image;
  }
});
