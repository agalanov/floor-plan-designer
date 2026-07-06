/*jshint esversion: 6 */
import * as THREE from 'three';

const EPSILON = 1e-5,
    COPLANAR = 0,
    FRONT = 1,
    BACK = 2,
    SPANNING = 3;

/**
 * Extract polygons from a BufferGeometry or Mesh for CSG operations.
 * @param {THREE.BufferGeometry|THREE.Mesh} geometry
 * @param {THREE.Matrix4} [matrix]
 * @returns {Polygon[]}
 */
function geometryToPolygons(geometry, matrix) {
  let posAttr, indexAttr, uvAttr, normalAttr;
  let vertices, indices, uvs, normals;

  if (geometry.isMesh) {
    matrix = matrix || geometry.matrix.clone();
    geometry.updateMatrix();
    geometry = geometry.geometry;
  }

  matrix = matrix || new THREE.Matrix4();

  posAttr = geometry.attributes.position;
  indexAttr = geometry.index;
  uvAttr = geometry.attributes.uv;
  normalAttr = geometry.attributes.normal;

  if (!posAttr) return [];

  // If indexed geometry, use index buffer; otherwise assume non-indexed triangles
  if (indexAttr) {
    indices = indexAttr.array;
  } else {
    // Non-indexed: every 3 vertices = 1 triangle
    const count = posAttr.count;
    indices = new Uint16Array(count);
    for (let i = 0; i < count; i++) indices[i] = i;
  }

  const pos = posAttr.array;
  const uvsArray = uvAttr ? uvAttr.array : null;
  const normalsArray = normalAttr ? normalAttr.array : null;

  const polygons = [];

  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i];
    const b = indices[i + 1];
    const c = indices[i + 2];

    const pA = new THREE.Vector3(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]);
    const pB = new THREE.Vector3(pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
    const pC = new THREE.Vector3(pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]);

    pA.applyMatrix4(matrix);
    pB.applyMatrix4(matrix);
    pC.applyMatrix4(matrix);

    let uvA = null, uvB = null, uvC = null;
    if (uvsArray) {
      uvA = new THREE.Vector2(uvsArray[a * 2], uvsArray[a * 2 + 1]);
      uvB = new THREE.Vector2(uvsArray[b * 2], uvsArray[b * 2 + 1]);
      uvC = new THREE.Vector2(uvsArray[c * 2], uvsArray[c * 2 + 1]);
    }

    let nA = null, nB = null, nC = null;
    if (normalsArray) {
      nA = new THREE.Vector3(normalsArray[a * 3], normalsArray[a * 3 + 1], normalsArray[a * 3 + 2]);
      nB = new THREE.Vector3(normalsArray[b * 3], normalsArray[b * 3 + 1], normalsArray[b * 3 + 2]);
      nC = new THREE.Vector3(normalsArray[c * 3], normalsArray[c * 3 + 1], normalsArray[c * 3 + 2]);
    }

    const polygon = new Polygon();
    polygon.vertices.push(
      new Vertex(pA.x, pA.y, pA.z, nA, uvA),
      new Vertex(pB.x, pB.y, pB.z, nB, uvB),
      new Vertex(pC.x, pC.y, pC.z, nC, uvC)
    );
    polygon.calculateProperties();
    polygons.push(polygon);
  }

  return polygons;
}

/**
 * Convert CSG polygons back to a BufferGeometry.
 * @param {Polygon[]} polygons
 * @param {THREE.Matrix4} matrix - inverse matrix to transform back
 * @returns {THREE.BufferGeometry}
 */
function polygonsToGeometry(polygons, matrix) {
  const positions = [];
  const uvs = [];
  const normals = [];
  const indices = [];
  let vertexIndex = 0;
  const vertDict = {};

  for (let i = 0; i < polygons.length; i++) {
    const polygon = polygons[i];
    const vertCount = polygon.vertices.length;

    // Triangulate polygon (assume convex, fan triangulation)
    for (let j = 2; j < vertCount; j++) {
      const triIndices = [0, j - 1, j];

      for (let k = 0; k < 3; k++) {
        const v = polygon.vertices[triIndices[k]];
        const p = new THREE.Vector3(v.x, v.y, v.z);
        p.applyMatrix4(matrix);

        const key = `${p.x},${p.y},${p.z}`;
        if (vertDict[key] !== undefined) {
          indices.push(vertDict[key]);
        } else {
          positions.push(p.x, p.y, p.z);
          vertDict[key] = vertexIndex;
          indices.push(vertexIndex);
          vertexIndex++;
        }

        if (v.uv) {
          uvs.push(v.uv.x, v.uv.y);
        } else {
          uvs.push(0, 0);
        }

        if (v.normal) {
          normals.push(v.normal.x, v.normal.y, v.normal.z);
        } else {
          normals.push(polygon.normal.x, polygon.normal.y, polygon.normal.z);
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);

  return geometry;
}

export default class ThreeBSP {
  constructor(geometry) {
    this.Polygon = Polygon;
    this.Vertex = Vertex;
    this.Node = Node;

    if (geometry instanceof THREE.BufferGeometry || geometry.isBufferGeometry) {
      this.matrix = new THREE.Matrix4();
      const polygons = geometryToPolygons(geometry, this.matrix);
      this.tree = new Node(polygons);
    } else if (geometry instanceof THREE.Mesh) {
      geometry.updateMatrix();
      this.matrix = geometry.matrix.clone();
      const polygons = geometryToPolygons(geometry, this.matrix);
      this.tree = new Node(polygons);
    } else if (geometry instanceof Node) {
      this.tree = geometry;
      this.matrix = new THREE.Matrix4();
      return this;
    } else {
      throw new Error('ThreeBSP: Given geometry is unsupported');
    }
  }

  subtract(other_tree) {
    var a = this.tree.clone(),
        b = other_tree.tree.clone();

    a.invert();
    a.clipTo(b);
    b.clipTo(a);
    b.invert();
    b.clipTo(a);
    b.invert();
    a.build(b.allPolygons());
    a.invert();
    a = new ThreeBSP(a);
    a.matrix = this.matrix;
    return a;
  }

  union(other_tree) {
    var a = this.tree.clone(),
        b = other_tree.tree.clone();

    a.clipTo(b);
    b.clipTo(a);
    b.invert();
    b.clipTo(a);
    b.invert();
    a.build(b.allPolygons());
    a = new ThreeBSP(a);
    a.matrix = this.matrix;
    return a;
  }

  intersect(other_tree) {
    var a = this.tree.clone(),
        b = other_tree.tree.clone();

    a.invert();
    b.clipTo(a);
    b.invert();
    a.clipTo(b);
    b.clipTo(a);
    a.build(b.allPolygons());
    a.invert();
    a = new ThreeBSP(a);
    a.matrix = this.matrix;
    return a;
  }

  toGeometry() {
    var matrix = new THREE.Matrix4().getInverse(this.matrix),
        polygons = this.tree.allPolygons();

    return polygonsToGeometry(polygons, matrix);
  }

  toMesh(material) {
    var geometry = this.toGeometry(),
        mesh = new THREE.Mesh(geometry, material);

    mesh.position.setFromMatrixPosition(this.matrix);
    mesh.rotation.setFromRotationMatrix(this.matrix);

    return mesh;
  }
}

class Polygon {
  constructor(vertices, normal, w) {
    if (!(vertices instanceof Array)) {
      vertices = [];
    }

    this.vertices = vertices;
    if (vertices.length > 0) {
      this.calculateProperties();
    } else {
      this.normal = this.w = undefined;
    }
  }

  calculateProperties() {
    var a = this.vertices[0],
        b = this.vertices[1],
        c = this.vertices[2];

    this.normal = b.clone().subtract(a).cross(
      c.clone().subtract(a)
    ).normalize();

    this.w = this.normal.clone().dot(a);

    return this;
  }

  clone() {
    var i, vertice_count,
        polygon = new Polygon();

    for (i = 0, vertice_count = this.vertices.length; i < vertice_count; i++) {
      polygon.vertices.push(this.vertices[i].clone());
    }
    polygon.calculateProperties();

    return polygon;
  }

  flip() {
    var i, vertices = [];

    this.normal.multiplyScalar(-1);
    this.w *= -1;

    for (i = this.vertices.length - 1; i >= 0; i--) {
      vertices.push(this.vertices[i]);
    }
    this.vertices = vertices;

    return this;
  }

  classifyVertex(vertex) {
    var side_value = this.normal.dot(vertex) - this.w;

    if (side_value < -EPSILON) {
      return BACK;
    } else if (side_value > EPSILON) {
      return FRONT;
    } else {
      return COPLANAR;
    }
  }

  classifySide(polygon) {
    var i, vertex, classification,
        num_positive = 0,
        num_negative = 0,
        vertice_count = polygon.vertices.length;

    for (i = 0; i < vertice_count; i++) {
      vertex = polygon.vertices[i];
      classification = this.classifyVertex(vertex);
      if (classification === FRONT) {
        num_positive++;
      } else if (classification === BACK) {
        num_negative++;
      }
    }

    if (num_positive > 0 && num_negative === 0) {
      return FRONT;
    } else if (num_positive === 0 && num_negative > 0) {
      return BACK;
    } else if (num_positive === 0 && num_negative === 0) {
      return COPLANAR;
    } else {
      return SPANNING;
    }
  }

  splitPolygon(polygon, coplanar_front, coplanar_back, front, back) {
    var classification = this.classifySide(polygon);

    if (classification === COPLANAR) {

      (this.normal.dot(polygon.normal) > 0 ? coplanar_front : coplanar_back).push(polygon);

    } else if (classification === FRONT) {

      front.push(polygon);

    } else if (classification === BACK) {

      back.push(polygon);

    } else {

      var vertice_count,
          i, j, ti, tj, vi, vj,
          t, v,
          f = [],
          b = [];

      for (i = 0, vertice_count = polygon.vertices.length; i < vertice_count; i++) {

        j = (i + 1) % vertice_count;
        vi = polygon.vertices[i];
        vj = polygon.vertices[j];
        ti = this.classifyVertex(vi);
        tj = this.classifyVertex(vj);

        if (ti != BACK) f.push(vi);
        if (ti != FRONT) b.push(vi);
        if ((ti | tj) === SPANNING) {
          t = (this.w - this.normal.dot(vi)) / this.normal.dot(vj.clone().subtract(vi));
          v = vi.interpolate(vj, t);
          f.push(v);
          b.push(v);
        }
      }


      if (f.length >= 3) front.push(new Polygon(f).calculateProperties());
      if (b.length >= 3) back.push(new Polygon(b).calculateProperties());
    }
  }
}

class Vertex {
  constructor(x, y, z, normal, uv) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.normal = normal || new THREE.Vector3();
    this.uv = uv || new THREE.Vector2();
  }

  clone() {
    return new Vertex(this.x, this.y, this.z, this.normal.clone(), this.uv.clone());
  }

  add(vertex) {
    this.x += vertex.x;
    this.y += vertex.y;
    this.z += vertex.z;
    return this;
  }

  subtract(vertex) {
    this.x -= vertex.x;
    this.y -= vertex.y;
    this.z -= vertex.z;
    return this;
  }

  multiplyScalar(scalar) {
    this.x *= scalar;
    this.y *= scalar;
    this.z *= scalar;
    return this;
  }

  cross(vertex) {
    var x = this.x,
        y = this.y,
        z = this.z;

    this.x = y * vertex.z - z * vertex.y;
    this.y = z * vertex.x - x * vertex.z;
    this.z = x * vertex.y - y * vertex.x;

    return this;
  }

  normalize() {
    var length = Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);

    this.x /= length;
    this.y /= length;
    this.z /= length;

    return this;
  }

  dot(vertex) {
    return this.x * vertex.x + this.y * vertex.y + this.z * vertex.z;
  }

  lerp(a, t) {
    this.add(
      a.clone().subtract(this).multiplyScalar(t)
    );

    this.normal.add(
      a.normal.clone().sub(this.normal).multiplyScalar(t)
    );

    this.uv.add(
      a.uv.clone().sub(this.uv).multiplyScalar(t)
    );

    return this;
  }

  interpolate(other, t) {
    return this.clone().lerp(other, t);
  }

  applyMatrix4(m) {

    // input: THREE.Matrix4 affine matrix

    var x = this.x, y = this.y, z = this.z;

    var e = m.elements;

    this.x = e[0] * x + e[4] * y + e[8] * z + e[12];
    this.y = e[1] * x + e[5] * y + e[9] * z + e[13];
    this.z = e[2] * x + e[6] * y + e[10] * z + e[14];

    return this;

  }
}

class Node {
  constructor(polygons) {
    var i, polygon_count,
        front = [],
        back = [];

    this.polygons = [];
    this.front = this.back = undefined;

    if (!(polygons instanceof Array) || polygons.length === 0) return;

    this.divider = polygons[0].clone();

    for (i = 0, polygon_count = polygons.length; i < polygon_count; i++) {
      this.divider.splitPolygon(polygons[i], this.polygons, this.polygons, front, back);
    }

    if (front.length > 0) {
      this.front = new Node(front);
    }

    if (back.length > 0) {
      this.back = new Node(back);
    }
  }

  isConvex(polygons) {
    var i, j;
    for (i = 0; i < polygons.length; i++) {
      for (j = 0; j < polygons.length; j++) {
        if (i !== j && polygons[i].classifySide(polygons[j]) !== BACK) {
          return false;
        }
      }
    }
    return true;
  }

  build(polygons) {
    var i, polygon_count,
        front = [],
        back = [];

    if (!this.divider) {
      this.divider = polygons[0].clone();
    }

    for (i = 0, polygon_count = polygons.length; i < polygon_count; i++) {
      this.divider.splitPolygon(polygons[i], this.polygons, this.polygons, front, back);
    }

    if (front.length > 0) {
      if (!this.front) this.front = new Node();
      this.front.build(front);
    }

    if (back.length > 0) {
      if (!this.back) this.back = new Node();
      this.back.build(back);
    }
  }

  allPolygons() {
    var polygons = this.polygons.slice();
    if (this.front) polygons = polygons.concat(this.front.allPolygons());
    if (this.back) polygons = polygons.concat(this.back.allPolygons());
    return polygons;
  }

  clone() {
    var node = new Node();

    node.divider = this.divider.clone();
    node.polygons = this.polygons.map(function(polygon) {
      return polygon.clone();
    });
    node.front = this.front && this.front.clone();
    node.back = this.back && this.back.clone();

    return node;
  }

  invert() {
    var i, polygon_count, temp;

    for (i = 0, polygon_count = this.polygons.length; i < polygon_count; i++) {
      this.polygons[i].flip();
    }

    this.divider.flip();
    if (this.front) this.front.invert();
    if (this.back) this.back.invert();

    temp = this.front;
    this.front = this.back;
    this.back = temp;

    return this;
  }

  clipPolygons(polygons) {
    var i, polygon_count,
        front, back;

    if (!this.divider) return polygons.slice();

    front = [];
    back = [];

    for (i = 0, polygon_count = polygons.length; i < polygon_count; i++) {
      this.divider.splitPolygon(polygons[i], front, back, front, back);
    }

    if (this.front) front = this.front.clipPolygons(front);
    if (this.back) back = this.back.clipPolygons(back);
    else back = [];

    return front.concat(back);
  }

  clipTo(node) {
    this.polygons = node.clipPolygons(this.polygons);
    if (this.front) this.front.clipTo(node);
    if (this.back) this.back.clipTo(node);
  }
}

window.ThreeBSP = ThreeBSP;
