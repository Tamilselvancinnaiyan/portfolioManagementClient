export async function fetchPortfolio() {
  console.log('Fetching portfolio from:', process.env.NEXT_PUBLIC_SERVER_URL);
  const res = await fetch(process.env.NEXT_PUBLIC_SERVER_URL, {
    cache: 'no-store'
  });

  if (!res.ok) {
    throw new Error('Failed to fetch portfolio');
  }

  const data = await res.json();
  return data.data;
}
