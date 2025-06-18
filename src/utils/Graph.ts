// Создает двумерный массив указанной длины с инициализацией пустых массивов
function createArray(length: number): any[][] {
  const array: any[][] = [];
  for (let i = 0; i < length; i++) {
      array.push([]);
  }
  return array;
}

// Класс Edge для хранения ребра графа
class Edge {
  u: number;
  v: number;

  constructor(u: number, v: number) {
      this.u = u;
      this.v = v;
  }
}

// Основной класс графа
class Graph {
  count: number; // Количество биконнектных компонент
  subgraphs: Edge[][]; // Массив биконнектных компонент (каждая - массив ребер)
  time: number; // Время обнаружения вершин в DFS
  V: number; // Количество вершин
  E: number; // Количество рёбер
  adj: Array<Edge[]>; // Список смежности

  constructor(v: number) {
      this.V = v;
      this.E = 0;
      this.count = 0;
      this.subgraphs = [];
      this.time = 0;
      this.adj = createArray(v);
  }

  // Метод для добавления ребра
  addEdge(v: number, w: number): void {
      this.adj[v].push(new Edge(v, w));
      this.E++;
  }

  // Вспомогательный рекурсивный метод для поиска биконнектных компонент
  private _BCCUtil(
      u: number,
      disc: number[],
      low: number[],
      st: Edge[],
      parent: number[]
  ): void {
      disc[u] = low[u] = ++this.time;
      let children = 0;

      for (const vEdge of this.adj[u]) {
          const v = vEdge.v;
          if (disc[v] === -1) {
              children++;
              parent[v] = u;
              st.push(new Edge(u, v));
              this._BCCUtil(v, disc, low, st, parent);

              // Обновляем low[u]
              if (low[u] > low[v]) {
                  low[u] = low[v];
              }

              // Проверка условия для артикуляционной точки
              if (
                  (disc[u] === 1 && children > 1) ||
                  (disc[u] > 1 && low[v] >= disc[u])
              ) {
                  const subgraph: Edge[] = [];
                  let edge: Edge | undefined;
                  do {
                      edge = st.pop();
                      if (edge) {
                          subgraph.push(edge);
                      }
                  } while (
                      edge &&
                      (edge.u !== u || edge.v !== v)
                  );
                  this.subgraphs.push(subgraph);
                  this.count++;
              }
          } else if (v !== parent[u] && disc[v] < low[u]) {
              // Обновляем low[u]
              if (low[u] > disc[v]) {
                  low[u] = disc[v];
              }
              st.push(new Edge(u, v));
          }
      }
  }

  // Метод для поиска всех биконнектных компонент
  BCC(): void {
      const disc: number[] = new Array(this.V).fill(-1);
      const low: number[] = new Array(this.V).fill(-1);
      const parent: number[] = new Array(this.V).fill(-1);
      const st: Edge[] = [];

      for (let i = 0; i < this.V; i++) {
          if (disc[i] === -1) {
              this._BCCUtil(i, disc, low, st, parent);

              // После обхода остались ребра в стеке
              if (st.length > 0) {
                  const subgraph: Edge[] = [];
                  while (st.length > 0) {
                      const edge = st.pop();
                      if (edge) {
                          subgraph.push(edge);
                      }
                  }
                  this.subgraphs.push(subgraph);
                  this.count++;
              }
          }
      }
  }
}

export { Graph, Edge };
