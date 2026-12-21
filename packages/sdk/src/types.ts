import type {
  ConsentState,
  IssueSeverity,
  WidgetPosition,
  WidgetTheme,
} from "@reprobug/shared";

export interface ReproBugConfig {
  projectId: string;
  publicKey: string;
  endpoint: string;
  release?: string;
  captureConsole?: boolean;
  captureNetwork?: boolean;
  captureActions?: boolean;
  sessionReplay?: boolean;
  maskSensitiveData?: boolean;
  showWidget?: boolean;
  widgetTheme?: WidgetTheme;
  widgetPosition?: WidgetPosition;
  widgetAccentColor?: string;
  widgetButtonLabel?: string;
  slowRequestThresholdMs?: number;
  blockedUrlPatterns?: Array<string | RegExp>;
  maxBufferSize?: number;
  sampleRate?: number;
  initialConsent?: Partial<Omit<ConsentState, "updatedAt">>;
  onReportSubmitted?: (reportId: string) => void;
  onError?: (error: unknown) => void;
}

export interface ManualReportInput {
  title: string;
  description: string;
  expectedBehavior?: string;
  stepsToReproduce?: string;
  contactEmail?: string;
  severity?: IssueSeverity;
  tags?: string[];
  includeDiagnostics?: boolean;
  includeReplay?: boolean;
  screenshotDataUrl?: string;
}

export interface SubmitResult {
  ok: boolean;
  reportId?: string;
  error?: string;
}
