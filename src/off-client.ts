import { CONFIG } from './config.js';
import { Food, OFFProduct } from './types.js';
import { parseOFFProduct } from './off-parser.js';

const USER_AGENT = 'MacroTrackerProxy/1.0 (backend)';

// OFF rate-limits bursts of concurrent requests (returns HTTP 503). Serialize
// all upstream requests with a small gap between them instead of firing them
// all at once — this protects OFF from every proxy client combined, not just
// one client at a time.
let requestQueue: Promise<void> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = requestQueue.then(task, task);
  requestQueue = result.then(
    () => new Promise<void>((resolve) => setTimeout(resolve, CONFIG.upstream.minGapMs)),
    () => new Promise<void>((resolve) => setTimeout(resolve, CONFIG.upstream.minGapMs))
  );
  return result;
}

async function fetchWithRetry(url: string): Promise<Response> {
  let response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });

  if (response.status === 503 || response.status === 429) {
    await new Promise((resolve) => setTimeout(resolve, CONFIG.upstream.retryBackoffMs));
    response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  }

  return response;
}

export async function fetchSearchResults(query: string, page: number): Promise<Food[]> {
  return enqueue(async () => {
    const url =
      `${CONFIG.openFoodFacts.base}/cgi/search.pl` +
      `?search_terms=${encodeURIComponent(query)}` +
      `&search_simple=1&action=process&json=1` +
      `&page=${page}&page_size=15` +
      `&fields=code,product_name,brands,nutriments,serving_size,serving_quantity,countries_tags` +
      `&lc=pt`;

    const response = await fetchWithRetry(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = (await response.json()) as { products?: OFFProduct[] };
    const products = data.products ?? [];

    // Prioritize Brazilian products; fall back to full set if none match
    const brazilianProducts = products.filter((p) =>
      p.countries_tags?.some((c) => c.includes('brazil') || c.includes(':br'))
    );
    const filtered = brazilianProducts.length > 0 ? brazilianProducts : products;

    return filtered
      .map(parseOFFProduct)
      .filter((f): f is Food => f !== null)
      .slice(0, 12);
  });
}

export async function fetchByBarcode(barcode: string): Promise<Food | null> {
  return enqueue(async () => {
    let response = await fetchWithRetry(`${CONFIG.openFoodFacts.base}/api/v0/product/${barcode}.json`);

    if (!response.ok) {
      response = await fetchWithRetry(`${CONFIG.openFoodFacts.world}/api/v0/product/${barcode}.json`);
    }
    if (!response.ok) return null;

    const data = (await response.json()) as { status: number; product: OFFProduct };
    if (data.status !== 1) return null;

    return parseOFFProduct(data.product);
  });
}
