# Рендеринг стены (2D и 3D)

## Обзор

Документ описывает, как стена отрисовывается в 2D- и 3D-виде. Стена — это элемент типа `'wall'`, зарегистрированный в каталоге с `prototype: 'lines'`. Она хранится как линия с двумя вершинами и свойствами `height` (высота) и `thickness` (толщина).

---

## 1. Архитектура рендеринга

```
Layer.tsx
  └─ Line.tsx (компонент-прослойка)
       └─ wall-factory.render2D(element, layer, scene)  ← 2D
       └─ wall-factory.render3D(element, layer, scene)  ← 3D
            └─ wall-factory-3d.buildWall()
```

---

## 2. 2D-рендеринг

### 2.1. Компонент [`Line.tsx`](../src/components/viewer2d/Line.tsx)

Компонент `Line` — универсальная прослойка для отрисовки любых линий (стен, балок и т.д.).

**Логика (строки 21-44):**

```typescript
// Если в каталоге есть элемент с типом этой линии и у него есть render2D
if (catalog && catalog.getElement && line.type && catalog.hasElement(line.type)) {
  const elementDef = catalog.getElement(line.type);
  if (elementDef.render2D) {
    // Проверяем, что все вершины существуют
    const vertexIds = line.vertices;
    const allVerticesExist = vertexIds.every((id: string) => id && vertices.has(id));
    if (!allVerticesExist) return null;

    // Создаём слой с vertices и holes для render2D
    const layerForRender = { vertices, holes };
    const rendered = elementDef.render2D(line, layerForRender, scene);

    return (
      <g data-element-root data-prototype={line.prototype || 'lines'}
         data-id={line.id} data-selected={line.selected}
         data-layer={layer?.id || ''}>
        {rendered}
      </g>
    );
  }
}
```

**Что делает компонент:**
1. Проверяет наличие элемента в каталоге по `line.type` (для стены — `'wall'`)
2. Проверяет существование всех вершин линии
3. Формирует объект `layerForRender = { vertices, holes }` — Immutable Map'ы для доступа к вершинам и отверстиям
4. Вызывает `elementDef.render2D(line, layerForRender, scene)`
5. Оборачивает результат в `<g>` с data-атрибутами для идентификации

**Важно:** В отличие от fallback-ветки (простая линия), для кастомного `render2D` **не применяется** `transform` с translate/rotate. Координаты рендерятся напрямую через вершины.

### 2.2. Метод [`render2D`](../src/catalog/factories/wall-factory.jsx:38) в фабрике стены

```typescript
render2D: function (element, layer, scene) {
  // 1. Получаем координаты двух вершин
  let { x: x1, y: y1 } = layer.vertices.get(element.vertices.get(0));
  let { x: x2, y: y2 } = layer.vertices.get(element.vertices.get(1));

  // 2. Вычисляем длину стены
  let length = Geometry.pointsDistance(x1, y1, x2, y2);

  // 3. Получаем толщину из свойств
  let thickness = element.getIn(['properties', 'thickness', 'length']);
  let half_thickness = thickness / 2;

  // 4. Рендерим в зависимости от состояния выделения
  return (element.selected) ? (
    <g>
      {/* Основной прямоугольник стены (выделенный) */}
      <rect x="0" y={-half_thickness} width={length} height={thickness}
            style={STYLE_RECT_SELECTED} />
      {/* Вертикальная линия-маркер на 1/5 длины */}
      <line x1={length_5} y1={-half_thickness_eps}
            x2={length_5} y2={half_thickness_eps} style={STYLE_LINE} />
      {/* Текстовые метки A и B */}
      <text x={length_5} y={textDistance + char_height} style={STYLE_TEXT}>A</text>
      <text x={length_5} y={-textDistance} style={STYLE_TEXT}>B</text>
    </g>
  ) : (
    /* Основной прямоугольник стены (невыделенный) */
    <rect x="0" y={-half_thickness} width={length} height={thickness}
          style={STYLE_RECT} />
  );
}
```

#### Алгоритм пошагово:

| Шаг | Действие | Код |
|-----|----------|-----|
| 1 | Извлечь координаты вершины 0 | `layer.vertices.get(element.vertices.get(0))` → `{ x1, y1 }` |
| 2 | Извлечь координаты вершины 1 | `layer.vertices.get(element.vertices.get(1))` → `{ x2, y2 }` |
| 3 | Вычислить длину стены | `Geometry.pointsDistance(x1, y1, x2, y2)` |
| 4 | Получить толщину | `element.getIn(['properties', 'thickness', 'length'])` |
| 5 | Нарисовать прямоугольник | `<rect x=0 y=-half_thickness width=length height=thickness>` |

#### Система координат в render2D

`render2D` рисует в **локальной системе координат**:
- Начало координат (0,0) — первая вершина стены
- Ось X направлена вдоль стены (от первой вершины ко второй)
- Ось Y перпендикулярна стене

Прямоугольник стены центрирован по оси Y:
- `x = 0` — начало стены
- `y = -half_thickness` — верхняя граница
- `width = length` — длина стены
- `height = thickness` — толщина стены

#### Стили

| Константа | Значение | Описание |
|-----------|----------|----------|
| `STYLE_RECT` | `{ strokeWidth: 1, stroke: '#8E9BA2', fill: 'url(#diagonalFill)' }` | Невыделенная стена |
| `STYLE_RECT_SELECTED` | `{ ...STYLE_RECT, stroke: '#99C3FB' }` | Выделенная стена |
| `STYLE_LINE` | `{ stroke: '#99C3FB' }` | Маркерная линия |
| `STYLE_TEXT` | `{ textAnchor: 'middle' }` | Текстовые метки |

**Заливка:** Используется SVG-паттерн `url(#diagonalFill)` — диагональная штриховка, которая даёт визуальный эффект "разреза стены".

#### Дополнительные элементы при выделении

Когда стена выделена (`element.selected === true`), дополнительно рисуются:

1. **Вертикальная линия-маркер** на расстоянии `length / 5` от начала стены:
   ```jsx
   <line x1={length_5} y1={-half_thickness_eps}
         x2={length_5} y2={half_thickness_eps} style={STYLE_LINE} />
   ```
   - `half_thickness_eps = half_thickness + 20` — линия выходит за пределы стены

2. **Текстовые метки "A" и "B"**:
   ```jsx
   <text x={length_5} y={textDistance + char_height}>A</text>
   <text x={length_5} y={-textDistance}>B</text>
   ```
   - `textDistance = half_thickness + 25` — отступ от стены
   - `char_height = 11` — высота символа

---

## 3. 3D-рендеринг

### 3.1. Метод [`render3D`](../src/catalog/factories/wall-factory.jsx:62)

```typescript
render3D: function (element, layer, scene) {
  return buildWall(element, layer, scene, textures);
}
```

### 3.2. Функция [`buildWall`](../src/catalog/factories/wall-factory-3d.js)

Функция `buildWall` создаёт трёхмерный меш стены с помощью Three.js/CSG.

**Параметры:**
- `element` — данные стены (vertices, properties)
- `layer` — слой с вершинами
- `scene` — сцена
- `textures` — объект с текстурами (bricks, и т.д.)

**Что создаётся:**
1. **Параллелепипед стены** — BoxGeometry с длиной = длина стены, высотой = `properties.height.length`, глубиной = `properties.thickness.length`
2. **Текстуры** — на стороны A и B стены накладываются текстуры из `properties.textureA` и `properties.textureB`
3. **Позиционирование** — меш размещается между двумя вершинами стены с учётом угла наклона

### 3.3. Функция [`updatedWall`](../src/catalog/factories/wall-factory-3d.js)

```typescript
updateRender3D: (element, layer, scene, mesh, oldElement, differences, selfDestroy, selfBuild) => {
  return updatedWall(element, layer, scene, textures, mesh, oldElement, differences, selfDestroy, selfBuild);
}
```

Оптимизирует обновление 3D-меша при изменении свойств стены:
- Если изменилась только толщина — перестраивается только геометрия
- Если изменилась текстура — перезагружается только материал
- Если изменились вершины — полная перестройка

---

## 4. Поток данных при рендеринге

```
State (Immutable.js)
  │
  ▼
Layer.tsx
  │  Читает layer.get('lines') — Immutable.Map<lineID, line>
  │  Читает layer.get('vertices') — Immutable.Map<vertexID, vertex>
  │  Читает layer.get('holes') — Immutable.Map<holeID, hole>
  │
  ▼
Line.tsx (компонент)
  │  Проверяет catalog.hasElement(line.type)
  │  Вызывает catalog.getElement(line.type).render2D(line, layerForRender, scene)
  │
  ▼
wall-factory.render2D(element, layer, scene)
  │  layer.vertices.get(id) → { x, y }
  │  element.getIn(['properties', 'thickness', 'length']) → number
  │  Geometry.pointsDistance(x1, y1, x2, y2) → length
  │
  ▼
  <rect x=0 y=-half_thickness width=length height=thickness />
```

---

## 5. Ключевые файлы

| Файл | Роль |
|------|------|
| [`src/components/viewer2d/Line.tsx`](../src/components/viewer2d/Line.tsx) | Компонент-прослойка, делегирование в render2D каталога |
| [`src/components/viewer2d/Layer.tsx`](../src/components/viewer2d/Layer.tsx) | Итерация по линиям слоя, передача vertices/holes |
| [`src/catalog/factories/wall-factory.jsx`](../src/catalog/factories/wall-factory.jsx) | Фабрика стены: render2D, render3D, свойства |
| [`src/catalog/factories/wall-factory-3d.js`](../src/catalog/factories/wall-factory-3d.js) | 3D-построение меша стены |
| [`src/catalog/register-elements.js`](../src/catalog/register-elements.js) | Регистрация элемента 'wall' в каталоге |
| [`src/shared-style.ts`](../src/shared-style.ts) | Цвета и стили (LINE_MESH_COLOR, MESH_SELECTED) |
| [`src/utils/Geometry.ts`](../src/utils/Geometry.ts) | Геометрические функции (pointsDistance и др.) |

---

## 6. Примечания

1. **Локальная система координат:** `render2D` рисует относительно первой вершины стены. Позиционирование на сцене происходит через координаты вершин, а не через SVG-трансформации.
2. **Immutable.js:** Все данные (vertices, holes) передаются как Immutable.Map. Доступ через `.get(id)`.
3. **Проверка вершин:** Если хотя бы одна вершина не существует, компонент возвращает `null` — стена не отрисовывается.
4. **Паттерн заливки:** `url(#diagonalFill)` должен быть определён в SVG-сцене. Если паттерн отсутствует, стена отрисуется без заливки (только контур).
5. **Производительность:** При изменении свойств стены (толщина, высота) перерендеривается только соответствующий меш/компонент благодаря Immutable.js и shouldComponentUpdate.