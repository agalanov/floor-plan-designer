import React from 'react';
import PropTypes from 'prop-types';
import Scene from './Scene';
import Snap from './Snap';
import * as SharedStyle from '../../shared-style';
import { Map } from 'immutable';

const guideStyle: React.CSSProperties = {
  stroke: SharedStyle.SECONDARY_COLOR.main,
  strokeWidth: '2.5px'
};

// Define the types for the props
interface StateProps {
  state: any;
  catalog?: any;
}

const State: React.FC<StateProps> = ({ state, catalog }) => {
  const { activeSnapElement, snapElements, scene } = state;
  const { width, height } = scene;

  const activeSnapElementComponent = activeSnapElement
    ? <Snap snap={activeSnapElement} width={width} height={height} />
    : null;

  // Note: snapElements will be null.
  const snapElementsComponents = null; // Only for debug purpose

  const horizontalGuides: any = scene.getIn ? scene.getIn(['guides', 'horizontal']) : (scene.guides?.horizontal || Map());
  const verticalGuides: any = scene.getIn ? scene.getIn(['guides', 'vertical']) : (scene.guides?.vertical || Map());

  return (
    <g>
      <rect x="0" y="0" width={width} height={height} fill={SharedStyle.COLORS.white} />
      <g transform={`translate(0, ${height}) scale(1, -1)`} id="svg-drawing-paper">
        <Scene scene={scene} catalog={catalog} />
        {Array.from(horizontalGuides.entries()).map(([hgKey, hgVal]: [any, any]) => (
          <line id={`hGuide${hgKey}`} key={hgKey} x1={0} y1={hgVal} x2={width} y2={hgVal} style={guideStyle} />
        ))}
        {Array.from(verticalGuides.entries()).map(([vgKey, vgVal]: [any, any]) => (
          <line key={vgKey} x1={vgVal} y1={0} x2={vgVal} y2={height} style={guideStyle} />
        ))}
        {activeSnapElementComponent}
        {snapElementsComponents}
      </g>
    </g>
  );
};

State.propTypes = {
  state: PropTypes.object.isRequired,
  catalog: PropTypes.object.isRequired,
};

export default State;
