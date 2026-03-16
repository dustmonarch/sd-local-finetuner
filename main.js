const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');

const BACKEND_PORT = 7860;
let mainWindow = null;
let pythonProcess = null;

// ─── Python Backend ────────────────────────────────────────────────────────

function startPythonBackend() {
  const isPackaged = app.isPackaged;
  const backendDir = isPackaged
    ? path.join(process.resourcesPath, 'backend')
    : path.join(__dirname, 'backend');
  const serverScript = path.join(backendDir, 'server.py');

  // Prefer venv python, fall back to system python3/python
  const pythonCandidates = [
    path.join(__dirname, 'venv', 'bin', 'python'),
    path.join(__dirname, 'venv', 'Scripts', 'python.exe'),
    'python3',
    'python',
  ];

  function tryNext(index) {
    if (index >= pythonCandidates.length) {
      console.error('[main] No Python found');
      return;
    }
    const py = pythonCandidates[index];
    const proc = spawn(py, [serverScript], {
      env: { ...process.env, BACKEND_PORT: String(BACKEND_PORT) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    proc.stdout.on('data', d => process.stdout.write('[py] ' + d));
    proc.stderr.on('data', d => {
      const msg = d.toString();
      // Flask emits startup info to stderr — not a real error
      if (!msg.includes('WARNING') && !msg.includes('Running on')) {
        process.stderr.write('[py-err] ' + msg);
      } else {
        process.stdout.write('[py] ' + msg);
      }
    });

    proc.on('error', () => tryNext(index + 1));
    proc.on('close', code => {
      if (code !== 0 && code !== null) {
        console.log(`[main] Python exited with code ${code}`);
      }
    });

    pythonProcess = proc;
  }

  tryNext(0);
}

// ─── Wait for backend to be ready ─────────────────────────────────────────

function waitForBackend(retries = 30, delay = 500) {
  return new Promise((resolve, reject) => {
    function attempt(n) {
      const req = http.get(`http://127.0.0.1:${BACKEND_PORT}/api/ping`, res => {
        if (res.statusCode === 200) resolve();
        else retry(n);
      });
      req.on('error', () => retry(n));
      function retry(n) {
        if (n <= 0) reject(new Error('Backend did not start'));
        else setTimeout(() => attempt(n - 1), delay);
      }
    }
    attempt(retries);
  });
}

// ─── Window ────────────────────────────────────────────────────────────────

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 960,
    height: 780,
    minWidth: 800,
    minHeight: 640,
    backgroundColor: '#0a0b0f',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, 'assets', 'icon.png'),
  });

  mainWindow.loadFile(path.join(__dirname, 'frontend', 'index.html'));

  // Open external links in browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

// ─── IPC Handlers ─────────────────────────────────────────────────────────

// File/folder picker dialogs
ipcMain.handle('dialog:openFile', async (_, opts) => {
  const result = await dialog.showOpenDialog(mainWindow, opts);
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('dialog:openDirectory', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('dialog:saveDirectory', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory'],
    buttonLabel: 'Select Output Folder',
  });
  return result.canceled ? null : result.filePaths[0];
});

// Open monitor URL in browser
ipcMain.handle('shell:openExternal', async (_, url) => {
  shell.openExternal(url);
});

// ─── App lifecycle ─────────────────────────────────────────────────────────

app.whenReady().then(async () => {
  startPythonBackend();
  try {
    await waitForBackend();
  } catch (e) {
    console.warn('[main] Backend not ready — loading anyway');
  }
  await createWindow();
});

app.on('window-all-closed', () => {
  if (pythonProcess) pythonProcess.kill();
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on('before-quit', () => {
  if (pythonProcess) pythonProcess.kill();
});
