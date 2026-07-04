import { Area } from '../class/Export';
import { SELECT_AREA } from '../types/Constants';

// Создаем редюсер
const reducer = (state: any, action: any): any => {
  switch (action.type) {
    case SELECT_AREA:
      return Area.select(state, action.layerID, action.areaID).updatedState;
    default:
      return state;
  }
}

export default reducer;
