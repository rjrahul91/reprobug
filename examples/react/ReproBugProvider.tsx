import { useEffect } from "react";
import { ReproBug } from "@reprobug/sdk";

export function ReproBugProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    ReproBug.init({
      projectId: process.env.VITE_REPROBUG_PROJECT_ID ?? "",
      publicKey: process.env.VITE_REPROBUG_PUBLIC_KEY ?? "",
      endpoint: process.env.VITE_REPROBUG_ENDPOINT ?? "http://localhost:4000",
      sessionReplay: false,
      maskSensitiveData: true,
    });
    return () => ReproBug.destroy();
  }, []);

  return <>{children}</>;
}
