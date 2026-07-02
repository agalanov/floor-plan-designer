import {
    Project,
    Line,
    Hole,
    Item,
    Area,
    Layer,
    Vertex
  } from './Export';
  import { Map as ImmutableMap, List } from 'immutable';
  import { Group as GroupModel, State } from '../models';
  import { IDBroker, MathUtils, GeometryUtils } from '../utils/Export';
    
  class Group {

    static select(state: State, groupID: string) {
      const s: any = state;

      let layerList = s.getIn(['scene', 'groups', groupID, 'elements']);

      state = Project.setAlterate(state).updatedState;

      layerList.entrySeq().forEach(([groupLayerID, groupLayerElements]: [string, any]) => {
        state = Layer.unselectAll(state, groupLayerID).updatedState;

        const lines = groupLayerElements.get('lines');
        const holes = groupLayerElements.get('holes');
        const items = groupLayerElements.get('items');
        const areas = groupLayerElements.get('areas');

        if (lines) lines.forEach((lineID: string) => {
          state = Line.select(state, groupLayerID, lineID).updatedState;
        });
        if (holes) holes.forEach((holeID: string) => { 
          state = Hole.select(state, groupLayerID, holeID).updatedState; 
        });
        if (items) items.forEach((itemID: string) => { 
          state = Item.select(state, groupLayerID, itemID).updatedState; 
        });
        if (areas) areas.forEach((areaID: string) => { 
          state = Area.select(state, groupLayerID, areaID).updatedState; 
        });
      });
  
      state = Project.setAlterate(state).updatedState;
  
      const groups = s.getIn(['scene', 'groups']).map((g: any) => g.set('selected', false));
  
      state = state.setIn(['scene', 'groups'], groups).setIn(['scene', 'groups', groupID, 'selected'], true);
  
      return { updatedState: state };
    }
  
    static unselect(state: State, groupID: string) {
      const s: any = state;
      const layerList = s.getIn(['scene', 'groups', groupID, 'elements']);
      const reduced = layerList.reduce((newState: State, layer: any, layerID: string) => {
        return Layer.unselectAll(newState, layerID).updatedState;
      }, state);
      state = reduced.setIn(['scene', 'groups', groupID, 'selected'], false);
  
      return { updatedState: state };
    }
  
    static create(state: State) {
      const groupID = IDBroker.acquireID();
      state = state.setIn(['scene', 'groups', groupID], new GroupModel({ id: groupID, name: groupID }));
  
      return { updatedState: state };
    }
  
    static createFromSelectedElements(state: State) {
      const s: any = state;
      const groupID = IDBroker.acquireID();
      state = state.setIn(['scene', 'groups', groupID], new GroupModel({ id: groupID, name: groupID }));
  
      s.getIn(['scene', 'layers']).forEach((layer: any) => {
        const layerID = layer.get('id');
        const layerElements = {
          'lines': layer.get('lines').filter((el: any) => el.get('selected')),
          'items': layer.get('items').filter((el: any) => el.get('selected')),
          'holes': layer.get('holes').filter((el: any) => el.get('selected')),
          'areas': layer.get('areas').filter((el: any) => el.get('selected'))
        };
  
        for (const elementPrototype in layerElements) {
          (layerElements as any)[elementPrototype].forEach((el: any) => {
            state = this.addElement(state, groupID, layerID, elementPrototype, el.get('id')).updatedState;
          });
        }
      });
  
      return { updatedState: state };
    }
  
    static addElement(state: State, groupID: string, layerID: string, elementPrototype: string, elementID: string) {
      const s: any = state;
      const actualList = s.getIn(['scene', 'groups', groupID, 'elements', layerID, elementPrototype]) || List<string>();

      if (!actualList.contains(elementID)) {
        state = state.setIn(['scene', 'groups', groupID, 'elements', layerID, elementPrototype], actualList.push(elementID));
        state = this.reloadBarycenter(state, groupID).updatedState;
      }
  
      return { updatedState: state };
    }
  
    static setBarycenter(state: State, groupID: string, x?: number, y?: number) {
      if (typeof x !== 'undefined') state = state.setIn(['scene', 'groups', groupID, 'x'], x);
      if (typeof y !== 'undefined') state = state.setIn(['scene', 'groups', groupID, 'y'], y);
  
      return { updatedState: state };
    }
  
    static reloadBarycenter(state: State, groupID: string) {
      const s: any = state;
      const layerList = s.getIn(['scene', 'groups', groupID, 'elements']);
  
      const { a, b, c, d, e, f, SVGHeight } = s.get('viewer2D').toJS();
      const m1 = [
        [a, b, c],
        [d, e, f],
        [0, 0, 1]
      ];
  
      let xBar = 0;
      let yBar = 0;
      let elementCount = 0;
  
      layerList.entrySeq().forEach(([groupLayerID, groupLayerElements]: [string, any]) => {
        state = Layer.unselectAll(state, groupLayerID).updatedState;
  
        const lines = groupLayerElements.get('lines');
        const holes = groupLayerElements.get('holes');
        const items = groupLayerElements.get('items');
        const areas = groupLayerElements.get('areas');
  
        if (lines) lines.forEach((lineID: string) => {
          const vertices = s.getIn(['scene', 'layers', groupLayerID, 'lines', lineID, 'vertices'])
            .map((vID: string) => s.getIn(['scene', 'layers', groupLayerID, 'vertices', vID]));
  
          const { x: x1, y: y1 } = vertices.get(0);
          const { x: x2, y: y2 } = vertices.get(1);
          const { x: xM, y: yM } = GeometryUtils.midPoint(x1, y1, x2, y2);
  
          xBar += xM;
          yBar += yM;
          elementCount++;
        });
  
        if (holes) holes.forEach((holeID: string) => {
          const hole = s.getIn(['scene', 'layers', groupLayerID, 'holes', holeID]);
          const lineVertices = s.getIn(['scene', 'layers', groupLayerID, 'lines', hole.line, 'vertices'])
            .map((vID: string) => s.getIn(['scene', 'layers', groupLayerID, 'vertices', vID]));
          const { x: x1, y: y1 } = lineVertices.get(0);
          const { x: x2, y: y2 } = lineVertices.get(1);
          const { x, y } = GeometryUtils.extendLine(x1, y1, x2, y2, hole.offset * GeometryUtils.pointsDistance(x1, y1, x2, y2));
  
          xBar += x;
          yBar += y;
          elementCount++;
        });
  
        if (items) items.forEach((itemID: string) => {
          const { x, y } = s.getIn(['scene', 'layers', groupLayerID, 'items', itemID]);
  
          xBar += x;
          yBar += y;
          elementCount++;
        });
  
        if (areas) areas.forEach((areaID: string) => {
          const areaVertices = s.getIn(['scene', 'layers', groupLayerID, 'areas', areaID, 'vertices'])
            .map((vID: string) => s.getIn(['scene', 'layers', groupLayerID, 'vertices', vID])).toJS();
          const { x, y } = GeometryUtils.verticesMidPoint(areaVertices);
  
          xBar += x;
          yBar += y;
          elementCount++;
        });
      });
  
      if (elementCount) {
        state = this.setBarycenter(state, groupID, xBar / elementCount, yBar / elementCount).updatedState;
      }
  
      return { updatedState: state };
    }
  
    static removeElement(state: State, groupID: string, layerID: string, elementPrototype: string, elementID: string) {
      const s: any = state;
      const actualList = s.getIn(['scene', 'groups', groupID, 'elements', layerID, elementPrototype]);
  
      if (!actualList || !actualList.contains(elementID)) {
        return { updatedState: state };
      }
  
      state = state.setIn(['scene', 'groups', groupID, 'elements', layerID, elementPrototype], actualList.filterNot((el: string) => el === elementID));
  
      return { updatedState : state };
    }
  
    static setAttributes(state: State, groupID: string, attributes: ImmutableMap<string, any>) {
      state = state.mergeIn(['scene', 'groups', groupID], attributes);
  
      return { updatedState : state };
    }
  
    static setProperties(state: State, groupID: string, properties: ImmutableMap<string, any>) {
      state = state.mergeIn(['scene', 'groups', groupID, 'properties'], properties);
  
      return { updatedState : state };
    }
  
    static remove(state: State, groupID: string) {
      state = state.removeIn(['scene', 'groups', groupID]);
  
      return { updatedState : state };
    }
  
    static removeAndDeleteElements(state: State, groupID: string) {
      const s: any = state;
      const layerList = s.getIn(['scene', 'groups', groupID, 'elements']);
  
      layerList.entrySeq().forEach(([groupLayerID, groupLayerElements]: [string, any]) => {
        state = Layer.unselectAll(state, groupLayerID).updatedState;
  
        const lines = groupLayerElements.get('lines');
        const holes = groupLayerElements.get('holes');
        const items = groupLayerElements.get('items');
        const areas = groupLayerElements.get('areas');
  
        if (lines) {
          lines.forEach((lineID: string) => {
            state = Line.remove(state, groupLayerID, lineID).updatedState;
            state = Layer.detectAndUpdateAreas(state, groupLayerID).updatedState;
          });
        }
  
        if (holes) holes.forEach((holeID: string) => { 
          state = Hole.remove(state, groupLayerID, holeID).updatedState; 
        });
        if (items) items.forEach((itemID: string) => { 
          state = Item.remove(state, groupLayerID, itemID).updatedState; 
        });
        // (actually) no effect by area's destruction
        if (false && areas) areas.forEach((areaID: string) => { 
          state = Area.remove(state, groupLayerID, areaID).updatedState; 
        });
      });
  
      state = state.deleteIn(['scene', 'groups', groupID]);
  
      return { updatedState: state };
    }
  
    static translate(state: State, groupID: string, x: number, y: number) {
      const s: any = state;
      const deltaX = x - s.getIn(['scene', 'groups', groupID, 'x']);
      const deltaY = y - s.getIn(['scene', 'groups', groupID, 'y']);
  
      const layerList = s.getIn(['scene', 'groups', groupID, 'elements']);
  
      layerList.entrySeq().forEach(([groupLayerID, groupLayerElements]: [string, any]) => {
        const lines = groupLayerElements.get('lines');
        const items = groupLayerElements.get('items');
  
        // Move vertices instead lines avoiding multiple vertex translation
        if (lines) {
          const vertices: Record<string, any> = {};
          lines.forEach((lineID: string) => {
            const line = s.getIn(['scene', 'layers', groupLayerID, 'lines', lineID]);
            if (!vertices[line.vertices.get(0)]) vertices[line.vertices.get(0)] = s.getIn(['scene', 'layers', groupLayerID, 'vertices', line.vertices.get(0)]);
            if (!vertices[line.vertices.get(1)]) vertices[line.vertices.get(1)] = s.getIn(['scene', 'layers', groupLayerID, 'vertices', line.vertices.get(1)]);
          });
  
          for (let vertexID in vertices) {
            const { x: xV, y: yV } = vertices[vertexID];
            state = Vertex.setAttributes(state, groupLayerID, vertexID, ImmutableMap({ x: xV + deltaX, y: yV + deltaY } as any) as any).updatedState;
          }
  
          // Need to be separated from setAttributes cycle
          for (let vertexID in vertices) {
            state = Vertex.beginDraggingVertex(state, groupLayerID, vertexID, 0, 0).updatedState;
            state = Vertex.endDraggingVertex(state, 0, 0).updatedState;
          }
        }
  
        if (items) state = items
          .map((itemID: string) => s.getIn(['scene', 'layers', groupLayerID, 'items', itemID]))
          .reduce((newState: State, item: any) => {
            const { x: xI, y: yI } = item;
            return Item.setAttributes(newState, groupLayerID, item.id, ImmutableMap({ x: xI + deltaX, y: yI + deltaY } as any)).updatedState;
          }, state);
  
        state = Layer.detectAndUpdateAreas(state, groupLayerID).updatedState;
      });
  
      state = this.setBarycenter(state, groupID, x, y).updatedState;
      state = Group.select(state, groupID).updatedState;
  
      return { updatedState: state };
    }
  
    static rotate(state: State, groupID: string, newAlpha: number) {
      const s: any = state;
      const { x: barX, y: barY, rotation } = s.getIn(['scene', 'groups', groupID]);
  
      const alpha = newAlpha - rotation;
      state = Group.setAttributes(state, groupID, ImmutableMap({ rotation: newAlpha } as any)).updatedState;
  
      const layerList = s.getIn(['scene', 'groups', groupID, 'elements']);
  
      layerList.entrySeq().forEach(([groupLayerID, groupLayerElements]: [string, any]) => {
        const lines = groupLayerElements.get('lines');
        const items = groupLayerElements.get('items');
  
        // Move vertices instead lines avoiding multiple vertex translation
        if (lines) {
          const vertices: Record<string, any> = {};
          lines.forEach((lineID: string) => {
            const line = s.getIn(['scene', 'layers', groupLayerID, 'lines', lineID]);
            if (!vertices[line.vertices.get(0)]) vertices[line.vertices.get(0)] = s.getIn(['scene', 'layers', groupLayerID, 'vertices', line.vertices.get(0)]);
            if (!vertices[line.vertices.get(1)]) vertices[line.vertices.get(1)] = s.getIn(['scene', 'layers', groupLayerID, 'vertices', line.vertices.get(1)]);
          });
  
          for (let vertexID in vertices) {
            const { x: xV, y: yV } = vertices[vertexID];
            const { x: newX, y: newY } = GeometryUtils.rotatePointAroundPoint(xV, yV, barX, barY, alpha);
            state = Vertex.setAttributes(state, groupLayerID, vertexID, ImmutableMap({ x: newX, y: newY } as any) as any).updatedState;
          }
  
          // Need to be separated from setAttributes cycle
          for (let vertexID in vertices) {
            state = Vertex.beginDraggingVertex(state, groupLayerID, vertexID, 0, 0).updatedState;
            state = Vertex.endDraggingVertex(state, 0, 0).updatedState;
          }
        }
  
        if (items) state = items
          .map((itemID: string) => s.getIn(['scene', 'layers', groupLayerID, 'items', itemID]))
          .reduce((newState: State, item: any) => {
            const { x: xI, y: yI, rotation: rI } = item;
            const { x: newX, y: newY } = GeometryUtils.rotatePointAroundPoint(xI, yI, barX, barY, alpha);
            return Item.setAttributes(newState, groupLayerID, item.id, ImmutableMap({ x: newX, y: newY, rotation: rI + alpha } as any)).updatedState;
          }, state);
  
        state = Layer.detectAndUpdateAreas(state, groupLayerID).updatedState;
      });
  
      state = Group.select(state, groupID).updatedState;
      return { updatedState: state };
    }
  }
  
  export default Group;