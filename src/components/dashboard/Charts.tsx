'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

interface ChartsProps {
  revenueData: {
    date: string;
    revenue: number;
    expenses: number;
    profit: number;
  }[];
  truckUtilization: {
    truckId: string;
    plateNumber: string;
    trips: number;
    revenue: number;
    utilization: number;
  }[];
  tripStats?: {
    completed: number;
    delayed: number;
    pending: number;
    inTransit: number;
  };
}

const COLORS = ['#22c55e', '#ef4444', '#f59e0b', '#3b82f6'];

export function Charts({ revenueData, truckUtilization, tripStats }: ChartsProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-PK', {
      notation: 'compact',
      compactDisplay: 'short',
    }).format(value);
  };

  const pieData = tripStats ? [
    { name: 'Completed', value: tripStats.completed, color: '#22c55e' },
    { name: 'In Transit', value: tripStats.inTransit, color: '#3b82f6' },
    { name: 'Pending', value: tripStats.pending, color: '#f59e0b' },
    { name: 'Delayed', value: tripStats.delayed, color: '#ef4444' },
  ] : [];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
      {/* Revenue Chart */}
      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle>Revenue Overview (Last 30 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}
                  className="text-xs"
                />
                <YAxis tickFormatter={formatCurrency} className="text-xs" />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-background border rounded-lg p-3 shadow-lg">
                          <p className="text-sm font-medium">{new Date(label).toLocaleDateString()}</p>
                          {payload.map((entry, index) => (
                            <p key={index} className="text-sm" style={{ color: entry.color }}>
                              {entry.name}: PKR {formatCurrency(entry.value as number)}
                            </p>
                          ))}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={false}
                  name="Revenue"
                />
                <Line
                  type="monotone"
                  dataKey="profit"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                  name="Profit"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Trip Status Pie Chart */}
      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle>Trip Status Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Truck Utilization */}
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle>Truck Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={truckUtilization.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="plateNumber" className="text-xs" />
                <YAxis yAxisId="left" orientation="left" stroke="#3b82f6" className="text-xs" />
                <YAxis yAxisId="right" orientation="right" stroke="#22c55e" className="text-xs" tickFormatter={formatCurrency} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-background border rounded-lg p-3 shadow-lg">
                          <p className="text-sm font-medium">{label}</p>
                          <p className="text-sm text-blue-500">Trips: {payload[0]?.value}</p>
                          <p className="text-sm text-green-500">Revenue: PKR {formatCurrency(payload[1]?.value as number)}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar yAxisId="left" dataKey="trips" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Trips" />
                <Bar yAxisId="right" dataKey="revenue" fill="#22c55e" radius={[4, 4, 0, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
