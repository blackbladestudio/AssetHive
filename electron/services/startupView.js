const path = require("node:path");

async function hasCompositedBrand(contents, [width, height]) {
  const captureWidth = Math.min(width, 320);
  const captureHeight = Math.min(height, 72);
  const image = await contents.capturePage({
    x: Math.floor((width - captureWidth) / 2),
    y: Math.max(0, Math.floor((height - captureHeight) / 2) - 16),
    width: captureWidth,
    height: captureHeight
  }).catch(() => null);
  if (!image || image.isEmpty()) return false;
  // The center must contain actual artwork. A white or dark empty surface also captures successfully.
  const pixels = image.toBitmap();
  let darkest = 255;
  let lightest = 0;
  for (let offset = 0; offset < pixels.length; offset += 4) {
    if (pixels[offset + 3] !== 255) continue;
    const gray = (pixels[offset] + pixels[offset + 1] + pixels[offset + 2]) / 3;
    darkest = Math.min(darkest, gray);
    lightest = Math.max(lightest, gray);
    if (lightest - darkest >= 64) return true;
  }
  return false;
}

function createStartupView({ View, WebContentsView, mainWindow, language, verifyBrandFrame, onLoaded, onFirstFrame, onError }) {
  const background = "#121212";
  const container = mainWindow.contentView;
  const backdrop = new View();
  const view = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, "../startupPreload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });
  const contents = view.webContents;
  let resolveFirstFrame;
  const firstFrame = new Promise(resolve => { resolveFirstFrame = resolve; });
  let resolveWindowFrame;
  const windowFrame = new Promise(resolve => { resolveWindowFrame = resolve; });
  const onWindowFrame = () => resolveWindowFrame(true);
  const resize = () => {
    const [width, height] = mainWindow.getContentSize();
    const bounds = { x: 0, y: 0, width, height };
    backdrop.setBounds(bounds);
    view.setBounds(bounds);
  };
  let disposed = false;
  let loaded = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    resolveFirstFrame(false);
    resolveWindowFrame(false);
    mainWindow.off("resize", resize);
    mainWindow.off("closed", dispose);
    const windowOpen = !mainWindow.isDestroyed();
    if (windowOpen) {
      container.removeChildView(view);
      container.removeChildView(backdrop);
    }
    const close = () => {
      if (!contents.isDestroyed()) contents.close();
    };
    // Let the compositor detach the visible view before releasing its surface.
    if (loaded && windowOpen) globalThis.setTimeout(close, 50).unref();
    else close();
  };
  const fail = error => {
    if (disposed) return;
    dispose();
    onError(error);
  };
  const setLanguage = nextLanguage => {
    language = nextLanguage === "en" ? "en" : "zh";
    if (loaded && !disposed) contents.send("startup:language", language);
  };

  // The native layer covers the app renderer while Chromium draws the startup page.
  container.setBackgroundColor(background);
  backdrop.setBackgroundColor(background);
  view.setBackgroundColor(background);
  container.addChildView(backdrop);
  container.addChildView(view);
  resize();
  mainWindow.on("resize", resize);
  mainWindow.once("closed", dispose);
  mainWindow.once("ready-to-show", onWindowFrame);
  contents.ipc.on("startup:minimize", () => mainWindow.minimize());
  contents.ipc.on("startup:cancel", () => mainWindow.close());
  contents.on("will-navigate", event => event.preventDefault());
  contents.once("render-process-gone", (_event, details) => fail(new Error(details.reason)));
  // A loaded child view does not mean the native window backing it has ever painted.
  const backingPage = `<!doctype html><html style="background:${background}"><head><meta charset="UTF-8"><title>AssetHive</title></head><body></body></html>`;
  const windowTimeout = globalThis.setTimeout(() => resolveWindowFrame(false), 2000);
  void mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(backingPage)}`).catch(() => resolveWindowFrame(false));
  const windowReady = windowFrame.finally(() => {
    globalThis.clearTimeout(windowTimeout);
    mainWindow.off("ready-to-show", onWindowFrame);
  });
  const ready = contents.loadFile(path.join(__dirname, "../startup.html"), { query: { lang: language } }).then(async () => {
    const canShow = await windowReady;
    if (disposed) return;
    if (!canShow) {
      fail(new Error("Main window did not draw its startup background"));
      return;
    }
    loaded = true;
    setLanguage(language);
    onLoaded();
    // A frame callback precedes compositing. On Windows, wait for pixels from the brand itself.
    let waitingForFrame = true;
    const timeout = globalThis.setTimeout(() => resolveFirstFrame(false), 500);
    const waitForFrame = async () => {
      while (waitingForFrame && !disposed) {
        await contents.executeJavaScript(
          "new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))"
        );
        if (!waitingForFrame || disposed) return;
        if (!verifyBrandFrame || await hasCompositedBrand(contents, mainWindow.getContentSize())) {
          resolveFirstFrame(true);
          return;
        }
      }
    };
    void waitForFrame().catch(() => resolveFirstFrame(false));
    const painted = await firstFrame;
    waitingForFrame = false;
    globalThis.clearTimeout(timeout);
    if (disposed) return;
    if (verifyBrandFrame && !painted) dispose();
    onFirstFrame(painted);
  }).catch(fail);
  return { dispose, setLanguage, ready };
}

module.exports = { createStartupView };
