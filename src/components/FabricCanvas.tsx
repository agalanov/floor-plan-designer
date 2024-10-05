import React, { useEffect, useRef } from 'react';
import { fabric } from 'fabric';

interface FabricCanvasProps {
    svgContext: string;
}

const FabricCanvas: React.FC<FabricCanvasProps> = ({ svgContext }) => {
    const canvasRef = useRef<fabric.Canvas | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);

    //const canvasWidth = 800;
    //const canvasHeight = 600;

    useEffect(() => {
        // Инициализация Fabric.js Canvas
        const canvasElement = document.createElement('canvas');
        canvasElement.width = 400;
        canvasElement.height = 400;
        const fabricCanvas = new fabric.Canvas(canvasElement);
        canvasRef.current = fabricCanvas;

        console.log('containerRef.current', containerRef?.current );
        console.log('canvasElement', canvasElement );
        // Добавление canvas в контейнер
        if (containerRef.current && containerRef.current.children.length === 0) {
            containerRef.current.appendChild(canvasElement);
        }
    }, []);

    useEffect(() => {
        if (canvasRef.current) {
             // Парсинг SVG и добавление объектов канваса
             console.log('SVG string', {svgContext});

             //const s = "<svg width='400' height='400' style='border: 1px dashed black;'><rect x='50' y='50' width='100' height='10' fill='gray'></rect></svg>";
            // Преобразование SVG в объект Fabric
             fabric.loadSVGFromString(svgContext, (objects: fabric.Object[], options ) => {
                const obj = fabric.util.groupSVGElements(objects, options);
                canvasRef.current?.add(obj).renderAll();
             });
        }
    }, [svgContext]);
    return <div ref={containerRef} />;
};

export default FabricCanvas;
