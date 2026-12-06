# Verification
- All JavaScript files pass Node syntax checks.
- Actual bundled PDF generator exercised using a local Canvas implementation; produced a four-page signed PDF with Unicode details, validated with pypdf.
- Service-worker install, precaching and offline resource retrieval exercised using an in-memory Cache API harness with network calls deliberately failing. Main-site URL was not intercepted.
- Browser integration test could not run: the Chromium executable is missing in the execution environment. IndexedDB persistence, actual touchscreen input, Android install prompt and offline browser reload are therefore not independently verified.
- Before field use, follow the airplane-mode test in README.md on the target Android device.
