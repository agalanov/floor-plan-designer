import React from 'react';
import polylabel from 'polylabel';

const STYLE_TEXT: React.CSSProperties = {
  textAnchor: 'middle',
  fontSize: '12px',
  fontFamily: '"Courier New", Courier, monospace',
  pointerEvents: 'none',
  fontWeight: 'bold',
  WebkitTouchCallout: 'none', /* iOS Safari */
  WebkitUserSelect: 'none', /* Chrome/Safari/Opera */
  MozUserSelect: 'none', /* Firefox */  
  msUserSelect: 'none', /* Internet Explorer/Edge */
  userSelect: 'none'
};

interface AreaProps {
  layer: {
    id: string;
    vertices: {
      get: (id: number) => { x: number; y: number };
    };
    areas: {
      get: (id: number) => { vertices: { toArray: () => number[] } };
    };
  };
  area: {
    id: number;
    type: string;
    selected: boolean;
    vertices: {
      toArray: () => number[];
    };
    holes: number[];
  };
  catalog: {
    getElement: (type: string) => {
      render2D: (area: any, layer: any) => JSX.Element;
    };
  };
}

const Area: React.FC<AreaProps> = ({ layer, area, catalog }) => {
  const rendered = catalog.getElement(area.type).render2D(area, layer);

  let renderedAreaSize: JSX.Element | null = null;

  if (area.selected) {
    const polygon = area.vertices.toArray().map(vertexID => {
      const { x, y } = layer.vertices.get(vertexID);
      return [x, y];
    });

    let polygonWithHoles = polygon;

    area.holes.forEach(holeID => {
      const polygonHole = layer.areas.get(holeID).vertices.toArray().map(vertexID => {
        const { x, y } = layer.vertices.get(vertexID);
        return [x, y];
      });

      polygonWithHoles = polygonWithHoles.concat(polygonHole.reverse());
    });

    const center = polylabel([polygonWithHoles], 1.0);
    let areaSize = calculatePolygonArea(polygon, false);

    // Subtract holes area
    area.holes.forEach(areaID => {
      const hole = layer.areas.get(areaID);
      const holePolygon = hole.vertices.toArray().map(vertexID => {
        const { x, y } = layer.vertices.get(vertexID);
        return [x, y];
      });
      areaSize -= calculatePolygonArea(holePolygon, false);
    });

    renderedAreaSize = (
      <text
        x="0"
        y="0"
        transform={`translate(${center[0]} ${center[1]}) scale(1, -1)`}
        style={STYLE_TEXT}
      >
        {(areaSize / 10000).toFixed(2)} m{String.fromCharCode(0xb2)}
      </text>
    );
  }

  return (
      <g
        data-element-root={true}
        data-prototype={area.type} // Replace 'area.prototype' with 'area.type'
        data-id={area.id}
        data-selected={area.selected}
        data-layer={layer.id}
      >
        {rendered}
        {renderedAreaSize}
      </g>
  );
};

export default Area;
type Point = {
  x: number;
  y: number;
};

function normalize(point: Point | number[]): Point {
  if (Array.isArray(point)) {
    return {
      x: point[0],
      y: point[1]
    };
  } else {
    return point; // assuming point is already of type Point
  }
}

export function calculatePolygonArea(points: (Point | number[])[], signed: boolean = false): number {
  const l = points.length;
  let det = 0;

  // Normalize points
  const normalizedPoints = points.map(normalize);
  
  // Close the polygon if the first and last points are not the same
  if (normalizedPoints[0] !== normalizedPoints[normalizedPoints.length - 1]) {
    normalizedPoints.push(normalizedPoints[0]);
  }

  // Calculate the determinant
  for (let i = 0; i < l; i++) {
    det += normalizedPoints[i].x * normalizedPoints[i + 1].y
         - normalizedPoints[i].y * normalizedPoints[i + 1].x;
  }

  return signed ? det / 2 : Math.abs(det) / 2;
}

