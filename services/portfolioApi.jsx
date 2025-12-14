export async function fetchPortfolio() {
  const res = await fetch('http://localhost:3001/api/portfolio', {
    cache: 'no-store'
  });

  if (!res.ok) {
    throw new Error('Failed to fetch portfolio');
  }

  const data = await res.json();
  return data.data;
}
