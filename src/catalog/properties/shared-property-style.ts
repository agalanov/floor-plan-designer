import { CSSProperties } from 'react';

const tableStyle: CSSProperties = { width: '100%', borderSpacing: '2px 0', marginBottom: '2px' };
const firstTdStyle: CSSProperties = { width: '6em', textTransform: 'capitalize' };

const PropertyStyle: { tableStyle: CSSProperties; firstTdStyle: CSSProperties } = {
  tableStyle,
  firstTdStyle
};

export default PropertyStyle;