// src/types.ts

export type AggregationLevel = "state" | "kreis";

export interface CrimeStats {
  id: string;

  // 名称可能在不同表里叫法不一样
  name?: string;       // 通用
  kreis_name?: string; // Kreis 表特有
  state?: string;      // State 表特有

  cases_total: number;

  // 核心字段：每10万人发案数 (Häufigkeitszahl)
  // 注意：州数据如果CSV里没有这个列，这个字段可能是空的
  hz_per_100k?: number;

  clearance_rate?: number;
}

export type CrimeStatsDict = Record<string, CrimeStats>;