'use client';

import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface TrendPoint {
  week: string;
  vit: number;
  bw: number;
}

export function StatusTrendChart({ data }: { data: TrendPoint[] }) {
  if (data.length === 0) {
    return (
      <p className="py-4 text-center text-xs text-slate-400">
        Chưa có dữ liệu Check-in để dựng biểu đồ VIT &amp; Cân nặng.
      </p>
    );
  }

  return (
    <div className="h-44 w-full" aria-label="Biểu đồ xu hướng VIT và Cân nặng">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
          <XAxis
            dataKey="week"
            tick={{ fill: '#94A3B8', fontSize: 11 }}
            axisLine={{ stroke: '#334155' }}
          />
          <YAxis
            yAxisId="vit"
            domain={[0, 100]}
            tick={{ fill: '#00E5FF', fontSize: 11 }}
            axisLine={false}
          />
          <YAxis
            yAxisId="bw"
            orientation="right"
            domain={['dataMin - 2', 'dataMax + 2']}
            tick={{ fill: '#3B82F6', fontSize: 11 }}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#091122',
              borderColor: 'rgba(0,229,255,0.45)',
              borderRadius: '8px',
              fontSize: '12px',
              color: '#E2E8F0',
            }}
          />
          <Line
            yAxisId="vit"
            type="monotone"
            dataKey="vit"
            name="VIT (Health)"
            stroke="#00E5FF"
            strokeWidth={2}
            dot={{ r: 3, fill: '#00E5FF' }}
          />
          <Line
            yAxisId="bw"
            type="monotone"
            dataKey="bw"
            name="Cân nặng (kg)"
            stroke="#3B82F6"
            strokeWidth={2}
            dot={{ r: 3, fill: '#3B82F6' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
