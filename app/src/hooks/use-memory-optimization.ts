import { useEffect, useRef, useCallback } from "react";
import { closeSocket } from "../socket";

// Interface for cleanup functions
type CleanupFunction = () => void;

// Memory optimization hook for managing resources and preventing memory leaks
export function useMemoryOptimization() {
  const cleanupFunctions = useRef<CleanupFunction[]>([]);
  const timeouts = useRef<Set<NodeJS.Timeout>>(new Set());
  const intervals = useRef<Set<NodeJS.Timeout>>(new Set());
  const eventListeners = useRef<
    Array<{
      element: EventTarget;
      event: string;
      handler: EventListener;
      options?: AddEventListenerOptions;
    }>
  >([]);

  // Register cleanup function
  const registerCleanup = useCallback((cleanup: CleanupFunction) => {
    cleanupFunctions.current.push(cleanup);
  }, []);

  // Optimized setTimeout that auto-cleans up
  const setManagedTimeout = useCallback((callback: () => void, delay: number) => {
    const timeoutId = setTimeout(() => {
      callback();
      timeouts.current.delete(timeoutId);
    }, delay);

    timeouts.current.add(timeoutId);
    return timeoutId;
  }, []);

  // Optimized setInterval that auto-cleans up
  const setManagedInterval = useCallback((callback: () => void, delay: number) => {
    const intervalId = setInterval(callback, delay);
    intervals.current.add(intervalId);
    return intervalId;
  }, []);

  // Managed event listener that auto-cleans up
  const addManagedEventListener = useCallback(
    (element: EventTarget, event: string, handler: EventListener, options?: AddEventListenerOptions) => {
      element.addEventListener(event, handler, options);
      eventListeners.current.push({ element, event, handler, options });
    },
    [],
  );

  // Clear specific timeout
  const clearManagedTimeout = useCallback((timeoutId: NodeJS.Timeout) => {
    clearTimeout(timeoutId);
    timeouts.current.delete(timeoutId);
  }, []);

  // Clear specific interval
  const clearManagedInterval = useCallback((intervalId: NodeJS.Timeout) => {
    clearInterval(intervalId);
    intervals.current.delete(intervalId);
  }, []);

  // Manual cleanup trigger
  const runCleanup = useCallback(() => {
    // Clear all timeouts
    timeouts.current.forEach((timeoutId) => {
      clearTimeout(timeoutId);
    });
    timeouts.current.clear();

    // Clear all intervals
    intervals.current.forEach((intervalId) => {
      clearInterval(intervalId);
    });
    intervals.current.clear();

    // Remove all event listeners
    eventListeners.current.forEach(({ element, event, handler, options }) => {
      element.removeEventListener(event, handler, options);
    });
    eventListeners.current = [];

    // Run custom cleanup functions
    cleanupFunctions.current.forEach((cleanup) => {
      try {
        cleanup();
      } catch (error) {
        console.warn("Cleanup function failed:", error);
      }
    });
    cleanupFunctions.current = [];
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return runCleanup;
  }, [runCleanup]);

  return {
    registerCleanup,
    setManagedTimeout,
    setManagedInterval,
    addManagedEventListener,
    clearManagedTimeout,
    clearManagedInterval,
    runCleanup,
  };
}

// Hook for managing component-level memory optimization
export function useComponentMemoryOptimization() {
  const imageCache = useRef<Map<string, HTMLImageElement>>(new Map());
  const abortControllers = useRef<Map<string, AbortController>>(new Map());

  // Preload images with memory management
  const preloadImage = useCallback((src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      // Check cache first
      const cached = imageCache.current.get(src);
      if (cached) {
        resolve(cached);
        return;
      }

      const img = new Image();
      img.onload = () => {
        // Cache the image but limit cache size
        if (imageCache.current.size >= 50) {
          // Remove oldest entry (LRU-like behavior)
          const firstKey = imageCache.current.keys().next().value;
          if (firstKey) {
            imageCache.current.delete(firstKey);
          }
        }
        imageCache.current.set(src, img);
        resolve(img);
      };
      img.onerror = reject;
      img.src = src;
    });
  }, []);

  // Managed fetch with abort controller
  const managedFetch = useCallback(async (url: string, options?: RequestInit, key?: string): Promise<Response> => {
    const abortKey = key || url;

    // Cancel previous request with same key
    const existingController = abortControllers.current.get(abortKey);
    if (existingController) {
      existingController.abort();
    }

    // Create new abort controller
    const controller = new AbortController();
    abortControllers.current.set(abortKey, controller);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });

      abortControllers.current.delete(abortKey);
      return response;
    } catch (error) {
      abortControllers.current.delete(abortKey);
      throw error;
    }
  }, []);

  // Cleanup function
  const cleanup = useCallback(() => {
    // Clear image cache
    imageCache.current.clear();

    // Abort all pending requests
    abortControllers.current.forEach((controller) => {
      controller.abort();
    });
    abortControllers.current.clear();
  }, []);

  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  return {
    preloadImage,
    managedFetch,
    cleanup,
  };
}

// Application-level cleanup hook
export function useApplicationCleanup() {
  useEffect(() => {
    const handleBeforeUnload = () => {
      // Close WebSocket connections
      closeSocket();

      // Clear any pending timers
      // Note: This is handled by individual components using useMemoryOptimization

      // Clear local storage of sensitive data if needed
      // localStorage.removeItem('sensitiveData');
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // App is hidden, reduce resource usage
        // This could include pausing non-critical timers, reducing update frequencies, etc.
      } else {
        // App is visible again, restore normal operation
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);
}
