import React from 'react';

const STYLE_BASE = { stroke: "black", strokeWidth: "1px" };
const STYLE_SELECTED = { stroke: "#FFC107", strokeWidth: "1px" };
const STYLE_HOLE_BASE = { stroke: "black", strokeWidth: "3px" };

const { pow, sqrt, asin, PI } = Math;

// Function to calculate the distance between two points
function twoPointsDistance(x1: number, y1: number, x2: number, y2: number) {
  return sqrt(pow((x2 - x1), 2) + pow((y2 - y1), 2));
}

// Function to calculate the angle between two points
function angleBetweenTwoPoints(distance: number, y1: number, y2: number) {
  return asin((y1 - y2) / distance);
}

// Define the types for the props
interface Hole {
  offset: number;
  width: number;
}

interface Vertex {
  x: number;
  y: number;
}

interface LineProps {
  line: {
    vertices: Array<number>;
    holes: Array<number>;
    selected?: boolean;
  };
  vertices: Map<number, Vertex>;
  holes: Map<number, Hole>;
}

const Line: React.FC<LineProps> = ({ line, vertices, holes }) => {
  const vertex0 = vertices.get(line.vertices[0])!;
  const vertex1 = vertices.get(line.vertices[1])!;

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
  const holesComp = line.holes.map(holeID => {
    const hole = holes.get(holeID)!;
    const startAt = length * hole.offset - hole.width / 2;
    return (
      <g key={holeID} transform={`translate(${startAt}, 0)`}>
        <line x1="0" y1="-10" x2="0" y2="10" style={STYLE_HOLE_BASE} />
        <line x1={hole.width.toString()} y1="-10" x2={hole.width.toString()} y2="10" style={STYLE_HOLE_BASE} />
        <line x1="0" y1="0" x2={hole.width.toString()} y2="0" style={STYLE_HOLE_BASE} />
      </g>
    );
  });

  return (
    <g transform={`translate(${x1}, ${y1}) rotate(${angle}, 0, 0)`}>
      <line x1="0" y1="0" x2={length} y2="0" style={line.selected ? STYLE_SELECTED : STYLE_BASE} />
      {holesComp}
    </g>
  );
};

export default Line;
