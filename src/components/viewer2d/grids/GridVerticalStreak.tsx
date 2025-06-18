import React from 'react';
import { List } from 'immutable';

interface GridVerticalStreakProps {
  width: number;
  height: number;
  grid: {
    properties: {
      get: (key: string) => any;
      has: (key: string) => boolean;
    };
  };
}

const GridVerticalStreak: React.FC<GridVerticalStreakProps> = ({ width, height, grid }) => {
  const step = grid.properties.get('step');
  let colors: List<any> = List();

  if (grid.properties.has('color')) {
    colors.push(grid.properties.get('color'));
  } else {
    colors = grid.properties.get('colors');
  }

  const rendered: JSX.Element[] = [];
  let i = 0;
  for (let x = 0; x <= width; x += step) {
    const color = colors.get(i % colors.size);
    i++;
    rendered.push(
      <line key={x} x1={x} y1='0' x2={x} y2={height} strokeWidth='1' stroke={color} />
    );
  }

  return <g>{rendered}</g>;
};

export default GridVerticalStreak;
