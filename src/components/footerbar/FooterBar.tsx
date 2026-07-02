import React from 'react';

interface FooterBarProps {
  width: number;
  height: number;
  state: any;
  [key: string]: any;
}

const FooterBar: React.FC<FooterBarProps> = ({ width, height, state, ...rest }) => {
  return (
    <div style={{ width, height, background: '#f0f0f0', borderTop: '1px solid #ccc', gridColumn: '1 / -1' }}>
      Footer Bar
    </div>
  );
};

export default FooterBar;
