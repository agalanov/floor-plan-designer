import { IDBroker } from '../utils/export';
import { Map } from 'immutable'; // Предполагая, что вы используете Immutable.js для управления состоянием

type StateType = Map<string, any>; // Замените any на более конкретный тип, если это возможно
type CoordinateType = { x: number; y: number }; // Определите типы координат в зависимости от ваших требований
type GuideIDType = string; // Идентификатор направляющей (может быть string или другой тип в зависимости от реализации)

class HorizontalGuide {
  static create(state: StateType, coordinate: CoordinateType): { updatedState: StateType } {
    const hGuideID: GuideIDType = IDBroker.acquireID();
    state = state.setIn(['scene', 'guides', 'horizontal', hGuideID], coordinate);

    return { updatedState: state };
  }

  static remove(state: StateType, hGuideID: GuideIDType): { updatedState: StateType } {
    state = state.deleteIn(['scene', 'guides', 'horizontal', hGuideID]);

    return { updatedState: state };
  }
}

class VerticalGuide {
  static create(state: StateType, coordinate: CoordinateType): { updatedState: StateType } {
    const vGuideID: GuideIDType = IDBroker.acquireID();
    state = state.setIn(['scene', 'guides', 'vertical', vGuideID], coordinate);

    return { updatedState: state };
  }

  static remove(state: StateType, vGuideID: GuideIDType): { updatedState: StateType } {
    state = state.deleteIn(['scene', 'guides', 'vertical', vGuideID]);

    return { updatedState: state };
  }
}

class CircularGuide {
  // Логика для круговых направляющих будет добавлена здесь
}

export {
  HorizontalGuide,
  VerticalGuide,
  CircularGuide
};


