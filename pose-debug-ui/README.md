# Pose Analysis Debug UI

Локальное веб-приложение для визуального дебага логики проверки йога-поз.

## Запуск

```bash
npm install
npm run dev
```

Откройте http://localhost:5173

## Режимы работы

- **Sample** — выбор готового тестового кейса (warrior_good, warrior_bad_elbow, warrior_bad_knee)
- **Load JSON** — загрузка landmarks из JSON-файла
- **Load Image** — загрузка фонового изображения (опционально)
- **Analyze** — запуск анализа

## Цвета

- **Зелёный** — эталонный скелет (template)
- **Красный** — фактический скелет пользователя
- **Жёлтый** — проблемный сустав

## Структура

```
src/
  components/     CanvasView, Controls, ResultPanel
  composables/    usePoseAnalysis
  utils/          math, normalize, skeleton, draw
  data/templates/ warrior_2.json
public/samples/   warrior_good.json, warrior_bad_*.json
```
