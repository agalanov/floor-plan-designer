import React from 'react';

const STYLE = {
  stroke: "#0096fd",
  strokeWidth: "1px"
};

const STYLE_TEXT = {
  textAnchor: "middle",
  fontSize: "12px",
  fontFamily: "'Courier New', Courier, monospace",
  pointerEvents: "none",
  fontWeight: "bold",
  WebkitTouchCallout: "none", // iOS Safari
  WebkitUserSelect: "none", // Chrome/Safari/Opera
  MozUserSelect: "none", // Firefox
  MsUserSelect: "none", // Internet Explorer/Edge
  userSelect: "none"
};

interface RulerProps {
  length: number;
  unit: string;
  transform: string;
}

const Ruler: React.FC<RulerProps> = ({ length, unit, transform }) => {
  const distanceText = `${length.toFixed(2)} ${unit}`;

  return (
    <g transform={transform}>
      <text x={length / 2} y="-3" transform="scale(1, -1)" style={STYLE_TEXT as React.CSSProperties}>
        {distanceText}
      </text>
      <line x1="0" y1="-5" x2="0" y2="5" style={STYLE} />
      <line x1={length} y1="-5" x2={length} y2="5" style={STYLE} />
      <line x1="0" y1="0" x2={length} y2="0" style={STYLE} />
    </g>
  );
};

export default Ruler;
