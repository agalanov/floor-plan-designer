import React from 'react';
import Content from './Content';
import Toolbar from './Toolbar';
import Sidebar from './sidebar/Sidebar';
import FooterBar from './footerbar/FooterBar';

interface LayoutProps {
  width: number;
  height: number;
  state: any;
  [key: string]: any;
}

const Layout: React.FC<LayoutProps> = ({ width, height, state, ...restProps }) => {
  const toolbarH = 50;
  const footerBarH = 30;
  const sidebarW = 300;
  const sidebarH = height - toolbarH;

  return (
    <div style={{ display: 'grid', gridTemplateRows: `${toolbarH}px 1fr ${footerBarH}px`, gridTemplateColumns: `1fr ${sidebarW}px`, height: '100%' }}>
      <Toolbar width={width - sidebarW} height={toolbarH} state={state} {...restProps} />
      <Content width={width - sidebarW} height={height - toolbarH - footerBarH} state={state} {...restProps} />
      <FooterBar width={width} height={footerBarH} state={state} {...restProps} />
      <Sidebar width={sidebarW} height={sidebarH} state={state} {...restProps} />
    </div>
  );
};

export default Layout;
