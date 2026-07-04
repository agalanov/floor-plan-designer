import { Map, List, Record } from 'immutable';
import { Vertex as VertexModel, State as StateModel, State } from '../models';
import {
    IDBroker,
    GeometryUtils,
    SnapSceneUtils,
    SnapUtils
} from '../utils/Export';
import {
    MODE_DRAGGING_VERTEX,
    MODE_IDLE
} from '../types/Constants';
import { Layer, Line, Group } from '../class/Export';

class Vertex {

    static add(
        state: State,
        layerID: string,
        x: number,
        y: number,
        relatedPrototype: string,
        relatedID: string
    ): { updatedState: State; vertex: VertexModel } {
        const s: any = state;
        const vertices: any = s.getIn(['scene', 'layers', layerID, 'vertices']);

        let vertex: VertexModel | undefined;

        if (vertices) {
            vertex = vertices.find((v: any) => GeometryUtils.samePoints(v, new VertexModel({x, y})));
        }        

        if (vertex) {
            vertex = (vertex as any).update(relatedPrototype, (related: any) => {
                if (List.isList(related)) {
                  return related.push(relatedID);
                }
                return related;
              });
        } else {
            vertex = new VertexModel({
                id: IDBroker.acquireID(),
                x, y,
                [relatedPrototype]: List([relatedID])
            });
        }
    
        state = state.setIn(['scene', 'layers', layerID, 'vertices', vertex.id], vertex);
    
        return { updatedState: state, vertex };
    }

    static setAttributes(
        state: State,
        layerID: string,
        vertexID: string,
        vertexAttributes: any
    ): { updatedState: State } {
        state = state.mergeIn(['scene', 'layers', layerID, 'vertices', vertexID], vertexAttributes);

        return { updatedState: state };
    }

    static addElement(
        state: State,
        layerID: string,
        vertexID: string,
        elementPrototype: string,
        elementID: string
    ): { updatedState: State } {
        state = state.updateIn(['scene', 'layers', layerID, 'vertices', vertexID, elementPrototype], (list: any) => {
            if (List.isList(list)) {
              return list.push(elementID);
            }
            return list;
          });
        return { updatedState: state };
    }

    static removeElement(
        state: State,
        layerID: string,
        vertexID: string,
        elementPrototype: string,
        elementID: string
    ): { updatedState: State } {
        const s: any = state;
        const elements: any = s.getIn(['scene', 'layers', layerID, 'vertices', vertexID, elementPrototype]);
        let elementIndex: number = -1;

        if (elements) {
            elementIndex = elements.findIndex((el: any) => el === elementID);
        }        

        if (elementIndex !== -1) {
            state = state.updateIn(['scene', 'layers', layerID, 'vertices', vertexID, elementPrototype], (list: any) => list.remove(elementIndex));
        }
        return { updatedState: state };
    }

    static select(
        state: State,
        layerID: string,
        vertexID: string
    ): { updatedState: State } {
        state = state.setIn(['scene', 'layers', layerID, 'vertices', vertexID, 'selected'], true);
        state = state.updateIn(['scene', 'layers', layerID, 'selected', 'vertices'], (elems: any) => { if (List.isList(elems)) { return elems.push(vertexID); } return elems; });

        return { updatedState: state };
    }

    static unselect(
        state: State,
        layerID: string,
        vertexID: string
    ): { updatedState: State } {
        state = state.setIn(['scene', 'layers', layerID, 'vertices', vertexID, 'selected'], false);
        state = state.updateIn(['scene', 'layers', layerID, 'selected', 'vertices'], (elems: any) => elems.filter((el: any) => el.id !== vertexID));

        return { updatedState: state };
    }

    static remove(
        state: State,
        layerID: string,
        vertexID: string,
        relatedPrototype: string | null,
        relatedID: string | null,
        forceRemove: boolean
    ): { updatedState: State } {
        const s: any = state;
        let vertex = s.getIn(['scene', 'layers', layerID, 'vertices', vertexID]);

        if (vertex) {
            if (relatedPrototype && relatedID) {
                vertex = vertex.update(relatedPrototype, (related: any) => {
                    let index = related.findIndex((ID: string) => relatedID === ID);
                    return related.delete(index);
                });
            }

            let inUse = vertex.areas.size || vertex.lines.size;

            if (inUse && !forceRemove) {
                state = state.setIn(['scene', 'layers', layerID, 'vertices', vertexID], vertex);
            } else {
                state = state.deleteIn(['scene', 'layers', layerID, 'vertices', vertexID]);
            }
        }

        return { updatedState: state };
    }

    static beginDraggingVertex(
        state: State,
        layerID: string,
        vertexID: string,
        x: number,
        y: number
    ): { updatedState: State } {
        const s: any = state;
        let snapElements = SnapSceneUtils.sceneSnapElements(s.scene, List(), s.snapMask);

        state = state.merge({
            mode: MODE_DRAGGING_VERTEX,
            snapElements: snapElements as any,
            draggingSupport: Map({
                layerID,
                vertexID,
                previousMode: s.get('mode')
            })
        });

        return { updatedState: state };
    }

    static updateDraggingVertex(
        state: State,
        x: number,
        y: number
    ): { updatedState: State } {
        const s: any = state;
        let { draggingSupport, snapElements, scene } = s;

        let snap = null;
        if (s.snapMask && !s.snapMask.isEmpty()) {
            snap = SnapUtils.nearestSnap(snapElements, x, y, s.snapMask);
            if (snap) ({ x, y } = snap.point);
        }

        let layerID = draggingSupport.get('layerID');
        let vertexID = draggingSupport.get('vertexID');
        state = state.merge({
            activeSnapElement: snap ? snap.snap : null,
            scene: scene.mergeIn(['layers', layerID, 'vertices', vertexID], { x, y })
        });

        return { updatedState: state };
    }

    static endDraggingVertex(
        state: State,
        x: number,
        y: number
    ): { updatedState: State } {
        const s: any = state;
        let { draggingSupport } = s;
        let layerID = draggingSupport.get('layerID');
        let vertexID = draggingSupport.get('vertexID');
        let lines = s.getIn(['scene', 'layers', layerID, 'vertices', vertexID, 'lines']);

        if (lines) {
            state = lines.reduce(
                (reducedState: State, lineID: string) => {
                    const rs: any = reducedState;
                    if (!rs.getIn(['scene', 'layers', layerID, 'lines', lineID])) return reducedState;

                    let v_id0 = rs.getIn(['scene', 'layers', layerID, 'lines', lineID, 'vertices', 0]);
                    let v_id1 = rs.getIn(['scene', 'layers', layerID, 'lines', lineID, 'vertices', 1]);
                    let oldVertexID = v_id0 === vertexID ? v_id1 : v_id0;

                    let oldVertex = rs.getIn(['scene', 'layers', layerID, 'vertices', oldVertexID]);
                    let vertex = rs.getIn(['scene', 'layers', layerID, 'vertices', vertexID]);

                    let oldHoles: Array<{ hole: any, offsetPosition: any }> = [];

                    let orderedVertices = GeometryUtils.orderVertices([oldVertex, vertex]);

                    let holes = rs
                        .getIn(['scene', 'layers', layerID, 'lines', lineID, 'holes'])
                        .forEach((holeID: string) => {
                            let hole = rs.getIn(['scene', 'layers', layerID, 'holes', holeID]);
                            let oldLineLength = GeometryUtils.pointsDistance(oldVertex.x, oldVertex.y, vertex.x, vertex.y);
                            let offset = GeometryUtils.samePoints(orderedVertices[1], rs.getIn(['scene', 'layers', layerID, 'lines', lineID, 'vertices', 1])) ? (1 - hole.offset) : hole.offset;
                            let offsetPosition = GeometryUtils.extendLine(oldVertex.x, oldVertex.y, vertex.x, vertex.y, oldLineLength * offset);

                            oldHoles.push({ hole, offsetPosition });
                        });

                    let lineType = rs.getIn(['scene', 'layers', layerID, 'lines', lineID, 'type']);
                    let lineProps = rs.getIn(['scene', 'layers', layerID, 'lines', lineID, 'properties']);
                    let lineGroups = rs
                        .getIn(['scene', 'groups'])
                        .filter((group: any) => {
                            const lines = group.getIn(['elements', layerID, 'lines']);
                            return lines && lines.contains(lineID);
                        });

                    reducedState = Layer.removeZeroLengthLines(reducedState, layerID).updatedState;
                    reducedState = Layer.mergeEqualsVertices(reducedState, layerID, vertexID).updatedState;
                    reducedState = Line.remove(reducedState, layerID, lineID).updatedState;

                    if (!GeometryUtils.samePoints(oldVertex, vertex)) {
                        let ret = Line.createAvoidingIntersections(
                            reducedState,
                            layerID,
                            lineType,
                            oldVertex.x,
                            oldVertex.y,
                            vertex.x,
                            vertex.y,
                            lineProps,
                            oldHoles
                        );

                        reducedState = ret.updatedState;

                        // Re-add to old line's groups if present
                        ret.lines.forEach((addedLine: any) => {
                            lineGroups.forEach((oldLineGroup: any) => {
                                reducedState = Group.addElement(reducedState, oldLineGroup.id, layerID, 'lines', addedLine.id).updatedState;
                            });
                        });
                    }

                    return reducedState;
                },
                state
            );
        }

        state = Layer.detectAndUpdateAreas(state, layerID).updatedState;

        state = state.merge({
            mode: draggingSupport.get('previousMode'),
            draggingSupport: null,
            activeSnapElement: null,
            snapElements: List()
        });

        return { updatedState: state };
    }
}

export default Vertex;
