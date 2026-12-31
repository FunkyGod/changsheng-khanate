import assert from 'node:assert/strict';import {segmentDistance,coverageIntervals,overlapLength,padReview} from './lib/geometry.mjs';
// Known geometric answers, independent of game implementation and data.
assert.equal(segmentDistance([3,4],[0,0],[6,0]),4);
assert.equal(segmentDistance([9,4],[0,0],[6,0]),5);
const a=coverageIntervals([10,0],5,[[0,0],[20,0]]);assert.equal(a.reduce((n,i)=>n+i.length,0),10);
assert.equal(coverageIntervals([10,5],5,[[0,0],[20,0]]).length,0); // tangent touches no length
assert.equal(overlapLength(a,coverageIntervals([14,0],5,[[0,0],[20,0]])),6);
const pads=padReview([[0,0],[20,0]],6,[{id:'offroad',x:10,y:9,radius:5},{id:'onroad',x:10,y:0,radius:5}],15);
assert.equal(pads[0].clearance,1);assert.equal(pads[1].clearance,-8);
console.log('Geometry harness self-check: PASS (not a product/new-build test)');
