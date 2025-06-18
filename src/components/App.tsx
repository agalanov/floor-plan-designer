import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import useDimensions from 'react-use-dimensions';
import Layout from './Layout';

// Импорт типов и actions
import type { RootState } from '../reducers';
import * as projectActions from '../actions/ProjectActions';
import * as viewer2dActions from '../actions/Viewer2dActions';
import * as editingActions from '../actions/EditingActions';

const App: React.FC = () => {
  const dispatch = useDispatch();

  // Получение состояния
  const state = useSelector((state: RootState) => state);

  // Используем хук для измерения размеров контейнера
  const [ref, { width: containerWidth, height: containerHeight }] = useDimensions();

  // Можно создать мемоизированные объекты actions, если нужно
  const boundActions = React.useMemo(() => {
    return {
      projectActions: projectActions,
      viewer2dActions: viewer2dActions,
      editingActions: editingActions,
    };
  }, []);

  return (
    <div ref={ref} style={{ width: '100%', height: '100%' }}>
      <Layout
        width={containerWidth}
        height={containerHeight}
        {...boundActions}
        state={state}
      />
    </div>
  );
};

export default App;
