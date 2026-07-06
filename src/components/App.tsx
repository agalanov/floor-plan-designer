import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { bindActionCreators } from 'redux';
import useDimensions from 'react-use-dimensions';
import Layout from './Layout';

// Импорт типов и actions
import * as projectActions from '../actions/ProjectActions';
import * as viewer2dActions from '../actions/Viewer2dActions';
import * as editingActions from '../actions/EditingActions';
import * as linesActions from '../actions/LinesActions';
import * as holesActions from '../actions/HolesActions';
import * as verticesActions from '../actions/VerticesActions';
import * as itemsActions from '../actions/ItemsActions';
import * as areaActions from '../actions/AreaActions';
import * as sceneActions from '../actions/SceneActions';
import * as groupsActions from '../actions/GroupsActions';

const App: React.FC = () => {
  const dispatch = useDispatch();

  // Получение состояния
  const state = useSelector((state: any) => state);

  // Используем хук для измерения размеров контейнера
  const [ref, { width: containerWidth, height: containerHeight }] = useDimensions();

  // Биндим все actions через bindActionCreators, чтобы они автоматически диспатчились
  const boundActions = React.useMemo(() => {
    return {
      projectActions: bindActionCreators(projectActions as any, dispatch),
      viewer2dActions: bindActionCreators(viewer2dActions as any, dispatch),
      editingActions: bindActionCreators(editingActions as any, dispatch),
      linesActions: bindActionCreators(linesActions as any, dispatch),
      holesActions: bindActionCreators(holesActions as any, dispatch),
      verticesActions: bindActionCreators(verticesActions as any, dispatch),
      itemsActions: bindActionCreators(itemsActions as any, dispatch),
      areaActions: bindActionCreators(areaActions as any, dispatch),
      sceneActions: bindActionCreators(sceneActions as any, dispatch),
      groupsActions: bindActionCreators(groupsActions as any, dispatch),
    };
  }, [dispatch]);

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
