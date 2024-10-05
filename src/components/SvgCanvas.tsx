// SvgCanvas.tsx
import React, { useEffect, useRef, useState } from 'react';
import { useFloorPlan } from '../context/FloorPlanContext';
import Element from './Element';
import { FloorElement } from '../types/ElementTypes';

const SvgCanvas: React.FC<{ onChange: (newElements: FloorElement[]) => void }> = ({ onChange }) => {
    const svgRef = useRef<SVGSVGElement>(null);
    const { elements } = useFloorPlan();
    const [previousElements, setPreviousElements] = useState<any[]>([]); // Состояние для хранения предыдущих элементов

    useEffect(() => {
        const svgElement = svgRef.current;
        if (svgElement) {
            // Определяем новые элементы, которые были добавлены
            const newElements = elements.filter(element => 
                !previousElements.some(prev => prev.id === element.id)
            );

            // Если имеются новые элементы, вызываем onChange
            if (newElements.length > 0) {
                onChange(newElements); // Отправляем добавленные элементы
                setPreviousElements(elements); // Обновляем предыдущее состояние элементов
            }
        }
    }, [elements, onChange, previousElements]);

    return (
        <svg ref={svgRef} width="400" height="400" style={{ border: '1px dashed black' }}>
            {elements.map(element => (
                <Element key={element.id} element={element} />
            ))}
        </svg>
    );
};

export default SvgCanvas;

