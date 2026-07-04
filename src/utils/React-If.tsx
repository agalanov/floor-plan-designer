import React, { ReactNode } from 'react';

interface IfProps {
  condition: boolean;
  style?: React.CSSProperties;
  children: ReactNode | ReactNode[];
}

const If: React.FC<IfProps> = ({ condition, style, children }) => {
  if (!condition) return null;
  if (Array.isArray(children)) {
    return <div style={style}>{children}</div>;
  }
  return <>{children}</>;
};

export default If;
