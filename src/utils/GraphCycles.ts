/**
 * UTILS
 */

import { Point } from "../types/PointAsArray";

function sub(v1: Point, v2: Point): Point {
  return [v1[0] - v2[0], v1[1] - v2[1]];
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

/**
 * CYCLES
 */

interface EVMapping {
  ev: Point;
  color: number;
  direction: number;
}

function compute_ev_mapping(EV: Point[]): EVMapping[] {
  return EV.map(ev => ({
    ev,
    color: 0,
    direction: -1
  }));
}

interface Incidence {
  index: number;
  endpoint: number;
  angle: number;
  edge: [number, number];
  position: number;
}

function compute_angle(P: Point, V: Point): number {
  const point = sub(V, P);
  const angle = Math.atan2(point[1], point[0]);
  return angle;
}

function compute_incidences(V: Point[], EV: Point[]): Incidence[][] {
  return V.map((vertex, i) => {
    const incidence: Incidence[] = [];
    EV.forEach((edge, j) => {
      let endpoint: number | undefined;
      let position: number | undefined;

      if (edge[0] === i) {
        endpoint = edge[1];
        position = 1;
      } else if (edge[1] === i) {
        endpoint = edge[0];
        position = 0;
      }

      if (endpoint !== undefined && position !== undefined) {
        incidence.push({
          index: j,
          endpoint,
          angle: compute_angle(vertex, V[endpoint]),
          edge,
          position
        });
      }
    });

    incidence.sort((i1, i2) => i2.angle - i1.angle);
    return incidence;
  });
}

interface StartEdge {
  edge: number;
  direction: number;
  position: number;
}

function get_starting_edge(
  incidences: Incidence[][],
  ev_mapping: EVMapping[]
): StartEdge | undefined {
  for (let e = 0; e < ev_mapping.length; e++) {
    if (ev_mapping[e].color < 2) {
      const direction = -1 * ev_mapping[e].direction;
      ev_mapping[e].direction = direction;
      return {
        edge: e,
        direction,
        position: direction === -1 ? 0 : 1
      };
    }
  }
  return undefined;
}

interface NextEdge {
  edge: number;
  vertex: number;
  position: number;
  direction: number;
}

function get_next_edge(
  incidences: Incidence[][],
  edge: number,
  position: number,
  EV: Point[]
): NextEdge | undefined {
  const items = incidences[EV[edge][position]];
  const n_items = items.length;
  for (let j = 0; j < n_items; j++) {
    const item = items[j];
    if (item.index === edge) {
      const out = items[mod(j + 1, items.length)];
      return {
        edge: out.index,
        vertex: out.endpoint,
        position: out.position,
        direction: out.position ? 1 : -1
      };
    }
  }
  return undefined;
}

function color(ev_mapping: EVMapping[], index: number, direction: number): void {
  ev_mapping[index].color += 1;
  ev_mapping[index].direction = direction;
}

interface CyclesResult {
  v_cycles: Point[][];
  e_cycles: Point[][];
  dir_e_cycles: number[][];
  ev_mapping: EVMapping[];
}

function find_cycles(V: Point[], EV: Point[]): CyclesResult {
  const ev_mapping = compute_ev_mapping(EV);
  const incidences = compute_incidences(V, EV);
  const V_cycles: Point[][] = [];
  const E_cycles: Point[][] = [];
  const dir_E_cycles: number[][] = [];

  let start = get_starting_edge(incidences, ev_mapping);

  while (start !== undefined) {
    const { edge, position, direction } = start;
    const V_cycle: Point[] = [
      EV[edge][(position + 1) % 2],
      EV[edge][position]
    ];
    const E_cycle: number[] = [edge];
    const dir_E_cycle: number[] = [direction];

    let next = get_next_edge(incidences, edge, position, EV);
    while (next !== undefined && next.edge !== edge) {
      V_cycle.push(next.vertex);
      E_cycle.push(next.edge);
      dir_E_cycle.push(next.direction);
      color(ev_mapping, next.edge, next.direction);
      next = get_next_edge(incidences, next.edge, next.position, EV);
    }

    E_cycles.push(E_cycle);
    V_cycles.push(V_cycle);
    dir_E_cycles.push(dir_E_cycle);

    start = get_starting_edge(incidences, ev_mapping);
  }

  return {
    v_cycles: V_cycles,
    e_cycles: E_cycles,
    dir_e_cycles: dir_E_cycles,
    ev_mapping
  };
}

function find_short_cycles_indexes(
  v_cycles: Point[][],
  e_cycles: [number, number][][]
): number[] {
  const indexes: number[] = [];
  for (let i = 0; i < e_cycles.length; i++) {
    const e_cycle = e_cycles[i];
    const v_cycle = v_cycles[i];
    if (e_cycle.length < 3 || v_cycle[0] !== v_cycle[v_cycle.length - 1]) {
      indexes.push(i);
    }
  }
  return indexes;
}

function find_inner_cycles(V: Point[], EV: Point[]) {
  const cycles = find_cycles(V, EV);
  const { v_cycles, e_cycles, dir_e_cycles, ev_mapping } = cycles;
  const short_cycles_indexes = find_short_cycles_indexes(v_cycles, e_cycles);

  // Удаляем короткие циклы
  short_cycles_indexes.sort((a, b) => b - a); // удаление с конца
  short_cycles_indexes.forEach((indx) => {
    v_cycles.splice(indx, 1);
    e_cycles.splice(indx, 1);
    dir_e_cycles.splice(indx, 1);
  });

  const rooms_values = e_cycles.map((cycle, i) =>
    cycle.map((edge, j) => {
      const dir = dir_e_cycles[i][j] > 0;
      let v1: number, v2: number;
      if (dir) {
        v1 = EV[edge][0];
        v2 = EV[edge][1];
      } else {
        v1 = EV[edge][1];
        v2 = EV[edge][0];
      }
      return (V[v2][0] - V[v1][0]) * (V[v2][1] + V[v1][1]);
    })
  );

  const rooms_sums = rooms_values.map((room) => room.reduce((a, b) => a + b, 0));
  const positive_count = rooms_sums.filter((sum) => sum > 0).length;
  const negative_count = rooms_sums.length - positive_count;

  const rm_neg = positive_count >= negative_count ? 1 : -1;

  const filteredVCycles = v_cycles.filter(
    (_, i) => rm_neg * rooms_sums[i] > 0
  );
  const filteredECycles = e_cycles.filter(
    (_, i) => rm_neg * rooms_sums[i] > 0
  );

  return {
    v_cycles: filteredVCycles,
    e_cycles: filteredECycles,
    ev_mapping
  };
}

// Экспортировать функцию по умолчанию
export default find_inner_cycles;

/**
* DATA
*/

// let V = [[0.5774, 1.0], [1.0, 1.0], [1.1547, 0.0], [1.0, 0.0], [0.0, 0.0], [0.0, 0.732], [1.0, 0.1547], [0.732, 0.0], [1.0491, 0.183], [-0.317, 0.549], [1.0, 0.268], [0.183, -0.3169], [0.5491, 1.049], [0.4642, 1.0], [0.0, -0.4226], [0.0, 1.0]]
// let EV = [[0, 1], [2, 3], [5, 4], [7, 6], [2, 8], [3, 6], [4, 9], [0, 10], [9, 5], [8, 10], [7, 11], [12, 13], [6, 8], [6, 10], [4, 7], [4, 11], [4, 14], [5, 15], [11, 14], [0, 12], [13, 15], [0, 13], [1, 10], [3, 7], [5, 13]]

// let V = [[0,0],[10,0],[10,10],[0,10], [100,100],[110,100],[110,110],[100,110], [5,0], [5,10]]
// let V = [[0,0.5],[12,-0.7],[14,14],[-2,10], [103,106],[117,98],[96,112],[104,109], [5.5,0.8], [4.8,10.5]]
// let EV = [[3,9],[9,2],[2,1],[1,8],[8,0],[0,3],[8,9]] // IT WORKS
// let EV = [[3,9],[9,2],[2,1],[1,8],[8,0],[0,3],[8,9], [5,6], [6,7], [2,5]] // IT DOESN'T WORK
// let EV = [[3,2],[2,1],[1,0],[0,3]] // IT WORKS
// let EV = [[2,3],[1,2],[0,1],[3,0]] // IT WORKS
// let EV = [[2,3],[1,2],[0,1],[3,0],[6,7],[5,6],[4,5],[7,4]] // IT WORKS
// let EV = [[3,2],[2,1],[1,0],[0,3],[7,6],[6,5],[5,4],[4,7]] // IT WORKS

// let V = [[2,5],[5,6],[10,6.8],[23,8],[9.6,11.3],[20,15],[25,16],[29,18],[30,22],[4,11],[6,10],[24,25],[18,20],[27,7]]
// let EV = [[0,1],[10,0],[9,10],[9,1],[1,2],[4,2],[3,13],[2,3],[4,5],[5,6],[6,7],[12,5],[12,11],[11,6],[11,8],[7,8],[9,4]]

/**
* MAIN
*/

// let cycles_data = find_inner_cycles(V, EV)
// console.log('############## OUTPUT')
// console.log('EDGES:')
// console.log(cycles_data.e_cycles)
// console.log('\n')
// console.log('VERTICES:')
// console.log(cycles_data.v_cycles)
// console.log('\n')
// console.log(cycles_data.ev_mapping.every(m => m.color === 2))

