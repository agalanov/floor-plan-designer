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
  ev: any;
  color: number;
  direction: number;
}

function compute_ev_mapping(EV: any[]): EVMapping[] {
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

function compute_incidences(V: Point[], EV: any[]): Incidence[][] {
  return V.map((vertex, i) => {
    const incidence: Incidence[] = [];
    EV.forEach((edge: any, j: number) => {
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
  EV: any[]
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
  e_cycles: any[][];
  dir_e_cycles: number[][];
  ev_mapping: EVMapping[];
}

function find_cycles(V: Point[], EV: any[]): CyclesResult {
  const ev_mapping = compute_ev_mapping(EV);
  const incidences = compute_incidences(V, EV);
  const V_cycles: Point[][] = [];
  const E_cycles: any[][] = [];
  const dir_E_cycles: number[][] = [];

  let start = get_starting_edge(incidences, ev_mapping);

  while (start !== undefined) {
    const { edge, position, direction } = start;
    const V_cycle: any[] = [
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
  v_cycles: any[][],
  e_cycles: any[][]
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

function find_inner_cycles(V: Point[], EV: any[]) {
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

  const rooms_values = e_cycles.map((cycle: any, i: number) =>
    cycle.map((edge: any, j: number) => {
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

  const rooms_sums = rooms_values.map((room: any) => room.reduce((a: number, b: number) => a + b, 0));
  const positive_count = rooms_sums.filter((sum: number) => sum > 0).length;
  const negative_count = rooms_sums.length - positive_count;

  const rm_neg = positive_count >= negative_count ? 1 : -1;

  const filteredVCycles = v_cycles.filter(
    (_: any, i: number) => rm_neg * rooms_sums[i] > 0
  );
  const filteredECycles = e_cycles.filter(
    (_: any, i: number) => rm_neg * rooms_sums[i] > 0
  );

  return {
    v_cycles: filteredVCycles,
    e_cycles: filteredECycles,
    ev_mapping
  };
}

// Экспортировать функцию по умолчанию
export default find_inner_cycles;
