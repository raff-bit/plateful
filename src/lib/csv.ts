import { lisbonDay } from './lisbonTime';
import { formatTime } from './format';

export type ExportSource = 'insa' | 'usda' | 'manual';

export type ExportRow = {
  eatenAt: string;
  mealText: string;
  name: string;
  grams: number;
  estimated: boolean;
  source: ExportSource;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

type MealRecord = {
  eaten_at: string;
  original_text: string;
  meal_items: {
    name: string;
    grams: number | string;
    estimated: boolean;
    source: ExportSource;
    kcal: number | string;
    protein: number | string;
    carbs: number | string;
    fat: number | string;
  }[];
};

export function toExportRows(meals: MealRecord[]): ExportRow[] {
  return meals.flatMap((meal) =>
    meal.meal_items.map((item) => ({
      eatenAt: meal.eaten_at,
      mealText: meal.original_text,
      name: item.name,
      grams: Number(item.grams),
      estimated: item.estimated,
      source: item.source,
      kcal: Number(item.kcal),
      protein: Number(item.protein),
      carbs: Number(item.carbs),
      fat: Number(item.fat),
    })),
  );
}

const BOM = '\uFEFF';
const SEPARATOR = ';';
const NEWLINE = '\r\n';

const HEADER = [
  'Data',
  'Hora',
  'Refeição',
  'Alimento',
  'Gramas',
  'Estimado',
  'Fonte',
  'kcal',
  'Proteína (g)',
  'Hidratos (g)',
  'Gordura (g)',
];

const SOURCE_LABEL: Record<ExportSource, string> = {
  insa: 'INSA',
  usda: 'USDA',
  manual: 'Manual',
};

export function csvField(value: string): string {
  if (/[;"\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function csvNumber(n: number): string {
  const rounded = Math.round(n * 10) / 10;
  return String(rounded).replace('.', ',');
}

function csvLine(fields: string[]): string {
  return fields.map(csvField).join(SEPARATOR);
}

export function mealsToCsv(rows: ExportRow[]): string {
  const lines = rows.map((row) =>
    csvLine([
      lisbonDay(new Date(row.eatenAt)),
      formatTime(row.eatenAt),
      row.mealText,
      row.name,
      csvNumber(row.grams),
      row.estimated ? 'Sim' : 'Não',
      SOURCE_LABEL[row.source],
      csvNumber(row.kcal),
      csvNumber(row.protein),
      csvNumber(row.carbs),
      csvNumber(row.fat),
    ]),
  );
  return BOM + [csvLine(HEADER), ...lines].join(NEWLINE) + NEWLINE;
}
