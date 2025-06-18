import React from 'react';
import * as SharedStyle from '../../shared-style';

interface RulerXProps {
  unitPixelSize: number;
  positiveUnitsNumber?: number;
  negativeUnitsNumber?: number;
  zoom: number;
  mouseX: number;
  width: number;
  zeroLeftPosition: number;
  backgroundColor?: string;
  fontColor?: string;
  markerColor?: string;
}

const RulerX: React.FC<RulerXProps> = ({
  unitPixelSize,
  positiveUnitsNumber = 50,
  negativeUnitsNumber = 50,
  zoom,
  mouseX,
  width,
  zeroLeftPosition,
  backgroundColor = SharedStyle.PRIMARY_COLOR.main,
  fontColor = SharedStyle.COLORS.white,
  markerColor = SharedStyle.SECONDARY_COLOR.main
}) => {
  const elementW = unitPixelSize * zoom;

  const elementStyle: React.CSSProperties = {
    display: 'inline-block',
    width: elementW,
    position: 'relative',
    borderLeft: `1px solid ${fontColor}`,
    paddingLeft: '0.2em',
    fontSize: '10px',
    height: '100%',
  };

  const insideElementsStyle: React.CSSProperties = {
    width: '20%',
    display: 'inline-block',
    margin: 0,
    padding: 0,
  };

  const rulerStyle: React.CSSProperties = {
    backgroundColor,
    position: 'relative',
    width,
    height: '100%',
    color: fontColor,
  };

  const markerStyle: React.CSSProperties = {
    position: 'absolute',
    left: zeroLeftPosition + mouseX * zoom - 6.5,
    top: 8,
    width: 0,
    height: 0,
    borderLeft: '5px solid transparent',
    borderRight: '5px solid transparent',
    borderTop: `8px solid ${markerColor}`,
    zIndex: 9001,
  };

  const rulerContainer: React.CSSProperties = {
    position: 'absolute',
    height: '10px',
    top: '4px',
    display: 'grid',
    gridRowGap: '0',
    gridColumnGap: '0',
    gridTemplateRows: '100%',
    gridAutoColumns: elementW + 'px',
  };

  const positiveRulerContainer: React.CSSProperties = {
    ...rulerContainer,
    width: positiveUnitsNumber * elementW,
    left: zeroLeftPosition,
  };

  const negativeRulerContainer: React.CSSProperties = {
    ...rulerContainer,
    width: negativeUnitsNumber * elementW,
    left: zeroLeftPosition - negativeUnitsNumber * elementW,
  };

  const positiveDomElements: JSX.Element[] = [];

  if (elementW <= 200) {
    for (let x = 0; x < positiveUnitsNumber; x++) {
      positiveDomElements.push(
        <div
          key={x}
          style={{ ...elementStyle, gridColumn: x + 1, gridRow: 1 }}>
          {elementW > 30 ? x * 100 : ''}
        </div>
      );
    }
  } else if (elementW > 200) {
    for (let x = 0; x < positiveUnitsNumber; x++) {
      const val = x * 100;
      positiveDomElements.push(
        <div
          key={x}
          style={{ ...elementStyle, gridColumn: x + 1, gridRow: 1 }}>
          <div style={insideElementsStyle}>{val}</div>
          <div style={insideElementsStyle}>{val + 1 * 20}</div>
          <div style={insideElementsStyle}>{val + 2 * 20}</div>
          <div style={insideElementsStyle}>{val + 3 * 20}</div>
          <div style={insideElementsStyle}>{val + 4 * 20}</div>
        </div>
      );
    }
  }

  return (
    <div style={rulerStyle}>
      <div id="horizontalMarker" style={markerStyle} />
      <div id="negativeRuler" style={negativeRulerContainer} />
      <div id="positiveRuler" style={positiveRulerContainer}>
        {positiveDomElements}
      </div>
    </div>
  );
};

export default RulerX;
