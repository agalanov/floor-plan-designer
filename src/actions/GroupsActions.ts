import { GROUP_ACTIONS } from '../types/Constants';

interface AddGroupAction {
    type: typeof GROUP_ACTIONS.ADD_GROUP;
  }
  
  export function addGroup(): AddGroupAction {
    return {
      type: GROUP_ACTIONS.ADD_GROUP
    };
  }
  
  interface AddGroupFromSelectedAction {
    type: typeof GROUP_ACTIONS.ADD_GROUP_FROM_SELECTED;
  }
  
  export function addGroupFromSelected(): AddGroupFromSelectedAction {
    return {
      type: GROUP_ACTIONS.ADD_GROUP_FROM_SELECTED
    };
  }
  
  interface SelectGroupAction {
    type: typeof GROUP_ACTIONS.SELECT_GROUP;
    groupID: string;
  }
  
  export function selectGroup(groupID: string): SelectGroupAction {
    return {
      type: GROUP_ACTIONS.SELECT_GROUP,
      groupID
    };
  }
  
  interface UnselectGroupAction {
    type: typeof GROUP_ACTIONS.UNSELECT_GROUP;
    groupID: string;
  }
  
  export function unselectGroup(groupID: string): UnselectGroupAction {
    return {
      type: GROUP_ACTIONS.UNSELECT_GROUP,
      groupID
    };
  }
  
  interface AddToGroupAction {
    type: typeof GROUP_ACTIONS.ADD_TO_GROUP;
    groupID: string;
    layerID: string;
    elementPrototype: string;
    elementID: string;
  }
  
  export function addToGroup(groupID: string, layerID: string, elementPrototype: string, elementID: string): AddToGroupAction {
    return {
      type: GROUP_ACTIONS.ADD_TO_GROUP,
      groupID,
      layerID,
      elementPrototype,
      elementID
    };
  }
  
  interface RemoveFromGroupAction {
    type: typeof GROUP_ACTIONS.REMOVE_FROM_GROUP;
    groupID: string;
    layerID: string;
    elementPrototype: string;
    elementID: string;
  }
  
  export function removeFromGroup(groupID: string, layerID: string, elementPrototype: string, elementID: string): RemoveFromGroupAction {
    return {
      type: GROUP_ACTIONS.REMOVE_FROM_GROUP,
      groupID,
      layerID,
      elementPrototype,
      elementID
    };
  }
  
  interface SetGroupAttributesAction {
    type: typeof GROUP_ACTIONS.SET_GROUP_ATTRIBUTES;
    groupID: string;
    attributes: Record<string, any>;  // Используйте более строгий тип, если это возможно
  }
  
  export function setGroupAttributes(groupID: string, attributes: Record<string, any>): SetGroupAttributesAction {
    return {
      type: GROUP_ACTIONS.SET_GROUP_ATTRIBUTES,
      groupID,
      attributes
    };
  }
  
  interface SetGroupPropertiesAction {
    type: typeof GROUP_ACTIONS.SET_GROUP_PROPERTIES;
    groupID: string;
    properties: Record<string, any>;  // Используйте более строгий тип, если это возможно
  }
  
  export function setGroupProperties(groupID: string, properties: Record<string, any>): SetGroupPropertiesAction {
    return {
      type: GROUP_ACTIONS.SET_GROUP_PROPERTIES,
      groupID,
      properties
    };
  }
  
  interface SetGroupBarycenterAction {
    type: typeof GROUP_ACTIONS.SET_GROUP_BARYCENTER;
    groupID: string;
    barycenter: { x: number; y: number };  // Уточните типы, если это возможно
  }
  
  export function setGroupBarycenter(groupID: string, barycenter: { x: number; y: number }): SetGroupBarycenterAction {
    return {
      type: GROUP_ACTIONS.SET_GROUP_BARYCENTER,
      groupID,
      barycenter
    };
  }
  
  interface RemoveGroupAction {
    type: typeof GROUP_ACTIONS.REMOVE_GROUP;
    groupID: string;
  }
  
  export function removeGroup(groupID: string): RemoveGroupAction {
    return {
      type: GROUP_ACTIONS.REMOVE_GROUP,
      groupID
    };
  }
  
  interface RemoveGroupAndDeleteElementsAction {
    type: typeof GROUP_ACTIONS.REMOVE_GROUP_AND_DELETE_ELEMENTS;
    groupID: string;
  }
  
  export function removeGroupAndDeleteElements(groupID: string): RemoveGroupAndDeleteElementsAction {
    return {
      type: GROUP_ACTIONS.REMOVE_GROUP_AND_DELETE_ELEMENTS,
      groupID
    };
  }
  
  interface GroupTranslateAction {
    type: typeof GROUP_ACTIONS.GROUP_TRANSLATE;
    groupID: string;
    x: number;
    y: number;
  }
  
  export function groupTranslate(groupID: string, x: number, y: number): GroupTranslateAction {
    return {
      type: GROUP_ACTIONS.GROUP_TRANSLATE,
      groupID,
      x,
      y
    };
  }
  
  interface GroupRotateAction {
    type: typeof GROUP_ACTIONS.GROUP_ROTATE;
    groupID: string;
    rotation: number;
  }
  
  export function groupRotate(groupID: string, rotation: number): GroupRotateAction {
    return {
      type: GROUP_ACTIONS.GROUP_ROTATE,
      groupID,
      rotation
    };
  }
  