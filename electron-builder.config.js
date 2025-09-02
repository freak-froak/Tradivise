module.exports = {
  appId: 'com.tradecompass.desktop',
  productName: 'Trade Compass Desktop',
  copyright: 'Copyright © 2025 Trade Compass',
  
  directories: {
    output: 'dist-electron'
  },
  
  files: [
    'dist/**/*',
    'electron-main.js',
    'electron-preload.js',
    'package.json'
  ],
  
  extraResources: [
    {
      from: 'public',
      to: 'public'
    }
  ],
  
  win: {
    target: [
      {
        target: 'nsis',
        arch: ['x64', 'ia32']
      },
      {
        target: 'portable',
        arch: ['x64']
      }
    ],
    icon: 'public/favicon.ico',
    publish: null
  },
  
  mac: {
    target: [
      {
        target: 'dmg',
        arch: ['x64', 'arm64']
      }
    ],
    icon: 'public/favicon.ico',
    category: 'public.app-category.finance',
    publish: null
  },
  
  linux: {
    target: [
      {
        target: 'AppImage',
        arch: ['x64']
      },
      {
        target: 'deb',
        arch: ['x64']
      }
    ],
    icon: 'public/favicon.ico',
    category: 'Office',
    publish: null
  },
  
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true
  }
};