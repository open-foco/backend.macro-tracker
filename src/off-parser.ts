import { createHash } from 'node:crypto';
import { Food, OFFProduct } from './types.js';

function stableId(name: string, barcode?: string): string {
  if (barcode) return `off-${barcode}`;
  return `off-${createHash('sha1').update(name).digest('hex').slice(0, 12)}`;
}

export function parseOFFProduct(p: OFFProduct): Food | null {
  const name = p.product_name?.trim();
  if (!name) return null;

  const n = p.nutriments ?? {};
  const calories = n['energy-kcal_100g'] ?? n['energy-kcal'] ?? 0;
  const protein = n.proteins_100g ?? 0;
  const carbs = n.carbohydrates_100g ?? 0;
  const fat = n.fat_100g ?? 0;

  // Skip entries with no nutritional data
  if (calories === 0 && protein === 0 && carbs === 0 && fat === 0) return null;

  return {
    id: stableId(name, p.code),
    name,
    brand: p.brands?.split(',')[0]?.trim(),
    per100g: {
      calories: Math.round(calories * 10) / 10,
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
    },
    servingSize: p.serving_quantity,
    servingUnit: p.serving_size,
    source: 'openfoodfacts',
    barcode: p.code,
  };
}
