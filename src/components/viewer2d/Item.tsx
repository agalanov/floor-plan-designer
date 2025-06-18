import React from 'react';
import If from '../../utils/React-If';

const STYLE_LINE = {
  fill: "#0096fd",
  stroke: "#0096fd"
};

const STYLE_CIRCLE = {
  fill: "#0096fd",
  stroke: "#0096fd",
  cursor: "ew-resize"
};

const STYLE_CIRCLE2 = {
  fill: "none",
  stroke: "#0096fd",
  cursor: "ew-resize"
};

// Define TypeScript interfaces for the props
interface ItemProps {
  item: {
    x: number;
    y: number;
    rotation: number;
    type: string;
    prototype: string;
    id: string;
    selected: boolean;
  };
  layer: {
    id: string;
  };
  scene: object; // You might want to provide a more specific type
  catalog: {
    getElement: (type: string) => {
      render2D: (item: any, layer: any, scene: any) => React.ReactNode;
    };
  };
}

const Item: React.FC<ItemProps> = ({ layer, item, scene, catalog }) => {
  const { x, y, rotation } = item;

  const renderedItem = catalog.getElement(item.type).render2D(item, layer, scene);

  return (
    <g
      data-element-root
      data-prototype={item.prototype}
      data-id={item.id}
      data-selected={item.selected}
      data-layer={layer.id}
      style={item.selected ? { cursor: "move" } : {}}
      transform={`translate(${x},${y}) rotate(${rotation})`}
    >
      {renderedItem}
      <If condition={item.selected}>
        <g
          data-element-root
          data-prototype={item.prototype}
          data-id={item.id}
          data-selected={item.selected}
          data-layer={layer.id}
          data-part='rotation-anchor'
        >
          <circle cx='0' cy='150' r='10' style={STYLE_CIRCLE} />
          <circle cx='0' cy='0' r='150' style={STYLE_CIRCLE2} />
        </g>
      </If>
    </g>
  );
};

export default Item;
