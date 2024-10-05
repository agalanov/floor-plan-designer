import React from 'react';

interface Vertex {
  x: number;
  y: number;
}

interface AreaProps {
  area: {
    id: string;
    vertices: {
      valueSeq: () => Array<string>;
    };
    patternDirection: number;
    patternColor: string;
  };
  vertices: Map<string, Vertex>;
}

const Area: React.FC<AreaProps> = ({ area, vertices }) => {
  let path = "";
  let first = true;

  area.vertices.valueSeq().forEach((vertexID) => {
    const vertex = vertices.get(vertexID);
    if (vertex) {
      path += `${first ? 'M' : 'L'} ${vertex.x} ${vertex.y} `;
      first = false;
    }
  });

  const patternID = `pattern_${area.id}_area`;

  return (
    <g>
      <defs xmlns="http://www.w3.org/2000/svg">
        <pattern id={patternID} width="10" height="10"
                 patternUnits="userSpaceOnUse" patternTransform={`rotate(${area.patternDirection})`}>
          <rect x1="0" y1="0" width="4" height="10" fill={area.patternColor} stroke="0" style={{ opacity: 0.3 }} />
        </pattern>
      </defs>
      <path d={path} fill={`url(#${patternID})`} />
    </g>
  );
};

export default Area;
