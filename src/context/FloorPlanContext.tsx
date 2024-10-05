import React, { createContext, useContext, useState } from 'react';
import { FloorElement } from '../types/ElementTypes';

interface FloorPlanContextType {
  elements: FloorElement[];
  addElement: (element: FloorElement) => void;
  removeElement: (id: string) => void;
}

const FloorPlanContext = createContext<FloorPlanContextType | undefined>(undefined);

export const FloorPlanProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [elements, setElements] = useState<FloorElement[]>([]);

  const addElement = (element: FloorElement) => {
    console.log('addElement', element);
    setElements([...elements, element]);
  };

  const removeElement = (id: string) => {
    setElements(elements.filter(element => element.id !== id));
  };

  return (
    <FloorPlanContext.Provider value={{ elements, addElement, removeElement }}>
      {children}
    </FloorPlanContext.Provider>
  );
};

export const useFloorPlan = () => {
  const context = useContext(FloorPlanContext);
  if (!context) {
    throw new Error('useFloorPlan must be used within a FloorPlanProvider');
  }
  return context;
};
