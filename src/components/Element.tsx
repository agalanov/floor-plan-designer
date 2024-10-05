import React, { ReactElement } from 'react';
import { FloorElement } from '../types/ElementTypes';

interface ElementProps {
  element: FloorElement;
}

const Element: React.FC<ElementProps> = ({ element }) => {
  const jsx = elementFabric(element)?.jsx;

  return jsx ? jsx : <div>Элемент не найден</div>; 
};

export default Element;

export function elementFabric(element: FloorElement): {jsx: ReactElement<any, any>, html: string} | null {
  let jsxElement: React.ReactNode;
  let htmlString = '';

  switch (element.type) {
    case 'wall':
      jsxElement = <rect x={element.x} y={element.y} width={element.width} height={element.height} fill="gray" />;

      htmlString = `<rect x="${element.x}" y="${element.y}" width="${element.width}" height="${element.height}" fill="gray" />`;
      break;
    case 'door':
      jsxElement = <rect x={element.x} y={element.y} width={element.width} height={element.height} fill="brown" />;
      htmlString = `<rect x="${element.x}" y="${element.y}" width="${element.width}" height="${element.height}" fill="brown" />`;
      break;
    case 'window':
      jsxElement = <rect x={element.x} y={element.y} width={element.width} height={element.height} fill="lightblue" />;
      htmlString = `<rect x="${element.x}" y="${element.y}" width="${element.width}" height="${element.height}" fill="lightblue" />`;
      break;
    default:
      return null;
  }
  return { jsx: jsxElement, html: `<svg width="800" height="600" style={{ border: '1px solid black' }}>${htmlString}</svg>` };
}

