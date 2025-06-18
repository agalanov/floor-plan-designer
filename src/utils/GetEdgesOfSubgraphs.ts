// utils/graphUtils.ts

// Определение типов
export interface Edge {
    u: number;
    v: number;
  }
  
  export interface Graph {
    adj: Record<number, number[]>;
  }
  
  /**
   * Получает вершины из компоненты биконнектных компонент
   * @param component - массив рёбер (объекты с u и v)
   * @returns Set<number> - множество вершин
   */
  export function getVerticesFromBiconnectedComponent(
    component: Edge[]
  ): Set<number> {
    const vertices = new Set<number>();
    component.forEach((edge) => {
      vertices.add(edge.u);
      vertices.add(edge.v);
    });
    return vertices;
  }
  
  /**
   * Получает рёбра для каждого подграфа (подмножества компонент)
   * @param subgraphs - массив компонентов (каждая компонента - массив рёбер)
   * @param graph - граф с adjacency списками
   * @returns массив массивов рёбер (каждый массив - рёбра для подграфа)
   */
  export function getEdgesOfSubgraphs(
    subgraphs: Edge[][],
    graph: Graph
  ): Array<[number, number][]> {
    const edges: Array<[number, number][]> = [];
  
    subgraphs.forEach((component) => {
      edges.push([]);
      const vertices = getVerticesFromBiconnectedComponent(component);
      const inserted: Set<string> = new Set();
  
      vertices.forEach((vertex) => {
        const adjacents = graph.adj[vertex] || [];
        adjacents.forEach((adj) => {
          // Проверка на условие и избегание дублирующихся рёбер
          if (vertex <= adj && vertices.has(adj)) {
            const edgeKey = `${vertex}-${adj}`;
            if (!inserted.has(edgeKey)) {
              edges[edges.length - 1].push([vertex, adj]);
              inserted.add(edgeKey);
            }
          }
        });
      });
    });
  
    return edges;
  }
  