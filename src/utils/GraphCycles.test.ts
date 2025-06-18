// find_inner_cycles.test.ts
import find_inner_cycles from './GraphCycles';
describe('find_inner_cycles', () => {
/*   it('должен находить внутренние циклы в простом графе', () => {
    const V: [number, number][] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];

    const EV: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ];

    const result = find_inner_cycles(V, EV);

    // Ожидаем, что функция вернет циклы, содержащие все ребра и вершины
    expect(result).toHaveProperty('v_cycles');
    expect(result).toHaveProperty('e_cycles');
    expect(result).toHaveProperty('ev_mapping');

    // Проверка, что циклы не пустые
    expect(result.v_cycles.length).toBeGreaterThan(0);
    expect(result.e_cycles.length).toBeGreaterThan(0);

    // Проверка, что каждый цикл начинается и заканчивается одинаковой вершиной
    result.v_cycles.forEach((cycle) => {
      expect(cycle[0]).toBe(cycle[cycle.length - 1]);
    });

    // Проверка, что все ребра присутствуют в циклах
    const allEdgesInCycles = result.e_cycles.flat();
    expect(new Set(allEdgesInCycles).size).toBeLessThanOrEqual(EV.length);
  });

  it('должен правильно исключать короткие циклы', () => {
    const V: [number, number][] = [
      [0, 0],
      [1, 0],
      [1, 1],
    ];

    const EV: [number, number][] = [
      [0, 1],
      [1, 2],
    ];

    const result = find_inner_cycles(V, EV);
    // В этом случае цикл из двух ребер должен быть исключен
    expect(result.v_cycles.length).toBe(0);
  }); */

  it('должен корректно обрабатывать графы без циклов', () => {
    const V: [number, number][] = [
      [0, 0],
      [1, 0],
    ];
    const EV: [number, number][] = [
      [0, 1],
    ];

    const result = find_inner_cycles(V, EV);
    expect(result.v_cycles.length).toBe(0);
  });

  // Можно добавить дополнительные тесты с более сложными графами
});
