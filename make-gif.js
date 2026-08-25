const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

(async () => {

  // =============================
  // SETTINGS
  // =============================

  const WIDTH = 500;
  const HEIGHT = 120;

  const FPS = 30;
  const FRAME_MS = 1000 / FPS;

  const INITIAL_PAUSE = 1000; // </>
  const TYPE_DURATION = 1800; // typing
  const FINAL_PAUSE = 1500;   // final state

  const WORD = "shubhkapoor";

  // =============================
  // PATHS
  // =============================

  const root = process.cwd();

  const htmlFile = path.join(root, "index.html");
  const framesDir = path.join(root, "frames");
  const outputGif = path.join(root, "shubhkapoor.gif");

  if (!fs.existsSync(htmlFile)) {
    console.error("index.html not found.");
    process.exit(1);
  }

  if (fs.existsSync(framesDir)) {
    fs.rmSync(framesDir, {
      recursive: true,
      force: true
    });
  }

  fs.mkdirSync(framesDir);

  // =============================
  // BROWSER
  // =============================

  const browser = await chromium.launch();

  const page = await browser.newPage({
    viewport: {
      width: WIDTH,
      height: HEIGHT
    },
    deviceScaleFactor: 1
  });

  await page.goto(
    "file://" + htmlFile,
    { waitUntil: "load" }
  );

  await page.evaluate(() => document.fonts.ready);

  // =============================
  // TIMELINE
  // =============================

  const totalDuration =
    INITIAL_PAUSE +
    TYPE_DURATION +
    FINAL_PAUSE;

  const totalFrames =
    Math.ceil(totalDuration / FRAME_MS);

  console.log(
    `Rendering ${totalFrames} frames...`
  );

  // =============================
  // RENDER
  // =============================

  for (let frame = 0; frame < totalFrames; frame++) {

    const time = frame * FRAME_MS;

    await page.evaluate(
      ({ time, initial, typing, word }) => {

        const name =
          document.querySelector(".name");

        const slash =
          document.querySelector(".slash");

        // -------------------------
        // INITIAL </> STATE
        // -------------------------

        if (time < initial) {

          name.style.width = "0px";
          slash.style.display = "none";

        }

        // -------------------------
        // TYPING
        // -------------------------

        else if (time < initial + typing) {

          slash.style.display = "none";

          const progress =
            (time - initial) / typing;

          /*
            Reveal continuously instead of
            replacing the entire text node.
          */

          const visible =
            Math.min(
              word.length,
              Math.floor(
                progress * word.length
              )
            );

          /*
            Measure the exact width of the
            visible characters.
          */

          const temp =
            document.createElement("span");

          temp.style.font =
            getComputedStyle(name).font;

          temp.style.position =
            "absolute";

          temp.style.visibility =
            "hidden";

          temp.textContent =
            word.substring(0, visible);

          document.body.appendChild(temp);

          name.style.width =
            temp.getBoundingClientRect().width + "px";

          temp.remove();

        }

        // -------------------------
        // FINAL
        // -------------------------

        else {

          slash.style.display = "inline-block";

          name.style.width = "auto";

        }

      },
      {
        time,
        initial: INITIAL_PAUSE,
        typing: TYPE_DURATION,
        word: WORD
      }
    );

    await page.screenshot({
      path: path.join(
        framesDir,
        `frame-${String(frame).padStart(5, "0")}.png`
      ),
      omitBackground: true
    });
  }

  await browser.close();

  console.log(
    `${totalFrames} frames rendered.`
  );

  // =============================
  // CREATE GIF
  // =============================

  console.log("Creating GIF...");

  const frameFiles =
    fs.readdirSync(framesDir)
      .filter(file => file.endsWith(".png"))
      .sort()
      .map(file =>
        path.join(framesDir, file)
      );

  /*
    IMPORTANT:
    Background disposal clears the previous
    transparent frame. No optimization.
  */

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
  console.log("==============================");
  console.log("GIF CREATED");
  console.log("==============================");
  console.log(outputGif);
  console.log("==============================");

})();