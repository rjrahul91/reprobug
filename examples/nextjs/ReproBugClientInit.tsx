"use client";

import { useEffect } from "react";
import { ReproBug } from "@reprobug/sdk";

export function ReproBugClientInit() {
  useEffect(() => {
    ReproBug.init({
      projectId: process.env.NEXT_PUBLIC_REPROBUG_PROJECT_ID ?? "",
      publicKey: process.env.NEXT_PUBLIC_REPROBUG_PUBLIC_KEY ?? "",
      endpoint: process.env.NEXT_PUBLIC_REPROBUG_ENDPOINT ?? "http://localhost:4000",
      sessionReplay: false,
      maskSensitiveData: true,
    });
    return () => ReproBug.destroy();
  }, []);

  return null;
}
