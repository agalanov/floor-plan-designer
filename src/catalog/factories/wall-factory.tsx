import React from 'react';
import { buildWall, updatedWall } from './wall-factory-3d';
import * as SharedStyle from '../../shared-style';
import * as Geometry from '../../utils/Geometry';
import Translator from '../../translator/translator';
import { IElement, Layer, Scene } from '../../models';

interface TextureInfo {
  name: string;
  uri: string;
  lengthRepeatScale: number;
  heightRepeatScale: number;
  normal?: {
    uri: string;
    normalScaleX: number;
    normalScaleY: number;
    lengthRepeatScale: number;
    heightRepeatScale: number;
  };
}

interface Textures {
  [key: string]: TextureInfo | undefined;
}

const epsilon: number = 20;
const STYLE_TEXT: React.CSSProperties = { textAnchor: 'middle' };
const STYLE_LINE: React.CSSProperties = { stroke: SharedStyle.LINE_MESH_COLOR.selected };
const STYLE_RECT: React.CSSProperties = { strokeWidth: 1, stroke: SharedStyle.LINE_MESH_COLOR.unselected, fill: 'url(#diagonalFill)' };
const STYLE_RECT_SELECTED: React.CSSProperties = { ...STYLE_RECT, stroke: SharedStyle.LINE_MESH_COLOR.selected };

let translator = new Translator();

interface Info {
  title: string;
  tag: string;
  description: string;
  image: string;
}

interface WallElement {
  name: string;
  prototype: string;
  info: Info;
  properties: {
    [key: string]: {
      label: string;
      type: string;
      defaultValue: any;
      values?: { [key: string]: string };
    };
  };
  render2D: (element: IElement, layer: Layer, scene: Scene) => JSX.Element;
  render3D: (element: IElement, layer: Layer, scene: Scene) => Promise<any>;
  updateRender3D: (element: IElement, layer: Layer, scene: Scene, mesh: any, oldElement: IElement, differences: string[], selfDestroy: () => void, selfBuild: () => Promise<any>) => Promise<any>;
}

export default function WallFactory(name: string, info: Info, textures: Textures): WallElement {

  let wallElement: WallElement = {
    name,
    prototype: 'lines',
    info,
    properties: {
      height: {
        label: translator.t('height'),
        type: 'length-measure',
        defaultValue: {
          length: 300,
        }
      },
      thickness: {
        label: translator.t('thickness'),
        type: 'length-measure',
        defaultValue: {
          length: 20
        }
      }
    },

    render2D: function (element: IElement, layer: Layer, scene: Scene): JSX.Element {
      let vertex0 = layer.vertices.get(element.vertices[0]);
      let vertex1 = layer.vertices.get(element.vertices[1]);

      if (!vertex0 || !vertex1) {
        return <g />;
      }

      let { x: x1, y: y1 } = vertex0;
      let { x: x2, y: y2 } = vertex1;

      let length: number = Geometry.pointsDistance(x1, y1, x2, y2);
      let length_5: number = length / 5;

      let thickness: number = element.properties.getIn(['properties', 'thickness', 'length']) as number;
      let half_thickness: number = thickness / 2;
      let half_thickness_eps: number = half_thickness + epsilon;
      let char_height: number = 11;
      let extra_epsilon: number = 5;
      let textDistance: number = half_thickness + epsilon + extra_epsilon;

      return (element.selected) ?
        <g>
          <rect x="0" y={-half_thickness} width={length} height={thickness} style={STYLE_RECT_SELECTED} />
          <line x1={length_5} y1={-half_thickness_eps} x2={length_5} y2={half_thickness_eps} style={STYLE_LINE} />
          <text x={length_5} y={textDistance + char_height} style={STYLE_TEXT}>A</text>
          <text x={length_5} y={-textDistance} style={STYLE_TEXT}>B</text>
        </g> :
        <rect x="0" y={-half_thickness} width={length} height={thickness} style={STYLE_RECT} />
    },

    render3D: function (element: IElement, layer: Layer, scene: Scene): Promise<any> {
      return buildWall(element, layer as any, scene as any, textures);
    },

    updateRender3D: (element: IElement, layer: Layer, scene: Scene, mesh: any, oldElement: IElement, differences: string[], selfDestroy: () => void, selfBuild: () => Promise<any>): Promise<any> => {
      return updatedWall(element, layer as any, scene as any, textures, mesh, oldElement, differences, selfDestroy, selfBuild);
    }

  };

  if (textures && Object.keys(textures).length > 0) {

    let textureValues: { [key: string]: string } = { 'none': 'None' };

    for (let textureName in textures) {
      if (Object.prototype.hasOwnProperty.call(textures, textureName) && textures[textureName]) {
        textureValues[textureName] = textures[textureName]!.name;
      }
    }

    wallElement.properties.textureA = {
      label: translator.t('texture') + ' A',
      type: 'enum',
      defaultValue: textureValues.bricks ? 'bricks' : 'none',
      values: textureValues
    };

    wallElement.properties.textureB = {
      label: translator.t('texture') + ' B',
      type: 'enum',
      defaultValue: textureValues.bricks ? 'bricks' : 'none',
      values: textureValues
    };

  }

  return wallElement;
}