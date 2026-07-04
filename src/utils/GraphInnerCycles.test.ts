import { calculateInnerCycles, isClockWiseOrder } from './GraphInnerCycles';
import { List } from 'immutable';
import { Point } from '../types/PointAsArray';

describe('GraphInnerCycles', () => {
  describe('calculateInnerCycles', () => {
it('should return an empty List when given an empty verticesArray and edgesArray', () => {
  const verticesArray: any[] = [];
  const edgesArray: any[] = [];

  const result = calculateInnerCycles(verticesArray, edgesArray);

  expect(result).toEqual(List());
  expect(result.size).toBe(0);
});
it('should correctly identify and return inner cycles for a simple triangle graph', () => {
  const verticesArray: any = [0, 1, 2];
  const edgesArray: any = [[0, 1], [1, 2], [2, 0]];

  const result = calculateInnerCycles(verticesArray, edgesArray);

  expect(result.size).toBe(1);
  expect(result.get(0)).toEqual([0, 1, 2]);
});
it('should handle a complex graph with multiple interconnected cycles', () => {
  const vertices: any = [0, 1, 2, 3, 4, 5, 6];
  const edges: any = [
    [0, 1], [1, 2], [2, 3], [3, 0],  // Outer cycle
    [1, 4], [2, 4], [4, 5], [5, 6], [6, 1]  // Inner cycles
  ];

  const result = calculateInnerCycles(vertices, edges);

  expect(result.size).toBe(3);
  expect(result.toJS()).toEqual(
    expect.arrayContaining([
      [0, 1, 2, 3],
      [1, 2, 4],
      [1, 4, 5, 6]
    ])
  );
});
it('should return an empty List when the graph has no cycles', () => {
  const verticesArray: any = [0, 1, 2, 3];
  const edgesArray: any = [[0, 1], [1, 2], [2, 3]];

  const result = calculateInnerCycles(verticesArray, edgesArray);

  expect(result).toEqual(List());
  expect(result.size).toBe(0);
});
it('should correctly process a graph with self-loops', () => {
  const verticesArray: any = [0, 1, 2, 3];
  const edgesArray: any = [[0, 1], [1, 2], [2, 3], [3, 0], [1, 1]];  // [1, 1] is a self-loop

  const result = calculateInnerCycles(verticesArray, edgesArray);

  expect(result.size).toBe(1);
  expect(result.get(0)).toEqual([0, 1, 2, 3]);
});
it('should correctly process a graph with disconnected components', () => {
  const verticesArray: any = [0, 1, 2, 3, 4, 5];
  const edgesArray: any = [
    [0, 1], [1, 2], [2, 0],  // First component (triangle)
    [3, 4], [4, 5], [5, 3]   // Second component (triangle)
  ];

  const result = calculateInnerCycles(verticesArray, edgesArray);

  expect(result.size).toBe(2);
  expect(result.toJS()).toEqual(
    expect.arrayContaining([
      [0, 1, 2],
      [3, 4, 5]
    ])
  );
});
  });

  describe('isClockWiseOrder', () => {
it('should correctly identify clockwise order for a simple triangle', () => {
  const clockwiseTriangle = List([
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 1, y: 2 }
  ]);

  const result = isClockWiseOrder(clockwiseTriangle);

  expect(result).toBe(true);
});
  });
});
