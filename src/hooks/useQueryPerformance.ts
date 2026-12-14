import { useEffect, useRef } from 'react';
import type { QueryCache } from '@tanstack/react-query';
import { toast } from 'sonner';
import { logger } from '@/lib/log/logger';

const log = logger.for('useQueryPerformance');

interface QueryMetrics {
  queryKey: string;
  duration: number;
  timestamp: number;
  status: 'success' | 'error';
  dataSize?: number;
}

interface AlertConfig {
  enabled: boolean;
  threshold: number; // ms
  showToast: boolean;
  logToConsole: boolean;
  onSlowQuery?: (metric: QueryMetrics) => void;
}

// Default alert configuration
let alertConfig: AlertConfig = {
  enabled: true,
  threshold: 2000, // 2 seconds
  showToast: import.meta.env.DEV, // Only show toasts in dev by default
  logToConsole: import.meta.env.DEV, // Only log to console in dev
  onSlowQuery: undefined,
};

// Store for query metrics
const queryMetricsStore: QueryMetrics[] = [];
const MAX_STORED_METRICS = 100;
const SLOW_QUERY_THRESHOLD_MS = 1000; // 1 second for stats

// Track alerted queries to avoid spam
const alertedQueries = new Map<string, number>();
const ALERT_COOLDOWN_MS = 30000; // 30 seconds cooldown per query

// Configure alerts
function configureQueryAlerts(config: Partial<AlertConfig>) {
  alertConfig = { ...alertConfig, ...config };
}

// Check if should alert for this query
function shouldAlert(queryKey: string): boolean {
  if (!alertConfig.enabled) return false;

  const lastAlerted = alertedQueries.get(queryKey);
  if (lastAlerted && Date.now() - lastAlerted < ALERT_COOLDOWN_MS) {
    return false;
  }
  return true;
}

// Add metric to store with alerting
function addMetric(metric: QueryMetrics) {
  queryMetricsStore.unshift(metric);
  if (queryMetricsStore.length > MAX_STORED_METRICS) {
    queryMetricsStore.pop();
  }

  // Check for slow query alert
  if (metric.duration > alertConfig.threshold && shouldAlert(metric.queryKey)) {
    alertedQueries.set(metric.queryKey, Date.now());

    // Silently capture slow queries for backend monitoring without console warnings in production
    if (alertConfig.logToConsole) {
      // logger.info é dev-gated — preserva o comportamento dev-only anterior.
      log.info('slow_query_alert', {
        queryKey: metric.queryKey,
        duration: metric.duration,
        threshold: alertConfig.threshold,
        timestamp: new Date(metric.timestamp).toISOString(),
      });
    }

    // Show toast notification
    if (alertConfig.showToast) {
      toast.warning(`Query lenta detectada`, {
        description: `${metric.queryKey.substring(0, 30)}... levou ${metric.duration}ms`,
        duration: 5000,
      });
    }

    // Custom callback
    if (alertConfig.onSlowQuery) {
      alertConfig.onSlowQuery(metric);
    }
  }

  // Standard dev logging for moderately slow queries
  if (
    metric.duration > SLOW_QUERY_THRESHOLD_MS &&
    metric.duration <= alertConfig.threshold
  ) {
    log.debug('slow_query', {
      queryKey: metric.queryKey,
      duration: metric.duration,
      metric,
    });
  }
}

// Get metrics summary
export function getQueryMetrics() {
  const metrics = [...queryMetricsStore];

  if (metrics.length === 0) {
    return {
      totalQueries: 0,
      avgDuration: 0,
      slowQueries: 0,
      errorRate: 0,
      byQueryKey: {} as Record<
        string,
        { count: number; avgDuration: number; errors: number }
      >,
      recentMetrics: [] as QueryMetrics[],
    };
  }

  const totalDuration = metrics.reduce((sum, m) => sum + m.duration, 0);
  const slowQueries = metrics.filter(m => m.duration > SLOW_QUERY_THRESHOLD_MS);
  const errorQueries = metrics.filter(m => m.status === 'error');

  // Group by query key
  const byQueryKey: Record<
    string,
    { count: number; avgDuration: number; errors: number }
  > = {};
  metrics.forEach(m => {
    if (!byQueryKey[m.queryKey]) {
      byQueryKey[m.queryKey] = { count: 0, avgDuration: 0, errors: 0 };
    }
    byQueryKey[m.queryKey].count++;
    byQueryKey[m.queryKey].avgDuration += m.duration;
    if (m.status === 'error') byQueryKey[m.queryKey].errors++;
  });

  // Calculate averages
  Object.keys(byQueryKey).forEach(key => {
    byQueryKey[key].avgDuration = Math.round(
      byQueryKey[key].avgDuration / byQueryKey[key].count
    );
  });

  return {
    totalQueries: metrics.length,
    avgDuration: Math.round(totalDuration / metrics.length),
    slowQueries: slowQueries.length,
    errorRate: Math.round((errorQueries.length / metrics.length) * 100),
    byQueryKey,
    recentMetrics: metrics.slice(0, 10),
  };
}

// Clear metrics
function clearQueryMetrics() {
  queryMetricsStore.length = 0;
}

// Hook to monitor a specific query
export function useQueryPerformance<T>(
  queryKey: string,
  data: T | undefined,
  isLoading: boolean,
  isError: boolean
) {
  const startTime = useRef<number | null>(null);
  const hasRecorded = useRef(false);

  useEffect(() => {
    if (isLoading && startTime.current === null) {
      startTime.current = performance.now();
      hasRecorded.current = false;
    }

    if (!isLoading && startTime.current !== null && !hasRecorded.current) {
      const duration = Math.round(performance.now() - startTime.current);

      addMetric({
        queryKey,
        duration,
        timestamp: Date.now(),
        status: isError ? 'error' : 'success',
        dataSize: data ? JSON.stringify(data).length : undefined,
      });

      hasRecorded.current = true;
      startTime.current = null;
    }
  }, [isLoading, isError, queryKey, data]);
}

/**
 * Mede toda consulta do app a partir do QueryCache global: marca o início no
 * `fetch` e registra a duração no `success`/`error` final. É o que alimenta o
 * card "Performance Queries" do /admin, que lia um store sempre vazio.
 * `setQueryData` manual não conta: só fecha medição que teve `fetch`.
 */
export function monitorQueryCache(cache: QueryCache): () => void {
  const inicio = new Map<string, number>();
  return cache.subscribe(event => {
    if (event.type === 'removed') {
      inicio.delete(event.query.queryHash);
      return;
    }
    if (event.type !== 'updated') return;
    const hash = event.query.queryHash;
    const tipo = event.action.type;
    if (tipo === 'fetch') {
      inicio.set(hash, performance.now());
      return;
    }
    if (tipo !== 'success' && tipo !== 'error') return;
    const t0 = inicio.get(hash);
    if (t0 === undefined) return;
    inicio.delete(hash);
    addMetric({
      queryKey: JSON.stringify(event.query.queryKey).slice(0, 200),
      duration: Math.round(performance.now() - t0),
      timestamp: Date.now(),
      status: tipo,
    });
  });
}

// Console logger for metrics (call manually or on interval)
function logQueryMetrics() {
  const metrics = getQueryMetrics();

  log.info('query_metrics', {
    totalQueries: metrics.totalQueries,
    avgDurationMs: metrics.avgDuration,
    slowQueries: metrics.slowQueries,
    slowThresholdMs: SLOW_QUERY_THRESHOLD_MS,
    errorRatePct: metrics.errorRate,
    byQueryKey: Object.fromEntries(
      Object.entries(metrics.byQueryKey)
        .sort((a, b) => b[1].avgDuration - a[1].avgDuration)
        .map(([key, data]) => [
          key,
          { count: data.count, avgDuration: data.avgDuration, errors: data.errors },
        ])
    ),
  });
}

// Get current alert config
function getAlertConfig() {
  return { ...alertConfig };
}

// Expose metrics helpers only in development
if (typeof window !== 'undefined' && import.meta.env.DEV) {
  const w = window as Window & { __queryMetrics?: Record<string, unknown> };
  w.__queryMetrics = {
    get: getQueryMetrics,
    clear: clearQueryMetrics,
    log: logQueryMetrics,
    configureAlerts: configureQueryAlerts,
    getAlertConfig: getAlertConfig,
  };
}
