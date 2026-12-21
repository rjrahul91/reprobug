import { ReproBug } from "@reprobug/sdk";

ReproBug.init({
  projectId: "YOUR_PROJECT_ID",
  publicKey: "YOUR_PUBLIC_INGESTION_KEY",
  endpoint: "https://reprobug.yourdomain.com",
  captureConsole: true,
  captureNetwork: true,
  captureActions: true,
  sessionReplay: false,
  maskSensitiveData: true,
});
