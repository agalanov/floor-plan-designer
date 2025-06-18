import React from 'react';
import { List } from 'immutable';

interface GridProps {
  width: number;
  height: number;
  grid: {
    properties: {
      get: (key: string) => any;
      has: (key: string) => boolean;
    };
  };
}

const GridHorizontalStreak: React.FC<GridProps> = ({ width, height, grid }) => {
  const step = grid.properties.get('step');
  let colors: List<string> = List();

  if (grid.properties.has('color')) {
    colors.push(grid.properties.get('color'));
  } else {
    colors = grid.properties.get('colors');
  }

  const rendered: JSX.Element[] = [];
  let i = 0;

  for (let y = 0; y <= height; y += step) {
    const color = colors.get(i % colors.size);
    i++;
    rendered.push(
      <line key={y} x1="0" y1={y} x2={width} y2={y} strokeWidth="1" stroke={color} />
    );
  }

  return <g>{rendered}</g>;
};

export default GridHorizontalStreak;
