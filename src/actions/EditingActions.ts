import { SELECT_TOOL_EDIT } from '../types/Constants';

// Определяем тип для действия
interface SelectToolEditAction {
  type: typeof SELECT_TOOL_EDIT;
}

// Функция для выбора инструмента редактирования
export function selectToolEdit(): SelectToolEditAction {
  return {
    type: SELECT_TOOL_EDIT
  };
}
