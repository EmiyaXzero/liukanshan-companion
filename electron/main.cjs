const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, shell } = require('electron');
const path = require('path');

let mainWindow = null;
let tray = null;

const isDev = !app.isPackaged;

function createWindow() {
  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width: 400,
    height: 500,
    x: screenWidth - 450,
    y: screenHeight - 550,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    hasShadow: false,
    skipTaskbar: true,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  if (isDev) {
    const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
    mainWindow.loadURL(devUrl);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

function createTray() {
  const iconSize = 16;
  const canvas = `<svg xmlns="http://www.w3.org/2000/svg" width="${iconSize}" height="${iconSize}" viewBox="0 0 ${iconSize} ${iconSize}">
    <circle cx="8" cy="8" r="7" fill="#0066FF"/>
    <text x="8" y="12" text-anchor="middle" font-size="10" fill="white" font-family="sans-serif">山</text>
  </svg>`;
  const buffer = Buffer.from(canvas);
  const icon = nativeImage.createFromBuffer(buffer);

  tray = new Tray(icon);
  tray.setToolTip('刘看山桌面伴侣');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示/隐藏',
      click: () => {
        if (mainWindow.isVisible()) {
          mainWindow.hide();
        } else {
          mainWindow.show();
        }
      },
    },
    {
      label: '置顶',
      type: 'checkbox',
      checked: true,
      click: (item) => {
        mainWindow.setAlwaysOnTop(item.checked);
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);

  tray.on('double-click', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
    }
  });
}

ipcMain.on('window:drag-start', () => {
  // handled in renderer
});

ipcMain.on('window:set-position', (event, x, y) => {
  if (mainWindow) {
    mainWindow.setPosition(Math.round(x), Math.round(y));
  }
});

ipcMain.handle('window:get-position', () => {
  if (mainWindow) {
    return mainWindow.getPosition();
  }
  return [0, 0];
});

ipcMain.on('window:set-ignore-mouse-events', (event, ignore, options) => {
  if (mainWindow) {
    mainWindow.setIgnoreMouseEvents(ignore, options || {});
  }
});

ipcMain.on('window:set-always-on-top', (event, flag) => {
  if (mainWindow) {
    mainWindow.setAlwaysOnTop(flag);
  }
});

ipcMain.on('window:resize', (event, width, height) => {
  if (mainWindow) {
    const [x, y] = mainWindow.getPosition();
    const [oldW, oldH] = mainWindow.getSize();
    const dx = oldW - width;
    mainWindow.setBounds({ x: x + dx, y, width, height });
  }
});

ipcMain.on('window:minimize', () => {
  if (mainWindow) {
    mainWindow.minimize();
  }
});

ipcMain.on('app:quit', () => {
  app.quit();
});

ipcMain.on('open:external', (event, url) => {
  if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
    shell.openExternal(url);
  }
});

ipcMain.handle('llm:chat', async (event, params) => {
  const { apiUrl, apiKey, model, messages } = params;
  try {
    let url = apiUrl;
    if (url && !url.endsWith('/chat/completions')) {
      url = url.replace(/\/+$/, '') + '/chat/completions';
    }
    console.log('[LLM] Calling:', url, 'model:', model, 'msgCount:', messages.length);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || 'deepseek-chat',
        messages,
        stream: false,
        temperature: 0.8,
        max_tokens: 1024,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      const errText = await response.text();
      console.error('[LLM] HTTP Error', response.status, errText.substring(0, 200));
      throw new Error(`API Error ${response.status}: ${errText.substring(0, 100)}`);
    }

    const data = await response.json();
    let content = data.choices[0].message.content;
    console.log('[LLM] Raw content type:', typeof content, Array.isArray(content));

    if (typeof content === 'string') {
      return content;
    }
    if (Array.isArray(content)) {
      return content
        .filter((c) => c.type === 'text')
        .map((c) => c.text)
        .join('');
    }
    if (content && typeof content === 'object' && content.text) {
      return String(content.text);
    }
    return JSON.stringify(content);
  } catch (err) {
    console.error('[LLM] Error:', err.message);
    return `[ERROR] ${err.message}`;
  }
});

ipcMain.handle('llm:chat-stream', async (event, { apiUrl, apiKey, model, messages }) => {
  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || 'deepseek-chat',
        messages,
        stream: true,
        temperature: 0.8,
        max_tokens: 1024,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`API Error ${response.status}: ${errText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        if (line.startsWith('data: ') && line !== 'data: [DONE]') {
          try {
            const json = JSON.parse(line.slice(6));
            const token = json.choices?.[0]?.delta?.content;
            if (token) {
              mainWindow.webContents.send('llm:stream-token', token);
            }
          } catch {}
        }
      }
    }
    mainWindow.webContents.send('llm:stream-done');
  } catch (err) {
    mainWindow.webContents.send('llm:stream-error', err.message);
  }
});

app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
