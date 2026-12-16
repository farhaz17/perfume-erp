const STORE = process.env.SHOPIFY_STORE!;
const TOKEN = process.env.SHOPIFY_ADMIN_TOKEN!;
const BASE = `https://${STORE}/admin/api/2024-01`;

const HEADERS = {
  'X-Shopify-Access-Token': TOKEN,
  'Content-Type': 'application/json',
};

export async function shopifyFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { ...options, headers: HEADERS });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Shopify ${res.status} on ${path}: ${body}`);
  }
  return res.json() as Promise<T>;
}

export async function shopifyGraphQL<T>(query: string): Promise<T> {
  const res = await fetch(`https://${STORE}/admin/api/2024-01/graphql.json`, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error(`Shopify GraphQL ${res.status}`);
  return res.json() as Promise<T>;
}
