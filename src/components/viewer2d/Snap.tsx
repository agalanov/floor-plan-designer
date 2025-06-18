import React from 'react';
import * as Geometry from '../../utils/Geometry';

const STYLE: React.CSSProperties = {
    stroke: '#D32F2F',
    strokeWidth: '1px'
};

interface Snap {
    type: 'point' | 'line' | 'line-segment';
    x?: number;
    y?: number;
    a?: number;
    b?: number;
    c?: number;
    x1?: number;
    y1?: number;
    x2?: number;
    y2?: number;
}

interface ActiveDrawingHelperProps {
    snap: Snap;
    width: number;
    height: number;
}

const ActiveDrawingHelper: React.FC<ActiveDrawingHelperProps> = ({ snap, width, height }) => {
    switch (snap.type) {
        case 'point':
            return (
                <g transform={`translate(${snap.x} ${snap.y})`}>
                    <line x1="0" y1="-70" x2="0" y2="70" style={STYLE} />
                    <line x1="-70" y1="0" x2="70" y2="0" style={STYLE} />
                </g>
            );

        case 'line': {
            const h0 = Geometry.horizontalLine(0);
            const h1 = Geometry.horizontalLine(height);
            const pointH0 = Geometry.twoLinesIntersection(
                snap.a ?? 0,
                snap.b ?? 0,
                snap.c ?? 0,
                h0.a,
                h0.b,
                h0.c
            );
            const pointH1 = Geometry.twoLinesIntersection(snap.a ?? 0, snap.b ?? 0, snap.c ?? 0, h1.a, h1.b, h1.c);

            const v0 = Geometry.verticalLine(0);
            const v1 = Geometry.verticalLine(width);
            const pointV0 = Geometry.twoLinesIntersection(snap.a ?? 0, snap.b ?? 0, snap.c ?? 0, v0.a, v0.b, v0.c);
            const pointV1 = Geometry.twoLinesIntersection(snap.a ?? 0, snap.b ?? 0, snap.c ?? 0, v1.a, v1.b, v1.c);

            if (pointH0 && pointH1) return React.createElement('line', { x1: pointH0.x, y1: pointH0.y, x2: pointH1.x, y2: pointH1.y, style: STYLE });
            if (pointV0 && pointV1) return React.createElement('line', { x1: pointV0.x, y1: pointV0.y, x2: pointV1.x, y2: pointV1.y, style: STYLE });
            return null;
        }

        case 'line-segment':
            return React.createElement('line', { x1: snap.x1, y1: snap.y1, x2: snap.x2, y2: snap.y2, style: STYLE });

        default:
            return null;
    }
};

export default ActiveDrawingHelper;
