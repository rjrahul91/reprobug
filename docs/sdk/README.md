# SDK Reference

## Initialization

```ts
import { ReproBug } from "@reprobug/sdk";

ReproBug.init({
  projectId: "PROJECT_ID",
  publicKey: "PUBLIC_INGESTION_KEY",
  endpoint: "https://your-reprobug-instance.com",
  captureConsole: true,
  captureNetwork: true,
  captureActions: true,
  sessionReplay: false,
  maskSensitiveData: true,
  showWidget: true,
  widgetTheme: "dark",
  widgetPosition: "bottom-right",
  widgetAccentColor: "#8B5CF6",
  widgetButtonLabel: "Report Bug"
});
```

## Outputs

- ESM: `packages/sdk/dist/index.js`
- CommonJS: `packages/sdk/dist/index.cjs`
- Browser global IIFE: `packages/sdk/dist/reprobug.global.js`
- TypeScript declarations: `packages/sdk/dist/index.d.ts`

## Methods

- `ReproBug.openWidget()` / `ReproBug.closeWidget()`
- `ReproBug.captureError(error)`
- `ReproBug.submitReport(input)`
- `ReproBug.setConsent(partialConsent)`
- `ReproBug.revokeConsent()`
- `ReproBug.destroy()`

The SDK is SSR-safe, ignores duplicate `init()` calls, and never throws errors into your host application.
