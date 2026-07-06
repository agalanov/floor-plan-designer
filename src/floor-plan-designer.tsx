import React, { Component, Context, createContext } from 'react';
import { bindActionCreators, Dispatch } from 'redux';
import { connect } from 'react-redux';

import Translator from './translator/translator';
import Catalog from './catalog/catalog';
import registerElements from './catalog/register-elements';
import actions from './actions/Export';
import { objectsMap } from './utils/objects-utils';

import {
  ToolbarComponents,
  Content,
  SidebarComponents,
  FooterBarComponents
} from './components/export';

import { VERSION } from './version';

import './styles/export';

// Типы для компонентов Toolbar, Sidebar, FooterBar
const { Toolbar } = ToolbarComponents;
const { Sidebar } = SidebarComponents;
const { FooterBar } = FooterBarComponents;

// Константы размеров
const toolbarW = 50;
const sidebarW = 300;
const footerBarH = 20;

const wrapperStyle: React.CSSProperties = {
  display: 'flex',
  flexFlow: 'row nowrap'
};

// Определим интерфейсы для пропсов и контекста
interface FloorPlanDesignerProps {
  translator?: Translator;
  catalog?: Catalog;
  allowProjectFileSupport?: boolean;
  plugins?: Array<(store: any, stateExtractor: Function) => void>;
  autosaveKey?: string;
  autosaveDelay?: number;
  width: number;
  height: number;
  stateExtractor: (state: any) => any;
  toolbarButtons?: any[];
  sidebarComponents?: any[];
  footerbarComponents?: any[];
  customContents?: Record<string, any>;
  softwareSignature?: string;
  // Redux
  state: any; // из mapStateToProps
  // Действия
  projectActions?: any;
  // Механизм получения store из контекста
  store?: any;
}

interface FloorPlanDesignerState {
  // Можно оставить пустым, если стейт не используется
}

// Контекст для хранения actions
const ActionsContext = createContext<Record<string, any>>({});

// Основной компонент
class FloorPlanDesigner extends Component<FloorPlanDesignerProps, FloorPlanDesignerState> {
  // Для доступа к store через контекст
  static contextType?: Context<any> = React.createContext<any>(null);

  static defaultProps: DefaultProps = {
    translator: new Translator(),
    catalog: new Catalog(),
    plugins: [],
    allowProjectFileSupport: true,
    softwareSignature: `Floor-Plan-Designer ${VERSION}`,
    toolbarButtons: [],
    sidebarComponents: [],
    footerbarComponents: [],
    customContents: {},
  };

  getChildContext() {
    // Передача actions, translator, catalog через context
    const actionsMap = objectsMap(actions, actionNamespace => this.props[actionNamespace]);
    return {
      ...actionsMap,
      translator: this.props.translator,
      catalog: this.props.catalog,
    };
  }

  componentWillMount() {
    const storeFromContext = (this.context as any)?.store;
    const { projectActions, catalog, plugins } = this.props;
    if (plugins && storeFromContext) {
      plugins.forEach(plugin => plugin(storeFromContext, this.props.stateExtractor));
    }
    if (projectActions) {
      // Регистрируем элементы в каталоге перед инициализацией
      registerElements(catalog);
      projectActions.initCatalog(catalog);
    }
  }

  componentWillReceiveProps(nextProps: FloorPlanDesignerProps) {
    const { stateExtractor, state, projectActions, catalog } = nextProps;
    const plannerState = stateExtractor(state);
    const catalogReady = plannerState.getIn(['catalog', 'ready']);
    if (!catalogReady && projectActions) {
      projectActions.initCatalog(catalog);
    }
  }

  render() {
    const { width, height, state, stateExtractor, ...restProps } = this.props;

    const contentW = width - toolbarW - sidebarW;
    const toolbarH = height - footerBarH;
    const contentH = height - footerBarH;
    const sidebarH = height - footerBarH;

    const extractedState = stateExtractor(state);

    return (
      <div style={{ ...wrapperStyle, height }}>
        <Toolbar width={toolbarW} height={toolbarH} state={extractedState} {...restProps} />
        <div onWheel={(event) => event.preventDefault()}>
          <Content
            width={contentW}
            height={contentH}
            state={extractedState}
            {...restProps}
          />
        </div>
        <Sidebar width={sidebarW} height={sidebarH} state={extractedState} {...restProps} />
        <FooterBar width={width} height={footerBarH} state={extractedState} {...restProps} />
      </div>
    );
  }
}

// Типы для defaultProps
interface DefaultProps {
  translator: Translator;
  catalog: Catalog;
  plugins: Array<(store: any, stateExtractor: Function) => void>;
  allowProjectFileSupport: boolean;
  softwareSignature: string;
  toolbarButtons: any[];
  sidebarComponents: any[];
  footerbarComponents: any[];
  customContents: Record<string, any>;
}

// Объявляем типы для mapStateToProps
const mapStateToProps = (reduxState: any) => ({
  state: reduxState,
});

const mapDispatchToProps = (dispatch: Dispatch) => {
  return objectsMap(actions, (actionNamespace) =>
    bindActionCreators(actions[actionNamespace], dispatch)
  );
};

// Экспортируем подключенный компонент
export default connect(mapStateToProps, mapDispatchToProps)(FloorPlanDesigner);
