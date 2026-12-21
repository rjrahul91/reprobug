import type {
  ActionEventInput,
  CapturedError,
  IngestReportInput,
  NetworkEventInput,
} from "@reprobug/shared";
import { sanitizeMetadata, sanitizeText, sanitizeUrl } from "./sanitizer.js";

export function sanitizeError(err: CapturedError): CapturedError {
  return {
    ...err,
    name: sanitizeText(err.name).slice(0, 200),
    message: sanitizeText(err.message).slice(0, 2000),
    stack: err.stack ? sanitizeText(err.stack).slice(0, 16000) : undefined,
    sourceFile: err.sourceFile ? sanitizeUrl(err.sourceFile).slice(0, 1000) : undefined,
    url: err.url ? sanitizeUrl(err.url).slice(0, 2000) : undefined,
  };
}

export function sanitizeNetworkEvent(ev: NetworkEventInput): NetworkEventInput {
  return {
    ...ev,
    method: ev.method.toUpperCase().slice(0, 16),
    url: sanitizeUrl(ev.url).slice(0, 2000),
    errorMessage: ev.errorMessage ? sanitizeText(ev.errorMessage).slice(0, 500) : undefined,
  };
}

export function sanitizeActionEvent(ev: ActionEventInput): ActionEventInput {
  return {
    ...ev,
    label: sanitizeText(ev.label).slice(0, 200),
    target: ev.target ? sanitizeText(ev.target).slice(0, 300) : undefined,
    url: ev.url ? sanitizeUrl(ev.url).slice(0, 2000) : undefined,
    metadata: sanitizeMetadata(ev.metadata),
  };
}

/**
 * Defense-in-depth sanitizer applied on both client SDK and backend API.
 */
export function sanitizeReportPayload(input: IngestReportInput): IngestReportInput {
  return {
    ...input,
    title: sanitizeText(input.title).slice(0, 200),
    description: sanitizeText(input.description).slice(0, 5000),
    expectedBehavior: input.expectedBehavior
      ? sanitizeText(input.expectedBehavior).slice(0, 2000)
      : undefined,
    stepsToReproduce: input.stepsToReproduce
      ? sanitizeText(input.stepsToReproduce).slice(0, 4000)
      : undefined,
    pageUrl: input.pageUrl ? sanitizeUrl(input.pageUrl).slice(0, 2000) : undefined,
    errors: input.errors?.map(sanitizeError),
    networkEvents: input.networkEvents?.map(sanitizeNetworkEvent),
    actionEvents: input.actionEvents?.map(sanitizeActionEvent),
  };
}
