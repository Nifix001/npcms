
"use client";

import { useState, useId } from "react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type {
  RegistrationTrend,
} from "../types/dashboard.types";

interface RegistrationChartProps {
  data: RegistrationTrend[];
}

export function RegistrationChart({
  data,
}: RegistrationChartProps) {
  const [period, setPeriod] = useState("6");

  const gradientId = useId().replace(/:/g, "");

  const chartData = data.slice(-Number(period));

  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="text-base">
            Registration Trends
          </CardTitle>

          <CardDescription className="mt-1">
            Monthly registrations and verified participants
          </CardDescription>
        </div>

        <Select
          value={period}
          onValueChange={(value) => {
            if (value !== null) setPeriod(value);
          }}
        >
          <SelectTrigger
            aria-label="Registration chart period"
            className="w-33.75"
          >
            <SelectValue />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="3">
              Last 3 months
            </SelectItem>

            <SelectItem value="6">
              Last 6 months
            </SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>

      <CardContent>
        <div className="h-75 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{
                top: 10,
                right: 10,
                left: -15,
                bottom: 0,
              }}
            >
              <defs>
                <linearGradient
                  id={`${gradientId}-registered`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor="#16A34A"
                    stopOpacity={0.25}
                  />
                  <stop
                    offset="95%"
                    stopColor="#16A34A"
                    stopOpacity={0}
                  />
                </linearGradient>

                <linearGradient
                  id={`${gradientId}-verified`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor="#3B82F6"
                    stopOpacity={0.2}
                  />
                  <stop
                    offset="95%"
                    stopColor="#3B82F6"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
              />

              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{
                  fill: "var(--muted-foreground)",
                  fontSize: 12,
                }}
              />

              <YAxis
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
                tick={{
                  fill: "var(--muted-foreground)",
                  fontSize: 11,
                }}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--card)",
                  borderColor: "var(--border)",
                  borderRadius: "10px",
                  color: "var(--foreground)",
                  fontSize: "12px",
                }}
                labelStyle={{
                  color: "var(--foreground)",
                }}
              />

              <Legend
                iconType="circle"
                wrapperStyle={{
                  fontSize: "12px",
                  paddingTop: "15px",
                }}
              />

              <Area
                type="monotone"
                dataKey="registered"
                name="Registered"
                stroke="#16A34A"
                strokeWidth={2.5}
                fill={`url(#${gradientId}-registered)`}
                animationDuration={600}
              />

              <Area
                type="monotone"
                dataKey="verified"
                name="Verified"
                stroke="#3B82F6"
                strokeWidth={2.5}
                fill={`url(#${gradientId}-verified)`}
                animationDuration={600}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
