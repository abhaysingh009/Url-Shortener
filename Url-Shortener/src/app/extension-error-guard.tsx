"use client";

import { useEffect } from "react";

function isExtensionError(input: unknown) {
  if (!input) {
    return false;
  }

  const text = String(input);
  return text.includes("chrome-extension://") || text.toLowerCase().includes("metamask");
}

export default function ExtensionErrorGuard() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      if (isExtensionError(event.filename) || isExtensionError(event.message) || isExtensionError(event.error)) {
        event.preventDefault();
      }
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (isExtensionError(event.reason)) {
        event.preventDefault();
      }
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);

    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, []);

  return null;
}

