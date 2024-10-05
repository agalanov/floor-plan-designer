import React, { ReactElement, useState } from 'react';
import { FloorPlanProvider } from '../context/FloorPlanContext';
import Canvas from './Canvas';
import Toolbar from './Toolbar';
import SvgCanvas from './SvgCanvas';
import { FloorElement } from '../types/ElementTypes';
import { elementFabric } from './Element';
import FabricCanvas from './FabricCanvas';


const App: React.FC = () => {
  const [svgState, setSvgState] = useState<string>('');

  const handleSvgChange = (newElements: FloorElement[]) => {

    let svgElements = floorElementsToSVG(newElements);
    console.log('handle Svg Change', { svgElements });
    setSvgState(svgElements);
  };

  return (
    <FloorPlanProvider>
      <Toolbar />
{/*       <Canvas /> */}
      <div>
        <h3>SVG Canvas:</h3>
        <SvgCanvas onChange={handleSvgChange} />
      </div>
{/*       <div>
        <h3>Fabric.js Canvas:</h3>
        <FabricCanvas svgContext={svgState} />
      </div> */}

      <a
        className="App-link"
        href="https://reactjs.org"
        target="_blank"
        rel="noopener noreferrer"
      >
        Learn React
      </a>
    </FloorPlanProvider>

  );
};

export default App;


function floorElementsToSVG(elements: FloorElement[]) {
  const svgElements = elements.map(element => {
    console.log('element', element);
    console.log('element fabric', elementFabric(element));
    let el_html = elementFabric(element)?.html;
    console.log('reactEl.innerHTML', el_html);
    return el_html;
  });
  return svgElements.join('');
}

