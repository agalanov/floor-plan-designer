declare module 'react-svg-pan-zoom' {
  import React from 'react';

  export const TOOL_NONE: string;
  export const TOOL_PAN: string;
  export const TOOL_ZOOM_IN: string;
  export const TOOL_ZOOM_OUT: string;
  export const TOOL_AUTO: string;

  interface ReactSVGPanZoomProps {
    width: number;
    height: number;
    value: any;
    onChangeValue: (value: any) => void;
    tool: string;
    onChangeTool: (tool: string) => void;
    detectAutoPan?: boolean;
    onMouseDown?: (event: any) => void;
    onMouseMove?: (event: any) => void;
    onMouseUp?: (event: any) => void;
    miniatureProps?: any;
    style?: React.CSSProperties;
    children?: React.ReactNode;
  }

  export class ReactSVGPanZoom extends React.Component<ReactSVGPanZoomProps> {}
}