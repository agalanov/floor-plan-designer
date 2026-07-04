import React from 'react';
import {
  ReactSVGPanZoom,
  TOOL_NONE,
  TOOL_PAN,
  TOOL_ZOOM_IN,
  TOOL_ZOOM_OUT,
  TOOL_AUTO,
} from 'react-svg-pan-zoom';
import * as constants from '../../types/Constants';
import State from './State';
import * as SharedStyle from '../../shared-style';
import RulerX from './RulerX';
import RulerY from './RulerY';
import PropTypes from 'prop-types';
import type {
  ProjectActions as ProjectActionsType,
  Viewer2dActions as Viewer2dActionsType,
  LinesActions as LinesActionsType,
  HolesActions as HolesActionsType,
  VerticesActions as VerticesActionsType,
  ItemsActions as ItemsActionsType,
  AreaActions as AreaActionsType,
} from '../../types/Actions';

interface Props {
  state: any;
  width: number;
  height: number;
  Viewer2DActions?: Viewer2dActionsType;
  LinesActions?: LinesActionsType;
  HolesActions?: HolesActionsType;
  VerticesActions?: VerticesActionsType;
  ItemsActions?: ItemsActionsType;
  AreaActions?: AreaActionsType;
  ProjectActions?: ProjectActionsType;
  catalog?: any;
}

// Tool mapping functions
const mode2Tool = (mode: string) => {
  switch (mode) {
    case constants.MODE_2D_PAN:
      return TOOL_PAN;
    case constants.MODE_2D_ZOOM_IN:
      return TOOL_ZOOM_IN;
    case constants.MODE_2D_ZOOM_OUT:
      return TOOL_ZOOM_OUT;
    case constants.MODE_IDLE:
      return TOOL_AUTO;
    default:
      return TOOL_NONE;
  }
};

const mode2PointerEvents = (mode: string): React.CSSProperties => {
  switch (mode) {
    case constants.MODE_DRAWING_LINE:
    case constants.MODE_DRAWING_HOLE:
    case constants.MODE_DRAWING_ITEM:
    case constants.MODE_DRAGGING_HOLE:
    case constants.MODE_DRAGGING_ITEM:
    case constants.MODE_DRAGGING_LINE:
    case constants.MODE_DRAGGING_VERTEX:
      return { pointerEvents: 'none' as React.CSSProperties['pointerEvents'] };
    default:
      return {};
  }
};

const mode2Cursor = (mode: string): React.CSSProperties => {
  switch (mode) {
    case constants.MODE_DRAGGING_HOLE:
    case constants.MODE_DRAGGING_LINE:
    case constants.MODE_DRAGGING_VERTEX:
    case constants.MODE_DRAGGING_ITEM:
      return { cursor: 'move' };
    case constants.MODE_ROTATING_ITEM:
      return { cursor: 'ew-resize' };
    case constants.MODE_WAITING_DRAWING_LINE:
    case constants.MODE_DRAWING_LINE:
      return { cursor: 'crosshair' };
    default:
      return { cursor: 'default' };
  }
};

const mode2DetectAutopan = (mode: string) => {
  switch (mode) {
    case constants.MODE_DRAWING_LINE:
    case constants.MODE_DRAGGING_LINE:
    case constants.MODE_DRAGGING_VERTEX:
    case constants.MODE_DRAGGING_HOLE:
    case constants.MODE_DRAGGING_ITEM:
    case constants.MODE_DRAWING_HOLE:
    case constants.MODE_DRAWING_ITEM:
      return true;
    default:
      return false;
  }
};

const extractElementData = (node: Element): any => {
  while (!node.getAttribute('data-element-root') && node.tagName !== 'svg') {
    node = node.parentNode as Element;
  }
  if (node.tagName === 'svg') return null;

  return {
    part: node.getAttribute('data-part') || undefined,
    layer: node.getAttribute('data-layer'),
    prototype: node.getAttribute('data-prototype'),
    selected: node.getAttribute('data-selected') === 'true',
    id: node.getAttribute('data-id'),
  };
};

const Viewer2D: React.FC<Props> = ({ state, width, height, Viewer2DActions, LinesActions, HolesActions, VerticesActions, ItemsActions, AreaActions, ProjectActions, catalog }) => {

  const { viewer2D, mode, scene } = state;
  const layerID = scene.selectedLayer;

  const mapCursorPosition = ({ x, y }: { x: number; y: number }) => ({
    x,
    y: -y + scene.height,
  });

  const onMouseMove = (viewerEvent: any) => {
    const evt = new Event('mousemove-planner-event');
    (evt as any).viewerEvent = viewerEvent;
    document.dispatchEvent(evt);

    const { x, y } = mapCursorPosition(viewerEvent);
    ProjectActions.updateMouseCoord({ x, y });

    switch (mode) {
      case constants.MODE_DRAWING_LINE:
        LinesActions.updateDrawingLine(x, y, state.snapMask);
        break;

      case constants.MODE_DRAWING_HOLE:
        HolesActions.updateDrawingHole(layerID, x, y);
        break;

      case constants.MODE_DRAWING_ITEM:
        ItemsActions.updateDrawingItem(layerID, x, y);
        break;

      case constants.MODE_DRAGGING_HOLE:
        HolesActions.updateDraggingHole(x, y);
        break;

      case constants.MODE_DRAGGING_LINE:
        LinesActions.updateDraggingLine(x, y, state.snapMask);
        break;

      case constants.MODE_DRAGGING_VERTEX:
        VerticesActions.updateDraggingVertex(x, y, state.snapMask);
        break;

      case constants.MODE_DRAGGING_ITEM:
        ItemsActions.updateDraggingItem(x, y);
        break;

      case constants.MODE_ROTATING_ITEM:
        ItemsActions.updateRotatingItem(x, y);
        break;
    }

    viewerEvent.originalEvent.stopPropagation();
  };

  const onMouseDown = (viewerEvent: any) => {
    const event = viewerEvent.originalEvent;
    const evt = new Event('mousedown-planner-event');
    (evt as any).viewerEvent = viewerEvent;
    document.dispatchEvent(evt);

    const { x, y } = mapCursorPosition(viewerEvent);

    if (mode === constants.MODE_IDLE) {
      const elementData = extractElementData(event.target);
      if (!elementData || !elementData.selected) return;

      switch (elementData.prototype) {
        case 'lines':
          LinesActions.beginDraggingLine(elementData.layer, elementData.id, x, y, state.snapMask);
          break;

        case 'vertices':
          VerticesActions.beginDraggingVertex(elementData.layer, elementData.id, x, y, state.snapMask);
          break;

        case 'items':
          if (elementData.part === 'rotation-anchor') {
            ItemsActions.beginRotatingItem(elementData.layer, elementData.id, x, y);
          } else {
            ItemsActions.beginDraggingItem(elementData.layer, elementData.id, x, y);
          }
          break;

        case 'holes':
          HolesActions.beginDraggingHole(elementData.layer, elementData.id, x, y);
          break;

        default:
          break;
      }
    }
    event.stopPropagation();
  };

  const onMouseUp = (viewerEvent: any) => {
    const event = viewerEvent.originalEvent;

    const evt = new Event('mouseup-planner-event');
    (evt as any).viewerEvent = viewerEvent;
    document.dispatchEvent(evt);

    const { x, y } = mapCursorPosition(viewerEvent);

    switch (mode) {
      case constants.MODE_IDLE:
        const elementData = extractElementData(event.target);

        if (elementData && elementData.selected) return;

        switch (elementData ? elementData.prototype : 'none') {
          case 'areas':
            AreaActions.selectArea(elementData.layer, elementData.id);
            break;

          case 'lines':
            LinesActions.selectLine(elementData.layer, elementData.id);
            break;

          case 'holes':
            HolesActions.selectHole(elementData.layer, elementData.id);
            break;

          case 'items':
            ItemsActions.selectItem(elementData.layer, elementData.id);
            break;

          case 'none':
            ProjectActions.unselectAll();
            break;
        }
        break;

      case constants.MODE_WAITING_DRAWING_LINE:
        LinesActions.beginDrawingLine(layerID, x, y, state.snapMask);
        break;

      case constants.MODE_DRAWING_LINE:
        LinesActions.endDrawingLine(x, y, state.snapMask);
        LinesActions.beginDrawingLine(layerID, x, y, state.snapMask);
        break;

      case constants.MODE_DRAWING_HOLE:
        HolesActions.endDrawingHole(layerID, x, y);
        break;

      case constants.MODE_DRAWING_ITEM:
        ItemsActions.endDrawingItem(layerID, x, y);
        break;

      case constants.MODE_DRAGGING_LINE:
        LinesActions.endDraggingLine(x, y, state.snapMask);
        break;

      case constants.MODE_DRAGGING_VERTEX:
        VerticesActions.endDraggingVertex(x, y, state.snapMask);
        break;

      case constants.MODE_DRAGGING_ITEM:
        ItemsActions.endDraggingItem(x, y);
        break;

      case constants.MODE_DRAGGING_HOLE:
        HolesActions.endDraggingHole(x, y);
        break;

      case constants.MODE_ROTATING_ITEM:
        ItemsActions.endRotatingItem(x, y);
        break;
    }

    event.stopPropagation();
  };

  const onChangeValue = (value: any) => {
    if (value && typeof value.a === 'number') {
      ProjectActions.updateZoomScale(value.a);
    }
    if (value) {
      Viewer2DActions.updateCameraView(value);
    }
  };

  const onChangeTool = (tool: string) => {
    switch (tool) {
      case TOOL_NONE:
        ProjectActions.selectToolEdit();
        break;

      case TOOL_PAN:
        Viewer2DActions.selectToolPan();
        break;

      case TOOL_ZOOM_IN:
        Viewer2DActions.selectToolZoomIn();
        break;

      case TOOL_ZOOM_OUT:
        Viewer2DActions.selectToolZoomOut();
        break;
    }
  };

  const { e, f, SVGWidth, SVGHeight } = state.get('viewer2D').toJS();
  const rulerSize = 15; // px
  const rulerUnitPixelSize = 100;
  const rulerBgColor = SharedStyle.PRIMARY_COLOR.main;
  const rulerFnColor = SharedStyle.COLORS.white;
  const rulerMkColor = SharedStyle.SECONDARY_COLOR.main;
  const sceneWidth = SVGWidth || state.getIn(['scene', 'width']);
  const sceneHeight = SVGHeight || state.getIn(['scene', 'height']);
  const sceneZoom = state.zoom || 1;
  const rulerXElements = Math.ceil(sceneWidth / rulerUnitPixelSize) + 1;
  const rulerYElements = Math.ceil(sceneHeight / rulerUnitPixelSize) + 1;

  return (
    <div
      style={{
        margin: 0,
        padding: 0,
        display: 'grid',
        gridRowGap: '0',
        gridColumnGap: '0',
        gridTemplateColumns: `${rulerSize}px ${width - rulerSize}px`,
        gridTemplateRows: `${rulerSize}px ${height - rulerSize}px`,
        position: 'relative',
      }}
    >
      <div style={{ gridColumn: 1, gridRow: 1, backgroundColor: rulerBgColor }} />
      <div
        style={{
          gridRow: 1,
          gridColumn: 2,
          position: 'relative',
          overflow: 'hidden',
        }}
        id='rulerX'
      >
        {sceneWidth ? (
          <RulerX
            unitPixelSize={rulerUnitPixelSize}
            zoom={sceneZoom}
            mouseX={state.mouse.get('x')}
            width={width - rulerSize}
            zeroLeftPosition={e || 0}
            backgroundColor={rulerBgColor}
            fontColor={rulerFnColor}
            markerColor={rulerMkColor}
            positiveUnitsNumber={rulerXElements}
            negativeUnitsNumber={0}
          />
        ) : null}
      </div>
      <div
        style={{
          gridColumn: 1,
          gridRow: 2,
          position: 'relative',
          overflow: 'hidden',
        }}
        id='rulerY'
      >
        {sceneHeight ? (
          <RulerY
            unitPixelSize={rulerUnitPixelSize}
            zoom={sceneZoom}
            mouseY={state.mouse.get('y')}
            height={height - rulerSize}
            zeroTopPosition={sceneHeight * sceneZoom + f || 0}
            backgroundColor={rulerBgColor}
            fontColor={rulerFnColor}
            markerColor={rulerMkColor}
            positiveUnitsNumber={rulerYElements}
            negativeUnitsNumber={0}
          />
        ) : null}
      </div>
      <ReactSVGPanZoom
        style={{ gridColumn: 2, gridRow: 2 }}
        width={width - rulerSize}
        height={height - rulerSize}
        value={viewer2D.isEmpty() ? { a: 1, b: 0, e: 0, f: 0 } : viewer2D.toJS()}
        onChangeValue={onChangeValue}
        tool={mode2Tool(mode)}
        onChangeTool={onChangeTool}
        detectAutoPan={mode2DetectAutopan(mode)}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        miniatureProps={{ position: 'none', background: '', width: 0, height: 0 }}
        //toolbarPosition='none'

      >
        <svg width={scene.width} height={scene.height}>
          <defs>
            <pattern
              id='diagonalFill'
              patternUnits='userSpaceOnUse'
              width='4'
              height='4'
              fill='#FFF'
            >
              <rect x='0' y='0' width='4' height='4' fill='#FFF' />
              <path
                d='M-1,1 l2,-2 M0,4 l4,-4 M3,5 l2,-2'
                style={{ stroke: '#8E9BA2', strokeWidth: 1 }}
              />
            </pattern>
          </defs>
          <g style={{ ...mode2Cursor(mode), ...mode2PointerEvents(mode) }}>
            <State state={state} catalog={catalog} />
          </g>
        </svg>
      </ReactSVGPanZoom>
    </div>
  );
};

export default Viewer2D;

  Viewer2D.propTypes = {
    state: PropTypes.object.isRequired,
    width: PropTypes.number.isRequired,
    height: PropTypes.number.isRequired,
  };
