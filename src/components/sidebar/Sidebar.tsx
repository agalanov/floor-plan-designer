import React from 'react';

interface SidebarProps {
  width: number;
  height: number;
  state: any;
  [key: string]: any;
}

const Sidebar: React.FC<SidebarProps> = ({ width, height, state, ...rest }) => {
  return (
    <div style={{ width, height, background: '#f0f0f0', borderLeft: '1px solid #ccc' }}>
      Sidebar
    </div>
  );
};

export default Sidebar;
