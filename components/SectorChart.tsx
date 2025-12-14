'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

type PortfolioRow = {
  sector: string;
  presentValue: number;
};

type Props = {
  data: PortfolioRow[];
};

export default function SectorChart({ data }: Props) {
  const sectorMap: Record<string, number> = {};

  data.forEach((stock) => {
  const value = Number(stock.presentValue);

  if (Number.isNaN(value)) return;

  sectorMap[stock.sector] =
    (sectorMap[stock.sector] || 0) + value;
});

  const chartData = Object.entries(sectorMap).map(
    ([sector, value]) => ({
      sector,
      value: value ? Number(value) : 0,
    })
  );

  console.log('Sector Chart Data:', chartData);

  if (chartData.length === 0) {
    return <p>No sector data available</p>;
  }

  return (
    <div className="mt-10">
      <h2 className="text-lg font-semibold mb-4">
        Sector-wise Present Value
      </h2>

      <div style={{ width: '100%', height: 350 }}>
        <ResponsiveContainer>
          <BarChart data={chartData}>
            <XAxis dataKey="sector" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="value" fill="#2563eb" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
