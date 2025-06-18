import {
    SELECT_ITEM,
    SELECT_TOOL_DRAWING_ITEM,
    UPDATE_DRAWING_ITEM,
    END_DRAWING_ITEM,
    BEGIN_DRAGGING_ITEM,
    UPDATE_DRAGGING_ITEM,
    END_DRAGGING_ITEM,
    BEGIN_ROTATING_ITEM,
    UPDATE_ROTATING_ITEM,
    END_ROTATING_ITEM
} from './Constants';

import { BEGIN_DRAGGING_VERTEX, UPDATE_DRAGGING_VERTEX, END_DRAGGING_VERTEX } from './Constants';

export interface SelectItemAction {
    type: typeof SELECT_ITEM;
    layerID: string;
    itemID: string;
}

export interface SelectToolDrawingItemAction {
    type: typeof SELECT_TOOL_DRAWING_ITEM;
    sceneComponentType: string;
}

export interface UpdateDrawingItemAction {
    type: typeof UPDATE_DRAWING_ITEM;
    layerID: string;
    x: number;
    y: number;
}

export interface EndDrawingItemAction {
    type: typeof END_DRAWING_ITEM;
    layerID: string;
    x: number;
    y: number;
}

export interface BeginDraggingItemAction {
    type: typeof BEGIN_DRAGGING_ITEM;
    layerID: string;
    itemID: string;
    x: number;
    y: number;
}

export interface UpdateDraggingItemAction {
    type: typeof UPDATE_DRAGGING_ITEM;
    x: number;
    y: number;
}

export interface EndDraggingItemAction {
    type: typeof END_DRAGGING_ITEM;
    x: number;
    y: number;
}

export interface BeginRotatingItemAction {
    type: typeof BEGIN_ROTATING_ITEM;
    layerID: string;
    itemID: string;
    x: number;
    y: number;
}

export interface UpdateRotatingItemAction {
    type: typeof UPDATE_ROTATING_ITEM;
    x: number;
    y: number;
}

export interface EndRotatingItemAction {
    type: typeof END_ROTATING_ITEM;
    x: number;
    y: number;
}

export type Action =
    | SelectItemAction
    | SelectToolDrawingItemAction
    | UpdateDrawingItemAction
    | EndDrawingItemAction
    | BeginDraggingItemAction
    | UpdateDraggingItemAction
    | EndDraggingItemAction
    | BeginRotatingItemAction
    | UpdateRotatingItemAction
    | EndRotatingItemAction;

    export interface BeginDraggingVertexAction {
      type: typeof BEGIN_DRAGGING_VERTEX;
      layerID: string;
      vertexID: string;
      x: number;
      y: number;
      snapMask: number;
    }
    
    export interface UpdateDraggingVertexAction {
      type: typeof UPDATE_DRAGGING_VERTEX;
      x: number;
      y: number;
      snapMask: number;
    }
    
    export interface EndDraggingVertexAction {
      type: typeof END_DRAGGING_VERTEX;
      x: number;
      y: number;
      snapMask: number;
    }
    
    export type VertexActionTypes = 
      | BeginDraggingVertexAction 
      | UpdateDraggingVertexAction 
      | EndDraggingVertexAction;
    
