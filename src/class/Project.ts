import { Map, List, fromJS } from 'immutable';
import {
  MODE_VIEWING_CATALOG,
  MODE_CONFIGURING_PROJECT,
  MODE_IDLE
} from '../types/Constants';
import { State, Catalog } from '../models';
import { history } from '../utils/Export';
import {
  Layer,
  Group,
  Line,
  Hole,
  Item,
  HorizontalGuide,
  VerticalGuide
} from '../class/Export';

// Define the types for function parameters and return values
type ProjectState = State; // Replace State with the actual type if it's different
type Properties = { [key: string]: any }; // Adjust as needed
type Coordinates = { x: number; y: number };

class Project {
  
  static setAlterate(state: ProjectState): { updatedState: ProjectState } {
    return { updatedState: state.set('alterate', !state.get('alterate')) };
  }

  static openCatalog(state: ProjectState): { updatedState: ProjectState } {
    state = this.setMode(state, MODE_VIEWING_CATALOG).updatedState;
    return { updatedState: state };
  }

  static newProject(state: ProjectState): { updatedState: ProjectState } {
    state = new State({ viewer2D: state.get('viewer2D') });
    return { updatedState: state };
  }

  static loadProject(state: ProjectState, sceneJSON: any): { updatedState: ProjectState } {
    state = new State({ scene: sceneJSON, catalog: state.get('catalog').toJS() });
    return { updatedState: state };
  }

  static setProperties(state: ProjectState, layerID: string, properties: Properties): { updatedState: ProjectState } {
    state = Layer.setPropertiesOnSelected(state, layerID, properties).updatedState;
    return { updatedState: state };
  }

  static updateProperties(state: ProjectState, layerID: string, properties: Properties): { updatedState: ProjectState } {
    state = Layer.updatePropertiesOnSelected(state, layerID, properties).updatedState;
    return { updatedState: state };
  }

  static setItemsAttributes(state: ProjectState, attributes: Properties): { updatedState: ProjectState } {
    (state as any).getIn(['scene', 'layers']).forEach((layer: any) => {
      state = Layer.setAttributesOnSelected(state, layer.id, attributes).updatedState;
    });
    return { updatedState: state };
  }

  static setLinesAttributes(state: ProjectState, attributes: Properties): { updatedState: ProjectState } {
    (state as any).getIn(['scene', 'layers']).forEach((layer: any) => {
      state = Layer.setAttributesOnSelected(state, layer.id, attributes).updatedState;
    });
    return { updatedState: state };
  }

  static setHolesAttributes(state: ProjectState, attributes: Properties): { updatedState: ProjectState } {
    (state as any).getIn(['scene', 'layers']).forEach((layer: any) => {
      state = Layer.setAttributesOnSelected(state, layer.id, attributes).updatedState;
    });
    return { updatedState: state };
  }

  static unselectAll(state: ProjectState): { updatedState: ProjectState } {
    (state as any).getIn(['scene', 'layers']).forEach(({ id: layerID }: { id: string }) => {
      state = Layer.unselectAll(state, layerID).updatedState;
    });
    (state as any).getIn(['scene', 'groups']).forEach((group: any) => {
      state = Group.unselect(state, group.get('id')).updatedState;
    });
    return { updatedState: state };
  }

  static remove(state: ProjectState): { updatedState: ProjectState } {
    const s: any = state;
    let selectedLayer = s.getIn(['scene', 'selectedLayer']);
    let {
      lines: selectedLines,
      holes: selectedHoles,
      items: selectedItems
    } = s.getIn(['scene', 'layers', selectedLayer, 'selected']);

    state = Layer.unselectAll(state, selectedLayer).updatedState;

    selectedLines.forEach((lineID: string) => {
      state = Line.remove(state, selectedLayer, lineID).updatedState;
    });
    selectedHoles.forEach((holeID: string) => {
      state = Hole.remove(state, selectedLayer, holeID).updatedState;
    });
    selectedItems.forEach((itemID: string) => {
      state = Item.remove(state, selectedLayer, itemID).updatedState;
    });

    state = Layer.detectAndUpdateAreas(state, selectedLayer).updatedState;

    return { updatedState: state };
  }

  static undo(state: ProjectState): { updatedState: ProjectState } {
    const s: any = state;
    let sceneHistory = s.get('sceneHistory');
    if (s.get('scene') === sceneHistory.last && sceneHistory.list.size > 1) {
      sceneHistory = history.historyPop(sceneHistory);
    }

    state = state.merge({
      mode: MODE_IDLE,
      scene: sceneHistory.last,
      sceneHistory: history.historyPop(sceneHistory) as any
    });

    return { updatedState: state };
  }

  static rollback(state: ProjectState): { updatedState: ProjectState } {
    const s: any = state;
    let sceneHistory = s.get('sceneHistory');

    if (!sceneHistory.last && sceneHistory.list.isEmpty()) {
      return { updatedState: state };
    }

    state = this.unselectAll(state).updatedState;

    state = state.merge({
      mode: MODE_IDLE,
      scene: sceneHistory.last,
      sceneHistory: history.historyPush(sceneHistory, sceneHistory.last) as any,
      snapElements: List(),
      activeSnapElement: null,
      drawingSupport: Map(),
      draggingSupport: Map(),
      rotatingSupport: Map(),
    });

    return { updatedState: state };
  }

  static setProjectProperties(state: ProjectState, properties: Properties): { updatedState: ProjectState } {
    let scene = state.get('scene').merge(properties);
    state = state.merge({
      mode: MODE_IDLE,
      scene
    });

    return { updatedState: state };
  }

  static openProjectConfigurator(state: ProjectState): { updatedState: ProjectState } {
    state = state.merge({
      mode: MODE_CONFIGURING_PROJECT,
    });
    return { updatedState: state };
  }

  static initCatalog(state: ProjectState, catalog: any[]): { updatedState: ProjectState } {
    state = state.set('catalog', new Catalog(catalog));
    return { updatedState: state };
  }

  static updateMouseCoord(state: ProjectState, coords: Coordinates): { updatedState: ProjectState } {
    state = state.set('mouse', Map(coords));
    return { updatedState: state };
  }

  static updateZoomScale(state: ProjectState, scale: number): { updatedState: ProjectState } {
    state = state.set('zoom', scale);
    return { updatedState: state };
  }

  static toggleSnap(state: ProjectState, mask: any): { updatedState: ProjectState } {
    state = state.set('snapMask', mask);
    return { updatedState: state };
  }

  static throwError(state: ProjectState, error: string): { updatedState: ProjectState } {
    state = state.set('errors', (state as any).get('errors').push({
      date: Date.now(),
      error
    }));
    return { updatedState: state };
  }

  static throwWarning(state: ProjectState, warning: string): { updatedState: ProjectState } {
    state = state.set('warnings', (state as any).get('warnings').push({
      date: Date.now(),
      warning
    }));
    return { updatedState: state };
  }

  static copyProperties(state: ProjectState, properties: any): { updatedState: ProjectState } {
    state = state.set('clipboardProperties', properties);
    return { updatedState: state };
  }

  static pasteProperties(state: ProjectState): { updatedState: ProjectState } {
    state = this.updateProperties(state, state.getIn(['scene', 'selectedLayer']) as string, (state as any).get('clipboardProperties')).updatedState;
    return { updatedState: state };
  }

  static pushLastSelectedCatalogElementToHistory(state: ProjectState, element: any): { updatedState: ProjectState } {
    const s: any = state;
    let currHistory = s.get('selectedElementsHistory');
    let previousPosition = currHistory.findIndex((el: any) => el.name === element.name);
    
    if (previousPosition !== -1) {
      currHistory = currHistory.splice(previousPosition, 1);
    }
    
    currHistory = currHistory.splice(0, 0, element);
    state = state.set('selectedElementsHistory', currHistory);
    return { updatedState: state };
  }

  static changeCatalogPage(state: ProjectState, oldPage: number, newPage: number): { updatedState: ProjectState } {
    state = state.setIn(['catalog', 'page'], newPage)
      .updateIn(['catalog', 'path'], (path: any) => path.push(oldPage));
    return { updatedState: state };
  }

  static goBackToCatalogPage(state: ProjectState, newPage: number): { updatedState: ProjectState } {
    const s: any = state;
    let pageIndex = s.getIn(['catalog', 'path']).findIndex((page: number) => page === newPage);
    state = state.setIn(['catalog', 'page'], newPage)
      .updateIn(['catalog', 'path'], (path: any) => path.take(pageIndex));
    return { updatedState: state };
  }

  static setMode(state: ProjectState, mode: string): { updatedState: ProjectState } {
    state = state.set('mode', mode);
    return { updatedState: state };
  }

  static addHorizontalGuide(state: ProjectState, coordinate: Coordinates): { updatedState: ProjectState } {
    state = HorizontalGuide.create(state as any, coordinate).updatedState as any;
    return { updatedState: state };
  }

  static addVerticalGuide(state: ProjectState, coordinate: Coordinates): { updatedState: ProjectState } {
    state = VerticalGuide.create(state as any, coordinate).updatedState as any;
    return { updatedState: state };
  }

  static addCircularGuide(state: ProjectState, x: number, y: number, radius: number): { updatedState: ProjectState } {
    console.log('adding circular guide at', x, y, radius);
    return { updatedState: state };
  }

  static removeHorizontalGuide(state: ProjectState, guideID: string): { updatedState: ProjectState } {
    state = HorizontalGuide.remove(state as any, guideID).updatedState as any;
    return { updatedState: state };
  }

  static removeVerticalGuide(state: ProjectState, guideID: string): { updatedState: ProjectState } {
    state = VerticalGuide.remove(state as any, guideID).updatedState as any;
    return { updatedState: state };
  }

  static removeCircularGuide(state: ProjectState, guideID: string): { updatedState: ProjectState } {
    console.log('removing circular guide', guideID);
    return { updatedState: state };
  }
}

export default Project;
