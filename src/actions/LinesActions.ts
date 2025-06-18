import {
    SELECT_LINE,
    SELECT_TOOL_DRAWING_LINE,
    BEGIN_DRAWING_LINE,
    UPDATE_DRAWING_LINE,
    END_DRAWING_LINE,
    BEGIN_DRAGGING_LINE,
    UPDATE_DRAGGING_LINE,
    END_DRAGGING_LINE
  } from '../types/Constants';
  
  interface SelectLineAction {
    type: typeof SELECT_LINE;
    layerID: string;
    lineID: string;
  }
  
  interface SelectToolDrawingLineAction {
    type: typeof SELECT_TOOL_DRAWING_LINE;
    sceneComponentType: string;
  }
  
  interface BeginDrawingLineAction {
    type: typeof BEGIN_DRAWING_LINE;
    layerID: string;
    x: number;
    y: number;
    snapMask: any; // Замените `any` на соответствующий тип, если он известен
  }
  
  interface UpdateDrawingLineAction {
    type: typeof UPDATE_DRAWING_LINE;
    x: number;
    y: number;
    snapMask: any; // Замените `any` на соответствующий тип, если он известен
  }
  
  interface EndDrawingLineAction {
    type: typeof END_DRAWING_LINE;
    x: number;
    y: number;
    snapMask: any; // Замените `any` на соответствующий тип, если он известен
  }
  
  interface BeginDraggingLineAction {
    type: typeof BEGIN_DRAGGING_LINE;
    layerID: string;
    lineID: string;
    x: number;
    y: number;
    snapMask: any; // Замените `any` на соответствующий тип, если он известен
  }
  
  interface UpdateDraggingLineAction {
    type: typeof UPDATE_DRAGGING_LINE;
    x: number;
    y: number;
    snapMask: any; // Замените `any` на соответствующий тип, если он известен
  }
  
  interface EndDraggingLineAction {
    type: typeof END_DRAGGING_LINE;
    x: number;
    y: number;
    snapMask: any; // Замените `any` на соответствующий тип, если он известен
  }
  
  // Объединяем все действия в общий тип
  type LineActions =
    | SelectLineAction
    | SelectToolDrawingLineAction
    | BeginDrawingLineAction
    | UpdateDrawingLineAction
    | EndDrawingLineAction
    | BeginDraggingLineAction
    | UpdateDraggingLineAction
    | EndDraggingLineAction;
  
  export function selectLine(layerID: string, lineID: string): SelectLineAction {
    return {
      type: SELECT_LINE,
      layerID,
      lineID
    };
  }
  
  export function selectToolDrawingLine(sceneComponentType: string): SelectToolDrawingLineAction {
    return {
      type: SELECT_TOOL_DRAWING_LINE,
      sceneComponentType
    };
  }
  
  export function beginDrawingLine(layerID: string, x: number, y: number, snapMask: any): BeginDrawingLineAction {
    return {
      type: BEGIN_DRAWING_LINE,
      layerID,
      x,
      y,
      snapMask
    };
  }
  
  export function updateDrawingLine(x: number, y: number, snapMask: any): UpdateDrawingLineAction {
    return {
      type: UPDATE_DRAWING_LINE,
      x,
      y,
      snapMask
    };
  }
  
  export function endDrawingLine(x: number, y: number, snapMask: any): EndDrawingLineAction {
    return {
      type: END_DRAWING_LINE,
      x,
      y,
      snapMask
    };
  }
  
  export function beginDraggingLine(layerID: string, lineID: string, x: number, y: number, snapMask: any): BeginDraggingLineAction {
    return {
      type: BEGIN_DRAGGING_LINE,
      layerID,
      lineID,
      x,
      y,
      snapMask
    };
  }
  
  export function updateDraggingLine(x: number, y: number, snapMask: any): UpdateDraggingLineAction {
    return {
      type: UPDATE_DRAGGING_LINE,
      x,
      y,
      snapMask
    };
  }
  
  export function endDraggingLine(x: number, y: number, snapMask: any): EndDraggingLineAction {
    return {
      type: END_DRAGGING_LINE,
      x,
      y,
      snapMask
    };
  }
  