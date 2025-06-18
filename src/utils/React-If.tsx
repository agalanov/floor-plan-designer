import React, { ReactNode } from 'react';

interface IfProps {
  condition: boolean;
  style?: React.CSSProperties;
  children: ReactNode | ReactNode[];
}

const If: React.FC<IfProps> = ({ condition, style, children }) => {
  return condition ? (
    Array.isArray(children) ? (
      <div style={style}>{children}</div>
    ) : (
      children
    )
  ) : null;
};

export default If;
