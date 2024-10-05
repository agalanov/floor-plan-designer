import React from 'react';
import { useFloorPlan } from '../context/FloorPlanContext';
import Element from './Element';

const Canvas: React.FC = () => {
  const { elements } = useFloorPlan();

  return (
    <svg width="800" height="600" style={{ border: '1px solid black' }}>
      {elements.map(element => (
        <Element key={element.id} element={element} />
      ))}
    </svg>
  );
};

export default Canvas;
