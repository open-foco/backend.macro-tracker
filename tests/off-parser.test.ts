import { describe, it, expect } from 'vitest';
import { parseOFFProduct } from '../src/off-parser.js';

describe('parseOFFProduct', () => {
  it('returns null when product has no name', () => {
    expect(parseOFFProduct({})).toBeNull();
  });

  it('returns null when product has no nutritional data', () => {
    expect(parseOFFProduct({ product_name: 'Água' })).toBeNull();
  });

  it('parses a valid product', () => {
    const food = parseOFFProduct({
      product_name: 'Arroz Branco',
      brands: 'Marca X, Marca Y',
      code: '7891000100103',
      serving_size: '25g',
      serving_quantity: 25,
      nutriments: {
        'energy-kcal_100g': 358,
        proteins_100g: 7.2,
        carbohydrates_100g: 78.8,
        fat_100g: 0.3,
      },
    });

    expect(food).toMatchObject({
      id: 'off-7891000100103',
      name: 'Arroz Branco',
      brand: 'Marca X',
      per100g: { calories: 358, protein: 7.2, carbs: 78.8, fat: 0.3 },
      servingSize: 25,
      servingUnit: '25g',
      source: 'openfoodfacts',
      barcode: '7891000100103',
    });
  });

  it('generates a stable id from the name when there is no barcode', () => {
    const a = parseOFFProduct({ product_name: 'Feijão Preto', nutriments: { 'energy-kcal_100g': 100 } });
    const b = parseOFFProduct({ product_name: 'Feijão Preto', nutriments: { 'energy-kcal_100g': 100 } });
    expect(a?.id).toBe(b?.id);
    expect(a?.id).toMatch(/^off-[a-f0-9]{12}$/);
  });
});
