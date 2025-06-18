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
} from '../types/Constants';

import {
    SelectItemAction,
    SelectToolDrawingItemAction,
    UpdateDrawingItemAction,
    EndDrawingItemAction,
    BeginDraggingItemAction,
    UpdateDraggingItemAction,
    EndDraggingItemAction,
    BeginRotatingItemAction,
    UpdateRotatingItemAction,
    EndRotatingItemAction
} from '../types/ActionTypes'

export function selectItem(layerID: string, itemID: string): SelectItemAction {
    return {
        type: SELECT_ITEM,
        layerID,
        itemID
    };
}

export function selectToolDrawingItem(sceneComponentType: string): SelectToolDrawingItemAction {
    return {
        type: SELECT_TOOL_DRAWING_ITEM,
        sceneComponentType
    };
}

export function updateDrawingItem(layerID: string, x: number, y: number): UpdateDrawingItemAction {
    return {
        type: UPDATE_DRAWING_ITEM,
        layerID,
        x,
        y
    };
}

export function endDrawingItem(layerID: string, x: number, y: number): EndDrawingItemAction {
    return {
        type: END_DRAWING_ITEM,
        layerID,
        x,
        y
    };
}

export function beginDraggingItem(layerID: string, itemID: string, x: number, y: number): BeginDraggingItemAction {
    return {
        type: BEGIN_DRAGGING_ITEM,
        layerID,
        itemID,
        x,
        y
    };
}

export function updateDraggingItem(x: number, y: number): UpdateDraggingItemAction {
    return {
        type: UPDATE_DRAGGING_ITEM,
        x,
        y
    };
}

export function endDraggingItem(x: number, y: number): EndDraggingItemAction {
    return {
        type: END_DRAGGING_ITEM,
        x,
        y
    };
}

export function beginRotatingItem(layerID: string, itemID: string, x: number, y: number): BeginRotatingItemAction {
    return {
        type: BEGIN_ROTATING_ITEM,
        layerID,
        itemID,
        x,
        y
    };
}

export function updateRotatingItem(x: number, y: number): UpdateRotatingItemAction {
    return {
        type: UPDATE_ROTATING_ITEM,
        x,
        y
    };
}

export function endRotatingItem(x: number, y: number): EndRotatingItemAction {
    return {
        type: END_ROTATING_ITEM,
        x,
        y
    };
}
