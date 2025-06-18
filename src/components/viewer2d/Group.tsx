import React, { FC, useContext } from 'react';
import If from '../../utils/React-If';
import * as sharedStyles from '../../shared-style';

const cx = 0;
const cy = 0;
const radius = 5;

const STYLE_CIRCLE = {
  fill: sharedStyles.MATERIAL_COLORS[500].orange,
  stroke: sharedStyles.MATERIAL_COLORS[500].orange,
  cursor: 'default'
};

// Define the shape of the expected props
interface GroupProps {
  group: {
    prototype: string;
    id: string;
    selected: boolean;
    x: number;
    y: number;
    rotation: number;
  };
  layer: {
    id: string;
  };
  scene: object;  // Adjust this type based on your actual scene structure
  catalog: object; // Adjust this type based on your actual catalog structure
}

// Define Translator context type
interface TranslatorContext {
  translator: {
    t: (key: string) => string;
  };
}

// Create a context for the translator
const TranslatorContext = React.createContext<TranslatorContext | null>(null);


const Group: FC<GroupProps> = ({ group, layer, scene, catalog }) => {
  const { translator } = useContext(TranslatorContext)!; // Using non-null assertion operator

  return (
    <g
      data-element-root
      data-prototype={group.prototype}
      data-id={group.id}
      data-selected={group.selected}
      data-layer={layer.id}
      style={group.selected ? { cursor: 'move' } : {}}
      transform={`translate(${group.x}, ${group.y}) rotate(${group.rotation})`}
    >
      <If condition={group.selected}>
        <g
          data-element-root
          data-prototype={group.prototype}
          data-id={group.id}
          data-selected={group.selected}
          data-layer={layer.id}
          data-part="rotation-anchor"
        >
          <circle cx={cx} cy={cy} r={radius} style={STYLE_CIRCLE}>
            <title>{translator.t("Group's Barycenter")}</title>
          </circle>
        </g>
      </If>
    </g>
  );
};

export default Group;
