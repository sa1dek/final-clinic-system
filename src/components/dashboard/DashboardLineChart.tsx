import React from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

interface DashboardLineChartProps {
  isArabic: boolean;
  data: { labels: string[]; revenue: number[]; expenses: number[] };
}

const DashboardLineChart: React.FC<DashboardLineChartProps> = ({ isArabic, data }) => {
  const textColor = getComputedStyle(document.documentElement).getPropertyValue("--color-text-secondary").trim() || "#496064";
  const gridColor = textColor === "#b1c3c5" ? "rgba(177, 195, 197, 0.16)" : "rgba(73, 96, 100, 0.16)";
  const chartData = {
    labels: data.labels,
    datasets: [
      {
        label: isArabic ? "الإيرادات" : "Revenue",
        data: data.revenue,
        borderColor: "#38A169",
        backgroundColor: "rgba(56, 161, 105, 0.05)",
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: "#38A169",
      },
      {
        label: isArabic ? "المصروفات" : "Expenses",
        data: data.expenses,
        borderColor: "#E53E3E",
        backgroundColor: "rgba(229, 62, 62, 0.05)",
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: "#E53E3E",
      },
    ],
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { mode: "index" as const, intersect: false },
    },
    scales: {
      x: { grid: { color: gridColor }, ticks: { color: textColor } },
      y: {
        beginAtZero: true,
        min: 0,
        grid: { color: gridColor },
        ticks: {
          color: textColor,
          precision: 0,
          callback: (value: string | number) => new Intl.NumberFormat("en-EG", { maximumFractionDigits: 0 }).format(Number(value)),
        },
      },
    },
  };

  return <Line options={options} data={chartData} />;
};

export default DashboardLineChart;
