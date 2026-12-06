import { chromium } from "playwright-core";

const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});

const page = await browser.newPage({
  viewport: { width: 420, height: 700 },
  deviceScaleFactor: 1,
});

page.on("console", (message) => {
  console.log(`console ${message.type()}: ${message.text()}`);
});
page.on("pageerror", (error) => {
  console.log(`pageerror: ${error.message}`);
});
page.on("requestfailed", (request) => {
  console.log(
    `requestfailed: ${request.url()} ${request.failure()?.errorText ?? ""}`,
  );
});

const url = process.env.PREVIEW_URL ?? "http://localhost:1420";

await page.goto(url, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(7000);

const state = await page.evaluate(() => {
  const canvas = document.querySelector(".maplibregl-canvas");
  const shell = document.querySelector(".map-shell");
  const container = shell?.firstElementChild;
  const rect = (element) => {
    if (!(element instanceof HTMLElement)) return null;
    const box = element.getBoundingClientRect();
    return [Math.round(box.width), Math.round(box.height)];
  };
  let version = null;
  if (canvas instanceof HTMLCanvasElement) {
    const gl =
      canvas.getContext("webgl2") ??
      canvas.getContext("webgl") ??
      canvas.getContext("experimental-webgl");
    if (gl && "getParameter" in gl) {
      version = gl.getParameter(gl.VERSION);
    }
  }
  return {
    canvas: Boolean(canvas),
    canvasSize: canvas
      ? [canvas.clientWidth, canvas.clientHeight]
      : null,
    canvasRect: rect(canvas),
    shellRect: rect(shell),
    containerRect: rect(container),
    webgl: version,
    title: document.title,
  };
});
console.log("state", JSON.stringify(state));

await page.screenshot({ path: ".preview/shot2.png" });

await page.locator(".aircraft-row").first().click();
await page.waitForTimeout(900);
await page.screenshot({ path: ".preview/shot3.png" });

await page.locator("footer .icon-button").last().click();
await page.waitForTimeout(700);
await page.screenshot({ path: ".preview/shot4.png" });

await page.locator('[role="dialog"] input[type="url"]').fill("");
await page.locator('[role="dialog"] .btn-primary').click();
await page.waitForTimeout(900);
await page.screenshot({ path: ".preview/shot5.png" });

await browser.close();
