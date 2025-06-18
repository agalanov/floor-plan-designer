import React, { Component } from 'react';
import { Layer, Grids } from './export';

interface SceneProps {
  scene: {
    height: number;
    layers: any; // Замените на конкретный тип, если знаете его
    selectedLayer: string;
    hashCode: () => string; // Методы, которые должен иметь объект scene
  };
  catalog: any; // Замените на конкретный тип, если знаете его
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
