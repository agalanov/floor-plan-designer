# Реализация инструмента "Стена" (клик-клик)

## Обзор

Документ описывает полную последовательность операций от нажатия кнопки "Стена" в тулбаре до создания и отрисовки стены на сцене. Архитектура построена на **Flux-подобном** цикле: компонент → action → reducer → class (бизнес-логика) → обновление state → перерендер.

---

## 1. Структура данных стены

Стена — это элемент типа `'wall'`, зарегистрированный в каталоге. Она хранится как **линия** (`Line`) с двумя вершинами (`Vertex`).

### Модель линии в Immutable.js state

```
state.scene.layers[layerID].lines[lineID] = {
  id: string,
  name: string,
  vertices: List<vertexID, vertexID>,  // ровно 2 вершины
  type: 'wall',
  properties: {
    height:   { length: 300 },  // мм
    thickness: { length: 20 }   // мм
  },
  holes: List<holeID>,
  selected: boolean
}
```

### Модель вершины

```
state.scene.layers[layerID].vertices[vertexID] = {
  id: string,
  x: number,
  y: number,
  lines: List<lineID>  // обратная ссылка на линию
}
```

---

## 2. Полная последовательность шагов

### Шаг 1. Пользователь нажимает кнопку "Стена" в тулбаре

**Файл:** [`src/components/Toolbar.tsx`](../src/components/Toolbar.tsx)

Массив `TOOLS_TOP` (строка 162) определяет кнопки. Для `wall` (строка 167):

```typescript
{ id: 'wall', icon: Icons.wall, title: 'Стена', action: 'MODE_DRAWING_LINE' },
```

Обработчик клика (строка 195):

```typescript
const handleToolClick = (tool: ToolItem) => {
  switch (tool.id) {
    case 'wall':
      linesActions?.selectToolDrawingLine?.('wall');
      break;
  }
};
```

Параметр `'wall'` — это `sceneComponentType`, идентификатор элемента в каталоге.

---

### Шаг 2. Экшен `selectToolDrawingLine`

**Файл:** [`src/actions/LinesActions.ts`](../src/actions/LinesActions.ts)

Функция (строка 87) создаёт action:

```typescript
export function selectToolDrawingLine(sceneComponentType: string): SelectToolDrawingLineAction {
  return {
    type: SELECT_TOOL_DRAWING_LINE,  // 'SELECT_TOOL_DRAWING_LINE'
    sceneComponentType               // 'wall'
  };
}
```

Константа определена в [`src/types/Constants.ts`](../src/types/Constants.ts) (строка 78).

---

### Шаг 3. Редьюсер перенаправляет в `Line.selectToolDrawingLine`

**Файл:** [`src/reducers/LinesReducer.ts`](../src/reducers/LinesReducer.ts)

Редьюсер (строка 14) перехватывает action (строка 16):

```typescript
case SELECT_TOOL_DRAWING_LINE:
  return Line.selectToolDrawingLine(state, action.sceneComponentType).updatedState;
```

Редьюсер подключён в [`src/reducers/Reducer.ts`](../src/reducers/Reducer.ts) (строка 35):

```typescript
if (LINE_ACTIONS[action.type]) return FloorPlanDesignerLinesReducer(state, action);
```

---

### Шаг 4. `Line.selectToolDrawingLine` — установка режима ожидания

**Файл:** [`src/class/Line.ts`](../src/class/Line.ts)

Метод (строка 172):

```typescript
static selectToolDrawingLine(state: State, sceneComponentType: string): { updatedState: State } {
  const s: any = state;
  let snapElements = SnapSceneUtils.sceneSnapElements(s.scene, List(), s.snapMask);

  state = state.merge({
    mode: MODE_WAITING_DRAWING_LINE,          // режим ожидания первого клика
    snapElements: snapElements as any,
    drawingSupport: ImmutableMap({
      type: sceneComponentType                // 'wall'
    })
  });

  return { updatedState: state };
}
```

**Что происходит:**
- `mode` переключается в `MODE_WAITING_DRAWING_LINE`
- Вычисляются snap-элементы сцены (привязки к вершинам, линиям, сетке)
- В `drawingSupport.type` сохраняется `'wall'` — тип создаваемого элемента

---

### Шаг 5. Viewer2D реагирует на смену режима

**Файл:** [`src/components/viewer2d/Viewer2d.tsx`](../src/components/viewer2d/Viewer2d.tsx)

Функции адаптации режима:

| Функция | Строка | Результат для `MODE_WAITING_DRAWING_LINE` |
|---|---|---|
| `mode2Tool` | 41 | `TOOL_NONE` — панорамирование/зум отключены |
| `mode2Cursor` | 71 | `{ cursor: 'crosshair' }` — курсор-перекрестие |
| `mode2PointerEvents` | 56 | `{}` — события мыши активны |
| `mode2DetectAutopan` | 88 | `false` — автопан отключён |

---

### Шаг 6. Первый клик — `beginDrawingLine`

**Файл:** [`src/components/viewer2d/Viewer2d.tsx`](../src/components/viewer2d/Viewer2d.tsx)

Обработчик `onMouseUp` (строка 213) при `mode === MODE_WAITING_DRAWING_LINE` (строка 251):

```typescript
case constants.MODE_WAITING_DRAWING_LINE:
  LinesActions.beginDrawingLine(layerID, x, y, state.snapMask);
  break;
```

Координаты преобразуются через `mapCursorPosition` (строка 123):

```typescript
const mapCursorPosition = ({ x, y }: { x: number; y: number }) => ({
  x,
  y: -y + scene.height,  // инверсия Y (SVG → декартова система)
});
```

---

### Шаг 7. Экшен `beginDrawingLine`

**Файл:** [`src/actions/LinesActions.ts`](../src/actions/LinesActions.ts)

Функция (строка 94):

```typescript
export function beginDrawingLine(layerID: string, x: number, y: number, snapMask: any): BeginDrawingLineAction {
  return {
    type: BEGIN_DRAWING_LINE,  // 'BEGIN_DRAWING_LINE'
    layerID,
    x,
    y,
    snapMask
  };
}
```

---

### Шаг 8. `Line.beginDrawingLine` — создание первой вершины и линии

**Файл:** [`src/class/Line.ts`](../src/class/Line.ts)

Метод (строка 187):

```typescript
static beginDrawingLine(state: State, layerID: string, x: number, y: number): { updatedState: State } {
  const s: any = state;
  const type = s.drawingSupport.get('type');  // 'wall'

  // 1. Создаём первую вершину
  let { updatedState: stateV0, vertex: v0 } = Vertex.add(state, layerID, x, y, 'lines', 'pending');
  state = stateV0;

  // 2. Создаём линию через фабрику каталога
  let lineID = IDBroker.acquireID();
  let line = s.catalog.factoryElement(type, {
    id: lineID,
    name: NameGenerator.generateName('lines',
      s.catalog.getIn(['elements', type, 'info', 'title']) || type),
    vertices: List([v0.id, '']),   // вторая вершина пока пустая
    type
  });

  state = state.setIn(['scene', 'layers', layerID, 'lines', lineID], line);

  // 3. Переключаем режим рисования
  state = state.merge({
    mode: MODE_DRAWING_LINE,
    drawingSupport: ImmutableMap({
      type,
      layerID,
      lineID,
      startVertexID: v0.id,
      startX: x,
      startY: y
    })
  });

  return { updatedState: state };
}
```

**Фабрика стены** [`src/catalog/factories/wall-factory.jsx`](../src/catalog/factories/wall-factory.jsx) (строка 15) создаёт объект элемента с:
- `prototype: 'lines'`
- Свойствами `height` (по умолч. 300) и `thickness` (по умолч. 20)
- Методами `render2D` и `render3D`

Регистрация в каталоге: [`src/catalog/register-elements.js`](../src/catalog/register-elements.js) (строка 14).

---

### Шаг 9. Движение мыши — `updateDrawingLine`

**Файл:** [`src/components/viewer2d/Viewer2d.tsx`](../src/components/viewer2d/Viewer2d.tsx)

В `onMouseMove` (строка 128) при `mode === MODE_DRAWING_LINE` (строка 137):

```typescript
LinesActions.updateDrawingLine(x, y, state.snapMask);
```

**Файл:** [`src/class/Line.ts`](../src/class/Line.ts)

Метод (строка 222):

```typescript
static updateDrawingLine(state: State, x: number, y: number): { updatedState: State } {
  const s: any = state;
  const drawingSupport = s.drawingSupport;
  const layerID = drawingSupport.get('layerID');
  const lineID = drawingSupport.get('lineID');
  const startVertexID = drawingSupport.get('startVertexID');

  if (!lineID) return { updatedState: state };

  const line = s.getIn(['scene', 'layers', layerID, 'lines', lineID]);
  const existingVertexID = line.vertices.get(1);

  if (existingVertexID) {
    // Обновляем существующую вершину
    state = state.setIn(['scene', 'layers', layerID, 'vertices', existingVertexID, 'x'], x);
    state = state.setIn(['scene', 'layers', layerID, 'vertices', existingVertexID, 'y'], y);
  } else {
    // Создаём вторую вершину при первом движении
    let { updatedState: stateV1, vertex: v1 } = Vertex.add(state, layerID, x, y, 'lines', lineID);
    state = stateV1;
    state = state.setIn(['scene', 'layers', layerID, 'lines', lineID, 'vertices'],
      List([startVertexID, v1.id]));
    state = Vertex.addElement(state, layerID, startVertexID, 'lines', lineID).updatedState;
  }

  return { updatedState: state };
}
```

**Визуальный фидбек:** линия тянется за курсором в реальном времени.

---

### Шаг 10. Второй клик — `endDrawingLine`

**Файл:** [`src/components/viewer2d/Viewer2d.tsx`](../src/components/viewer2d/Viewer2d.tsx)

В `onMouseUp` (строка 213) при `mode === MODE_DRAWING_LINE` (строка 255):

```typescript
LinesActions.endDrawingLine(x, y, state.snapMask);
```

**Файл:** [`src/class/Line.ts`](../src/class/Line.ts)

Метод (строка 254):

```typescript
static endDrawingLine(state: State, x: number, y: number): { updatedState: State } {
  const s: any = state;
  const drawingSupport = s.drawingSupport;
  const layerID = drawingSupport.get('layerID');
  const lineID = drawingSupport.get('lineID');
  const type = drawingSupport.get('type');

  if (!lineID) return { updatedState: state };

  const line = s.getIn(['scene', 'layers', layerID, 'lines', lineID]);
  const secondVertexID = line.vertices.get(1);

  if (!secondVertexID) {
    // Клик без движения — удаляем линию
    state = Line.remove(state, layerID, lineID).updatedState;
  } else {
    // Фиксируем координаты второй вершины
    state = state.setIn(['scene', 'layers', layerID, 'vertices', secondVertexID, 'x'], x);
    state = state.setIn(['scene', 'layers', layerID, 'vertices', secondVertexID, 'y'], y);
  }

  // Возвращаемся в режим ожидания (можно рисовать следующую стену)
  state = state.merge({
    mode: MODE_WAITING_DRAWING_LINE,
    drawingSupport: ImmutableMap({ type })
  });

  return { updatedState: state };
}
```

**Важно:** режим возвращается в `MODE_WAITING_DRAWING_LINE`, а не в `MODE_IDLE`. Это позволяет рисовать стены последовательно, без повторного нажатия кнопки.

---

### Шаг 11. Отрисовка стены

**Файл:** [`src/components/viewer2d/Line.tsx`](../src/components/viewer2d/Line.tsx)

Компонент (строка 19):

```typescript
const Line: React.FC<LineProps> = ({ line, vertices, holes, layer, scene, catalog }) => {
  // Если есть render2D в каталоге — используем его
  if (catalog && catalog.getElement && line.type && catalog.hasElement(line.type)) {
    const elementDef = catalog.getElement(line.type);
    if (elementDef.render2D) {
      const layerForRender = layer || { vertices, holes };
      const rendered = elementDef.render2D(line, layerForRender, scene);
      return (
        <g data-element-root data-prototype={line.prototype || 'lines'}
           data-id={line.id} data-selected={line.selected} data-layer={layer?.id || ''}>
          {rendered}
        </g>
      );
    }
  }
  // fallback — простая линия
};
```

**Файл:** [`src/catalog/factories/wall-factory.jsx`](../src/catalog/factories/wall-factory.jsx)

Метод `render2D` (строка 38):

```typescript
render2D: function (element, layer, scene) {
  let { x: x1, y: y1 } = layer.vertices.get(element.vertices.get(0));
  let { x: x2, y: y2 } = layer.vertices.get(element.vertices.get(1));

  let length = Geometry.pointsDistance(x1, y1, x2, y2);
  let thickness = element.getIn(['properties', 'thickness', 'length']);
  let half_thickness = thickness / 2;

  return (element.selected) ? (
    <g>
      <rect x="0" y={-half_thickness} width={length} height={thickness}
            style={STYLE_RECT_SELECTED} />
      {/* маркеры и текст при выделении */}
    </g>
  ) : (
    <rect x="0" y={-half_thickness} width={length} height={thickness}
          style={STYLE_RECT} />
  );
}
```

**Координаты:** линия трансформируется через `translate(x1, y1) rotate(angle)` в [`Line.tsx`](../src/components/viewer2d/Line.tsx) (строка 86), поэтому `render2D` рисует относительно начала координат (0,0) вдоль оси X.

---

## 3. Диаграмма последовательности

```mermaid
sequenceDiagram
    participant User
    participant Toolbar as Toolbar.tsx
    participant LA as LinesActions.ts
    participant Reducer as LinesReducer.ts
    participant LineClass as Line.ts (class)
    participant Viewer as Viewer2d.tsx
    participant LineComp as Line.tsx (component)
    participant WallFactory as wall-factory.jsx

    User->>Toolbar: Клик "Стена"
    Toolbar->>LA: selectToolDrawingLine('wall')
    LA->>Reducer: dispatch({ type: SELECT_TOOL_DRAWING_LINE, sceneComponentType: 'wall' })
    Reducer->>LineClass: selectToolDrawingLine(state, 'wall')
    LineClass-->>Reducer: { mode: MODE_WAITING_DRAWING_LINE, drawingSupport: { type: 'wall' } }
    Reducer-->>Viewer: state обновлён

    Note over Viewer: Курсор → crosshair, панорамирование отключено

    User->>Viewer: Первый клик (x₁, y₁)
    Viewer->>LA: beginDrawingLine(layerID, x₁, y₁)
    LA->>Reducer: dispatch({ type: BEGIN_DRAWING_LINE, layerID, x: x₁, y: y₁ })
    Reducer->>LineClass: beginDrawingLine(state, layerID, x₁, y₁)
    LineClass->>LineClass: Vertex.add(state, x₁, y₁) → v0
    LineClass->>LineClass: catalog.factoryElement('wall', { vertices: [v0.id, ''] })
    LineClass-->>Reducer: { mode: MODE_DRAWING_LINE, line создана }

    User->>Viewer: Движение мыши (x₂, y₂)
    Viewer->>LA: updateDrawingLine(x₂, y₂)
    LA->>Reducer: dispatch({ type: UPDATE_DRAWING_LINE, x: x₂, y: y₂ })
    Reducer->>LineClass: updateDrawingLine(state, x₂, y₂)
    LineClass->>LineClass: Vertex.add(state, x₂, y₂) → v1
    LineClass-->>Reducer: vertices = [v0.id, v1.id]
    Reducer-->>Viewer: линия отрисовывается за курсором

    User->>Viewer: Второй клик (x₂, y₂)
    Viewer->>LA: endDrawingLine(x₂, y₂)
    LA->>Reducer: dispatch({ type: END_DRAWING_LINE, x: x₂, y: y₂ })
    Reducer->>LineClass: endDrawingLine(state, x₂, y₂)
    LineClass-->>Reducer: { mode: MODE_WAITING_DRAWING_LINE }

    Note over LineComp,WallFactory: Перерендер сцены
    LineComp->>WallFactory: render2D(line, layer, scene)
    WallFactory-->>LineComp: <rect width={length} height={thickness} />
```

---

## 4. Диаграмма компонентов и поток данных

![alt text](image.png)
```mermaid
flowchart TD
    subgraph UI_Components["UI Components"]
        Toolbar["Toolbar.tsx<br/>Кнопка 'Стена'"]
        Viewer["Viewer2d.tsx<br/>Обработка событий мыши"]
        LineComp["Line.tsx<br/>Отрисовка линии"]
    end

    subgraph Actions["Actions"]
        LA["LinesActions.ts<br/>selectToolDrawingLine<br/>beginDrawingLine<br/>updateDrawingLine<br/>endDrawingLine"]
    end

    subgraph Reducers["Reducers"]
        LR["LinesReducer.ts<br/>Диспетчеризация в Line class"]
        MainReducer["Reducer.ts<br/>Маршрутизация по типу action"]
    end

    subgraph BusinessLogic["Business Logic"]
        LineClass["Line.ts (class)<br/>selectToolDrawingLine<br/>beginDrawingLine<br/>updateDrawingLine<br/>endDrawingLine"]
        VertexClass["Vertex.ts (class)<br/>add, remove"]
    end

    subgraph Catalog["Catalog"]
        WallFactory["wall-factory.jsx<br/>render2D, render3D<br/>properties: height, thickness"]
        Register["register-elements.js<br/>Регистрация 'wall'"]
    end

    subgraph State["State Management"]
        State_["Immutable.js state<br/>mode, drawingSupport,<br/>layers, lines, vertices"]
    end

    Toolbar -->|"selectToolDrawingLine('wall')"| LA
    LA -->|"dispatch"| MainReducer
    MainReducer -->|"LINE_ACTIONS"| LR
    LR -->|"вызов метода"| LineClass
    LineClass -->|"чтение/запись"| State_
    LineClass -->|"factoryElement"| WallFactory
    WallFactory -->|"зарегистрирован"| Register

    Viewer -->|"mouse events"| LA
    Viewer -->|"чтение mode"| State_
    State_ -->|"перерендер"| LineComp
    LineComp -->|"render2D"| WallFactory
```

---

## 5. Ключевые файлы и их роли

| Файл | Роль |
|---|---|
| [`src/components/Toolbar.tsx`](../src/components/Toolbar.tsx) | UI кнопки, вызов `selectToolDrawingLine('wall')` |
| [`src/actions/LinesActions.ts`](../src/actions/LinesActions.ts) | Создание action-объектов для всех стадий рисования |
| [`src/types/Constants.ts`](../src/types/Constants.ts) | Константы режимов и типов action |
| [`src/reducers/LinesReducer.ts`](../src/reducers/LinesReducer.ts) | Перенаправление action → методы Line class |
| [`src/reducers/Reducer.ts`](../src/reducers/Reducer.ts) | Маршрутизация по группам action |
| [`src/class/Line.ts`](../src/class/Line.ts) | Бизнес-логика: управление режимами, создание вершин и линии |
| [`src/class/Vertex.ts`](../src/class/Vertex.ts) | Создание/удаление вершин |
| [`src/components/viewer2d/Viewer2d.tsx`](../src/components/viewer2d/Viewer2d.tsx) | Обработка событий мыши, диспатч actions |
| [`src/components/viewer2d/Line.tsx`](../src/components/viewer2d/Line.tsx) | Компонент отрисовки, делегирование в render2D |
| [`src/catalog/factories/wall-factory.jsx`](../src/catalog/factories/wall-factory.jsx) | Фабрика стены: render2D (прямоугольник с толщиной) |
| [`src/catalog/register-elements.js`](../src/catalog/register-elements.js) | Регистрация элемента 'wall' в каталоге |
| [`src/utils/snap-scene.js`](../src/utils/snap-scene.js) | Вычисление snap-элементов для привязки |

---

## 6. Режимы (mode) и их переходы

```
MODE_IDLE
    │
    ▼  (выбор инструмента "Стена")
MODE_WAITING_DRAWING_LINE   ←──┐
    │                          │
    ▼  (первый клик)           │
MODE_DRAWING_LINE              │
    │                          │
    ▼  (второй клик)           │
MODE_WAITING_DRAWING_LINE   ───┘
```

- `MODE_WAITING_DRAWING_LINE` — ожидание первого клика. Курсор crosshair.
- `MODE_DRAWING_LINE` — активное рисование. Линия следует за курсором.
- После завершения — возврат в `MODE_WAITING_DRAWING_LINE` для последовательного рисования.

---

## 7. Примечания

1. **Система координат:** SVG использует Y-вниз. В `mapCursorPosition` Y инвертируется (`-y + scene.height`), поэтому внутри бизнес-логики Y растёт вверх.
2. **Snap (привязка):** При входе в `MODE_WAITING_DRAWING_LINE` вычисляются snap-элементы. При клике координаты корректируются с учётом snap-маски.
3. **Immutable.js:** Всё состояние — Immutable.Map. Каждое обновление создаёт новый объект, что обеспечивает эффективный shouldComponentUpdate.
4. **Последовательное рисование:** После завершения линии режим остаётся `MODE_WAITING_DRAWING_LINE`, позволяя сразу рисовать следующую стену.
5. **Отмена:** Если кликнуть без движения мыши (вторая вершина не создана), линия удаляется.