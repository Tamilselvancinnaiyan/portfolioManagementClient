'use client';

import { useEffect, useState } from 'react';
import { fetchPortfolio } from '../services/portfolioApi';
import PortfolioTable from '../components/PortfolioTable';
import SectorChart from '../components/SectorChart';

export default function Home() {
  const [portfolio, setPortfolio] = useState([]);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    try {
      const data = await fetchPortfolio();
      setPortfolio(data);
      setError(null);
    } catch (err) {
      setError('Failed to load portfolio');
    }
  }

  useEffect(() => {
    loadData();

    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold mb-4">
        📊 Portfolio Dashboard
      </h1>

      {error && (
        <p className="text-red-400 mb-4">{error}</p>
      )}

      <PortfolioTable data={portfolio} />

      {portfolio.length > 0 && (
        <SectorChart data={portfolio} />
      )}
    </main>
  );
}
