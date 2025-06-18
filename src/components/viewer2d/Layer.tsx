import React from 'react';
import Line from './Line';
import Area from './Area';

// Define the types for the props
interface LayerProps {
  layer: {
    lines: Map<string, any>; // Replace 'any' with the actual type of the line object
    areas: Map<string, any>; // Replace 'any' with the actual type of the area object
    vertices: any[]; // Replace 'any' with the actual type of the vertex object
    holes: any[]; // Replace 'any' with the actual type of the hole object
  };
}

const Layer: React.FC<LayerProps> = ({ layer }) => {
  const { lines, areas, vertices, holes } = layer;

  return (
    <g>
      {Array.from(areas.entries()).map(([areaID, area]) => (
        <Area key={areaID} area={area} vertices={vertices} />
      ))}
      {Array.from(lines.entries()).map(([lineID, line]) => (
        <Line key={lineID} line={line} vertices={vertices} holes={holes} />
      ))}
    </g>
  );
};

export default Layer;
