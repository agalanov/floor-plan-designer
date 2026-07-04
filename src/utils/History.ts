import { Map, List } from 'immutable';
import diff from 'immutablediff';
import patch from 'immutablepatch';

// Определим интерфейс для структуры истории
interface HistoryStructure<T> {
  last: T | null; // последний элемент или null
  list: List<Map<string, any>>; // список изменений с сохранением diff
}

// Тип для элементов истории, зависит от вашей структуры данных.
// Можно заменить any на конкретный интерфейс, если есть.
type ItemType = any;

/**
 * Добавляет новый элемент в историю
 * @param history - текущая структура истории
 * @param item - новый элемент для добавления
 * @returns обновленная структура истории
 */
export const historyPush = <T extends { hashCode: () => string }>(history: HistoryStructure<T>, item: T): HistoryStructure<T> => {
  if (history.last) {
    // Проверка на различие по хеш-коду
    if (history.last.hashCode() !== item.hashCode()) {
      const diffResult = diff(history.last, item);
      const toPush = Map<string, any>({
        time: Date.now(),
        diff: diffResult,
      });

      return {
        last: item,
        list: history.list.push(toPush),
      };
    }
    // Если хеши совпадают, ничего не делаем
    return history;
  } else {
    // Если history.last отсутствует, устанавливаем новый элемент
    return {
      ...history,
      last: item,
    };
  }
};

/**
 * Удаляет последний элемент из истории, восстанавливая состояние
 * @param history - текущая структура истории
 * @returns обновленная структура истории
 */
export const historyPop = <T>(history: HistoryStructure<T>): HistoryStructure<T> => {
  if (history.last && history.list.size > 0) {
    // Восстановление предыдущего состояния
    let lastState = history.last;
    const listSize = history.list.size;

    for (let x = 0; x < listSize; x++) {
      const diffEntry = history.list.get(x);
      if (diffEntry) {
        lastState = patch(lastState, diffEntry.get('diff'));
      }
    }

    // Возвращение к предыдущему состоянию и удаление последнего изменения из списка
    return {
      last: lastState,
      list: history.list.pop(),
    };
  }
  // Если история пуста или last отсутствует, возвращаем исходное состояние
  return history;
};

/**
 * Возвращает длину истории
 * @param history - текущая структура истории
 * @returns количество элементов в истории
 */
export const historyHistoryLength = <T>(history: HistoryStructure<T>): number => {
  return history.list.size;
};

// Экспорт по умолчанию
export default {
  historyPush,
  historyPop,
  historyHistoryLength
};
