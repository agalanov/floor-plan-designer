import { Graph } from './Graph';
import { getEdgesOfSubgraphs } from './GetEdgesOfSubgraphs';
import graphCycles from './GraphCycles';
import {List} from 'immutable';
import { Point } from '../types/PointAsArray';

export function calculateInnerCycles(verticesArray: any, edgesArray: any) {
  let innerCycles = List();

  let graph: any = new Graph(verticesArray.length);
  
  edgesArray.forEach((line: any) => {
    graph.addEdge(line[0], line[1]);
    graph.addEdge(line[1], line[0]);
  });

  graph.BCC();

  let subgraphs = graph.subgraphs.filter((subgraph: any) => subgraph.length >= 3);
  let edgesOfSubgraphsArray = getEdgesOfSubgraphs(subgraphs, graph);

  let edges: any[] = [];
  edgesOfSubgraphsArray.forEach((es: any) => {
    es.forEach((edge: any) => edges.push(edge))
  });

  let cycles = graphCycles(verticesArray, edges);
  cycles.v_cycles.forEach((cycle: any) => {
    cycle.shift();
    innerCycles = innerCycles.push(cycle);
  });

  return innerCycles;
}

export function isClockWiseOrder(innerCycleWithCoords) {
  // See: https://stackoverflow.com/a/1165943 and http://blog.element84.com/polygon-winding.html

  let i = 0;
  let twiceEnclosedArea = 0;
  let size = innerCycleWithCoords.size;

  for (i = 0; i < size; i++) {

    let { x: x1, y: y1 } = innerCycleWithCoords.get(i);
    let { x: x2, y: y2 } = innerCycleWithCoords.get((i + 1) % size);

    twiceEnclosedArea += (x2 - x1) * (y2 + y1);
  }

  return twiceEnclosedArea > 0;
}
