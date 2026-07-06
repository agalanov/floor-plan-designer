import React from 'react';
import Line from './Line';
import Area from './Area';
import { Map } from 'immutable';

// Define the types for the props
interface LayerProps {
  layer: Map<string, any>;
  scene?: any;
  catalog?: any;
}

const Layer: React.FC<LayerProps> = ({ layer, scene, catalog }) => {
  // layer — Immutable Map, используем .get() для доступа к полям
  const lines: Map<string, any> = (layer as any).get('lines') || Map();
  const areas: Map<string, any> = (layer as any).get('areas') || Map();
  const vertices: Map<string, any> = (layer as any).get('vertices') || Map();
  const holes: Map<string, any> = (layer as any).get('holes') || Map();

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
