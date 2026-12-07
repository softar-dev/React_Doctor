// ─────────────────────────────────────────────────────────────
// cli/src/commands/full.ts
//
// react-doctor full <projectPath>
//
// The main command. Runs the entire React Doctor pipeline:
//
//   1. FileScanner      → finds all JSX/TSX files
//   2. StaticAnalyzer   → detects bad code patterns
//   3. RuntimeProfiler  → measures live browser performance
//   4. RuleEngine       → combines both reports into suggestions
//   5. ReportCompiler   → merges everything into finalreport.json
//   6. Upload           → sends the report to the backend API
//                          and opens the dashboard to that report
// ─────────────────────────────────────────────────────────────

import { Command } from "commander";
import path from "path";
import fs from "fs";
import chalk from "chalk";
import axios from "axios";
import { spawn } from "child_process";
import {
  printBanner,
  printSection,
  printResult,
  printDone,
  printFail,
  printInfo,
  scoreBadge,
  severityIcon,
  vitalStatus,
  spinner,
} from "../ui";

// ── Core imports ──────────────────────────────────────────────
function getCoreModule(relativePath: string) {
  return require(
    path.resolve(__dirname, "..", "..", "..", "core", relativePath),
  );
}

// ─────────────────────────────────────────────────────────────
// REGISTER COMMAND
// ─────────────────────────────────────────────────────────────

export function registerFullCommand(program: Command): void {
  program
    .command("full")
    .description(
      "Run the complete React Doctor diagnostic (static + runtime + rules)",
    )
    .argument(
      "[projectPath]",
      "Path to the React project (defaults to current directory)",
      process.cwd(),
    )
    .option(
      "--desktop",
      "Profile on desktop viewport 1280x720 (default if neither flag is passed)",
      false,
    )
    .option(
      "--mobile",
      "Profile on mobile viewport — iPhone 12 Pro 390x844",
      false,
    )
    .option(
      "--cpu <rate>",
      "CPU throttle rate for profiler: 1 (real speed) | 4 (Lighthouse mobile) | 6 (low-end)",
      (v: string) => parseInt(v) as 1 | 4 | 6,
      1,
    )
    .option(
      "--throttle <preset>",
      "Network throttle: none | slow4g | 3g  (only meaningful against deployed URLs)",
      "none",
    )
    .option(
      "--upload",
      "Upload the final report to the React Doctor backend API",
      false,
    )
    .option(
      "--api-url <url>",
      "Backend API URL to upload to",
      "http://127.0.0.1:3000",
    )
    .option(
      "--api-key <key>",
      "API key for backend authentication (overrides REACT_DOCTOR_API_KEY env var)",
      process.env.REACT_DOCTOR_API_KEY || "react-doctor-secret-key-change-this",
    )
    .option("--no-banner", "Skip the banner")
    .action(async (projectPath: string, options) => {
      await runFullCommand(projectPath, options);
    });
}

// ─────────────────────────────────────────────────────────────
// MAIN RUNNER
// ─────────────────────────────────────────────────────────────

export async function runFullCommand(
  projectPath: string,
  options: {
    desktop?: boolean;
    mobile?: boolean;
    cpu?: 1 | 4 | 6;
    throttle?: string;
    upload?: boolean;
    apiUrl?: string;
    noBanner?: boolean;
    apiKey?: string;
  } = {},
): Promise<void> {
  const resolvedPath = path.resolve(projectPath);

  if (!options.noBanner) printBanner();

  // ── Validate that target is a React project ────────────────
  if (!fs.existsSync(path.join(resolvedPath, "package.json"))) {
    printFail(
      `No package.json found at: ${resolvedPath}\n\n` +
        `  Make sure you point to the root of a React project.\n` +
        `  Example: react-doctor full ./my-react-app`,
    );
    process.exit(1);
  }

  // ── Determine device configuration ──────────────────────────
  const wantDesktop = options.desktop || (!options.desktop && !options.mobile);
  const wantMobile = options.mobile ?? false;

  const devices: ("desktop" | "mobile")[] | "desktop" | "mobile" =
    wantDesktop && wantMobile
      ? ["desktop", "mobile"]
      : wantMobile
        ? "mobile"
        : "desktop";

  const deviceLabel =
    wantDesktop && wantMobile
      ? "desktop + mobile"
      : wantMobile
        ? "mobile"
        : "desktop";

  const throttleLabel = options.throttle ?? "none";
  const cpuLabel = options.cpu ?? 1;

  printSection("Full Diagnostic");
  printInfo("Project", resolvedPath);
  printInfo("Device", deviceLabel);
  printInfo("CPU", `${cpuLabel}x`);
  printInfo("Network", throttleLabel);

  // ── Output directory ───────────────────────────────────────
  const outputDir = path.join(resolvedPath, ".react-doctor");
  fs.mkdirSync(outputDir, { recursive: true });

  // ════════════════════════════════════════════════════════════
  // STEP 1 — STATIC ANALYSIS
  // ════════════════════════════════════════════════════════════

  printSection("Step 1 / 4 — Static Analysis");

  let staticReport: any;

  const staticSpin = spinner("Scanning JSX/TSX source files...");
  try {
    const { FileScanner } = getCoreModule("static-ana/static/scanner");
    const { StaticAnalyzer } = getCoreModule("static-ana/static/analyzer");

    const scanner = new FileScanner();
    const analyzer = new StaticAnalyzer();

    const files = await scanner.findFiles(resolvedPath);
    staticSpin.text = `  Analyzing ${files.length} file(s)...`;

    staticReport = await analyzer.analyze(files);

    fs.writeFileSync(
      path.join(outputDir, "staticreport.json"),
      JSON.stringify(staticReport, null, 2),
    );

    const critical =
      staticReport.issues?.filter((i: any) => i.severity === "critical")
        .length ?? 0;
    const warnings =
      staticReport.issues?.filter((i: any) => i.severity === "warning")
        .length ?? 0;
    const infos =
      staticReport.issues?.filter((i: any) => i.severity === "info").length ??
      0;
    const total = staticReport.issues?.length ?? 0;

    staticSpin.succeed(
      chalk.green(`Static analysis complete — ${files.length} files scanned`),
    );

    printResult(
      "Files analyzed",
      String(staticReport.filesAnalyzed ?? 0),
      "info",
    );
    printResult("Total issues", String(total), total > 0 ? "warn" : "good");
    printResult("Critical", String(critical), critical > 0 ? "poor" : "good");
    printResult("Warnings", String(warnings), warnings > 0 ? "warn" : "good");
    printResult("Info", String(infos), "info");
    printResult("Health grade", staticReport.grade ?? "N/A", "info");
  } catch (err: any) {
    staticSpin.fail(chalk.red("Static analysis failed"));
    console.log(chalk.red(`\n  ${err.message}\n`));
    staticReport = null;
  }

  // ════════════════════════════════════════════════════════════
  // STEP 2 — RUNTIME PROFILING
  // ════════════════════════════════════════════════════════════

  printSection("Step 2 / 4 — Runtime Profiler");

  let runtimeReports: Record<string, any> = {};

  const profilingSpin = spinner("Starting dev server and launching Chrome...");
  try {
    const { RuntimeProfiler } = getCoreModule("runtime/profiler/index");

    const profiler = new RuntimeProfiler(resolvedPath, outputDir);
    profilingSpin.text = "  Profiling... (this takes ~30 seconds per route)";

    runtimeReports = await profiler.profile([], {
      device: devices,
      throttle: throttleLabel,
      cpuThrottle: cpuLabel,
    });

    fs.writeFileSync(
      path.join(outputDir, "runtimereport.json"),
      JSON.stringify(runtimeReports, null, 2),
    );

    const routeKeys = Object.keys(runtimeReports);
    profilingSpin.succeed(
      chalk.green(
        `Profiling complete — ${routeKeys.length} route/device combination(s)`,
      ),
    );

    for (const [key, report] of Object.entries(runtimeReports)) {
      const [route, device] = key.includes("::")
        ? key.split("::")
        : [key, "desktop"];

      console.log();
      console.log(
        `  ${chalk.bold(route)} ${chalk.gray(`[${device}]`)}  Score: ${scoreBadge(report.performanceScore)}`,
      );
      console.log(
        `  ${chalk.gray("Device:")} ${device}  ` +
          `${chalk.gray("CPU:")} ${report.cpuThrottling ?? cpuLabel}x  ` +
          `${chalk.gray("Network:")} ${throttleLabel}`,
      );

      printResult(
        "LCP",
        `${report.metrics.lcp.toFixed(0)}ms`,
        vitalStatus("lcp", report.metrics.lcp),
      );
      printResult(
        "FCP",
        `${report.metrics.fcp.toFixed(0)}ms`,
        vitalStatus("fcp", report.metrics.fcp),
      );
      printResult(
        "TTFB",
        `${report.metrics.ttfb.toFixed(0)}ms`,
        vitalStatus("ttfb", report.metrics.ttfb),
      );
      printResult(
        "CLS",
        report.metrics.cls.toFixed(3),
        vitalStatus("cls", report.metrics.cls),
      );
      printResult(
        "INP",
        `${report.metrics.inp.toFixed(0)}ms`,
        vitalStatus("inp", report.metrics.inp),
      );
      printResult(
        "Render time",
        `${report.renderTime}ms`,
        report.renderTime <= 2000
          ? "good"
          : report.renderTime <= 4000
            ? "warn"
            : "poor",
      );

      if ((report.errors ?? []).length > 0) {
        const errs = report.errors.filter(
          (e: any) => e.type === "error",
        ).length;
        const warn = report.errors.filter(
          (e: any) => e.type === "warning",
        ).length;
        printResult(
          "Issues",
          `${errs} error(s)  ${warn} warning(s)`,
          errs > 0 ? "poor" : "warn",
        );
      } else {
        printResult("Issues", "None detected", "good");
      }
    }
  } catch (err: any) {
    profilingSpin.fail(chalk.red("Runtime profiling failed"));
    console.log(chalk.red(`\n  ${err.message}\n`));
  }

  // ════════════════════════════════════════════════════════════
  // STEP 3 — RULE ENGINE
  // ════════════════════════════════════════════════════════════

  printSection("Step 3 / 4 — Rule Engine");

  let ruleResults: any[] = [];

  const ruleSpin = spinner("Evaluating rules against both reports...");
  try {
    const { RuleEngine } = getCoreModule("rule-engine/index");

    const engine = new RuleEngine(outputDir);
    ruleResults = await engine.run(staticReport, runtimeReports);

    const allSuggestions = ruleResults.flatMap((r: any) => r.suggestions);
    fs.writeFileSync(
      path.join(outputDir, "suggestions.json"),
      JSON.stringify(ruleResults, null, 2),
    );

    const total = allSuggestions.length;
    const critical = allSuggestions.filter(
      (s: any) => s.severity === "critical",
    ).length;
    const warnings = allSuggestions.filter(
      (s: any) => s.severity === "warning",
    ).length;
    const infos = allSuggestions.filter(
      (s: any) => s.severity === "info",
    ).length;

    ruleSpin.succeed(
      chalk.green(`Rule Engine complete — ${total} suggestion(s) generated`),
    );

    printResult("Critical", String(critical), critical > 0 ? "poor" : "good");
    printResult("Warnings", String(warnings), warnings > 0 ? "warn" : "good");
    printResult("Info", String(infos), "info");

    if (total > 0) {
      console.log();
      console.log(chalk.gray("  Top suggestions:"));
      allSuggestions.slice(0, 5).forEach((s: any) => {
        const icon = severityIcon(s.severity);
        const comp = s.affectedComponent
          ? chalk.cyan(` [${s.affectedComponent}]`)
          : "";
        console.log(`    ${icon}  ${s.title}${comp}`);
      });
      if (total > 5) {
        console.log(
          chalk.gray(`\n    ... and ${total - 5} more in the full report.`),
        );
      }
    }
  } catch (err: any) {
    ruleSpin.fail(chalk.red("Rule Engine failed"));
    console.log(chalk.red(`\n  ${err.message}\n`));
  }

  // ════════════════════════════════════════════════════════════
  // STEP 4 — REPORT COMPILER
  // ════════════════════════════════════════════════════════════

  printSection("Step 4 / 4 — Report Compiler");

  let finalReport: any = null;

  const compilerSpin = spinner("Compiling final report...");
  try {
    const { ReportCompiler } = getCoreModule("report-compiler/index");

    const compiler = new ReportCompiler(outputDir);

    finalReport = await compiler.compile(
      staticReport,
      runtimeReports,
      ruleResults,
    );

    fs.writeFileSync(
      path.join(outputDir, "finalreport.json"),
      JSON.stringify(finalReport, null, 2),
    );

    compilerSpin.succeed(chalk.green("Final report compiled"));
    printResult(
      "Overall score",
      scoreBadge(finalReport.performanceScore),
      "none",
    );
    printResult(
      "Report saved",
      path.join(outputDir, "finalreport.json"),
      "info",
    );
  } catch (err: any) {
    compilerSpin.fail(chalk.red("Report Compiler failed"));
    console.log(chalk.red(`\n  ${err.message}\n`));
  }

  // ════════════════════════════════════════════════════════════
  // OPTIONAL — UPLOAD TO BACKEND API (WITH SCREENSHOTS)
  // ════════════════════════════════════════════════════════════

  if (options.upload && finalReport) {
    printSection("Uploading to Backend");

    const uploadSpin = spinner(`Connecting to ${options.apiUrl}...`);

    try {
      const apiUrl = options.apiUrl ?? "http://127.0.0.1:3000";

      // 1. Check if backend is already running
      try {
        await axios.get(`${apiUrl}/health`, { timeout: 2000 });
        uploadSpin.text = "Backend detected. Preparing upload...";
      } catch (err) {
        // 2. If not running, start it automatically
        const projectRoot = path.resolve(__dirname, "..", "..", "..");
        const backendRoot = path.resolve(projectRoot, "backend");
        const backendSrc = path.join(backendRoot, "src", "index.ts");

        if (!fs.existsSync(backendSrc)) {
          throw new Error(
            `Cannot find backend at: ${backendRoot}. Ensure 'backend' folder exists next to 'cli'.`,
          );
        }

        // Run the TypeScript backend through ts-node's JS entry point with the
        // current Node binary. Not "npx": on Windows that is npx.cmd, which
        // cannot be spawned without a shell (and a shell breaks on paths
        // containing spaces). No compiled dist/ either: it can silently go stale.
        const tsNodeBin = require.resolve("ts-node/dist/bin.js");
        const command = process.execPath;
        const args = [tsNodeBin, "--transpile-only", backendSrc];

        uploadSpin.text =
          "Backend not found. Starting local server automatically...";

        const port = new URL(apiUrl).port || "3000";
        const backendDataDir = path.join(outputDir, "backend-data");
        fs.mkdirSync(backendDataDir, { recursive: true });

        spawn(command, args, {
          stdio: "inherit",
          env: {
            ...process.env,
            API_KEY: options.apiKey || "react-doctor-secret-key-change-this",
            PORT: port,
            DB_PATH: path.join(backendDataDir, "reports.db"),
          },
          cwd: backendRoot,
        });

        // 3. Wait for backend to be ready (up to 15s)
        let isReady = false;
        let retries = 0;
        while (!isReady && retries < 15) {
          try {
            await axios.get(`${apiUrl}/health`, { timeout: 1000 });
            isReady = true;
          } catch {
            await new Promise((r) => setTimeout(r, 1000));
            retries++;
          }
        }

        if (!isReady)
          throw new Error("Backend failed to start after 15 seconds.");
        uploadSpin.text = "Backend started successfully!";
      }

      // ── 4. Read and encode screenshots ──────────────────────
      uploadSpin.text = "Processing screenshots...";
      const screenshots: any[] = [];
      const runtime = finalReport.runtime || {};

      for (const [routeKey, routeData] of Object.entries(runtime)) {
        if ((routeData as any).screenshots && (routeData as any).screenshots.length > 0) {
          for (const screenshot of (routeData as any).screenshots) {
            try {
              // Check if this is a file path or already a data URL
              if (screenshot.dataUrl && !screenshot.dataUrl.startsWith('data:')) {
                // It's a file path - read and encode it
                const screenshotPath = path.join(outputDir, screenshot.dataUrl);
                if (fs.existsSync(screenshotPath)) {
                  const imageBuffer = fs.readFileSync(screenshotPath);
                  const base64Image = imageBuffer.toString('base64');
                  screenshots.push({
                    route: routeKey,
                    label: screenshot.label || 'screenshot',
                    takenAt: screenshot.takenAt || 0,
                    dataUrl: `data:image/png;base64,${base64Image}`,
                  });
                } else {
                  // File doesn't exist - store as placeholder
                  console.log(chalk.yellow(`  ⚠️ Screenshot not found: ${screenshotPath}`));
                  screenshots.push({
                    route: routeKey,
                    label: screenshot.label || 'screenshot',
                    takenAt: screenshot.takenAt || 0,
                    dataUrl: null,
                  });
                }
              } else if (screenshot.dataUrl && screenshot.dataUrl.startsWith('data:')) {
                // Already a data URL - use it directly
                screenshots.push({
                  route: routeKey,
                  label: screenshot.label || 'screenshot',
                  takenAt: screenshot.takenAt || 0,
                  dataUrl: screenshot.dataUrl,
                });
              }
            } catch (err: any) {
              console.log(chalk.yellow(`  ⚠️ Failed to process screenshot: ${err.message}`));
            }
          }
        }
      }

      // ── 5. Prepare upload data with screenshots ─────────────
      const uploadData = {
        ...finalReport,
        screenshots: screenshots,
      };

      uploadSpin.text = `Uploading report and ${screenshots.length} screenshots...`;

      // ── 6. Perform the upload ──────────────────────────────
      const response = await axios.post(
        `${apiUrl}/api/reports/upload`,
        uploadData,
        {
          headers: {
            "Content-Type": "application/json",
            "x-api-key":
              options.apiKey || "react-doctor-secret-key-change-this",
          } as Record<string, string>,
          timeout: 30000, // Longer timeout for images
        },
      );

      const reportId = response.data?.id;
      const uploadedCount = response.data?.screenshots || 0;
      uploadSpin.succeed(
        chalk.green(`Report uploaded successfully (${uploadedCount} screenshots)`)
      );

      // 7. Open the dashboard directly to this report
      if (reportId) {
        const dashboardUrl = `${apiUrl}/report/${reportId}`;
        printInfo("Opening dashboard", dashboardUrl);

        const openCmd: [string, string[]] =
          process.platform === "win32"
            ? ["cmd", ["/c", "start", "", dashboardUrl]]
            : process.platform === "darwin"
              ? ["open", [dashboardUrl]]
              : ["xdg-open", [dashboardUrl]];

        spawn(openCmd[0], openCmd[1], {
          stdio: "ignore",
          detached: true,
        }).unref();
      }
    } catch (err: any) {
      uploadSpin.fail(chalk.yellow("Upload failed — report saved locally"));
      console.log(chalk.gray(`  ${err.message}`));
    }
  }

  // ════════════════════════════════════════════════════════════
  // FINAL SUMMARY
  // ════════════════════════════════════════════════════════════

  printSection("Summary");

  console.log(chalk.gray("  Reports saved to:"));
  console.log(chalk.cyan(`    ${path.join(outputDir, "staticreport.json")}`));
  console.log(chalk.cyan(`    ${path.join(outputDir, "runtimereport.json")}`));
  console.log(chalk.cyan(`    ${path.join(outputDir, "suggestions.json")}`));
  console.log(chalk.cyan(`    ${path.join(outputDir, "finalreport.json")}`));
  console.log();

  if (!options.upload) {
    console.log(
      chalk.gray("  Tip: add ") +
        chalk.cyan("--upload") +
        chalk.gray(" to send results to the dashboard."),
    );
  }

  printDone("Full diagnostic finished.");
}