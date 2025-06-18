import {
  Shape,
  MeshPhongMaterial,
  ShapeGeometry,
  Box3,
  TextureLoader,
  BackSide,
  FrontSide,
  Object3D,
  Mesh,
  MeshBasicMaterial,
  RepeatWrapping,
  Vector2,
  DoubleSide,
  Material,
  BufferGeometry,
  Face,
  Vector3,
  MeshStandardMaterial,
  Color,
  Float32BufferAttribute
} from 'three';

import * as SharedStyle from '../../shared-style';

interface TextureInfo {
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

interface Texture {
  [key: string]: TextureInfo | undefined;
}

interface Element {
  vertices: string[]; // ID ссылок на вершины
  properties: Map<string, any>; // Свойства элемента
  holes: string[]; // ID дыр
  selected: boolean;
}

interface Layer {
  vertices: Map<string, { x: number; y: number }>;
  getIn(path: string[]): any; // Можно уточнить
}

interface Scene extends Object3D { } // Или конкретный тип сцены

interface Textures {
  [key: string]: TextureInfo | undefined;
}

/**
 * Apply a texture to a material
 */
const applyTexture = (
  material: Material,
  texture: TextureInfo | undefined,
  length: number,
  height: number
): void => {
  const loader = new TextureLoader();

  if (texture) {
    const tex = loader.load(texture.uri);
    (material as any).map = tex;
    (material as any).needsUpdate = true;
    tex.wrapS = RepeatWrapping;
    tex.wrapT = RepeatWrapping;
    tex.repeat.set(length * texture.lengthRepeatScale, height * texture.heightRepeatScale);

    if (texture.normal) {
      const normalMap = loader.load(texture.normal.uri);
      (material as any).normalMap = normalMap;
      (material as any).normalScale = new Vector2(
        texture.normal.normalScaleX,
        texture.normal.normalScaleY
      );
      normalMap.wrapS = RepeatWrapping;
      normalMap.wrapT = RepeatWrapping;
      normalMap.repeat.set(
        length * texture.normal.lengthRepeatScale,
        height * texture.normal.heightRepeatScale
      );
    }
  }
};

/**
 * Assign UVs to geometry
 */
const assignUVs = (geometry: BufferGeometry): void => {
  geometry.computeBoundingBox();

  const { min, max } = geometry.boundingBox!;
  const offset = new Vector2(0 - min.x, 0 - min.y);
  const range = new Vector2(max.x - min.x, max.y - min.y);

  const positionAttribute = geometry.attributes.position;
  const index = geometry.index;

  const uvs = [];

  if (index) {
    // Используем индексы
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i);
      const b = index.getX(i + 1);
      const c = index.getX(i + 2);

      const v1 = new Vector3().fromBufferAttribute(positionAttribute, a);
      const v2 = new Vector3().fromBufferAttribute(positionAttribute, b);
      const v3 = new Vector3().fromBufferAttribute(positionAttribute, c);

      uvs.push([
        new Vector2((v1.x + offset.x) / range.x, (v1.y + offset.y) / range.y),
        new Vector2((v2.x + offset.x) / range.x, (v2.y + offset.y) / range.y),
        new Vector2((v3.x + offset.x) / range.x, (v3.y + offset.y) / range.y),
      ]);
    }
  } else {
    // Без индексов - вершины идут последовательно
    for (let i = 0; i < positionAttribute.count; i += 3) {
      const v1 = new Vector3().fromBufferAttribute(positionAttribute, i);
      const v2 = new Vector3().fromBufferAttribute(positionAttribute, i + 1);
      const v3 = new Vector3().fromBufferAttribute(positionAttribute, i + 2);

      uvs.push([
        new Vector2((v1.x + offset.x) / range.x, (v1.y + offset.y) / range.y),
        new Vector2((v2.x + offset.x) / range.x, (v2.y + offset.y) / range.y),
        new Vector2((v3.x + offset.x) / range.x, (v3.y + offset.y) / range.y),
      ]);
    }
  }

  // Преобразуем массив массивов Vector2 в плоский массив чисел
  const uvFlat: number[] = [];
  for (const triangle of uvs) {
    for (const uv of triangle) {
      uvFlat.push(uv.x, uv.y);
    }
  }

  // Устанавливаем UV-атрибут
  geometry.setAttribute('uv', new Float32BufferAttribute(uvFlat, 2));

  geometry.attributes.uv.needsUpdate = true;
};

/**
 * Создает фигуру из массива координат
 */
const createShape = (shapeCoords: [number, number][]): Shape => {
  const shape = new Shape();
  shape.moveTo(shapeCoords[0][0], shapeCoords[0][1]);
  for (let i = 1; i < shapeCoords.length; i++) {
    shape.lineTo(shapeCoords[i][0], shapeCoords[i][1]);
  }
  return shape;
};

/**
 * Создает геометрию области
 */
export function createArea(
  element: Element,
  layer: Layer,
  scene: Scene,
  textures: Textures
): Promise<Mesh> {
  // Получаем вершины и фильтруем undefined
  const vertices: { x: number; y: number }[] = element.vertices
    .map((vertexID) => layer.vertices.get(vertexID))
    .filter((vertex): vertex is { x: number; y: number } => vertex !== undefined);

  let textureName = element.properties.get('texture') as string;
  let colorValue = element.properties.get('patternColor') as number | string;

  if (element.selected) {
    colorValue = SharedStyle.AREA_MESH_COLOR.selected;
  } else if (textureName && textureName !== 'none') {
    colorValue = SharedStyle.AREA_MESH_COLOR.unselected;
  }

  const shape = new Shape();
  shape.moveTo(vertices[0].x, vertices[0].y);
  for (let i = 1; i < vertices.length; i++) {
    shape.lineTo(vertices[i].x, vertices[i].y);
  }

  const areaMaterial = new MeshPhongMaterial({ side: DoubleSide, color: colorValue });

  // Создаем отверстия
  element.holes.forEach((holeID) => {
    const holeCoords: [number, number][] = [];
    layer.getIn(['areas', holeID, 'vertices']).forEach((vertexID: string) => {
      const { x, y } = layer.getIn(['vertices', vertexID]);
      holeCoords.push([x, y]);
    });
    holeCoords.reverse();
    const holeShape = createShape(holeCoords);
    shape.holes.push(holeShape);
  });

  const shapeGeometry = new ShapeGeometry(shape);
  assignUVs(shapeGeometry);

  const mesh = new Mesh(shapeGeometry, new MeshBasicMaterial());
  const boundingBox = new Box3().setFromObject(new Mesh(shapeGeometry, new MeshBasicMaterial()));

  const width = boundingBox.max.x - boundingBox.min.x;
  const height = boundingBox.max.y - boundingBox.min.y;

  const texture = textures[textureName];

  applyTexture(areaMaterial, texture, width, height);

  const areaMesh = new Mesh(shapeGeometry, areaMaterial);
  areaMesh.rotation.x -= Math.PI / 2;
  areaMesh.name = 'floor';

  return Promise.resolve(areaMesh);
}

/**
 * Обновление области
 */
export function updatedArea(
  element: Element,
  layer: Layer,
  scene: Scene,
  textures: Textures,
  mesh: Object3D,
  oldElement: Element,
  differences: string[],
  selfDestroy: () => void,
  selfBuild: () => Promise<Object3D>
): Promise<Object3D> {
  const noPerf = (): Promise<Object3D> => {
    selfDestroy();
    return selfBuild();
  };

  const floor = mesh.getObjectByName('floor');
  if (!floor || !(floor instanceof Mesh)) {
    return Promise.resolve(mesh);
  }

  if (differences[0] === 'selected') {
    const color = element.selected
      ? SharedStyle.AREA_MESH_COLOR.selected
      : (element.properties.get('patternColor') || SharedStyle.AREA_MESH_COLOR.unselected);
    (floor.material as MeshPhongMaterial).color.set(color as Color);
  } else if (differences[0] === 'properties') {
    if (differences[1] === 'texture') {
      return noPerf();
    }
  } else {
    return noPerf();
  }

  return Promise.resolve(mesh);
}
