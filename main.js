const { app, BrowserWindow, Menu } = require('electron');

function createWindow() {
    const win = new BrowserWindow({
        width: 510,
        height: 510,
        useContentSize: true,
        resizable: false,
        center: true,
        webPreferences: {
            preload: __dirname + '/src/preload.js'
        }
    });

    // Remove the default application menu (hides File/Edit/View...)
    Menu.setApplicationMenu(null);

    win.loadFile('src/index.html');
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});
