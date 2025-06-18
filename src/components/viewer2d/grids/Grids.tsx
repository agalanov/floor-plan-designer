import React from 'react';
import GridHorizontalStreak from './GridHorizontalStreak';
import GridVerticalStreak from './GridVerticalStreak';
import { Map } from 'immutable';

// Define types for the props and the grid
interface Grid {
  type: 'horizontal-streak' | 'vertical-streak'; // Add other grid types if needed
  // Add other properties that a grid may have
}

interface Scene {
  width: number;
  height: number;
  grids: Map<string, Grid>; // Assuming grids is an Immutable.js Map
}

interface GridsProps {
  scene: Scene;
}

const Grids: React.FC<GridsProps> = ({ scene }) => {
  const { width, height, grids } = scene;

  const renderedGrids = grids.entrySeq().map(([gridID, grid]) => {
    switch (grid.type) {
      case 'horizontal-streak':
        return (
          <GridHorizontalStreak key={gridID} width={width} height={height} grid={grid} />
        );

      case 'vertical-streak':
        return (
          <GridVerticalStreak key={gridID} width={width} height={height} grid={grid} />
        );

      default:
        console.warn(`grid ${grid.type} not allowed`);
        return null; // Return null for non-allowed grids to avoid rendering issues
    }
  });

  return <g>{renderedGrids}</g>;
};

export default Grids;
