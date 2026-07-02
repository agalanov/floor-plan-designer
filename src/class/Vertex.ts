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

// Define the state type according to your application state structure
/* interface State {
    scene: {
        layers: Map<string, LayerType>;
        // other properties of your state
    };
    snapMask: List<any>; // Define this properly based on your application's needs
    mode: string;
    draggingSupport?: Map<string, any>; // Customize based on your usage
    activeSnapElement?: any; // Customize based on your usage
    snapElements: List<any>; // Define this if necessary
} */


// Layer and Vertex type definitions
interface LayerType {
    vertices: Map<string, VertexModel>;
    // other properties of Layer
}

class Vertex {

    static add(
        state: State,
        layerID: string,
        x: number,
        y: number,
        relatedPrototype: "x" | "y" | "misc" | "prototype" | "lines" | "areas" | "id" | "type" | "name" | "selected" | "properties" | "visible",
        relatedID: string
    ): { updatedState: State; vertex: VertexModel } {

        const vertices: List<VertexModel> | undefined = state.getIn(['scene', 'layers', layerID, 'vertices']) as List<VertexModel> | undefined;

        let vertex: VertexModel | undefined;

        if (vertices) {
            vertex = vertices.find(vertex => GeometryUtils.samePoints(vertex, new VertexModel({x, y})));
        }        

        if (vertex) {
            vertex = vertex.update(relatedPrototype, related => {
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
        vertexAttributes: Partial<VertexModel>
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
        state = state.updateIn(['scene', 'layers', layerID, 'vertices', vertexID, elementPrototype], list => {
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
        const elements: List<VertexModel> | undefined = state.getIn(['scene', 'layers', layerID, 'vertices', vertexID, elementPrototype]) as List<VertexModel> | undefined;
        let elementIndex: number;

        if (elements) {
            elementIndex = elements.find(el => el === elementID);
        }        

        //let elementIndex = state.getIn(['scene', 'layers', layerID, 'vertices', vertexID, elementPrototype]).findIndex(el => el === elementID);
        if (elementIndex !== -1) {
            state = state.updateIn(['scene', 'layers', layerID, 'vertices', vertexID, elementPrototype], list => list.remove(elementIndex));
        }
        return { updatedState: state };
    }

    static select(
        state: State,
        layerID: string,
        vertexID: string
    ): { updatedState: State } {
        state = state.setIn(['scene', 'layers', layerID, 'vertices', vertexID, 'selected'], true);
        state = state.updateIn(['scene', 'layers', layerID, 'selected', 'vertices'], (elems) => { if (List.isList(elems)) { elems.push(vertexID) } });

        return { updatedState: state };
    }

    static unselect(
        state: State,
        layerID: string,
        vertexID: string
    ): { updatedState: State } {
        state = state.setIn(['scene', 'layers', layerID, 'vertices', vertexID, 'selected'], false);
        state = state.updateIn(['scene', 'layers', layerID, 'selected', 'vertices'], elems => elems.filter(el => el.id !== vertexID));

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
        let vertex = state.getIn(['scene', 'layers', layerID, 'vertices', vertexID]);

        if (vertex) {
            if (relatedPrototype && relatedID) {
                vertex = vertex.update(relatedPrototype, related => {
                    let index = related.findIndex(ID => relatedID === ID);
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
        let snapElements = SnapSceneUtils.sceneSnapElements(state.scene, new List(), state.snapMask);

        state = state.merge({
            mode: MODE_DRAGGING_VERTEX,
            snapElements,
            draggingSupport: Map({
                layerID,
                vertexID,
                previousMode: state.get('mode')
            })
        });

        return { updatedState: state };
    }

    static updateDraggingVertex(
        state: State,
        x: number,
        y: number
    ): { updatedState: State } {
        let { draggingSupport, snapElements, scene } = state;

        let snap = null;
        if (state.snapMask && !state.snapMask.isEmpty()) {
            snap = SnapUtils.nearestSnap(snapElements, x, y, state.snapMask);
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
        let { draggingSupport } = state;
        let layerID = draggingSupport.get('layerID');
        let vertexID = draggingSupport.get('vertexID');
        let lines = state.getIn(['scene', 'layers', layerID, 'vertices', vertexID, 'lines']);

        if (lines) {
            state = lines.reduce(
                (reducedState: State, lineID: string) => {
                    if (!reducedState.getIn(['scene', 'layers', layerID, 'lines', lineID])) return reducedState;

                    let v_id0 = reducedState.getIn(['scene', 'layers', layerID, 'lines', lineID, 'vertices', 0]);
                    let v_id1 = reducedState.getIn(['scene', 'layers', layerID, 'lines', lineID, 'vertices', 1]);
                    let oldVertexID = v_id0 === vertexID ? v_id1 : v_id0;

                    let oldVertex = reducedState.getIn(['scene', 'layers', layerID, 'vertices', oldVertexID]);
                    let vertex = reducedState.getIn(['scene', 'layers', layerID, 'vertices', vertexID]);

                    let oldHoles: Array<{ hole: any, offsetPosition: any }> = [];

                    let orderedVertices = GeometryUtils.orderVertices([oldVertex, vertex]);

                    let holes = reducedState
                        .getIn(['scene', 'layers', layerID, 'lines', lineID, 'holes'])
                        .forEach(holeID => {
                            let hole = reducedState.getIn(['scene', 'layers', layerID, 'holes', holeID]);
                            let oldLineLength = GeometryUtils.pointsDistance(oldVertex.x, oldVertex.y, vertex.x, vertex.y);
                            let offset = GeometryUtils.samePoints(orderedVertices[1], reducedState.getIn(['scene', 'layers', layerID, 'lines', lineID, 'vertices', 1])) ? (1 - hole.offset) : hole.offset;
                            let offsetPosition = GeometryUtils.extendLine(oldVertex.x, oldVertex.y, vertex.x, vertex.y, oldLineLength * offset);

                            oldHoles.push({ hole, offsetPosition });
                        });

                    let lineType = reducedState.getIn(['scene', 'layers', layerID, 'lines', lineID, 'type']);
                    let lineProps = reducedState.getIn(['scene', 'layers', layerID, 'lines', lineID, 'properties']);
                    let lineGroups = reducedState
                        .getIn(['scene', 'groups'])
                        .filter(group => {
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
                        ret.lines.forEach(addedLine => {
                            lineGroups.forEach(oldLineGroup => {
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
            snapElements: new List()
        });

        return { updatedState: state };
    }
}

export default Vertex;
