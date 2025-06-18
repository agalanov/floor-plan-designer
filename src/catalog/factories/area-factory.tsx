import React from 'react';
import { createArea, updatedArea } from './area-factory-3d';
import * as SharedStyle from '../../shared-style';
import Translator from '../../translator/translator';
import { Area, Layer } from '../../class/Export';


// Предположим, что есть интерфейсы для layer, scene, vertex, area, etc.
/* interface Vertex {
  x: number;
  y: number;
} */

/* interface Layer {
  vertices: Map<string, Vertex>;
  areas: Map<string, Area>;
} */

/* interface Scene {
  // свойства сцены
}

interface Area {
  vertices: string[]; // массив ID вершин
  holes: string[]; // массив ID областей-пролетов
  selected?: boolean;
  properties: Map<string, { get: (prop: string) => any }>;
}

interface Textures {
  [key: string]: {
    name: string;
  };
} */

interface Info {
  // структура info, если есть
  [key: string]: any;
}

interface AreaElement {
  name: string;
  prototype: string;
  info: {
    visibility: {
      catalog: boolean;
      layerElementsVisible: boolean;
    };
    [key: string]: any;
  };
  properties: {
    [key: string]: {
      label: string;
      type: string;
      defaultValue: any;
      values?: { [key: string]: string };
    };
  };
  render2D: (
    element: Area,
    layer: Layer,
    scene: Scene
  ) => JSX.Element;
  render3D: (
    element: Area,
    layer: Layer,
    scene: Scene
  ) => JSX.Element;
  updateRender3D: (
    element: Area,
    layer: Layer,
    scene: Scene,
    mesh: any,
    oldElement: Area,
    differences: any,
    selfDestroy: () => void,
    selfBuild: () => void
  ) => any;
}

class TranslatorType {
  t(key: string): string {
    // реализация метода перевода
    return key; // пример
  }
}

const translator = new TranslatorType();

interface AreaFactoryProps {
  name: string;
  info: Info;
  textures?: Textures;
}

export default function AreaFactory({ name, info, textures }: AreaFactoryProps): AreaElement {
  const areaElement: AreaElement = {
    name,
    prototype: 'areas',
    info: {
      ...info,
      visibility: {
        catalog: false,
        layerElementsVisible: false,
      },
    },
    properties: {
      patternColor: {
        label: translator.t('color'),
        type: 'color',
        defaultValue: SharedStyle.AREA_MESH_COLOR.unselected,
      },
      thickness: {
        label: translator.t('thickness'),
        type: 'length-measure',
        defaultValue: {
          length: 0,
        },
      },
    },

    render2D: (element: Area, layer: Layer, scene: Scene): JSX.Element => {
      let path = '';

      // Построение пути по вершинам
      element.vertices.forEach((vertexID, ind) => {
        const vertex = layer.vertices.get(vertexID);
        if (vertex) {
          path += (ind ? 'L' : 'M') + vertex.x + ' ' + vertex.y + ' ';
        }
      });

      // Обработка дыр
      element.holes.forEach((areaID) => {
        const area = layer.areas.get(areaID);
        if (area) {
          // Обратный порядок вершин для дыр
          area.vertices.slice().reverse().forEach((vertexID, ind) => {
            const vertex = layer.vertices.get(vertexID);
            if (vertex) {
              path += (ind ? 'L' : 'M') + vertex.x + ' ' + vertex.y + ' ';
            }
          });
        }
      });

      const fill =
        element.selected
          ? SharedStyle.AREA_MESH_COLOR.selected
          : (element.properties.get('patternColor') ?? SharedStyle.AREA_MESH_COLOR.unselected);

      return <path d={path} fill={fill} />;
    },

    render3D: (element: Area, layer: Layer, scene: Scene): JSX.Element => {
      return createArea(element, layer, scene, textures);
    },

    updateRender3D: (
      element: Area,
      layer: Layer,
      scene: Scene,
      mesh: any,
      oldElement: Area,
      differences: any,
      selfDestroy: () => void,
      selfBuild: () => void
    ) => {
      return updatedArea(
        element,
        layer,
        scene,
        textures,
        mesh,
        oldElement,
        differences,
        selfDestroy,
        selfBuild
      );
    },
  };

  // Если есть textures, добавляем property texture
  if (textures && Object.keys(textures).length > 0) {
    const textureValues: { [key: string]: string } = { none: 'None' };

    for (const textureName in textures) {
      if (Object.prototype.hasOwnProperty.call(textures, textureName)) {
        textureValues[textureName] = textures[textureName].name;
      }
    }

    areaElement.properties['texture'] = {
      label: translator.t('texture'),
      type: 'enum',
      defaultValue: 'none',
      values: textureValues,
    };
  }

  return areaElement;
}
