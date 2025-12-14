'use client';

import { useMemo } from 'react';
import { useTable, Column } from 'react-table';

type PortfolioRow = {
  name: string;
  purchasePrice: number;
  quantity: number;
  investment: number;
  portfolioPercent: number;
  exchange: string;
  cmp: number;
  presentValue: number;
  gainLoss: number;
  peRatio: number;
  latestEarnings: number;
};

type Props = {
  data: PortfolioRow[];
};

const format = (v: number) =>
  v.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function PortfolioTable({ data }: Props) {
  const columns = useMemo<Column<PortfolioRow>[]>(
    () => [
      {
        Header: 'Particulars',
        accessor: 'name',
      },
      {
        Header: 'Purchase Price',
        accessor: 'purchasePrice',
        Cell: ({ value }) => format(value ?? 0),
      },
      {
        Header: 'Qty',
        accessor: 'quantity',
      },
      {
        Header: 'Investment',
        accessor: 'investment',
        Cell: ({ value }) => format(value ?? 0),
      },
      {
        Header: 'Portfolio (%)',
        accessor: 'portfolioPercent',
        Cell: ({ value }) => `${format(value ?? 0)} %`,
      },
      {
        Header: 'NSE / BSE',
        accessor: 'exchange',
      },
      {
        Header: 'CMP',
        accessor: 'cmp',
        Cell: ({ value }) => format(value ?? 0),
      },
      {
        Header: 'Present Value',
        accessor: 'presentValue',
        Cell: ({ value }) => format(value ?? 0),
      },
      {
        Header: 'Gain / Loss',
        accessor: 'gainLoss',
        Cell: ({ value }) => {
          const v = value ?? 0;
          return (
            <span
              className={`font-semibold ${
                v >= 0 ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {format(v)}
            </span>
          );
        },
      },
      {
        Header: 'P/E Ratio',
        accessor: 'peRatio',
      },
      {
        Header: 'Latest Earnings',
        accessor: 'latestEarnings',
      },
    ],
    []
  );

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    rows,
    prepareRow,
  } = useTable<PortfolioRow>({ columns, data });

  return (
    <div className="overflow-x-auto mt-4">
      <table
        {...getTableProps()}
        className="min-w-full border border-gray-300 text-sm"
      >
        <thead className="bg-gray-100">
          {headerGroups.map((hg) => {
            const { key, ...hgProps } = hg.getHeaderGroupProps();
            return (
              <tr key={key} {...hgProps}>
                {hg.headers.map((col) => {
                  const { key, ...colProps } = col.getHeaderProps();
                  return (
                    <th
                      key={key}
                      {...colProps}
                      className="px-4 py-2 border text-left font-semibold"
                    >
                      {col.render('Header')}
                    </th>
                  );
                })}
              </tr>
            );
          })}
        </thead>

        <tbody {...getTableBodyProps()}>
          {rows.map((row) => {
            prepareRow(row);
            const { key, ...rowProps } = row.getRowProps();
            return (
              <tr key={key} {...rowProps}>
                {row.cells.map((cell) => {
                  const { key, ...cellProps } = cell.getCellProps();
                  const isNumber = typeof cell.value === 'number';
                  return (
                    <td
                      key={key}
                      {...cellProps}
                      className={`px-4 py-2 border ${
                        isNumber ? 'text-right' : 'text-left'
                      }`}
                    >
                      {cell.render('Cell')}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
