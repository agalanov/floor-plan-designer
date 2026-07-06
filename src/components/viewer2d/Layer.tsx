import React from 'react';
import Line from './Line';
import Area from './Area';
import { Map } from 'immutable';

// Define the types for the props
interface LayerProps {
  layer: {
    lines: Map<string, any>;
    areas: Map<string, any>;
    vertices: any;
    holes: any;
  };
  scene?: any;
  catalog?: any;
}

const Layer: React.FC<LayerProps> = ({ layer, scene, catalog }) => {
  const { lines, areas, vertices, holes } = layer;

  return (
    <g>
      {Array.from(areas.entries()).map(([areaID, area]) => (
        <Area key={areaID} area={area} vertices={vertices} />
      ))}
      {Array.from(lines.entries()).map(([lineID, line]) => (
        <Line key={lineID} line={line} vertices={vertices} holes={holes} layer={layer} scene={scene} catalog={catalog} />
      ))}
    </g>
  );
};

export default Layer;
