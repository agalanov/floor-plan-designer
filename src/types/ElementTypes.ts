export interface FloorElement {
    id: string;
    type: 'wall' | 'door' | 'window';
    x: number;
    y: number;
    width: number;
    height: number;
  }
  