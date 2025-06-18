import { Area } from '../class/Export';
import { SELECT_AREA } from '../types/Constants';

// Определяем тип состояния
interface State {
  // Добавьте здесь свойства вашего состояния
}

// Определяем тип действия (action)
interface Action {
  type: string;
  layerID?: string; // Если layerID может быть неопределенным
  areaID?: string;  // Если areaID может быть неопределенным
}

// Создаем редюсер с строгой типизацией
const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case SELECT_AREA:
      return Area.select(state, action.layerID, action.areaID).updatedState;
    default:
      return state;
  }
}

export default reducer;
