const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

(async () => {

  // =============================
  // SETTINGS
  // =============================

  const WIDTH = 500;
  const HEIGHT = 140;

  const FPS = 30;
  const FRAME_MS = 1000 / FPS;

  // Your original GIF is ~4.3 seconds
  const DURATION = 4300;

  // =============================
  // PATHS
  // =============================

  const root = process.cwd();

  const htmlFile =
    path.join(root, "signature.html");

  const framesDir =
    path.join(root, "signature-frames");

  const outputGif =
    path.join(root, "shubhkapoor-signature.gif");

  if (!fs.existsSync(htmlFile)) {
    console.error("signature.html not found!");
    process.exit(1);
  }

  if (!fs.existsSync(path.join(root, "shubhkapoor.gif"))) {
    console.error("shubhkapoor.gif not found!");
    process.exit(1);
  }

  // =============================
  // CLEAN OLD FRAMES
  // =============================

  if (fs.existsSync(framesDir)) {
    fs.rmSync(framesDir, {
      recursive: true,
      force: true
    });
  }

  fs.mkdirSync(framesDir);

  // =============================
  // OPEN SIGNATURE
  // =============================

  const browser =
    await chromium.launch();

  const page =
    await browser.newPage({
      viewport: {
        width: WIDTH,
        height: HEIGHT
      },
      deviceScaleFactor: 1
    });

  await page.goto(
    "file://" + htmlFile,
    {
      waitUntil: "load"
    }
  );

  // Wait for GIF/image to load
  await page.waitForTimeout(200);

  // =============================
  // CAPTURE COMPLETE SIGNATURE
  // =============================

  const totalFrames =
    Math.ceil(DURATION / FRAME_MS);

  console.log(
    `Capturing ${totalFrames} frames...`
  );

  for (
    let frame = 0;
    frame < totalFrames;
    frame++
  ) {

    await page.screenshot({
      path: path.join(
        framesDir,
        `frame-${String(frame).padStart(5, "0")}.png`
      )
    });

    await page.waitForTimeout(FRAME_MS);
  }

  await browser.close();

  console.log(
    `${totalFrames} frames captured.`
  );

  // =============================
  // CREATE FINAL GIF
  // =============================

  console.log("Creating final signature GIF...");

  const frameFiles =
    fs.readdirSync(framesDir)
      .filter(file =>
        file.endsWith(".png")
      )
      .sort()
      .map(file =>
        path.join(framesDir, file)
      );

  execFileSync(
    "magick",
    [
      "-delay", "3",
      "-loop", "0",
      "-dispose", "Background",

      ...frameFiles,

      outputGif
    ],
    {
      stdio: "inherit"
    }
  );

  console.log("");
  console.log("===============================");
  console.log("FINAL SIGNATURE CREATED");
  console.log("===============================");
  console.log(outputGif);
  console.log("===============================");

})();