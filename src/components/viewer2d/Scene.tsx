import React, { Component } from 'react';
import Layer from './Layer';
import Grids from './grids/Grids';
import { Map } from 'immutable';

interface SceneProps {
  scene: {
    width: number;
    height: number;
    layers: Map<string, any>;
    selectedLayer: string;
    grids: Map<string, any>;
    hashCode: () => string;
    guides?: {
      horizontal?: Map<string, any>;
      vertical?: Map<string, any>;
    };
  };
  catalog?: any;
}

interface SceneState {}

class Scene extends Component<SceneProps, SceneState> {
  shouldComponentUpdate(nextProps: SceneProps): boolean {
    return this.props.scene.hashCode() !== nextProps.scene.hashCode();
  }

  render() {
    const { scene, catalog } = this.props;
    const { layers } = scene;

    const selectedLayer = layers.get(scene.selectedLayer);

    return (
      <g>
        <Grids scene={scene} />
        <g style={{ pointerEvents: 'none' }}>
          {layers.entrySeq()
            .filter(([layerID, layer]: [string, any]) => {
              return layerID !== scene.selectedLayer && layer.visible;
            })
            .map(([layerID, layer]: [string, any]) => (
              <Layer key={layerID} layer={layer} scene={scene} catalog={catalog} />
            ))}
        </g>
        <Layer key={selectedLayer.id} layer={selectedLayer} scene={scene} catalog={catalog} />
      </g>
    );
  }
}

export default Scene;
