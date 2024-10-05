import React from 'react';
import { useFloorPlan } from '../context/FloorPlanContext';
import { v4 as uuidv4 } from 'uuid';

const Toolbar: React.FC = () => {
  const { addElement } = useFloorPlan();

  const addWall = () => {
    addElement({ id: uuidv4(), type: 'wall', x: 50, y: 50, width: 100, height: 10 });
  };

  // Аналогично можно добавить для двери и окна

  return (
    <div>
      <button onClick={addWall}>Добавить стену</button>
      {/* Кнопки для добавления дверей и окон */}
    </div>
  );
};

export default Toolbar;
