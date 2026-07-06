import React, { useEffect, useRef, useState } from 'react';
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

// Импорт для инициализации каталога элементов
import Catalog from '../catalog/catalog';
import registerElements from '../catalog/register-elements';

const App: React.FC = () => {
  const dispatch = useDispatch();

  // Получение состояния
  const state = useSelector((state: any) => state);

  // Используем хук для измерения размеров контейнера
  const [ref, { width: containerWidth, height: containerHeight }] = useDimensions();

  // Флаг для однократной инициализации каталога
  const catalogInitialized = useRef(false);
  // Экземпляр Catalog (JS-класс) для передачи в Viewer2D, создаётся лениво при первом рендере
  const [catalogJs, setCatalogJs] = useState<any>(() => {
    const catalog = new Catalog();
    registerElements(catalog);
    return catalog;
  });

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

  // Инициализация каталога элементов при первом рендере
  useEffect(() => {
    if (!catalogInitialized.current) {
      catalogInitialized.current = true;

      // Отправляем каталог в Redux store через action
      dispatch(projectActions.initCatalog(catalogJs));
    }
  }, [dispatch, catalogJs]);

  return (
    <div ref={ref} style={{ width: '100%', height: '100%' }}>
      <Layout
        width={containerWidth}
        height={containerHeight}
        {...boundActions}
        state={state}
        catalog={catalogJs}
      />
    </div>
  );
};

export default App;
