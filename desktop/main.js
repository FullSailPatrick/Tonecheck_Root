const { app, BrowserWindow, Menu, shell } = require("electron");
const { spawn } = require("child_process");
const path = require("path");
const http = require("http");

let mainWindow = null;
let webProcess = null;

const WEB_URL = "http://localhost:3000";

function createMenu()
{
  const template =
  [
    {
      label: "ToneCheck",
      submenu:
      [
        { role: "about" },
        { type: "separator" },
        {
          label: "Quit ToneCheck",
          accelerator: "CmdOrCtrl+Q",
          click()
          {
            app.quit();
          }
        }
      ]
    },
    {
      label: "View",
      submenu:
      [
        { role: "reload" },
        { role: "forceReload" },
        { type: "separator" },
        { role: "toggleDevTools" },
        { type: "separator" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" }
      ]
    },
    {
      label: "Help",
      submenu:
      [
        {
          label: "Open ToneCheck in Browser",
          click()
          {
            shell.openExternal(WEB_URL);
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function waitForServer(url, timeoutMs)
{
  const start = Date.now();

  return new Promise((resolve, reject) =>
  {
    function ping()
    {
      const elapsed = Date.now() - start;

      if (elapsed > timeoutMs)
      {
        reject(new Error("Timed out waiting for ToneCheck server."));
        return;
      }

      http
        .get(url, (res) =>
        {
          // Any response means the server is up enough to load
          res.resume();
          resolve();
        })
        .on("error", () =>
        {
          setTimeout(ping, 300);
        });
    }

    ping();
  });
}

function startWebServer()
{
  const webDir = path.resolve(__dirname, "..", "tonecheck-web");

  // Use npm because it’s the most predictable way to run Next in dev
  const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";

  webProcess = spawn(
    npmCmd,
    [ "run", "dev" ],
    {
      cwd: webDir,
      stdio: "inherit",
      env:
      {
        ...process.env
      }
    }
  );

  webProcess.on("exit", (code, signal) =>
  {
    webProcess = null;
  });

  return waitForServer(WEB_URL, 20000);
}

function stopWebServer()
{
  if (!webProcess)
  {
    return;
  }

  try
  {
    webProcess.kill("SIGTERM");
  }
  catch
  {
    // ignore
  }

  webProcess = null;
}

function createWindow()
{
  mainWindow = new BrowserWindow(
  {
    width: 1100,
    height: 760,
    title: "ToneCheck",
    webPreferences:
    {
      contextIsolation: true
    }
  });

  mainWindow.on("closed", () =>
  {
    mainWindow = null;
  });

  createMenu();

  // Load after server is ready
  mainWindow.loadURL(WEB_URL);
}

app.whenReady().then(async () =>
{
  try
  {
    await startWebServer();
    createWindow();
  }
  catch (e)
  {
    // If the server didn’t come up, show a simple fallback page
    createWindow();
    mainWindow.loadURL(
      "data:text/plain," +
      encodeURIComponent(
        "ToneCheck failed to start.\n\n" +
        String(e?.message ?? e) +
        "\n\nTry running: cd tonecheck-web && npm run dev"
      )
    );
  }
});

app.on("before-quit", () =>
{
  stopWebServer();
});

app.on("window-all-closed", () =>
{
  // mac: common to keep app running until user quits explicitly
  if (process.platform !== "darwin")
  {
    app.quit();
  }
});

app.on("activate", () =>
{
  if (BrowserWindow.getAllWindows().length === 0)
  {
    createWindow();
  }
});