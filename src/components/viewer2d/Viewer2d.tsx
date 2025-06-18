import React, { useContext } from 'react';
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
import { RulerX, RulerY } from './export';
import PropTypes from 'prop-types';

interface Props {
  state: any; // Replace with an appropriate type 
  width: number;
  height: number;
}

interface ContextProps {
  viewer2DActions: any; // Replace with an appropriate type
  linesActions: any; // Replace with an appropriate type
  holesActions: any; // Replace with an appropriate type
  verticesActions: any; // Replace with an appropriate type
  itemsActions: any; // Replace with an appropriate type
  areaActions: any; // Replace with an appropriate type
  projectActions: any; // Replace with an appropriate type
  catalog: any; // Replace with an appropriate type
}

// Context for actions
const ActionsContext = React.createContext<ContextProps | undefined>(undefined);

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

const mode2PointerEvents = (mode: string) => {
  switch (mode) {
    case constants.MODE_DRAWING_LINE:
    case constants.MODE_DRAWING_HOLE:
    case constants.MODE_DRAWING_ITEM:
    case constants.MODE_DRAGGING_HOLE:
    case constants.MODE_DRAGGING_ITEM:
    case constants.MODE_DRAGGING_LINE:
    case constants.MODE_DRAGGING_VERTEX:
      return { pointerEvents: 'none' };
    default:
      return {};
  }
};

const mode2Cursor = (mode: string) => {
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

const Viewer2D: React.FC<Props> = ({ state, width, height }) => {
  const context = useContext(ActionsContext);
  
  if (!context) {
    throw new Error('Viewer2D must be used within an ActionsProvider');
  }

  const {
    viewer2DActions,
    linesActions,
    holesActions,
    verticesActions,
    itemsActions,
    areaActions,
    projectActions,
    catalog,
  } = context;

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
    projectActions.updateMouseCoord({ x, y });

    switch (mode) {
      case constants.MODE_DRAWING_LINE:
        linesActions.updateDrawingLine(x, y, state.snapMask);
        break;

      case constants.MODE_DRAWING_HOLE:
        holesActions.updateDrawingHole(layerID, x, y);
        break;

      case constants.MODE_DRAWING_ITEM:
        itemsActions.updateDrawingItem(layerID, x, y);
        break;

      case constants.MODE_DRAGGING_HOLE:
        holesActions.updateDraggingHole(x, y);
        break;

      case constants.MODE_DRAGGING_LINE:
        linesActions.updateDraggingLine(x, y, state.snapMask);
        break;

      case constants.MODE_DRAGGING_VERTEX:
        verticesActions.updateDraggingVertex(x, y, state.snapMask);
        break;

      case constants.MODE_DRAGGING_ITEM:
        itemsActions.updateDraggingItem(x, y);
        break;

      case constants.MODE_ROTATING_ITEM:
        itemsActions.updateRotatingItem(x, y);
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
          linesActions.beginDraggingLine(elementData.layer, elementData.id, x, y, state.snapMask);
          break;

        case 'vertices':
          verticesActions.beginDraggingVertex(elementData.layer, elementData.id, x, y, state.snapMask);
          break;

        case 'items':
          if (elementData.part === 'rotation-anchor') {
            itemsActions.beginRotatingItem(elementData.layer, elementData.id, x, y);
          } else {
            itemsActions.beginDraggingItem(elementData.layer, elementData.id, x, y);
          }
          break;

        case 'holes':
          holesActions.beginDraggingHole(elementData.layer, elementData.id, x, y);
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
            areaActions.selectArea(elementData.layer, elementData.id);
            break;

          case 'lines':
            linesActions.selectLine(elementData.layer, elementData.id);
            break;

          case 'holes':
            holesActions.selectHole(elementData.layer, elementData.id);
            break;

          case 'items':
            itemsActions.selectItem(elementData.layer, elementData.id);
            break;

          case 'none':
            projectActions.unselectAll();
            break;
        }
        break;

      case constants.MODE_WAITING_DRAWING_LINE:
        linesActions.beginDrawingLine(layerID, x, y, state.snapMask);
        break;

      case constants.MODE_DRAWING_LINE:
        linesActions.endDrawingLine(x, y, state.snapMask);
        linesActions.beginDrawingLine(layerID, x, y, state.snapMask);
        break;

      case constants.MODE_DRAWING_HOLE:
        holesActions.endDrawingHole(layerID, x, y);
        break;

      case constants.MODE_DRAWING_ITEM:
        itemsActions.endDrawingItem(layerID, x, y);
        break;

      case constants.MODE_DRAGGING_LINE:
        linesActions.endDraggingLine(x, y, state.snapMask);
        break;

      case constants.MODE_DRAGGING_VERTEX:
        verticesActions.endDraggingVertex(x, y, state.snapMask);
        break;

      case constants.MODE_DRAGGING_ITEM:
        itemsActions.endDraggingItem(x, y);
        break;

      case constants.MODE_DRAGGING_HOLE:
        holesActions.endDraggingHole(x, y);
        break;

      case constants.MODE_ROTATING_ITEM:
        itemsActions.endRotatingItem(x, y);
        break;
    }

    event.stopPropagation();
  };

  const onChangeValue = (value: any) => {
    projectActions.updateZoomScale(value.a);
    viewer2DActions.updateCameraView(value);
  };

  const onChangeTool = (tool: string) => {
    switch (tool) {
      case TOOL_NONE:
        projectActions.selectToolEdit();
        break;

      case TOOL_PAN:
        viewer2DActions.selectToolPan();
        break;

      case TOOL_ZOOM_IN:
        viewer2DActions.selectToolZoomIn();
        break;

      case TOOL_ZOOM_OUT:
        viewer2DActions.selectToolZoomOut();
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
        value={viewer2D.isEmpty() ? null : viewer2D.toJS()}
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
    state: PropTypes.object.isRequired, // Use PropTypes.object instead of PropTypes.object.isRequired
    width: PropTypes.number.isRequired,
    height: PropTypes.number.isRequired,
  };
