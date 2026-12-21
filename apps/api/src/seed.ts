import "./env.js";
import { prisma } from "./prisma.js";
import { computeErrorFingerprint } from "@reprobug/shared";
import { generateOpaqueToken, sha256Hex } from "./security.js";

/**
 * Seeds an explicitly labeled DEMO project with synthetic evaluation data.
 * Never creates a default administrator password — create your admin via /setup first.
 */
async function seed() {
  console.log("Seeding ReproBug demo project (synthetic data only)...");

  const existing = await prisma.project.findUnique({ where: { slug: "demo-storefront" } });
  if (existing) {
    console.log("Demo project already exists. Skipping.");
    return;
  }

  const publicKey = generateOpaqueToken("rb_pub_demo_", 16);
  const project = await prisma.project.create({
    data: {
      name: "Demo Storefront (Synthetic Data)",
      slug: "demo-storefront",
      description:
        "Explicitly labeled evaluation project populated with synthetic bug reports and diagnostics.",
      isDemo: true,
      settings: { create: { enableReplay: true } },
      retentionSettings: { create: { reportDays: 30, replayDays: 14 } },
      allowedOrigins: { create: [{ origin: "http://localhost:3001" }, { origin: "http://localhost:3000" }] },
      ingestionKeys: {
        create: {
          label: "Demo Public Key",
          keyPrefix: publicKey.slice(0, 14),
          keyHash: sha256Hex(publicKey),
        },
      },
    },
  });

  const fp1 = computeErrorFingerprint({
    name: "TypeError",
    message: "Cannot read properties of undefined (reading 'price')",
    sourceFile: "https://demo.local/assets/checkout.js",
    line: 142,
  });

  await prisma.bugReport.create({
    data: {
      projectId: project.id,
      fingerprint: fp1,
      title: "Checkout crashes when promo code is empty",
      description: "Clicking 'Apply Promo' with an empty field throws a TypeError and blocks payment.",
      expectedBehavior: "Display inline validation error without crashing the cart.",
      stepsToReproduce: "1. Add item to cart\n2. Go to /checkout\n3. Click Apply Promo",
      severity: "CRITICAL",
      status: "OPEN",
      pageUrl: "https://demo.local/checkout",
      release: "1.2.0",
      browser: "Safari",
      browserVersion: "17.4",
      os: "macOS",
      device: "desktop",
      occurrenceCount: 7,
      errors: {
        create: {
          fingerprint: fp1,
          name: "TypeError",
          message: "Cannot read properties of undefined (reading 'price')",
          stack: "TypeError: Cannot read properties of undefined (reading 'price')\n    at applyPromo (checkout.js:142:18)\n    at HTMLButtonElement.onClick (checkout.js:211:9)",
          sourceFile: "https://demo.local/assets/checkout.js",
          line: 142,
          column: 18,
          release: "1.2.0",
        },
      },
      networkEvents: {
        create: {
          method: "POST",
          url: "https://demo.local/api/promo/validate",
          status: 500,
          durationMs: 412,
          failureCategory: "http_error",
          errorMessage: "Internal Server Error",
        },
      },
      actionEvents: {
        create: [
          { type: "navigation", label: "Navigate /checkout", url: "https://demo.local/checkout" },
          { type: "click", label: "Click button#apply-promo", target: "button#apply-promo" },
          { type: "error", label: "TypeError: Cannot read properties of undefined (reading 'price')" },
        ],
      },
      tags: { create: [{ name: "checkout" }, { name: "synthetic-demo" }] },
    },
  });

  await prisma.bugReport.create({
    data: {
      projectId: project.id,
      title: "Mobile navigation menu clips off-screen on 390px viewports",
      description: "Opening the hamburger menu on iOS Safari pushes the Sign In button past the right edge.",
      severity: "HIGH",
      status: "IN_PROGRESS",
      pageUrl: "https://demo.local/pricing",
      browser: "Safari",
      browserVersion: "17.2",
      os: "iOS",
      device: "mobile",
      viewportWidth: 390,
      viewportHeight: 844,
      tags: { create: [{ name: "mobile" }, { name: "ui" }, { name: "synthetic-demo" }] },
    },
  });

  await prisma.bugReport.create({
    data: {
      projectId: project.id,
      title: "Search autocomplete API responds slowly (>3s)",
      description: "Typing a query in the header search bar takes 3.4 seconds before results appear.",
      severity: "MEDIUM",
      status: "RESOLVED",
      pageUrl: "https://demo.local/products",
      browser: "Chrome",
      browserVersion: "131.0",
      os: "Windows",
      device: "desktop",
      networkEvents: {
        create: {
          method: "GET",
          url: "https://demo.local/api/search?q=keyboard",
          status: 200,
          durationMs: 3420,
          failureCategory: "slow_request",
        },
      },
      tags: { create: [{ name: "performance" }, { name: "synthetic-demo" }] },
    },
  });

  console.log(`Seeded demo project "${project.name}" (id=${project.id}).`);
  console.log(`Demo public ingestion key: ${publicKey}`);
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
