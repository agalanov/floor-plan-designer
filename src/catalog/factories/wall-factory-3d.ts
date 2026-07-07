import {
  TextureLoader,
  Mesh,
  RepeatWrapping,
  Vector2,
  BoxGeometry,
  MeshBasicMaterial,
  Group,
  Object3D,
  Material
} from 'three';

import ThreeBSP from '../../utils/threeCSG.es6';
import { verticesDistance } from '../../utils/Geometry';
import * as SharedStyle from '../../shared-style';
import { IElement, ITexture, Vertex } from '../../models';

const halfPI = Math.PI / 2;

interface Layer {
  vertices: Map<string, Vertex>;
  holes: Map<string, any>;
  getIn(path: string[]): any;
  get(key: string): any;
}

interface Scene extends Object3D { }

type Textures = ITexture;

/**
 * Apply a texture to a wall face
 * @param material: The material of the face
 * @param texture: The texture to load
 * @param length: The lenght of the face
 * @param height: The height of the face
 */
const applyTexture = (material: Material, texture: any, length: number, height: number): void => {
  let loader = new TextureLoader();

  if (texture) {
    (material as any).map = loader.load(texture.uri);
    (material as any).needsUpdate = true;
    (material as any).map.wrapS = RepeatWrapping;
    (material as any).map.wrapT = RepeatWrapping;
    (material as any).map.repeat.set(length * texture.lengthRepeatScale, height * texture.heightRepeatScale);

    if (texture.normal) {
      (material as any).normalMap = loader.load(texture.normal.uri);
      (material as any).normalScale = new Vector2(texture.normal.normalScaleX, texture.normal.normalScaleY);
      (material as any).normalMap.wrapS = RepeatWrapping;
      (material as any).normalMap.wrapT = RepeatWrapping;
      (material as any).normalMap.repeat.set(length * texture.normal.lengthRepeatScale, height * texture.normal.heightRepeatScale);
    }
  }
};

export function buildWall(
  element: IElement,
  layer: Layer,
  scene: Scene,
  textures: Textures
): Promise<Group> {
  // Get the two vertices of the wall
  let vertex0 = layer.vertices.get(element.vertices[0]);
  let vertex1 = layer.vertices.get(element.vertices[1]);
  let inverted = false;

  if (!vertex0 || !vertex1) {
    return Promise.reject(new Error('Wall vertices not found'));
  }

  // The first vertex is the smaller one
  if (vertex0.x > vertex1.x) {
    let app = vertex0;
    vertex0 = vertex1;
    vertex1 = app;
    inverted = true;
  }

  // Get height and thickness of the wall converting them into the current scene units
  let height: number = element.properties.getIn(['height', 'length']) as number;
  let thickness: number = element.properties.getIn(['thickness', 'length']) as number;
  let halfThickness: number = thickness / 2;
  let faceThickness: number = 0.2;
  let faceDistance: number = 1;

  let distance: number = verticesDistance(vertex0, vertex1);
  let halfDistance: number = distance / 2;

  let soulMaterial = new MeshBasicMaterial({ color: (element.selected ? SharedStyle.MESH_SELECTED : 0xD3D3D3) });
  let soul: Mesh = new Mesh(new BoxGeometry(distance, height, thickness), soulMaterial);

  let alpha: number = Math.asin((vertex1.y - vertex0.y) / (distance));

  let sinAlpha: number = Math.sin(alpha);
  let cosAlpha: number = Math.cos(alpha);

  soul.position.y += height / 2;
  soul.position.x += halfDistance * cosAlpha;
  soul.position.z -= halfDistance * sinAlpha;

  soul.rotation.y = alpha;

  element.holes.forEach((holeID: string) => {
    let holeData = layer.holes.get(holeID);

    if (!holeData) return;

    let holeWidth: number = holeData.properties.getIn(['width', 'length']);
    let holeHeight: number = holeData.properties.getIn(['height', 'length']);
    let holeAltitude: number = holeData.properties.getIn(['altitude', 'length']);
    let offset: number = inverted ? 1 - holeData.offset : holeData.offset;
    let holeDistance: number = offset * distance;

    let holeGeometry = new BoxGeometry(holeWidth, holeHeight, thickness);
    let holeMesh = new Mesh(holeGeometry);

    holeMesh.position.y += holeHeight / 2 + holeAltitude;
    holeMesh.position.x += holeDistance * cosAlpha;
    holeMesh.position.z -= holeDistance * sinAlpha;

    holeMesh.rotation.y = alpha;

    const ThreeBSPAny: any = ThreeBSP;
    let wallBSP = new ThreeBSPAny(soul);
    let holeBSP = new ThreeBSPAny(holeMesh);

    let wallWithHoleBSP = wallBSP.subtract(holeBSP);
    soul = wallWithHoleBSP.toMesh(soulMaterial);
  });

  soul.name = 'soul';

  let frontMaterial = new MeshBasicMaterial();
  let backMaterial = new MeshBasicMaterial();

  applyTexture(frontMaterial, textures[element.properties.get('textureB') as string], distance, height);
  applyTexture(backMaterial, textures[element.properties.get('textureA') as string], distance, height);

  let scaleFactor: number = faceThickness / thickness;
  let texturedFaceDistance: number = halfThickness + faceDistance;

  let frontFace: Mesh = soul.clone();
  frontFace.material = frontMaterial;
  frontFace.scale.set(1, 1, scaleFactor);
  frontFace.position.x += texturedFaceDistance * Math.cos(alpha - (halfPI));
  frontFace.position.z -= texturedFaceDistance * Math.sin(alpha - (halfPI));
  frontFace.name = 'frontFace';

  let backFace: Mesh = soul.clone();
  backFace.material = backMaterial;
  backFace.scale.set(1, 1, scaleFactor);
  backFace.position.x += texturedFaceDistance * Math.cos(alpha + (halfPI));
  backFace.position.z -= texturedFaceDistance * Math.sin(alpha + (halfPI));
  backFace.name = 'backFace';

  let merged = new Group();
  merged.add(soul, frontFace, backFace);

  return Promise.resolve(merged);
}

export function updatedWall(
  element: IElement,
  layer: Layer,
  scene: Scene,
  textures: Textures,
  mesh: Group,
  oldElement: IElement,
  differences: string[],
  selfDestroy: () => void,
  selfBuild: () => Promise<Group>
): Promise<Group> {
  let noPerf = (): Promise<Group> => { selfDestroy(); return selfBuild(); };

  let soul: Object3D | undefined = mesh.getObjectByName('soul');
  let frontFace: Object3D | undefined = mesh.getObjectByName('frontFace');
  let backFace: Object3D | undefined = mesh.getObjectByName('backFace');

  if (!soul || !frontFace || !backFace) {
    return noPerf();
  }

  if (differences[0] == 'selected') {
    (soul as Mesh).material = new MeshBasicMaterial({ color: (element.selected ? SharedStyle.MESH_SELECTED : 0xD3D3D3) });
  }
  else if (differences[0] == 'properties') {

    if (differences[1] == 'thickness') {
      let newThickness: number = element.properties.getIn(['properties', 'thickness', 'length']) as number;
      let oldThickness: number = oldElement.properties.getIn(['properties', 'thickness', 'length']) as number;
      let halfNewThickness: number = newThickness / 2;
      let texturedFaceDistance: number = halfNewThickness + 1;
      let originalThickness: number = oldThickness / soul.scale.z;
      let alpha: number = soul.rotation.y;

      let xTemp: number = texturedFaceDistance * Math.cos(alpha - (halfPI));
      let zTemp: number = texturedFaceDistance * Math.sin(alpha - (halfPI));

      soul.scale.set(1, 1, (newThickness / originalThickness));

      frontFace.position.x = soul.position.x + (xTemp);
      frontFace.position.z = soul.position.z + (zTemp);

      backFace.position.x = soul.position.x - (xTemp);
      backFace.position.z = soul.position.z - (zTemp);
    }
    else return noPerf();
  }
  else return noPerf();

  return Promise.resolve(mesh);
}