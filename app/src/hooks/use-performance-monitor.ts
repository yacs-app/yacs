import React, { useEffect, useRef, useCallback, memo } from "react";

// Performance metrics interface
interface PerformanceMetrics {
  renderTime: number;
  componentName: string;
  timestamp: number;
  memoryUsage?: number;
}

// Performance monitor for tracking component render times and memory usage
export function usePerformanceMonitor(componentName: string, enabled = false) {
  const startTime = useRef<number>(0);
  const metrics = useRef<PerformanceMetrics[]>([]);

  // Start performance measurement
  const startMeasurement = useCallback(() => {
    if (!enabled) return;
    startTime.current = performance.now();
  }, [enabled]);

  // End performance measurement
  const endMeasurement = useCallback(() => {
    if (!enabled || !startTime.current) return;

    const endTime = performance.now();
    const renderTime = endTime - startTime.current;

    const metric: PerformanceMetrics = {
      renderTime,
      componentName,
      timestamp: Date.now(),
    };

    // Add memory usage if available
    if ("memory" in performance && (performance as any).memory) {
      metric.memoryUsage = (performance as any).memory.usedJSHeapSize;
    }

    metrics.current.push(metric);

    // Keep only last 100 measurements to prevent memory bloat
    if (metrics.current.length > 100) {
      metrics.current = metrics.current.slice(-50);
    }

    // Log slow renders (> 16ms for 60fps)
    if (renderTime > 16) {
      console.warn(`Slow render detected in ${componentName}: ${renderTime.toFixed(2)}ms`);
    }

    startTime.current = 0;
  }, [enabled, componentName]);

  // Get performance metrics
  const getMetrics = useCallback(() => {
    return metrics.current.slice();
  }, []);

  // Clear metrics
  const clearMetrics = useCallback(() => {
    metrics.current = [];
  }, []);

  // Measure render performance automatically
  useEffect(() => {
    if (!enabled) return;

    startMeasurement();

    // End measurement on next tick
    const timeoutId = setTimeout(endMeasurement, 0);

    return () => {
      clearTimeout(timeoutId);
    };
  });

  return {
    startMeasurement,
    endMeasurement,
    getMetrics,
    clearMetrics,
  };
}

// Hook for monitoring app-wide performance
export function useAppPerformanceMonitor() {
  const vitalsRef = useRef<{
    fcp?: number; // First Contentful Paint
    lcp?: number; // Largest Contentful Paint
    fid?: number; // First Input Delay
    cls?: number; // Cumulative Layout Shift
    ttfb?: number; // Time to First Byte
  }>({});

  useEffect(() => {
    // Monitor Core Web Vitals
    const observer = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        switch (entry.entryType) {
          case "paint":
            if (entry.name === "first-contentful-paint") {
              vitalsRef.current.fcp = entry.startTime;
            }
            break;
          case "largest-contentful-paint":
            vitalsRef.current.lcp = entry.startTime;
            break;
          case "first-input":
            vitalsRef.current.fid = (entry as any).processingStart - entry.startTime;
            break;
          case "layout-shift":
            if (!(entry as any).hadRecentInput) {
              vitalsRef.current.cls = (vitalsRef.current.cls || 0) + (entry as any).value;
            }
            break;
          case "navigation":
            vitalsRef.current.ttfb = (entry as PerformanceNavigationTiming).responseStart;
            break;
        }
      });
    });

    // Observe different entry types
    try {
      observer.observe({ entryTypes: ["paint", "largest-contentful-paint", "first-input", "layout-shift", "navigation"] });
    } catch (e) {
      // Fallback for browsers that don't support all entry types
      observer.observe({ entryTypes: ["paint"] });
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  // Get current vitals
  const getVitals = useCallback(() => {
    return { ...vitalsRef.current };
  }, []);

  // Log performance summary
  const logPerformanceSummary = useCallback(() => {
    const vitals = getVitals();
    console.group("🚀 Performance Summary");
    console.log("First Contentful Paint (FCP):", vitals.fcp ? `${vitals.fcp.toFixed(2)}ms` : "Not available");
    console.log("Largest Contentful Paint (LCP):", vitals.lcp ? `${vitals.lcp.toFixed(2)}ms` : "Not available");
    console.log("First Input Delay (FID):", vitals.fid ? `${vitals.fid.toFixed(2)}ms` : "Not available");
    console.log("Cumulative Layout Shift (CLS):", vitals.cls ? vitals.cls.toFixed(4) : "Not available");
    console.log("Time to First Byte (TTFB):", vitals.ttfb ? `${vitals.ttfb.toFixed(2)}ms` : "Not available");

    // Memory information if available
    if ("memory" in performance && (performance as any).memory) {
      const memory = (performance as any).memory;
      console.log("Memory Usage:", {
        used: `${(memory.usedJSHeapSize / 1024 / 1024).toFixed(2)} MB`,
        total: `${(memory.totalJSHeapSize / 1024 / 1024).toFixed(2)} MB`,
        limit: `${(memory.jsHeapSizeLimit / 1024 / 1024).toFixed(2)} MB`,
      });
    }
    console.groupEnd();
  }, [getVitals]);

  return {
    getVitals,
    logPerformanceSummary,
  };
}

// Performance-aware component wrapper
export function withPerformanceMonitoring<P extends object = object>(
  Component: React.ComponentType<P>,
  componentName?: string,
): React.ComponentType<P> {
  const WrappedComponent = memo((props: P) => {
    const name = componentName || Component.displayName || Component.name || "Unknown";
    const { startMeasurement, endMeasurement } = usePerformanceMonitor(name, process.env.NODE_ENV === "development");

    useEffect(() => {
      startMeasurement();
      const timeoutId = setTimeout(endMeasurement, 0);
      return () => clearTimeout(timeoutId);
    });

    return React.createElement(Component, props);
  });

  WrappedComponent.displayName = `withPerformanceMonitoring(${componentName || Component.displayName || Component.name || "Component"})`;

  return WrappedComponent;
}
