import React, { useState, useEffect, useCallback, useRef } from "react";
import { useComponentMemoryOptimization } from "../hooks/use-memory-optimization";

interface OptimizedImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
  onLoad?: () => void;
  onError?: (error: Error) => void;
  placeholder?: React.ReactNode;
  lazy?: boolean;
}

export const OptimizedImage = React.memo(function OptimizedImage({
  src,
  alt,
  width,
  height,
  className,
  style,
  onClick,
  onLoad,
  onError,
  placeholder,
  lazy = true,
}: OptimizedImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isError, setIsError] = useState(false);
  const [isIntersecting, setIsIntersecting] = useState(!lazy);
  const imgRef = useRef<HTMLImageElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const { preloadImage } = useComponentMemoryOptimization();

  // Intersection Observer for lazy loading
  useEffect(() => {
    if (!lazy || isIntersecting) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsIntersecting(true);
          observer.disconnect();
        }
      },
      {
        threshold: 0.1,
        rootMargin: "50px",
      },
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    observerRef.current = observer;

    return () => {
      observer.disconnect();
    };
  }, [lazy, isIntersecting]);

  // Load image when intersecting
  useEffect(() => {
    if (!isIntersecting || !src) return;

    let isMounted = true;

    const loadImage = async () => {
      try {
        await preloadImage(src);
        if (isMounted) {
          setIsLoaded(true);
          onLoad?.();
        }
      } catch (error) {
        if (isMounted) {
          setIsError(true);
          onError?.(error as Error);
        }
      }
    };

    loadImage();

    return () => {
      isMounted = false;
    };
  }, [isIntersecting, src, preloadImage, onLoad, onError]);

  const handleImageLoad = useCallback(() => {
    setIsLoaded(true);
    onLoad?.();
  }, [onLoad]);

  const handleImageError = useCallback(
    (_event: React.SyntheticEvent<HTMLImageElement>) => {
      setIsError(true);
      onError?.(new Error("Failed to load image"));
    },
    [onError],
  );

  const imgStyle: React.CSSProperties = {
    ...style,
    opacity: isLoaded ? 1 : 0,
    transition: "opacity 0.3s ease-in-out",
    width,
    height,
  };

  if (isError) {
    return (
      <div
        className={className}
        style={{
          ...imgStyle,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f0f0f0",
          color: "#666",
          fontSize: "14px",
        }}
      >
        Failed to load image
      </div>
    );
  }

  return (
    <div className={className} style={{ position: "relative", width, height }}>
      {!isLoaded && placeholder && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {placeholder}
        </div>
      )}

      {isIntersecting && (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          style={imgStyle}
          onClick={onClick}
          onLoad={handleImageLoad}
          onError={handleImageError}
          loading={lazy ? "lazy" : "eager"}
          decoding="async"
        />
      )}
    </div>
  );
});

// Hook for managing multiple images with memory optimization
export function useOptimizedImageBatch(urls: string[]) {
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const [errorImages, setErrorImages] = useState<Set<string>>(new Set());
  const { preloadImage } = useComponentMemoryOptimization();

  const preloadBatch = useCallback(
    async (imagesToLoad: string[]) => {
      const loadPromises = imagesToLoad.map(async (url) => {
        try {
          await preloadImage(url);
          setLoadedImages((prev) => new Set([...prev, url]));
        } catch (error) {
          setErrorImages((prev) => new Set([...prev, url]));
        }
      });

      await Promise.allSettled(loadPromises);
    },
    [preloadImage],
  );

  useEffect(() => {
    if (urls.length > 0) {
      preloadBatch(urls);
    }
  }, [urls, preloadBatch]);

  return {
    loadedImages,
    errorImages,
    preloadBatch,
  };
}
