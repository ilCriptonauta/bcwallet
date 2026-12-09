'use client';
import { config } from '@/initConfig';
import { initAppSingleton } from './helpers';
import { PropsWithChildren, useEffect, useState } from 'react';

let isInitializing = false;

type BcwWindow = Window & {
  __bcwOriginalConsoleError?: typeof console.error;
};

if (typeof window !== 'undefined') {
  const win = window as BcwWindow;
  if (!win.__bcwOriginalConsoleError) {
    win.__bcwOriginalConsoleError = console.error.bind(console);
  }
  const originalConsoleError = win.__bcwOriginalConsoleError;

  // Suppress empty object {} and raw Event console errors thrown by WalletConnect/xPortal/sdk-dapp
  console.error = (...args: unknown[]) => {
    const isFormatToken = (val: unknown): boolean =>
      typeof val === 'string' && /^%[sdifocO]$/.test(val.trim());

    const isEmptyErrorArg = (val: unknown): boolean => {
      if (val === undefined || val === null) return true;
      if (typeof val === 'string') {
        const trimmed = val.trim();
        return trimmed === '' || trimmed === '{}' || isFormatToken(trimmed);
      }
      if (typeof val !== 'object') return false;
      if (typeof Event !== 'undefined' && val instanceof Event) return true;
      if (val instanceof Error) {
        return !val.message || val.message.trim() === '' || val.message.trim() === '{}';
      }
      if (Object.keys(val).length === 0) return true;
      try {
        const serialized = JSON.stringify(val);
        if (
          serialized === '{}' ||
          serialized === '[]' ||
          serialized === 'null' ||
          serialized === '{"isTrusted":true}' ||
          serialized === '{"isTrusted":false}'
        ) {
          return true;
        }
      } catch {
        const maybeMsg = (val as { message?: unknown }).message;
        if (typeof maybeMsg !== 'string' || maybeMsg.trim() === '' || maybeMsg.trim() === '{}') {
          return true;
        }
      }
      return false;
    };

    if (args.length === 0 || args.every(isEmptyErrorArg)) {
      return; // Suppress empty object / raw Event logging
    }

    // Next.js 16.1.6's formatObject has a bug (`Object.getOwnPropertyDescriptor(arg, 'key')`)
    // that renders ANY non-Error plain object (e.g. WalletConnect / xPortal structured logs)
    // as `{}` in the error overlay. Route single non-Error object logs to console.warn instead.
    if (
      args.length === 1 &&
      typeof args[0] === 'object' &&
      args[0] !== null &&
      !(args[0] instanceof Error) &&
      !Array.isArray(args[0])
    ) {
      console.warn(...args);
      return;
    }

    originalConsoleError(...args);
  };
}

export const InitAppWrapper = ({ children }: PropsWithChildren) => {
  const [isInitialized, setIsInitialized] = useState(false);

  const initializeApp = async () => {
    if (isInitializing) {
      return;
    }
    isInitializing = true;
    try {
      await initAppSingleton(config);
      setIsInitialized(true);
    } catch (err: unknown) {
      console.error('Bacon Wallet: App Initialization Failed', err instanceof Error ? err.message : err);
    } finally {
      isInitializing = false;
    }
  };

  useEffect(() => {
    initializeApp();

    // Suppress unhandled rejections with empty objects or WalletConnect internal errors
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (
        event.reason &&
        typeof event.reason === 'object' &&
        Object.keys(event.reason).length === 0
      ) {
        event.preventDefault(); // prevents the Next.js overlay
      }
    };

    // Disable pinch-to-zoom on iOS Safari (which ignores user-scalable=no since iOS 10)
    const preventGestureZoom = (event: Event) => {
      event.preventDefault();
    };
    const preventPinchTouchMove = (event: TouchEvent) => {
      if (event.touches.length > 1) {
        event.preventDefault();
      }
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    document.addEventListener('gesturestart', preventGestureZoom, { passive: false });
    document.addEventListener('gesturechange', preventGestureZoom, { passive: false });
    document.addEventListener('gestureend', preventGestureZoom, { passive: false });
    document.addEventListener('touchmove', preventPinchTouchMove, { passive: false });

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      document.removeEventListener('gesturestart', preventGestureZoom);
      document.removeEventListener('gesturechange', preventGestureZoom);
      document.removeEventListener('gestureend', preventGestureZoom);
      document.removeEventListener('touchmove', preventPinchTouchMove);
    };
  }, []);

  if (!isInitialized) {
    return null;
  }

  return <>{children}</>;
};
