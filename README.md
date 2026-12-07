# 🩺 React Doctor

**A TypeScript CLI for diagnosing React performance issues through static code analysis and real browser profiling.**

React Doctor combines **static analysis**, **runtime profiling**, and a **rule engine** to connect what is happening in your React code with what actually happens in the browser.

Instead of reporting isolated warnings, React Doctor can correlate a code pattern with runtime evidence and turn it into a more actionable diagnosis.

> **Example:** A component is missing `React.memo()` → runtime profiling shows it re-rendering repeatedly → React Doctor reports the relationship and recommends a targeted fix.

> **Note:** React Doctor is not affiliated with [react.doctor](https://www.react.doctor/). They are separate, unrelated projects.

[![npm version](https://img.shields.io/npm/v/react-doctor-cli-dev?style=flat-square)](https://www.npmjs.com/package/react-doctor-cli-dev)
[![npm downloads](https://badgen.net/npm/dt/react-doctor-cli-dev)](https://www.npmjs.com/package/react-doctor-cli-dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-green?style=flat-square&logo=node.js)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)

![React Doctor Demo](https://github.com/user-attachments/assets/55261f3b-85e5-497d-861d-7e1e65f2e325)

---

## Why React Doctor?

React performance problems often require looking at multiple layers of an application.

A static analyzer can identify a suspicious code pattern. A browser profiler can show that something is actually happening at runtime. But connecting those two pieces of evidence is often left to the developer.

React Doctor brings them together:

```text
        React source code
               │
               ▼
      ┌─────────────────┐
      │ Static Analysis │
      └────────┬────────┘
               │
       Code-level findings
               │
               ▼
      ┌─────────────────┐
      │ Runtime Profiler│
      └────────┬────────┘
               │
      Browser measurements
               │
               ▼
      ┌─────────────────┐
      │   Rule Engine   │
      └────────┬────────┘
               │
               ▼
      Correlated diagnosis
               │
               ▼
          Dashboard
```

This lets React Doctor move from:

> "This component might have a performance problem."

to:

> "This component has a performance-related code pattern, and runtime profiling shows evidence that it is affecting rendering."

---

## 🚀 Quick Start

### 1. Install

```bash
npm install -g react-doctor-cli-dev
```

### 2. Run a diagnostic

```bash
react-doctor full ./my-react-app --upload
```

React Doctor analyzes the project, profiles it in a real browser, combines the results, and opens the local dashboard.

### 3. Or use `npx`

```bash
npx react-doctor-cli-dev full ./my-react-app --upload
```

No global installation required.

---

## ✨ What React Doctor Does

### 🔍 Static Code Analysis

React Doctor parses JSX/TSX using Babel's AST tooling and looks for React-specific performance patterns.

Current detectors:

* Missing `React.memo()` on pure components
* Missing `key` in rendered lists
* Infinite-loop risk in `useEffect` (no dependency array plus an unconditional state update)
* Props forwarded unchanged into child components without being used
* Inline functions passed as props
* Inline styles
* Console statements
* Large/complex components
* Unused imports and top-level variables

Static findings provide the code-level context needed by the rule engine.

---

### ⚡ Runtime Performance Profiling

React Doctor launches Chrome through Puppeteer and measures the application under controlled conditions.

It collects:

* **LCP** — Largest Contentful Paint
* **FCP** — First Contentful Paint
* **CLS** — Cumulative Layout Shift
* **INP** — Interaction to Next Paint
* **TTFB** — Time to First Byte
* React commit durations
* Component re-render counts
* Screenshots during page loading
* Route-level performance information

You can also profile different environments using viewport, CPU, and network settings.

---

### 🧠 Correlation & Rule Engine

The rule engine combines static and runtime evidence.

React Doctor currently includes **25 rules** covering different performance scenarios.

For example:

```text
Static finding
└── ProductCard is not memoized
          +
Runtime evidence
└── ProductCard re-rendered 13 times
          ↓
Correlated suggestion
└── Excessive re-renders may be caused by
    missing memoization
```

Rules can use:

* Static findings
* Runtime measurements
* Component information
* Route information
* Device information

Not every rule requires runtime evidence. Some findings are useful from static analysis alone, while correlation rules become more specific when runtime evidence is available.

---

## 📊 Dashboard

Use:

```bash
react-doctor full ./my-app --upload
```

The report is uploaded to the local dashboard and opened automatically.

### Dashboard includes

| Section               | Purpose                                                         |
| --------------------- | --------------------------------------------------------------- |
| **Overview**    | Overall performance score, Web Vitals, routes, and top findings |
| **Web Vitals**  | Runtime metrics by route and device                             |
| **Code Issues** | Static analysis findings with severity filtering                |
| **Suggestions** | Actionable recommendations from the rule engine                 |
| **History**     | Previous runs and performance trends                            |

The dashboard also provides:

* Performance score
* Route comparisons
* Component re-render analysis
* Screenshot filmstrip
* Severity filters
* Search and filtering
* Historical performance tracking
* Responsive interface
* Dark theme

---

## 🧩 How the Analysis Works

A full diagnostic runs through several stages:

### 1. Static Analysis

React Doctor scans JSX/TSX files and builds an AST-based representation of the source code.

```text
Project
  ↓
JSX / TSX files
  ↓
Babel AST
  ↓
Static detectors
  ↓
Static findings
```

### 2. Runtime Profiling

The application is launched and inspected through a real browser.

```text
React application
  ↓
Chrome / Puppeteer
  ↓
Routes + browser metrics
  ↓
Web Vitals + React runtime data
```

### 3. Rule Engine

Static findings and runtime measurements are evaluated together.

```text
Static findings ─────┐
                     ├──► Rule Engine ───► Suggestions
Runtime evidence ────┘
```

### 4. Report Compilation

The results are merged into a structured report.

```text
Static + Runtime + Rules
          ↓
    Final Report
          ↓
   JSON / Dashboard
```

---

## 📦 Installation

### Global installation

Recommended when using React Doctor as a CLI:

```bash
npm install -g react-doctor-cli-dev
```

Verify the installation:

```bash
react-doctor --version
```

### Using `npx`

```bash
npx react-doctor-cli-dev full ./my-app --upload
```

### Local project installation

You can also install it as a development dependency:

```bash
npm install --save-dev react-doctor-cli-dev
```

Then add a script:

```json
{
  "scripts": {
    "diagnose": "react-doctor full . --upload"
  }
}
```

Run:

```bash
npm run diagnose
```

---

## ⚙️ Requirements

* **Node.js:** 22.12+
* **Google Chrome:** installed locally
* **React project:** a project containing `package.json`
* **Operating systems:** Windows, macOS, and Linux

React Doctor uses Chrome for runtime profiling.

---

## 🎯 Usage

### Full diagnostic

The `full` command runs the complete analysis pipeline.

```bash
react-doctor full ./my-react-app
```

With dashboard:

```bash
react-doctor full ./my-react-app --upload
```

Desktop and mobile:

```bash
react-doctor full ./my-react-app --desktop --mobile
```

CPU and network simulation:

```bash
react-doctor full ./my-react-app \
  --cpu 4 \
  --throttle slow4g
```

Full example:

```bash
react-doctor full ./my-react-app \
  --desktop \
  --mobile \
  --cpu 4 \
  --throttle slow4g \
  --upload
```

---

### Static analysis

Run only the source-code analysis:

```bash
react-doctor analyze ./my-react-app
```

This is useful when you want fast feedback without launching the browser profiler.

---

### Runtime profiling

Run the browser profiling stage independently:

```bash
react-doctor profile ./my-react-app
```

Mobile profiling:

```bash
react-doctor profile ./my-react-app --mobile
```

Network simulation:

```bash
react-doctor profile ./my-react-app \
  --mobile \
  --throttle 3g
```

---

### Dashboard

Open the local dashboard:

```bash
react-doctor dashboard
```

Use a different port:

```bash
react-doctor dashboard --port 4000
```

---

### Help

```bash
react-doctor --help
```

Command-specific help:

```bash
react-doctor full --help
react-doctor analyze --help
react-doctor profile --help
react-doctor dashboard --help
```

---

## 🖥️ CLI Options

### `full`

| Option                  | Description                                        | Default                             |
| ----------------------- | -------------------------------------------------- | ----------------------------------- |
| `[projectPath]`       | React project path                                 | Current directory                   |
| `--desktop`           | Profile desktop viewport (1280×720)               | Enabled when no device is specified |
| `--mobile`            | Profile mobile viewport (390×844)                 | Disabled                            |
| `--cpu <rate>`        | CPU throttling:`1`, `4`, or `6`              | `1`                               |
| `--throttle <preset>` | Network simulation:`none`, `slow4g`, or `3g` | `none`                            |
| `--upload`            | Upload the report and open dashboard               | `false`                           |
| `--api-url <url>`     | Backend API URL                                    | `http://127.0.0.1:3000`           |
| `--api-key <key>`     | API key for backend authentication                 | Built-in default key                |
| `--no-banner`         | Disable startup banner                             | `false`                           |

### `analyze`

| Option            | Description                            | Default           |
| ----------------- | -------------------------------------- | ----------------- |
| `[projectPath]` | React project path                     | Current directory |
| `--full`        | Include the extended analysis pipeline | `false`         |

### `profile`

| Option                  | Description          | Default           |
| ----------------------- | -------------------- | ----------------- |
| `[projectPath]`       | React project path   | Current directory |
| `--desktop`           | Use desktop viewport | `true`          |
| `--mobile`            | Use mobile viewport  | `false`         |
| `--cpu <rate>`        | CPU throttling       | `1`             |
| `--throttle <preset>` | Network simulation   | `none`          |

### `dashboard`

| Option            | Description    | Default  |
| ----------------- | -------------- | -------- |
| `--port <port>` | Dashboard port | `3000` |

For the complete and most up-to-date option list, use:

```bash
react-doctor <command> --help
```

---

## 🔐 Backend Authentication

When using `--upload`, reports are sent to the local React Doctor backend, which the CLI starts automatically when it is not already running.

### API key via CLI

```bash
react-doctor full ./app \
  --upload \
  --api-key my-secret-key
```

### API key via environment variable

Linux/macOS:

```bash
export REACT_DOCTOR_API_KEY=my-secret-key
react-doctor full ./app --upload
```

Windows PowerShell:

```powershell
$env:REACT_DOCTOR_API_KEY="my-secret-key"
react-doctor full ./app --upload
```

> **Security:** The backend listens on `127.0.0.1` only and accepts browser requests only from its own origin. Setting `HOST=0.0.0.0` exposes it to your network, so only do that if you understand the consequences. The API key protects **uploads** only: while the backend is running, reports can be viewed by other local users or processes without a key. Do not leave the backend running on a shared machine.

---

## 📄 Reports

React Doctor generates structured reports locally.

Typical output:

```text
.react-doctor/
├── staticreport.json
├── runtimereport.json
├── suggestions.json
└── finalreport.json
```

`finalreport.json` contains the compiled analysis results and can be used for further processing or integration with other tooling.

When `--upload` is used, the report is also made available through the local dashboard.

---

## 🧪 Example

A simplified example of a full diagnostic:

```text
  ┌─────────────────────────────────┐
  │       🩺  React Doctor          │
  │   React Performance Analyzer    │
  └─────────────────────────────────┘

  ── Full Diagnostic ──────────────────
  Project          ./my-react-app
  Device           desktop + mobile
  CPU              4x
  Network          slow4g

  ── Step 1 / 4 — Static Analysis ─────
  ✔ Static analysis complete — 42 files scanned
    ● Files analyzed     42
    ● Total issues       18
    ● Critical           2
    ● Warnings           5
    ● Info               11

  ── Step 2 / 4 — Runtime Profiler ────
  ✔ Profiling complete
    / [desktop]  Score: 94/100
    / [mobile]   Score: 87/100

  ── Step 3 / 4 — Rule Engine ─────────
  ✔ Rule Engine complete — 14 suggestions
    ❌ Unmemoized component is re-rendering excessively
       [ProductCard]
    ⚠️ React commits are exceeding 16ms budget

  ── Step 4 / 4 — Report Compiler ─────
  ✔ Final report compiled
    ● Overall score 91/100
    ● Report saved ./.react-doctor/finalreport.json

  ── Dashboard ─────────────────────────
  ✔ Backend started successfully
  ✔ Report uploaded successfully
    Opening dashboard http://127.0.0.1:3000/report/1

  ✅ Full diagnostic finished.
```

---

## 🏗️ Architecture

React Doctor is organized as a pipeline:

```text
┌──────────────────┐
│   React Project  │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│   File Scanner   │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Static Analyzer  │◄──── Babel AST
└────────┬─────────┘
         │
         ├──────────────────────┐
         │                      │
         ▼                      ▼
┌──────────────────┐   ┌──────────────────┐
│ Runtime Profiler │   │ Static Findings  │
│ Puppeteer/Chrome │   │                  │
└────────┬─────────┘   └────────┬─────────┘
         │                      │
         └──────────┬───────────┘
                    ▼
          ┌──────────────────┐
          │   Rule Engine    │
          │   25 rules       │
          └────────┬─────────┘
                   ▼
          ┌──────────────────┐
          │ Report Compiler  │
          └────────┬─────────┘
                   ▼
          ┌──────────────────┐
          │ JSON + Dashboard │
          └──────────────────┘
```

### Repository structure

```text
React_Doctor/
├── cli/                       # Command-line interface
│   ├── src/
│   │   ├── commands/
│   │   │   ├── full.ts
│   │   │   ├── analyze.ts
│   │   │   ├── profile.ts
│   │   │   ├── dashboard.ts
│   │   │   └── install.ts
│   │   ├── ui.ts
│   │   └── index.ts
│   └── package.json
│
├── backend/                   # Express API + SQLite
│   ├── src/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── db.ts
│   │   └── index.ts
│   ├── public/                # Built dashboard served by the backend
│   └── package.json
│
├── dashboard/                 # Dashboard source (Vite)
│
├── core/                      # Analysis engines
│   ├── static-ana/
│   ├── runtime/
│   ├── rule-engine/
│   └── report-compiler/
│
├── shared/                    # Shared types and schemas
├── package.json
├── tsconfig.json
├── README.md
└── LICENSE
```

---

## 🛠️ Development

### Clone the repository

```bash
git clone https://github.com/softar-dev/React_Doctor.git
cd React_Doctor
```

### Install dependencies

```bash
npm install
```

### Build

```bash
npm run build
```

### Available development scripts

| Command                     | Description                       |
| --------------------------- | --------------------------------- |
| `npm run build`           | Build the CLI and the dashboard   |
| `npm run build:cli`       | Build the CLI                     |
| `npm run build:dashboard` | Build the dashboard               |

The backend runs directly from `backend/src` through ts-node, so it has no separate build step.

### Test the upload flow

`--upload` starts the local backend automatically. To run the backend yourself during development:

Terminal 1:

```bash
cd backend
npm run dev
```

To use a custom key, set `API_KEY` before starting it. Linux/macOS:

```bash
API_KEY=my-dev-key npm run dev
```

Windows PowerShell:

```powershell
$env:API_KEY="my-dev-key"
npm run dev
```

Terminal 2:

```bash
react-doctor full ./my-app \
  --upload \
  --api-key my-dev-key
```

---

## 🤝 Contributing

Contributions are welcome.

Before opening a pull request:

1. Fork the repository.
2. Create a feature or fix branch.
3. Make your changes.
4. Test the affected functionality.
5. Update documentation when necessary.
6. Open a pull request with a clear description.

Example branch names:

```bash
git checkout -b feat/custom-rule
git checkout -b fix/runtime-profile
git checkout -b docs/update-installation
```

### Commit messages

Use Conventional Commits where possible:

```text
feat: add new performance detector
fix: resolve runtime profiling issue
docs: update CLI reference
refactor: simplify rule evaluation
```

### Reporting bugs

[Open an issue](https://github.com/softar-dev/React_Doctor/issues) and include:

* Node.js version
* Operating system
* React version
* React Doctor version
* Command used
* Steps to reproduce
* Expected behavior
* Actual behavior
* Relevant logs or report output

For feature ideas and broader discussions, use [GitHub Discussions](https://github.com/softar-dev/React_Doctor/discussions).

---

## 🗺️ Roadmap

Potential future improvements include:

* [ ] Next.js App Router support
* [ ] Custom rule creation
* [ ] GitHub Actions integration
* [ ] Performance budgets and thresholds
* [ ] Automated pull request comments
* [ ] CI performance regression detection
* [ ] Additional framework support

Roadmap items are subject to change as the project evolves.

Have an idea? Open a [GitHub Discussion](https://github.com/softar-dev/React_Doctor/discussions).

---

## 🔗 Links

* **Documentation:** https://react-doctor-cli.web.app
* **npm:** https://www.npmjs.com/package/react-doctor-cli-dev
* **GitHub:** https://github.com/softar-dev/React_Doctor
* **Issues:** https://github.com/softar-dev/React_Doctor/issues
* **Discussions:** https://github.com/softar-dev/React_Doctor/discussions
* **Support:** https://react-doctor-cli.web.app/support

---

## 🙏 Built With

React Doctor is built with:

* [TypeScript](https://www.typescriptlang.org/)
* [Babel](https://babeljs.io/)
* [Puppeteer](https://pptr.dev/)
* [Express](https://expressjs.com/)
* [SQLite](https://www.sqlite.org/)
* [Chart.js](https://www.chartjs.org/)
* [Web Vitals](https://github.com/GoogleChrome/web-vitals)
* [Commander](https://github.com/tj/commander.js)

---

## 📄 License

React Doctor is released under the [MIT License](LICENSE).

---

<p align="center">
  Made with ❤️ for React developers
</p>