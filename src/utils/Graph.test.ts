import { Graph, Edge } from './Graph';

describe('Graph', () => {
  let graph: Graph;

  beforeEach(() => {
    graph = new Graph(5);
  });

  it('should create a graph with the correct number of vertices', () => {
    const numVertices = 5;
    const graph = new Graph(numVertices);

    expect(graph.V).toBe(numVertices);
    expect(graph.E).toBe(0);
    expect(graph.count).toBe(0);
    expect(graph.subgraphs).toEqual([]);
    expect(graph.time).toBe(0);
    expect(graph.adj.length).toBe(numVertices);
    graph.adj.forEach(adjList => {
      expect(adjList).toEqual([]);
    });
  });

  it('should add edges correctly to the graph', () => {
    const graph = new Graph(4);
    
    graph.addEdge(0, 1);
    graph.addEdge(1, 2);
    graph.addEdge(2, 3);
    graph.addEdge(3, 0);

    expect(graph.E).toBe(4);
    expect(graph.adj[0]).toHaveLength(1);
    expect(graph.adj[1]).toHaveLength(1);
    expect(graph.adj[2]).toHaveLength(1);
    expect(graph.adj[3]).toHaveLength(1);

    expect(graph.adj[0][0]).toEqual(expect.objectContaining({ u: 0, v: 1 }));
    expect(graph.adj[1][0]).toEqual(expect.objectContaining({ u: 1, v: 2 }));
    expect(graph.adj[2][0]).toEqual(expect.objectContaining({ u: 2, v: 3 }));
    expect(graph.adj[3][0]).toEqual(expect.objectContaining({ u: 3, v: 0 }));
  });

  it('should identify a single biconnected component in a simple cycle graph', () => {
    const graph = new Graph(4);
  
    graph.addEdge(0, 1);
    graph.addEdge(1, 2);
    graph.addEdge(2, 3);
    graph.addEdge(3, 0);

    graph.BCC();

    expect(graph.count).toBe(1);
    expect(graph.subgraphs).toHaveLength(1);
    expect(graph.subgraphs[0]).toHaveLength(4);
  
    const expectedEdges = [
      expect.objectContaining({ u: 3, v: 0 }),
      expect.objectContaining({ u: 2, v: 3 }),
      expect.objectContaining({ u: 1, v: 2 }),
      expect.objectContaining({ u: 0, v: 1 })
    ];
  
    expect(graph.subgraphs[0]).toEqual(expect.arrayContaining(expectedEdges));
  });

  it('should correctly handle a graph with no edges', () => {
    const numVertices = 5;
    const graph = new Graph(numVertices);

    graph.BCC();

    expect(graph.V).toBe(numVertices);
    expect(graph.E).toBe(0);
    expect(graph.count).toBe(0);
    expect(graph.subgraphs).toEqual([]);
    expect(graph.time).toBe(0);
    expect(graph.adj.length).toBe(numVertices);
    graph.adj.forEach(adjList => {
      expect(adjList).toEqual([]);
    });
  });

  it('should identify multiple biconnected components in a complex graph', () => {
    const graph = new Graph(7);

    // Create a graph with multiple biconnected components
    graph.addEdge(0, 1);
    graph.addEdge(1, 2);
    graph.addEdge(2, 0);
    graph.addEdge(1, 3);
    graph.addEdge(3, 4);
    graph.addEdge(4, 5);
    graph.addEdge(5, 3);
    graph.addEdge(5, 6);

    graph.BCC();

    expect(graph.count).toBe(3);
    expect(graph.subgraphs).toHaveLength(3);

    // Check the first biconnected component (triangle 0-1-2)
    expect(graph.subgraphs[0]).toHaveLength(3);
    expect(graph.subgraphs[0]).toEqual(expect.arrayContaining([
      expect.objectContaining({ u: 2, v: 0 }),
      expect.objectContaining({ u: 1, v: 2 }),
      expect.objectContaining({ u: 0, v: 1 })
    ]));

    // Check the second biconnected component (triangle 3-4-5)
    expect(graph.subgraphs[1]).toHaveLength(3);
    expect(graph.subgraphs[1]).toEqual(expect.arrayContaining([
      expect.objectContaining({ u: 5, v: 3 }),
      expect.objectContaining({ u: 4, v: 5 }),
      expect.objectContaining({ u: 3, v: 4 })
    ]));

    // Check the third biconnected component (edge 5-6)
    expect(graph.subgraphs[2]).toHaveLength(1);
    expect(graph.subgraphs[2][0]).toEqual(expect.objectContaining({ u: 5, v: 6 }));
  });

  it('should correctly handle a graph with self-loops', () => {
    const graph = new Graph(3);

    graph.addEdge(0, 0); // Self-loop
    graph.addEdge(0, 1);
    graph.addEdge(1, 1); // Self-loop
    graph.addEdge(1, 2);
    graph.addEdge(2, 2); // Self-loop

    graph.BCC();

    expect(graph.E).toBe(5);
    expect(graph.count).toBe(3);
    expect(graph.subgraphs).toHaveLength(3);

    // Check self-loops
    expect(graph.subgraphs[0]).toEqual([expect.objectContaining({ u: 0, v: 0 })]);
    expect(graph.subgraphs[1]).toEqual([expect.objectContaining({ u: 1, v: 1 })]);
    expect(graph.subgraphs[2]).toEqual([expect.objectContaining({ u: 2, v: 2 })]);

    // Check adjacency list
    expect(graph.adj[0]).toHaveLength(2);
    expect(graph.adj[1]).toHaveLength(2);
    expect(graph.adj[2]).toHaveLength(1);

    expect(graph.adj[0]).toContainEqual(expect.objectContaining({ u: 0, v: 0 }));
    expect(graph.adj[0]).toContainEqual(expect.objectContaining({ u: 0, v: 1 }));
    expect(graph.adj[1]).toContainEqual(expect.objectContaining({ u: 1, v: 1 }));
    expect(graph.adj[1]).toContainEqual(expect.objectContaining({ u: 1, v: 2 }));
    expect(graph.adj[2]).toContainEqual(expect.objectContaining({ u: 2, v: 2 }));
  });

  it('should identify articulation points in a tree-like graph', () => {
    const graph = new Graph(5);

    // Create a tree-like graph
    graph.addEdge(0, 1);
    graph.addEdge(0, 2);
    graph.addEdge(1, 3);
    graph.addEdge(1, 4);

    graph.BCC();

    expect(graph.count).toBe(4);
    expect(graph.subgraphs).toHaveLength(4);

    // Check each biconnected component
    expect(graph.subgraphs[0]).toEqual([expect.objectContaining({ u: 0, v: 1 })]);
    expect(graph.subgraphs[1]).toEqual([expect.objectContaining({ u: 0, v: 2 })]);
    expect(graph.subgraphs[2]).toEqual([expect.objectContaining({ u: 1, v: 3 })]);
    expect(graph.subgraphs[3]).toEqual([expect.objectContaining({ u: 1, v: 4 })]);

    // Verify that vertices 0 and 1 are articulation points
    const articulationPoints = new Set(graph.subgraphs.flatMap(subgraph => subgraph.map(edge => edge.u)));
    expect(articulationPoints.size).toBe(2);
    expect(articulationPoints.has(0)).toBeTruthy();
    expect(articulationPoints.has(1)).toBeTruthy();
  });

  it('should correctly process a fully connected graph', () => {
    const numVertices = 4;
    const graph = new Graph(numVertices);

    // Create a fully connected graph
    for (let i = 0; i < numVertices; i++) {
      for (let j = i + 1; j < numVertices; j++) {
        graph.addEdge(i, j);
      }
    }

    graph.BCC();

    // A fully connected graph should have only one biconnected component
    expect(graph.count).toBe(1);
    expect(graph.subgraphs).toHaveLength(1);

    // The number of edges in a fully connected graph is n(n-1)/2
    const expectedEdges = (numVertices * (numVertices - 1)) / 2;
    expect(graph.subgraphs[0]).toHaveLength(expectedEdges);

    // Check if all edges are present in the subgraph
    const edgeSet = new Set(graph.subgraphs[0].map(edge => `${edge.u}-${edge.v}`));
    for (let i = 0; i < numVertices; i++) {
      for (let j = i + 1; j < numVertices; j++) {
        expect(edgeSet.has(`${i}-${j}`)).toBeTruthy();
      }
    }

    // Verify that the graph properties are correct
    expect(graph.V).toBe(numVertices);
    expect(graph.E).toBe(expectedEdges);
    expect(graph.adj.length).toBe(numVertices);
    graph.adj.forEach(adjList => {
      expect(adjList.length).toBe(numVertices - 1);
    });
  });

  it('should handle a graph with disconnected components', () => {
    const graph = new Graph(6);

    // Create two disconnected components
    graph.addEdge(0, 1);
    graph.addEdge(1, 2);
    graph.addEdge(2, 0);
    graph.addEdge(3, 4);
    graph.addEdge(4, 5);

    graph.BCC();

    expect(graph.count).toBe(2);
    expect(graph.subgraphs).toHaveLength(2);

    // Check the first component (triangle 0-1-2)
    expect(graph.subgraphs[0]).toHaveLength(3);
    expect(graph.subgraphs[0]).toEqual(expect.arrayContaining([
      expect.objectContaining({ u: 2, v: 0 }),
      expect.objectContaining({ u: 1, v: 2 }),
      expect.objectContaining({ u: 0, v: 1 })
    ]));

    // Check the second component (path 3-4-5)
    expect(graph.subgraphs[1]).toHaveLength(2);
    expect(graph.subgraphs[1]).toEqual(expect.arrayContaining([
      expect.objectContaining({ u: 3, v: 4 }),
      expect.objectContaining({ u: 4, v: 5 })
    ]));

    expect(graph.V).toBe(6);
    expect(graph.E).toBe(5);
  });

  it('should correctly identify biconnected components in a large graph with many vertices and edges', () => {
    const numVertices = 1000;
    const graph = new Graph(numVertices);

    // Create a large graph with multiple biconnected components
    for (let i = 0; i < numVertices - 1; i++) {
      graph.addEdge(i, i + 1);
    }
    graph.addEdge(numVertices - 1, 0);

    // Add some cross edges to create more biconnected components
    for (let i = 0; i < numVertices; i += 10) {
      graph.addEdge(i, (i + 50) % numVertices);
    }

    graph.BCC();

    expect(graph.count).toBeGreaterThan(1);
    expect(graph.subgraphs.length).toBe(graph.count);

    // Check that all edges are accounted for in the subgraphs
    const totalEdgesInSubgraphs = graph.subgraphs.reduce((sum, subgraph) => sum + subgraph.length, 0);
    expect(totalEdgesInSubgraphs).toBe(graph.E);

    // Check that each subgraph is non-empty
    graph.subgraphs.forEach(subgraph => {
      expect(subgraph.length).toBeGreaterThan(0);
    });

    // Check that the graph properties are correct
    expect(graph.V).toBe(numVertices);
    expect(graph.E).toBe(numVertices + numVertices / 10);
    expect(graph.adj.length).toBe(numVertices);

    // Verify that each vertex has the correct number of edges
    graph.adj.forEach((adjList, index) => {
      if (index % 10 === 0) {
        expect(adjList.length).toBe(3);
      } else {
        expect(adjList.length).toBe(2);
      }
    });
  });
});

describe('Edge', () => {
});
