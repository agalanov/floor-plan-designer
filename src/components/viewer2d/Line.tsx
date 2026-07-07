import React from 'react';

const STYLE_BASE = { stroke: "black", strokeWidth: "1px" };
const STYLE_SELECTED = { stroke: "#FFC107", strokeWidth: "1px" };
const STYLE_HOLE_BASE = { stroke: "black", strokeWidth: "3px" };

const { pow, sqrt, asin, PI } = Math;

// Define the types for the props
interface LineProps {
  line: any;
  vertices: any;
  holes: any;
  layer?: any;
  scene?: any;
  catalog?: any;
}

const Line: React.FC<LineProps> = ({ line, vertices, holes, layer, scene, catalog }) => {
  // Если есть каталог и элемент имеет render2D, используем его
  if (catalog && catalog.getElement && line.type && catalog.hasElement(line.type)) {
    const elementDef = catalog.getElement(line.type);
    if (elementDef.render2D) {
      // Проверяем, что все вершины линии существуют
      const vertexIds = line.vertices;
      const allVerticesExist = vertexIds.every((id: string) => id && vertices.has(id));
      if (!allVerticesExist) return null;

      // Создаем объект layer с vertices (Immutable Map) для render2D
      // render2D ожидает layer.vertices.get(id) — Immutable Map
      const layerForRender = { vertices, holes };
      const rendered = elementDef.render2D(line, layerForRender, scene);
      return (
        <g
          data-element-root
          data-prototype={line.prototype || 'lines'}
          data-id={line.id}
          data-selected={line.selected}
          data-layer={layer?.id || ''}
        >
          {rendered}
        </g>
      );
    }
  }

  // Fallback: простая отрисовка линии
  const vertex0 = vertices.get(line.vertices[0])!;
  const vertex1 = vertices.get(line.vertices[1])!;

  if (!vertex0 || !vertex1) return null;

  let x1: number, y1: number, x2: number, y2: number;

  // Ensure x1, y1 is the left point and x2, y2 is the right point
  if (vertex0.x <= vertex1.x) {
    x1 = vertex0.x;
    y1 = vertex0.y;
    x2 = vertex1.x;
    y2 = vertex1.y;
  } else {
    x1 = vertex1.x;
    y1 = vertex1.y;
    x2 = vertex0.x;
    y2 = vertex0.y;
  }

  const length = sqrt(pow((x2 - x1), 2) + pow((y2 - y1), 2));
  const angle = (-asin((y1 - y2) / length)) * 180 / PI;

  // Create a component for holes
  const holesComp = line.holes && line.holes.map ? line.holes.map((holeID: string) => {
    const hole = holes.get(holeID)!;
    if (!hole) return null;
    const startAt = length * hole.offset - hole.width / 2;
    return (
      <g key={holeID} transform={`translate(${startAt}, 0)`}>
        <line x1="0" y1="-10" x2="0" y2="10" style={STYLE_HOLE_BASE} />
        <line x1={hole.width.toString()} y1="-10" x2={hole.width.toString()} y2="10" style={STYLE_HOLE_BASE} />
        <line x1="0" y1="0" x2={hole.width.toString()} y2="0" style={STYLE_HOLE_BASE} />
      </g>
    );
  }) : null;

  return (
    <g
      data-element-root
      data-prototype={line.prototype || 'lines'}
      data-id={line.id}
      data-selected={line.selected}
      data-layer={layer?.id || ''}
      transform={`translate(${x1}, ${y1}) rotate(${angle}, 0, 0)`}
    >
      <line x1="0" y1="0" x2={length} y2="0" style={line.selected ? STYLE_SELECTED : STYLE_BASE} />
      {holesComp}
    </g>
  );
};

export default Line;
