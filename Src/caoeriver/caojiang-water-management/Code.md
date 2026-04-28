## 项目结构

```
caojiang-water-management/
├── public/
│   └── models/
│       └── bigdad.glb           # 大坝主体模型
├── src/
│   ├── main.js                  # 应用入口
│   ├── App.vue                  # 根组件
│   ├── components/
│   │   ├── common/
│   │   │   ├── Header.vue       # 顶部导航栏
│   │   │   ├── LoadingIndicator.vue  # 加载指示器
│   │   │   └── Notification.vue # 通知组件
│   │   ├── panels/
│   │   │   ├── ControlPanel.vue # 左侧控制面板
│   │   │   ├── DataPanel.vue    # 右侧数据面板
│   │   │   ├── AlertPanel.vue   # 警报面板
│   │   │   └── ChartPanel.vue   # 图表面板
│   │   ├── controls/
│   │   │   ├── FacilityControl.vue    # 设施控制组件
│   │   │   ├── MapStyleControl.vue    # 地图样式控制
│   │   │   ├── SystemControl.vue      # 系统控制
│   │   │   └── PerformanceControl.vue # 性能控制
│   │   └── cesium/
│   │       ├── CesiumViewer.vue       # Cesium 3D视图组件
│   │       ├── WaterFacilities.vue    # 水利设施组件
│   │       └── RiverSystem.vue        # 河流系统组件
│   ├── composables/
│   │   ├── useCesium.js         # Cesium相关逻辑
│   │   ├── useWaterData.js      # 水利数据管理
│   │   ├── useMapStyles.js      # 地图样式管理
│   │   ├── usePerformance.js    # 性能控制
│   │   └── useNotifications.js  # 通知管理
│   ├── stores/
│   │   ├── index.js             # Pinia store配置
│   │   ├── cesium.js            # Cesium状态管理
│   │   ├── facilities.js        # 设施数据状态
│   │   ├── waterData.js         # 水利数据状态
│   │   └── ui.js                # UI状态管理
│   ├── utils/
│   │   ├── cesiumHelpers.js     # Cesium工具函数
│   │   ├── coordinates.js       # 坐标系统工具
│   │   ├── modelLoader.js       # 模型加载工具
│   │   └── constants.js         # 常量定义
│   └── styles/
│       ├── main.css             # 主样式文件
│       ├── cesium.css           # Cesium相关样式
│       ├── components.css       # 组件样式
│       └── variables.css        # CSS变量
├── index.html
├── package.json
├── vue.config.js                # Vue CLI配置
├── vite.config.js               # Vite配置(如果使用Vite)
└── README.md
```

## package.json

```
{
  "name": "caojiang-water-management",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "description": "曹娥江水利工程数字孪生管理系统",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext .vue,.js,.jsx,.cjs,.mjs --fix --ignore-path .gitignore"
  },
  "dependencies": {
    "vue": "^3.5.13",
    "pinia": "^2.1.7",
    "cesium": "^1.95.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.2.3",
    "vite": "^6.2.4",
    "vite-plugin-vue-devtools": "^7.7.2",
    "vite-plugin-cesium": "^1.2.22",
    "eslint": "^8.57.0",
    "eslint-plugin-vue": "^9.17.0"
  }
}
```

## vite.config.js

```
import {fileURLToPath, URL} from 'node:url'
import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import cesium from 'vite-plugin-cesium'

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        vue(),
        vueDevTools(),
        cesium() // Cesium插件，自动处理Cesium的静态资源
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        },
    },
    server: {
        port: 3000,
        open: true
    },
    build: {
        // Cesium需要大量静态资源，增加chunk大小警告阈值
        chunkSizeWarningLimit: 2000,
        rollupOptions: {
            output: {
                // 移除cesium的manualChunks配置，让vite-plugin-cesium自动处理
                manualChunks: (id) => {
                    // 只处理其他第三方库
                    if (id.includes('node_modules')) {
                        if (id.includes('vue')) {
                            return 'vue'
                        }
                        if (id.includes('pinia')) {
                            return 'pinia'
                        }
                        // 不处理cesium，让插件自动处理
                        if (id.includes('cesium')) {
                            return undefined
                        }
                        return 'vendor'
                    }
                }
            }
        }
    },
    optimizeDeps: {
        // 移除cesium的优化配置，让插件处理
        exclude: ['cesium']
    }
})
```

## index.html

```
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <link rel="icon" href="/favicon.ico">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>曹娥江水利工程数字孪生管理系统</title>
    <meta name="description" content="基于Cesium的曹娥江水利工程3D可视化管理系统">
    <style>
        /* 预加载样式，防止闪烁 */
        #app {
            width: 100vw;
            height: 100vh;
            margin: 0;
            padding: 0;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: #1a1a1a;
            color: #fff;
            overflow: hidden;
        }

        /* 加载动画 */
        .loading-container {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: linear-gradient(135deg, #0f4c75, #3282b8);
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            z-index: 9999;
        }

        .loading-spinner {
            width: 50px;
            height: 50px;
            border: 3px solid rgba(255, 255, 255, 0.3);
            border-top: 3px solid #fff;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin-bottom: 20px;
        }

        @keyframes spin {
            0% {
                transform: rotate(0deg);
            }
            100% {
                transform: rotate(360deg);
            }
        }

        .loading-text {
            color: white;
            font-size: 18px;
            text-align: center;
        }
    </style>
</head>
<body>
<div id="app">
    <!-- 初始加载动画 -->
    <div class="loading-container" id="initial-loading">
        <div class="loading-spinner"></div>
        <div class="loading-text">
            🌊 正在加载曹娥江水利工程系统...<br>
            <small style="font-size: 14px; opacity: 0.8;">Initializing Cesium 3D Engine</small>
        </div>
    </div>
</div>
<script type="module" src="/src/main.js"></script>
</body>
</html>
```

## src/main.js

```
import {createApp} from 'vue'
import {createPinia} from 'pinia'
import App from './App.vue'

// 导入样式
import './styles/main.css'

// Cesium配置
import * as Cesium from 'cesium'

// 设置Cesium Ion访问令牌
Cesium.Ion.defaultAccessToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJlMmI3ZmI1MS0xODAwLTRkYmUtOGViOS1kZDc0MmM3MTVkZmMiLCJpZCI6MzE0NDA5LCJpYXQiOjE3NTA1NzMwMTF9.MUVohrn9eYr3zuvFoAsZEHldc5-NnivhUEhsLGhrxDM'

// 创建Vue应用
const app = createApp(App)

// 创建Pinia store
const pinia = createPinia()

// 注册插件
app.use(pinia)

// 挂载应用
app.mount('#app')

// 隐藏初始加载动画
setTimeout(() => {
    const loadingElement = document.getElementById('initial-loading')
    if (loadingElement) {
        loadingElement.style.opacity = '0'
        loadingElement.style.transition = 'opacity 0.5s ease'
        setTimeout(() => {
            loadingElement.style.display = 'none'
        }, 500)
    }
}, 1000)

console.log('🌊 曹娥江水利工程数字孪生管理系统已启动')
```

## src/App.vue

```
<template>
  <div id="app" class="app-container">
    <!-- 顶部导航栏 -->
    <Header/>

    <!-- 主要内容区域 -->
    <main class="main-content">
      <!-- Cesium 3D视图 - 完全填充 -->
      <CesiumViewer/>

      <!-- 左侧控制面板 -->
      <ControlPanel/>

      <!-- 右侧数据面板 -->
      <DataPanel/>
    </main>

    <!-- 全局通知组件 -->
    <Notification/>

    <!-- 加载指示器 -->
    <LoadingIndicator/>
  </div>
</template>

<script>
import {onMounted, onUnmounted} from 'vue'
import {useUIStore} from '@/stores/ui'
import {useWaterDataStore} from '@/stores/waterData'

// 导入组件
import Header from '@/components/common/Header.vue'
import CesiumViewer from '@/components/cesium/CesiumViewer.vue'
import ControlPanel from '@/components/panels/ControlPanel.vue'
import DataPanel from '@/components/panels/DataPanel.vue'
import Notification from '@/components/common/Notification.vue'
import LoadingIndicator from '@/components/common/LoadingIndicator.vue'

export default {
  name: 'App',
  components: {
    Header,
    CesiumViewer,
    ControlPanel,
    DataPanel,
    Notification,
    LoadingIndicator
  },
  setup() {
    const uiStore = useUIStore()
    const waterDataStore = useWaterDataStore()

    // 组件挂载时的初始化
    onMounted(() => {
      console.log('🎯 应用已挂载，开始初始化系统')

      // 启动实时数据更新
      waterDataStore.startRealTimeUpdate()

      // 添加键盘快捷键
      document.addEventListener('keydown', handleKeydown)

      // 添加窗口大小变化监听
      window.addEventListener('resize', handleResize)
    })

    // 组件卸载时的清理
    onUnmounted(() => {
      // 停止实时数据更新
      waterDataStore.stopRealTimeUpdate()

      // 移除事件监听
      document.removeEventListener('keydown', handleKeydown)
      window.removeEventListener('resize', handleResize)
    })

    // 键盘快捷键处理
    const handleKeydown = (event) => {
      switch (event.key) {
        case 'F11':
          event.preventDefault()
          uiStore.toggleFullscreen()
          break
        case 'Escape':
          if (uiStore.isFullscreen) {
            uiStore.toggleFullscreen()
          }
          break
        case 'h':
          if (event.ctrlKey) {
            event.preventDefault()
            uiStore.toggleControlPanel()
          }
          break
      }
    }

    // 窗口大小变化处理
    const handleResize = () => {
      uiStore.updateViewportSize({
        width: window.innerWidth,
        height: window.innerHeight
      })
    }

    return {
      // 导出store以便模板使用
      uiStore,
      waterDataStore
    }
  }
}
</script>

<style scoped>
.app-container {
  width: 100vw;
  height: 100vh;
  margin: 0;
  padding: 0;
  overflow: hidden;
  position: relative;
  background: #1a1a1a;
  color: #fff;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

.main-content {
  position: absolute;
  top: 60px; /* Header高度 */
  left: 0;
  right: 0;
  bottom: 0; /* 直接到底部，没有间隙 */
  width: 100%;
  overflow: hidden;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .main-content {
    top: 50px; /* 移动设备header更小 */
  }
}
</style>
```

## src/styles/main.css

```
/* 导入CSS变量 */
@import './variables.css';

/* 重置样式 */
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

html, body {
    width: 100%;
    height: 100%;
    overflow: hidden;
    margin: 0;
    padding: 0;
}

body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: #1a1a1a; /* 确保背景是深色 */
    color: #fff;
    line-height: 1.6;
}

#app {
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    margin: 0;
    padding: 0;
    position: relative;
}

/* 滚动条样式 */
::-webkit-scrollbar {
    width: 6px;
    height: 6px;
}

::-webkit-scrollbar-track {
    background: var(--bg-secondary);
    border-radius: 3px;
}

::-webkit-scrollbar-thumb {
    background: var(--accent-primary);
    border-radius: 3px;
    opacity: 0.6;
}

::-webkit-scrollbar-thumb:hover {
    background: var(--accent-primary);
    opacity: 0.8;
}

/* 通用按钮样式 */
.btn {
    padding: 8px 16px;
    border: none;
    border-radius: 6px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.3s ease;
    background: var(--btn-primary);
    color: white;
    display: inline-flex;
    align-items: center;
    gap: 6px;
}

.btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.btn:active {
    transform: translateY(0);
}

.btn.active {
    background: var(--accent-success);
    box-shadow: 0 2px 8px rgba(76, 175, 80, 0.4);
}

.btn.active::after {
    content: '✓';
    margin-left: auto;
    font-weight: bold;
}

/* 面板通用样式 */
.panel {
    background: var(--panel-bg);
    border-radius: var(--border-radius);
    padding: var(--spacing-lg);
    backdrop-filter: blur(10px);
    border: 1px solid var(--border-color);
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
}

.panel-title {
    font-size: 16px;
    font-weight: 600;
    margin-bottom: var(--spacing-md);
    color: var(--accent-primary);
    border-bottom: 2px solid var(--accent-primary);
    padding-bottom: var(--spacing-xs);
    display: flex;
    align-items: center;
    gap: var(--spacing-xs);
}

.panel-section {
    margin-bottom: var(--spacing-lg);
}

.panel-section:last-child {
    margin-bottom: 0;
}

/* 数据项样式 */
.data-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: var(--spacing-sm) 0;
    border-bottom: 1px solid var(--border-color);
}

.data-item:last-child {
    border-bottom: none;
}

.data-label {
    color: var(--text-secondary);
    font-size: 14px;
}

.data-value {
    font-size: 16px;
    font-weight: 600;
    color: var(--accent-primary);
}

/* 设施项样式 */
.facility-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: var(--spacing-sm) var(--spacing-md);
    margin: var(--spacing-xs) 0;
    background: var(--bg-secondary);
    border-radius: var(--border-radius);
    cursor: pointer;
    transition: all 0.3s ease;
    border-left: 3px solid transparent;
}

.facility-item:hover {
    background: var(--bg-hover);
    border-left-color: var(--accent-primary);
    transform: translateX(2px);
}

.facility-name {
    font-weight: 500;
}

/* 状态指示器 */
.status {
    font-size: 12px;
    padding: 2px 8px;
    border-radius: 10px;
    font-weight: 500;
}

.status.normal {
    background: var(--status-success);
    color: white;
}

.status.warning {
    background: var(--status-warning);
    color: white;
}

.status.danger {
    background: var(--status-danger);
    color: white;
}

/* 动画效果 */
@keyframes pulse {
    0% {
        opacity: 1;
    }
    50% {
        opacity: 0.5;
    }
    100% {
        opacity: 1;
    }
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

@keyframes slideIn {
    from {
        transform: translateX(-100%);
    }
    to {
        transform: translateX(0);
    }
}

.fade-in {
    animation: fadeIn 0.5s ease;
}

.slide-in {
    animation: slideIn 0.3s ease;
}

.pulse {
    animation: pulse 2s infinite;
}

/* 响应式设计 */
@media (max-width: 1200px) {
    .panel {
        padding: var(--spacing-md);
    }
}

@media (max-width: 768px) {
    .panel {
        padding: var(--spacing-sm);
        border-radius: var(--spacing-xs);
    }

    .panel-title {
        font-size: 14px;
    }

    .btn {
        padding: 6px 12px;
        font-size: 12px;
    }
}

/* 工具类 */
.text-center {
    text-align: center;
}

.text-left {
    text-align: left;
}

.text-right {
    text-align: right;
}

.mb-0 {
    margin-bottom: 0;
}

.mb-1 {
    margin-bottom: var(--spacing-xs);
}

.mb-2 {
    margin-bottom: var(--spacing-sm);
}

.mb-3 {
    margin-bottom: var(--spacing-md);
}

.mb-4 {
    margin-bottom: var(--spacing-lg);
}

.hidden {
    display: none;
}

.visible {
    display: block;
}

/* 特殊效果 */
.glass-effect {
    background: rgba(255, 255, 255, 0.1);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.2);
}
```

## src/styles/variables.css

```
:root {
    /* 主题颜色 */
    --primary-color: #0f4c75;
    --secondary-color: #3282b8;
    --accent-primary: #64b5f6;
    --accent-secondary: #81c784;
    --accent-success: #4CAF50;
    --accent-warning: #FF9800;
    --accent-danger: #F44336;

    /* 背景颜色 */
    --bg-primary: #1a1a1a;
    --bg-secondary: rgba(255, 255, 255, 0.05);
    --bg-hover: rgba(255, 255, 255, 0.1);
    --bg-active: rgba(255, 255, 255, 0.15);

    /* 面板背景 */
    --panel-bg: rgba(0, 0, 0, 0.85);
    --panel-header-bg: linear-gradient(135deg, #0f4c75, #3282b8);

    /* 文字颜色 */
    --text-primary: #ffffff;
    --text-secondary: #bbbbbb;
    --text-muted: #888888;
    --text-inverse: #000000;

    /* 边框和分割线 */
    --border-color: rgba(255, 255, 255, 0.1);
    --border-color-light: rgba(255, 255, 255, 0.05);
    --border-color-strong: rgba(255, 255, 255, 0.2);

    /* 按钮颜色 */
    --btn-primary: linear-gradient(135deg, #667eea, #764ba2);
    --btn-secondary: linear-gradient(135deg, #667eea, #764ba2);
    --btn-success: linear-gradient(135deg, #4CAF50, #45a049);
    --btn-warning: linear-gradient(135deg, #FF9800, #F57C00);
    --btn-danger: linear-gradient(135deg, #F44336, #D32F2F);

    /* 状态颜色 */
    --status-success: #4CAF50;
    --status-warning: #FF9800;
    --status-danger: #F44336;
    --status-info: #2196F3;

    /* 间距 */
    --spacing-xs: 4px;
    --spacing-sm: 8px;
    --spacing-md: 16px;
    --spacing-lg: 24px;
    --spacing-xl: 32px;

    /* 圆角 */
    --border-radius: 8px;
    --border-radius-sm: 4px;
    --border-radius-lg: 12px;

    /* 阴影 */
    --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.12);
    --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.15);
    --shadow-lg: 0 10px 25px rgba(0, 0, 0, 0.2);
    --shadow-xl: 0 20px 40px rgba(0, 0, 0, 0.3);

    /* 过渡动画 */
    --transition-fast: 0.15s ease;
    --transition-normal: 0.3s ease;
    --transition-slow: 0.5s ease;

    /* Z-index层级 */
    --z-dropdown: 1000;
    --z-modal: 1050;
    --z-notification: 1100;
    --z-tooltip: 1200;

    /* 面板尺寸 */
    --header-height: 60px;
    --header-height-mobile: 50px;
    --control-panel-width: 320px;
    --data-panel-width: 300px;
    --chart-panel-height: 200px;

    /* Cesium相关 */
    --cesium-bg: #0a0a0a;
    --cesium-ui-bg: rgba(0, 0, 0, 0.7);

    /* 水利设施颜色 */
    --dam-primary: #2E4057;
    --dam-secondary: #4A90A4;
    --gate-primary: #FF6B35;
    --gate-secondary: #F7931E;
    --reservoir-primary: #1E88E5;
    --reservoir-secondary: #42A5F5;
    --monitoring-primary: #4CAF50;
    --monitoring-secondary: #66BB6A;

    /* 水流和水位颜色 */
    --water-flow: #00BCD4;
    --water-level-low: #4CAF50;
    --water-level-normal: #2196F3;
    --water-level-high: #FF9800;
    --water-level-danger: #F44336;

    /* 图表颜色 */
    --chart-primary: #64b5f6;
    --chart-secondary: #81c784;
    --chart-grid: #333333;
    --chart-text: #ffffff;
}

/* 深色主题变量 */
[data-theme="dark"] {
    --bg-primary: #0d1117;
    --bg-secondary: rgba(255, 255, 255, 0.03);
    --panel-bg: rgba(0, 0, 0, 0.9);
    --text-primary: #f0f6fc;
    --text-secondary: #8b949e;
}

/* 浅色主题变量 */
[data-theme="light"] {
    --bg-primary: #ffffff;
    --bg-secondary: rgba(0, 0, 0, 0.05);
    --panel-bg: rgba(255, 255, 255, 0.9);
    --text-primary: #24292f;
    --text-secondary: #656d76;
    --border-color: rgba(0, 0, 0, 0.1);
}

/* 响应式断点 */
@media (max-width: 1200px) {
    :root {
        --control-panel-width: 280px;
        --data-panel-width: 260px;
    }
}

@media (max-width: 768px) {
    :root {
        --header-height: var(--header-height-mobile);
        --control-panel-width: 100%;
        --data-panel-width: 100%;
        --spacing-lg: 16px;
        --spacing-xl: 24px;
    }
}

@media (max-width: 480px) {
    :root {
        --spacing-md: 12px;
        --spacing-lg: 16px;
        --border-radius: 6px;
    }
}
```

## src/stores/index.js

```
import {createPinia} from 'pinia'

// 创建pinia实例
const pinia = createPinia()

// 开发环境下启用调试
if (import.meta.env.DEV) {
    pinia.use(({store}) => {
        store.$subscribe((mutation, state) => {
            console.log(`[${store.$id}] ${mutation.type}:`, mutation.payload)
        })
    })
}

export default pinia
```

## src/stores/ui.js

```
import {defineStore} from 'pinia'
import {ref, reactive} from 'vue'

export const useUIStore = defineStore('ui', () => {
    // 响应式状态
    const isLoading = ref(false)
    const loadingText = ref('正在加载...')
    const isFullscreen = ref(false)

    // 面板显示状态
    const panels = reactive({
        control: true,
        data: true,
        chart: true,
        alert: false
    })

    // 通知系统
    const notifications = ref([])

    // 视口尺寸
    const viewport = reactive({
        width: window.innerWidth,
        height: window.innerHeight
    })

    // 当前地图样式
    const currentMapStyle = ref('osm')
    const mapStyleName = ref('标准地图')

    // 性能模式
    const isPerformanceMode = ref(true)
    const isPaused = ref(false)

    // Actions
    const setLoading = (loading, text = '正在加载...') => {
        isLoading.value = loading
        loadingText.value = text
    }

    const togglePanel = (panelName) => {
        if (panels.hasOwnProperty(panelName)) {
            panels[panelName] = !panels[panelName]
        }
    }

    const toggleControlPanel = () => togglePanel('control')
    const toggleDataPanel = () => togglePanel('data')
    const toggleChartPanel = () => togglePanel('chart')
    const toggleAlertPanel = () => togglePanel('alert')

    const showAlert = () => {
        panels.alert = true
    }

    const hideAlert = () => {
        panels.alert = false
    }

    const toggleFullscreen = () => {
        isFullscreen.value = !isFullscreen.value
        if (isFullscreen.value) {
            document.documentElement.requestFullscreen?.()
        } else {
            document.exitFullscreen?.()
        }
    }

    const addNotification = (notification) => {
        const id = Date.now()
        notifications.value.push({
            id,
            type: 'info',
            duration: 3000,
            ...notification
        })

        // 自动移除通知
        setTimeout(() => {
            removeNotification(id)
        }, notification.duration || 3000)

        return id
    }

    const removeNotification = (id) => {
        const index = notifications.value.findIndex(n => n.id === id)
        if (index > -1) {
            notifications.value.splice(index, 1)
        }
    }

    const updateViewportSize = (size) => {
        viewport.width = size.width
        viewport.height = size.height
    }

    const setMapStyle = (style, name) => {
        currentMapStyle.value = style
        mapStyleName.value = name
    }

    const togglePerformanceMode = () => {
        isPerformanceMode.value = !isPerformanceMode.value
        addNotification({
            type: 'success',
            message: `已切换到${isPerformanceMode.value ? '节能' : '正常'}模式`,
            duration: 2000
        })
    }

    const togglePause = () => {
        isPaused.value = !isPaused.value
        addNotification({
            type: isPaused.value ? 'warning' : 'success',
            message: isPaused.value ? '已暂停渲染' : '已恢复渲染',
            duration: 2000
        })
    }

    return {
        // 状态
        isLoading,
        loadingText,
        isFullscreen,
        panels,
        notifications,
        viewport,
        currentMapStyle,
        mapStyleName,
        isPerformanceMode,
        isPaused,

        // Actions
        setLoading,
        togglePanel,
        toggleControlPanel,
        toggleDataPanel,
        toggleChartPanel,
        toggleAlertPanel,
        showAlert,
        hideAlert,
        toggleFullscreen,
        addNotification,
        removeNotification,
        updateViewportSize,
        setMapStyle,
        togglePerformanceMode,
        togglePause
    }
})
```

## src/stores/waterData.js

```
import {defineStore} from 'pinia'
import {ref, reactive, computed} from 'vue'

export const useWaterDataStore = defineStore('waterData', () => {
    // 实时数据更新定时器
    let updateTimer = null

    // 基础水利数据
    const waterData = reactive({
        waterLevel: 23.5,      // 水库水位 (m)
        inflow: 145,           // 入库流量 (m³/s)
        outflow: 128,          // 出库流量 (m³/s)
        gateOpening: 65,       // 闸门开度 (%)
        waterQuality: '优',     // 水质状况
        rainfall: 2.3,         // 降雨量 (mm)
        temperature: 22.5,     // 水温 (°C)
        turbidity: 1.2         // 浊度 (NTU)
    })

    // 设施状态
    const facilities = reactive({
        damStart: {name: '水坝起点', status: 'normal', lastCheck: new Date()},
        damEnd: {name: '水坝终点', status: 'normal', lastCheck: new Date()},
        gate1: {name: '1号闸门', status: 'normal', lastCheck: new Date()},
        gate2: {name: '2号闸门', status: 'warning', lastCheck: new Date()},
        gate3: {name: '3号闸门', status: 'normal', lastCheck: new Date()},
        gate4: {name: '4号闸门', status: 'normal', lastCheck: new Date()},
        gate5: {name: '5号闸门', status: 'normal', lastCheck: new Date()}
    })

    // 历史数据（用于图表显示）
    const historicalData = ref([])

    // 警报系统
    const alerts = ref([
        {
            id: 1,
            type: 'warning',
            icon: '🔧',
            message: '2号闸站正在进行例行维护',
            timestamp: new Date(),
            active: true
        }
    ])

    // 系统状态
    const systemStatus = reactive({
        overall: 'normal',
        lastUpdate: new Date(),
        uptime: '99.8%',
        connectedDevices: 24,
        dataIntegrity: 98.5
    })

    // 计算属性
    const waterLevelStatus = computed(() => {
        const level = waterData.waterLevel
        if (level < 20) return 'low'
        if (level > 25) return 'high'
        if (level > 27) return 'danger'
        return 'normal'
    })

    const flowBalance = computed(() => {
        return waterData.inflow - waterData.outflow
    })

    const criticalAlerts = computed(() => {
        return alerts.value.filter(alert =>
            alert.active && (alert.type === 'danger' || alert.type === 'critical')
        )
    })

    const facilitiesWithIssues = computed(() => {
        return Object.entries(facilities).filter(([_, facility]) =>
            facility.status !== 'normal'
        )
    })

    // Actions
    const updateRealTimeData = () => {
        // 模拟实时数据变化
        waterData.waterLevel = parseFloat((23.0 + Math.random() * 1.0).toFixed(1))
        waterData.inflow = Math.floor(140 + Math.random() * 20)
        waterData.outflow = Math.floor(120 + Math.random() * 20)
        waterData.gateOpening = Math.floor(60 + Math.random() * 20)
        waterData.rainfall = parseFloat((2.0 + Math.random() * 0.6).toFixed(1))
        waterData.temperature = parseFloat((20 + Math.random() * 5).toFixed(1))
        waterData.turbidity = parseFloat((1.0 + Math.random() * 0.5).toFixed(1))

        // 更新历史数据
        const now = new Date()
        historicalData.value.push({
            timestamp: now,
            waterLevel: waterData.waterLevel,
            inflow: waterData.inflow,
            outflow: waterData.outflow
        })

        // 保持历史数据在合理范围内（最近24小时）
        if (historicalData.value.length > 144) { // 10分钟一个点，24小时144个点
            historicalData.value.shift()
        }

        // 更新系统状态
        systemStatus.lastUpdate = now
    }

    const startRealTimeUpdate = () => {
        if (updateTimer) return

        console.log('🔄 启动实时数据更新')
        updateTimer = setInterval(updateRealTimeData, 2000) // 每2秒更新一次

        // 立即执行一次
        updateRealTimeData()
    }

    const stopRealTimeUpdate = () => {
        if (updateTimer) {
            clearInterval(updateTimer)
            updateTimer = null
            console.log('⏹️ 停止实时数据更新')
        }
    }

    const addAlert = (alert) => {
        const newAlert = {
            id: Date.now(),
            timestamp: new Date(),
            active: true,
            ...alert
        }
        alerts.value.push(newAlert)
        return newAlert.id
    }

    const removeAlert = (alertId) => {
        const index = alerts.value.findIndex(alert => alert.id === alertId)
        if (index > -1) {
            alerts.value.splice(index, 1)
        }
    }

    const updateFacilityStatus = (facilityKey, status) => {
        if (facilities[facilityKey]) {
            facilities[facilityKey].status = status
            facilities[facilityKey].lastCheck = new Date()
        }
    }

    const simulateFlood = () => {
        // 模拟洪水场景
        waterData.waterLevel = 26.8
        waterData.inflow = 320
        waterData.rainfall = 45.2

        // 添加洪水警报
        addAlert({
            type: 'danger',
            icon: '⚠️',
            message: '水位超过警戒线，建议立即开启泄洪闸'
        })

        addAlert({
            type: 'warning',
            icon: '🌧️',
            message: '上游降雨量剧增，预计2小时内到达洪峰'
        })

        // 10秒后恢复正常
        setTimeout(() => {
            waterData.waterLevel = 23.5
            waterData.inflow = 145
            waterData.rainfall = 2.3

            // 清除警报
            alerts.value = alerts.value.filter(alert =>
                !(alert.message.includes('水位超过') || alert.message.includes('降雨量'))
            )
        }, 10000)
    }

    const generateReport = () => {
        const report = {
            timestamp: new Date(),
            systemStatus: systemStatus.overall,
            avgWaterLevel: historicalData.value.reduce((sum, item) => sum + item.waterLevel, 0) / historicalData.value.length || 0,
            totalInflow: historicalData.value.reduce((sum, item) => sum + item.inflow, 0),
            gateOperations: Math.floor(Math.random() * 10) + 5,
            powerGeneration: Math.floor(Math.random() * 500) + 1000,
            waterDispatched: Math.floor(Math.random() * 5000) + 15000
        }

        console.log('📊 运行报告已生成:', report)
        return report
    }

    // 初始化历史数据
    const initializeHistoricalData = () => {
        const now = new Date()
        for (let i = 23; i >= 0; i--) {
            const timestamp = new Date(now.getTime() - i * 60 * 60 * 1000) // 每小时一个点
            historicalData.value.push({
                timestamp,
                waterLevel: 23 + Math.sin(i * Math.PI / 12) * 0.5 + Math.random() * 0.2,
                inflow: 140 + Math.random() * 20,
                outflow: 120 + Math.random() * 20
            })
        }
    }

    // 初始化
    initializeHistoricalData()

    return {
        // 状态
        waterData,
        facilities,
        historicalData,
        alerts,
        systemStatus,

        // 计算属性
        waterLevelStatus,
        flowBalance,
        criticalAlerts,
        facilitiesWithIssues,

        // Actions
        updateRealTimeData,
        startRealTimeUpdate,
        stopRealTimeUpdate,
        addAlert,
        removeAlert,
        updateFacilityStatus,
        simulateFlood,
        generateReport
    }
})
```

## src/components/common/Header.vue

```
<template>
  <header class="header">
    <div class="header-left">
      <h1 class="title">
        🌊 曹娥江水利工程数字孪生管理系统
      </h1>
    </div>

    <div class="header-right">
      <!-- 系统状态指示器 -->
      <div class="status-indicator">
        <div
            class="status-dot"
            :class="{
            'pulse': systemStatus.overall === 'normal',
            'warning': systemStatus.overall === 'warning',
            'danger': systemStatus.overall === 'danger'
          }"
        ></div>
        <span class="status-text">
          {{ getStatusText() }}
        </span>
      </div>

      <!-- 当前时间 -->
      <div class="time-indicator">
        <span class="time-text">{{ currentTime }}</span>
      </div>

      <!-- 快捷操作按钮 -->
      <div class="quick-actions">
        <button
            class="action-btn"
            @click="toggleFullscreen"
            :title="isFullscreen ? '退出全屏' : '进入全屏'"
        >
          {{ isFullscreen ? '🔲' : '⛶' }}
        </button>

        <button
            class="action-btn"
            @click="togglePerformanceMode"
            :title="isPerformanceMode ? '切换到正常模式' : '切换到节能模式'"
        >
          {{ isPerformanceMode ? '🔥' : '⚡' }}
        </button>

        <button
            class="action-btn"
            @click="refreshSystem"
            title="刷新系统"
        >
          🔄
        </button>
      </div>
    </div>
  </header>
</template>

<script>
import {ref, computed, onMounted, onUnmounted} from 'vue'
import {useUIStore} from '@/stores/ui'
import {useWaterDataStore} from '@/stores/waterData'

export default {
  name: 'Header',
  setup() {
    const uiStore = useUIStore()
    const waterDataStore = useWaterDataStore()

    // 当前时间
    const currentTime = ref('')
    let timeTimer = null

    // 计算属性
    const isFullscreen = computed(() => uiStore.isFullscreen)
    const isPerformanceMode = computed(() => uiStore.isPerformanceMode)
    const systemStatus = computed(() => waterDataStore.systemStatus)

    // 更新时间
    const updateTime = () => {
      currentTime.value = new Date().toLocaleTimeString('zh-CN', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
    }

    // 获取状态文本
    const getStatusText = () => {
      switch (systemStatus.value.overall) {
        case 'normal':
          return '系统正常运行'
        case 'warning':
          return '系统警告状态'
        case 'danger':
          return '系统异常'
        default:
          return '系统状态未知'
      }
    }

    // 切换全屏
    const toggleFullscreen = () => {
      uiStore.toggleFullscreen()
    }

    // 切换性能模式
    const togglePerformanceMode = () => {
      uiStore.togglePerformanceMode()
    }

    // 刷新系统
    const refreshSystem = () => {
      uiStore.addNotification({
        type: 'info',
        message: '正在刷新系统数据...',
        duration: 2000
      })

      // 模拟刷新
      setTimeout(() => {
        waterDataStore.updateRealTimeData()
        uiStore.addNotification({
          type: 'success',
          message: '系统数据已更新',
          duration: 2000
        })
      }, 1000)
    }

    // 生命周期
    onMounted(() => {
      updateTime()
      timeTimer = setInterval(updateTime, 1000)
    })

    onUnmounted(() => {
      if (timeTimer) {
        clearInterval(timeTimer)
      }
    })

    return {
      currentTime,
      isFullscreen,
      isPerformanceMode,
      systemStatus,
      getStatusText,
      toggleFullscreen,
      togglePerformanceMode,
      refreshSystem
    }
  }
}
</script>

<style scoped>
.header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: var(--header-height);
  background: var(--panel-header-bg);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--spacing-lg);
  z-index: var(--z-dropdown);
  box-shadow: var(--shadow-md);
  backdrop-filter: blur(10px);
}

.header-left .title {
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
  white-space: nowrap;
}

.header-right {
  display: flex;
  gap: var(--spacing-md);
  align-items: center;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  background: rgba(255, 255, 255, 0.1);
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: 15px;
  font-size: 12px;
  white-space: nowrap;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--status-success);
  transition: all var(--transition-normal);
}

.status-dot.pulse {
  animation: pulse 2s infinite;
}

.status-dot.warning {
  background: var(--status-warning);
}

.status-dot.danger {
  background: var(--status-danger);
}

.status-text {
  color: var(--text-primary);
  font-weight: 500;
}

.time-indicator {
  background: rgba(255, 255, 255, 0.1);
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--border-radius);
  font-family: 'Courier New', monospace;
}

.time-text {
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 600;
}

.quick-actions {
  display: flex;
  gap: var(--spacing-xs);
}

.action-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: var(--border-radius);
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
  font-size: 14px;
  cursor: pointer;
  transition: all var(--transition-normal);
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}

.action-btn:active {
  transform: translateY(0);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .header {
    height: var(--header-height-mobile);
    padding: 0 var(--spacing-md);
  }

  .header-left .title {
    font-size: 16px;
  }

  .header-right {
    gap: var(--spacing-sm);
  }

  .status-indicator,
  .time-indicator {
    padding: var(--spacing-xs);
    font-size: 11px;
  }

  .action-btn {
    width: 28px;
    height: 28px;
    font-size: 12px;
  }
}

@media (max-width: 480px) {
  .header-left .title {
    font-size: 14px;
  }

  .status-text {
    display: none;
  }
}
</style>
```

## src/components/common/LoadingIndicator.vue

```
<template>
  <Transition name="fade">
    <div v-if="isLoading" class="loading-overlay">
      <div class="loading-content">
        <div class="loading-spinner"></div>
        <div class="loading-text">{{ loadingText }}</div>
        <div class="loading-progress" v-if="showProgress">
          <div class="progress-bar">
            <div
                class="progress-fill"
                :style="{ width: `${progress}%` }"
            ></div>
          </div>
          <div class="progress-text">{{ progress }}%</div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script>
import {computed} from 'vue'
import {useUIStore} from '@/stores/ui'

export default {
  name: 'LoadingIndicator',
  props: {
    showProgress: {
      type: Boolean,
      default: false
    },
    progress: {
      type: Number,
      default: 0
    }
  },
  setup() {
    const uiStore = useUIStore()

    const isLoading = computed(() => uiStore.isLoading)
    const loadingText = computed(() => uiStore.loadingText)

    return {
      isLoading,
      loadingText
    }
  }
}
</script>

<style scoped>
.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: var(--z-modal);
  backdrop-filter: blur(5px);
}

.loading-content {
  text-align: center;
  color: var(--text-primary);
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 3px solid rgba(255, 255, 255, 0.3);
  border-top: 3px solid var(--accent-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto var(--spacing-md);
}

.loading-text {
  font-size: 18px;
  font-weight: 500;
  margin-bottom: var(--spacing-md);
}

.loading-progress {
  width: 200px;
  margin: 0 auto;
}

.progress-bar {
  width: 100%;
  height: 4px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 2px;
  overflow: hidden;
  margin-bottom: var(--spacing-xs);
}

.progress-fill {
  height: 100%;
  background: var(--accent-primary);
  border-radius: 2px;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 12px;
  color: var(--text-secondary);
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
```

## src/components/common/Notification.vue

```
<template>
  <Teleport to="body">
    <div class="notification-container">
      <TransitionGroup name="notification" tag="div">
        <div
            v-for="notification in notifications"
            :key="notification.id"
            :class="['notification', `notification-${notification.type}`]"
            @click="removeNotification(notification.id)"
        >
          <div class="notification-icon">
            {{ getIcon(notification.type) }}
          </div>
          <div class="notification-content">
            <div class="notification-title" v-if="notification.title">
              {{ notification.title }}
            </div>
            <div class="notification-message">
              {{ notification.message }}
            </div>
          </div>
          <div class="notification-close">×</div>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script>
import {computed} from 'vue'
import {useUIStore} from '@/stores/ui'

export default {
  name: 'Notification',
  setup() {
    const uiStore = useUIStore()

    const notifications = computed(() => uiStore.notifications)

    const getIcon = (type) => {
      const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
      }
      return icons[type] || icons.info
    }

    const removeNotification = (id) => {
      uiStore.removeNotification(id)
    }

    return {
      notifications,
      getIcon,
      removeNotification
    }
  }
}
</script>

<style scoped>
.notification-container {
  position: fixed;
  top: 80px;
  right: var(--spacing-lg);
  z-index: var(--z-notification);
  pointer-events: none;
}

.notification {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-sm);
  min-width: 300px;
  max-width: 400px;
  padding: var(--spacing-md);
  margin-bottom: var(--spacing-sm);
  border-radius: var(--border-radius);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  cursor: pointer;
  pointer-events: auto;
  transition: all var(--transition-normal);
}

.notification:hover {
  transform: translateX(-5px);
}

.notification-success {
  background: rgba(76, 175, 80, 0.9);
  border-left: 4px solid var(--status-success);
}

.notification-error {
  background: rgba(244, 67, 54, 0.9);
  border-left: 4px solid var(--status-danger);
}

.notification-warning {
  background: rgba(255, 152, 0, 0.9);
  border-left: 4px solid var(--status-warning);
}

.notification-info {
  background: rgba(33, 150, 243, 0.9);
  border-left: 4px solid var(--status-info);
}

.notification-icon {
  font-size: 18px;
  flex-shrink: 0;
}

.notification-content {
  flex: 1;
}

.notification-title {
  font-weight: 600;
  margin-bottom: var(--spacing-xs);
  color: var(--text-primary);
}

.notification-message {
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.4;
}

.notification-close {
  font-size: 18px;
  font-weight: bold;
  color: var(--text-primary);
  opacity: 0.7;
  cursor: pointer;
  flex-shrink: 0;
}

.notification-close:hover {
  opacity: 1;
}

/* 动画效果 */
.notification-enter-active {
  transition: all 0.3s ease;
}

.notification-leave-active {
  transition: all 0.3s ease;
}

.notification-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.notification-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

.notification-move {
  transition: transform 0.3s ease;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .notification-container {
    top: 60px;
    right: var(--spacing-md);
    left: var(--spacing-md);
  }

  .notification {
    min-width: auto;
    max-width: none;
  }
}
</style>
```

## src/components/cesium/CesiumViewer.vue

```
<template>
  <div class="cesium-container">
    <div id="cesiumContainer" ref="cesiumContainer"></div>

    <!-- 自定义信息框 -->
    <div
        v-if="customInfoBox.show"
        class="custom-info-box"
        :style="customInfoBox.style"
    >
      <div class="info-box-header">
        <h4>{{ customInfoBox.title }}</h4>
        <button @click="closeCustomInfoBox" class="close-btn">×</button>
      </div>
      <div class="info-box-content" v-html="customInfoBox.content"></div>
    </div>

    <div v-if="isInitializing" class="cesium-loading">
      <div class="loading-spinner"></div>
      <div class="loading-text">正在初始化 Cesium 3D 引擎...</div>
    </div>
  </div>
</template>

<script>
import {ref, onMounted, onUnmounted, watch, nextTick, reactive} from 'vue'
import * as Cesium from 'cesium'
import {useUIStore} from '@/stores/ui'
import {useCesiumStore} from '@/stores/cesium'
import {useWaterDataStore} from '@/stores/waterData'

export default {
  name: 'CesiumViewer',
  setup() {
    const cesiumContainer = ref(null)
    const isInitializing = ref(true)
    const uiStore = useUIStore()
    const cesiumStore = useCesiumStore()
    const waterDataStore = useWaterDataStore()

    let viewer = null

    // 自定义信息框状态
    const customInfoBox = reactive({
      show: false,
      title: '',
      content: '',
      style: {
        left: '0px',
        top: '0px'
      }
    })

    // 曹娥江流域关键坐标点
    const locations = {
      damStart: {lon: 120.734882, lat: 30.231245, name: '水坝起点'},
      damEnd: {lon: 120.740008, lat: 30.226421, name: '水坝终点'},
      // 沿水坝的闸门端点
      gate1: {lon: 120.735996, lat: 30.230256, name: '1号闸门'},
      gate2: {lon: 120.736805, lat: 30.229281, name: '2号闸门'},
      gate3: {lon: 120.737529, lat: 30.228610, name: '3号闸门'},
      gate4: {lon: 120.738219, lat: 30.227945, name: '4号闸门'},
      gate5: {lon: 120.739103, lat: 30.227100, name: '5号闸门'},
      // 水坝主体线段
      damLine: [
        {lon: 120.734882, lat: 30.231245}, // 起点
        {lon: 120.735996, lat: 30.230256}, // 1号闸门位置
        {lon: 120.736805, lat: 30.229281}, // 2号闸门位置
        {lon: 120.737529, lat: 30.228610}, // 3号闸门位置
        {lon: 120.738219, lat: 30.227945}, // 4号闸门位置
        {lon: 120.739103, lat: 30.227100}, // 5号闸门位置
        {lon: 120.740008, lat: 30.226421}  // 终点
      ]
    }

    const initializeCesium = async () => {
      try {
        console.log('🌍 开始初始化 Cesium...')

        // 创建Cesium viewer，禁用默认信息框
        viewer = new Cesium.Viewer(cesiumContainer.value, {
          terrainProvider: new Cesium.EllipsoidTerrainProvider(),
          homeButton: false,
          sceneModePicker: false,
          baseLayerPicker: false,
          navigationHelpButton: false,
          animation: false,
          timeline: false,
          fullscreenButton: false,
          vrButton: false,
          geocoder: false,
          infoBox: false, // 禁用默认信息框
          selectionIndicator: false, // 禁用选择指示器
          imageryProvider: false,
          requestRenderMode: true,
          maximumRenderTimeChange: undefined
        })

        // 存储viewer到store
        cesiumStore.setViewer(viewer)

        // 设置自定义点击事件
        setupCustomClickHandler()

        // 性能优化设置
        setupPerformanceSettings()

        // 设置初始视角
        setInitialView()

        // 加载默认地图图层
        loadDefaultImagery()

        // 创建水利设施
        await createWaterFacilities()

        // 创建河流
        createRiver()

        console.log('✅ Cesium 初始化成功！')
        isInitializing.value = false

        // 通知其他组件Cesium已准备就绪
        uiStore.addNotification({
          type: 'success',
          message: '曹娥江水利工程系统加载完成',
          duration: 3000
        })

      } catch (error) {
        console.error('❌ Cesium 初始化失败:', error)
        uiStore.addNotification({
          type: 'error',
          message: 'Cesium 3D引擎初始化失败: ' + error.message,
          duration: 5000
        })
        isInitializing.value = false
      }
    }

    // 设置自定义点击事件处理
    const setupCustomClickHandler = () => {
      // 点击事件处理
      viewer.cesiumWidget.screenSpaceEventHandler.setInputAction((event) => {
        const pickedObject = viewer.scene.pick(event.position)

        if (Cesium.defined(pickedObject) && Cesium.defined(pickedObject.id)) {
          const entity = pickedObject.id

          if (entity.name && entity.description) {
            // 计算点击位置在屏幕上的坐标
            const position = event.position

            // 调整信息框位置，避免被遮挡
            let left = position.x + 20
            let top = position.y - 50

            // 边界检查
            const containerRect = cesiumContainer.value.getBoundingClientRect()
            if (left + 400 > containerRect.width) {
              left = position.x - 420 // 显示在左侧
            }
            if (top < 20) {
              top = 20
            }
            if (top + 300 > containerRect.height) {
              top = containerRect.height - 320
            }

            // 显示自定义信息框
            showCustomInfoBox(entity.name, entity.description.getValue(), left, top)

            console.log(`📍 点击了设施: ${entity.name}`)
          }
        } else {
          // 点击空白区域，隐藏信息框
          closeCustomInfoBox()
        }
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK)

      // 相机移动开始事件 - 隐藏信息框
      viewer.camera.moveStart.addEventListener(() => {
        if (customInfoBox.show) {
          closeCustomInfoBox()
          console.log('📱 地图移动，信息框已隐藏')
        }
      })

      // 也可以监听鼠标拖拽开始事件作为备用
      viewer.cesiumWidget.screenSpaceEventHandler.setInputAction(() => {
        if (customInfoBox.show) {
          closeCustomInfoBox()
        }
      }, Cesium.ScreenSpaceEventType.LEFT_DOWN)

      // 监听鼠标滚轮缩放事件
      viewer.cesiumWidget.screenSpaceEventHandler.setInputAction(() => {
        if (customInfoBox.show) {
          closeCustomInfoBox()
        }
      }, Cesium.ScreenSpaceEventType.WHEEL)
    }

    // 显示自定义信息框
    const showCustomInfoBox = (title, content, left, top) => {
      customInfoBox.title = title
      customInfoBox.content = content
      customInfoBox.style.left = left + 'px'
      customInfoBox.style.top = top + 'px'
      customInfoBox.show = true
    }

    // 关闭自定义信息框
    const closeCustomInfoBox = () => {
      customInfoBox.show = false
    }

    const setupPerformanceSettings = () => {
      // 默认正常模式设置
      viewer.scene.debugShowFramesPerSecond = false
      viewer.scene.fog.enabled = false
      viewer.scene.skyAtmosphere.show = true
      viewer.scene.sun.show = true
      viewer.scene.moon.show = false
      viewer.scene.skyBox.show = true
      viewer.scene.backgroundColor = Cesium.Color.fromCssColorString('#0a0a0a')
      viewer.scene.globe.enableLighting = true
      viewer.scene.globe.dynamicAtmosphereLighting = true
      viewer.scene.postProcessStages.fxaa.enabled = false
      viewer.resolutionScale = 1.0 // 正常模式分辨率
      viewer.targetFrameRate = 60  // 正常模式帧率

      console.log('✅ 性能设置已应用（正常模式）')
    }

    const setInitialView = () => {
      // 大坝模型的中心位置
      const damCenterLon = (locations.damStart.lon + locations.damEnd.lon) / 2
      const damCenterLat = (locations.damStart.lat + locations.damEnd.lat) / 2

      // 设置相机初始位置，确保模型在屏幕中央（向下调整）
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(
            damCenterLon - 0.003,  // 向西偏移，便于观察
            damCenterLat - 0.005,  // 向南偏移更多，让模型向下移动到中央
            600                    // 观察高度
        ),
        orientation: {
          heading: Cesium.Math.toRadians(45),    // 东北方向观察
          pitch: Cesium.Math.toRadians(-20),     // 20度俯角
          roll: 0.0
        }
      })

      console.log(`✅ 初始视角已设置: 观察点(${(damCenterLon - 0.003).toFixed(6)}, ${(damCenterLat - 0.005).toFixed(6)})`)
      console.log(`🎯 目标大坝位置: ${damCenterLon.toFixed(6)}, ${damCenterLat.toFixed(6)}`)
    }

    const loadDefaultImagery = () => {
      viewer.imageryLayers.addImageryProvider(new Cesium.UrlTemplateImageryProvider({
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        maximumLevel: 19,
        credit: '© OpenStreetMap contributors'
      }))
      console.log('✅ 默认地图图层已加载')
    }

    const createWaterFacilities = async () => {
      console.log('🏗️ 开始创建水利设施...')

      // 1. 创建水坝主体线段
      const damPositions = locations.damLine.map(point =>
          Cesium.Cartesian3.fromDegrees(point.lon, point.lat)
      )

      viewer.entities.add({
        polyline: {
          positions: damPositions,
          width: 15,
          material: new Cesium.PolylineGlowMaterialProperty({
            glowPower: 0.6,
            color: Cesium.Color.LIGHTGRAY
          }),
          clampToGround: true,
          outline: true,
          outlineColor: Cesium.Color.DARKGRAY
        },
        name: '曹娥江水坝主体',
        description: '连接各个闸门的水坝主体结构'
      })

      // 2. 创建水坝起点标记
      viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(locations.damStart.lon, locations.damStart.lat),
        name: locations.damStart.name,
        description: `
          <div style="font-family: Arial, sans-serif; color: #333;">
            <h3 style="color: #dc3545; margin-bottom: 10px;">🏁 ${locations.damStart.name}</h3>
            <div style="margin-bottom: 8px;">
              <strong>位置:</strong> ${locations.damStart.lon.toFixed(6)}, ${locations.damStart.lat.toFixed(6)}
            </div>
            <div style="margin-bottom: 8px;">
              <strong>状态:</strong> <span style="color: #28a745;">正常</span>
            </div>
            <div style="margin-bottom: 8px;">
              <strong>类型:</strong> 大坝起始点
            </div>
            <div style="margin-bottom: 8px;">
              <strong>建设时间:</strong> 2020年3月
            </div>
            <div style="margin-top: 10px; padding: 8px; background: #f8f9fa; border-left: 4px solid #dc3545;">
              <small>曹娥江大坝的起始端点，连接上游水域</small>
            </div>
          </div>
        `,
        point: {
          pixelSize: 20,
          color: Cesium.Color.RED,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 3,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
        },
        label: {
          text: '🏁 ' + locations.damStart.name,
          font: '14pt sans-serif',
          pixelOffset: new Cesium.Cartesian2(0, -50),
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          backgroundColor: Cesium.Color.fromCssColorString('rgba(255,0,0,0.8)'),
          backgroundPadding: new Cesium.Cartesian2(12, 6)
        },
        ellipse: {
          semiMinorAxis: 100,
          semiMajorAxis: 150,
          material: Cesium.Color.RED.withAlpha(0.3),
          outline: true,
          outlineColor: Cesium.Color.RED,
          height: 0,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
        },
        facilityType: 'damStart'
      })

      // 3. 创建水坝终点标记
      viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(locations.damEnd.lon, locations.damEnd.lat),
        name: locations.damEnd.name,
        description: `
          <div style="font-family: Arial, sans-serif; color: #333;">
            <h3 style="color: #28a745; margin-bottom: 10px;">🏁 ${locations.damEnd.name}</h3>
            <div style="margin-bottom: 8px;">
              <strong>位置:</strong> ${locations.damEnd.lon.toFixed(6)}, ${locations.damEnd.lat.toFixed(6)}
            </div>
            <div style="margin-bottom: 8px;">
              <strong>状态:</strong> <span style="color: #28a745;">正常</span>
            </div>
            <div style="margin-bottom: 8px;">
              <strong>类型:</strong> 大坝终止点
            </div>
            <div style="margin-bottom: 8px;">
              <strong>建设时间:</strong> 2020年3月
            </div>
            <div style="margin-top: 10px; padding: 8px; background: #f8f9fa; border-left: 4px solid #28a745;">
              <small>曹娥江大坝的终止端点，连接下游水域</small>
            </div>
          </div>
        `,
        point: {
          pixelSize: 20,
          color: Cesium.Color.GREEN,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 3,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
        },
        label: {
          text: '🏁 ' + locations.damEnd.name,
          font: '14pt sans-serif',
          pixelOffset: new Cesium.Cartesian2(0, -50),
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          backgroundColor: Cesium.Color.fromCssColorString('rgba(0,255,0,0.8)'),
          backgroundPadding: new Cesium.Cartesian2(12, 6)
        },
        ellipse: {
          semiMinorAxis: 100,
          semiMajorAxis: 150,
          material: Cesium.Color.GREEN.withAlpha(0.3),
          outline: true,
          outlineColor: Cesium.Color.GREEN,
          height: 0,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
        },
        facilityType: 'damEnd'
      })

      // 4. 创建闸门
      createGates()

      // 5. 创建防护区域
      createProtectionArea()

      // 6. 加载大坝模型
      await loadDamModel()

      console.log('✅ 水利设施创建完成')
    }

    const createGates = () => {
      const gates = [
        {location: locations.gate1, name: '1号闸门', color: Cesium.Color.ORANGE},
        {location: locations.gate2, name: '2号闸门', color: Cesium.Color.YELLOW},
        {location: locations.gate3, name: '3号闸门', color: Cesium.Color.CYAN},
        {location: locations.gate4, name: '4号闸门', color: Cesium.Color.MAGENTA},
        {location: locations.gate5, name: '5号闸门', color: Cesium.Color.LIME}
      ]

      gates.forEach((gate, index) => {
        viewer.entities.add({
          position: Cesium.Cartesian3.fromDegrees(gate.location.lon, gate.location.lat),
          name: gate.name,
          description: `
            <div style="font-family: Arial, sans-serif; color: #333;">
              <h3 style="color: #0066cc; margin-bottom: 10px;">🚪 ${gate.name}</h3>
              <div style="margin-bottom: 8px;">
                <strong>位置:</strong> ${gate.location.lon.toFixed(6)}, ${gate.location.lat.toFixed(6)}
              </div>
              <div style="margin-bottom: 8px;">
                <strong>状态:</strong> <span style="color: #28a745;">正常运行</span>
              </div>
              <div style="margin-bottom: 8px;">
                <strong>开启度:</strong> ${65 + index * 5}%
              </div>
              <div style="margin-bottom: 8px;">
                <strong>流量:</strong> ${120 + index * 10} m³/s
              </div>
              <div style="margin-bottom: 8px;">
                <strong>最后检查:</strong> ${new Date().toLocaleString('zh-CN')}
              </div>
              <div style="margin-top: 10px; padding: 8px; background: #f8f9fa; border-left: 4px solid #0066cc;">
                <small>点击控制面板中的闸门按钮可以聚焦到此设施</small>
              </div>
            </div>
          `,
          point: {
            pixelSize: 18,
            color: gate.color,
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 3,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
          },
          label: {
            text: `🚪 ${gate.name}`,
            font: '14pt sans-serif',
            pixelOffset: new Cesium.Cartesian2(0, -45),
            fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            backgroundColor: gate.color.withAlpha(0.8),
            backgroundPadding: new Cesium.Cartesian2(10, 5)
          },
          box: {
            dimensions: new Cesium.Cartesian3(70, 35, 45),
            material: gate.color.withAlpha(0.8),
            outline: true,
            outlineColor: gate.color.brighten(0.3, new Cesium.Color()),
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
          },
          rectangle: {
            coordinates: Cesium.Rectangle.fromDegrees(
                gate.location.lon - 0.001, gate.location.lat - 0.0005,
                gate.location.lon + 0.001, gate.location.lat + 0.0005
            ),
            material: gate.color.withAlpha(0.3),
            outline: true,
            outlineColor: gate.color,
            height: 0,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
          },
          facilityType: 'gate',
          gateNumber: index + 1
        })
      })

      console.log('✅ 5个闸门已创建完成（含详细信息）')
    }

    const createProtectionArea = () => {
      const damProtectionArea = [
        120.7150000, 30.2380000,  // 西北角
        120.7665500, 30.2320000,  // 东北角
        120.7665500, 30.2150000,  // 东南角
        120.7150000, 30.2120000   // 西南角
      ]

      viewer.entities.add({
        polygon: {
          hierarchy: Cesium.Cartesian3.fromDegreesArray(damProtectionArea),
          material: Cesium.Color.LIGHTBLUE.withAlpha(0.2),
          outline: true,
          outlineColor: Cesium.Color.BLUE.withAlpha(0.6),
          height: 0,
          heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
        },
        name: '水坝防护区域'
      })

      console.log('✅ 防护区域已创建')
    }

    // 加载大坝模型
    const loadDamModel = async () => {
      try {
        console.log('🏗️ 开始加载大坝模型...')

        // 计算大坝中心位置
        const centerLon = (locations.damStart.lon + locations.damEnd.lon) / 2
        const centerLat = (locations.damStart.lat + locations.damEnd.lat) / 2

        // 计算旋转角度
        const deltaLon = locations.damEnd.lon - locations.damStart.lon
        const deltaLat = locations.damEnd.lat - locations.damStart.lat
        const heading = Math.atan2(deltaLon, deltaLat)

        // 辅助函数：计算距离
        function calculateDistance(lon1, lat1, lon2, lat2) {
          const start = Cesium.Cartesian3.fromDegrees(lon1, lat1)
          const end = Cesium.Cartesian3.fromDegrees(lon2, lat2)
          return Cesium.Cartesian3.distance(start, end)
        }

        // 创建大坝模型实体
        const damModelEntity = viewer.entities.add({
          position: Cesium.Cartesian3.fromDegrees(centerLon, centerLat, 5), // 高度偏移5米
          name: '曹娥江大坝主体',
          description: `
            <div style="font-family: Arial, sans-serif; color: #333;">
              <h3 style="color: #0066cc; margin-bottom: 10px;">🏗️ 曹娥江大坝主体</h3>
              <div style="margin-bottom: 8px;">
                <strong>位置:</strong> ${centerLon.toFixed(6)}, ${centerLat.toFixed(6)}
              </div>
              <div style="margin-bottom: 8px;">
                <strong>状态:</strong> <span style="color: #28a745;">正常运行</span>
              </div>
              <div style="margin-bottom: 8px;">
                <strong>总长度:</strong> ${(calculateDistance(locations.damStart.lon, locations.damStart.lat, locations.damEnd.lon, locations.damEnd.lat) / 1000).toFixed(2)} km
              </div>
              <div style="margin-bottom: 8px;">
                <strong>模型缩放:</strong> 7倍
              </div>
              <div style="margin-bottom: 8px;">
                <strong>旋转角度:</strong> 93°
              </div>
              <div style="margin-bottom: 8px;">
                <strong>闸门数量:</strong> 5个
              </div>
              <div style="margin-bottom: 8px;">
                <strong>建设时间:</strong> 2020年
              </div>
              <div style="margin-top: 10px; padding: 8px; background: #f8f9fa; border-left: 4px solid #0066cc;">
                <small>曹娥江水利工程的核心设施，负责水位调节和防洪控制</small>
              </div>
            </div>
          `,
          orientation: Cesium.Transforms.headingPitchRollQuaternion(
              Cesium.Cartesian3.fromDegrees(centerLon, centerLat, 5),
              new Cesium.HeadingPitchRoll(heading + Cesium.Math.toRadians(93), 0, 0) // 93度旋转
          ),
          model: {
            uri: '/models/bigdad.glb',
            scale: 7.0,
            maximumScale: 7.0,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            show: true,
            runAnimations: false,
            clampAnimations: true,
            colorBlendMode: Cesium.ColorBlendMode.REPLACE,
            color: Cesium.Color.fromCssColorString('#2E4057'),
            silhouetteColor: Cesium.Color.CYAN,
            silhouetteSize: 2,
            shadows: Cesium.ShadowMode.ENABLED
          },
          label: {
            text: '🏗️ 曹娥江大坝主体',
            font: '16pt sans-serif',
            pixelOffset: new Cesium.Cartesian2(0, -80),
            fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            backgroundColor: Cesium.Color.fromCssColorString('rgba(70,130,180,0.9)'),
            backgroundPadding: new Cesium.Cartesian2(8, 4),
            scaleByDistance: new Cesium.NearFarScalar(100, 1.2, 2000, 0.6)
          },
          facilityType: 'damModel'
        })

        console.log(`✅ 大坝模型加载成功`)
        console.log(`📐 位置: 经度${centerLon.toFixed(6)}, 纬度${centerLat.toFixed(6)}`)
        console.log(`🔄 旋转角度: ${93}度`)
        console.log(`📏 缩放比例: 7`)

        // 模型加载完成后，再次聚焦到模型位置（确保在中央）
        setTimeout(() => {
          viewer.camera.flyTo({
            destination: Cesium.Cartesian3.fromDegrees(
                centerLon - 0.004,  // 向西偏移
                centerLat - 0.006,  // 向南偏移更多，让模型显示在屏幕中央
                400                 // 较近的观察距离
            ),
            orientation: {
              heading: Cesium.Math.toRadians(50),   // 观察角度
              pitch: Cesium.Math.toRadians(-25),    // 25度俯角
              roll: 0.0
            },
            duration: 3.0
          })
          console.log('🎯 已自动聚焦到大坝模型，确保居中显示（向下调整）')
        }, 1500)

        uiStore.addNotification({
          type: 'success',
          message: '大坝3D模型加载完成',
          duration: 2000
        })

      } catch (error) {
        console.error('❌ 大坝模型加载失败:', error)
        uiStore.addNotification({
          type: 'warning',
          message: '大坝3D模型加载失败，使用几何体代替',
          duration: 3000
        })
      }
    }

    const createRiver = () => {
      const riverPositions = locations.damLine.map(point =>
          Cesium.Cartesian3.fromDegrees(point.lon, point.lat)
      )

      viewer.entities.add({
        polyline: {
          positions: riverPositions,
          width: 8,
          material: new Cesium.PolylineGlowMaterialProperty({
            glowPower: 0.3,
            color: Cesium.Color.CYAN
          }),
          clampToGround: true
        },
        name: '曹娥江河道'
      })
    }

    // 监听地图样式变化
    watch(() => uiStore.currentMapStyle, (newStyle) => {
      if (viewer) {
        switchMapStyle(newStyle)
      }
    })

    const switchMapStyle = (style) => {
      if (!viewer) return

      viewer.imageryLayers.removeAll()

      let styleName = ''

      switch (style) {
        case 'osm':
          // 标准地图 - OpenStreetMap
          viewer.imageryLayers.addImageryProvider(new Cesium.UrlTemplateImageryProvider({
            url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            maximumLevel: 19,
            credit: '© OpenStreetMap contributors'
          }))
          styleName = '标准地图'
          break

        case 'satellite':
          // 卫星地图 - Bing Maps Aerial
          try {
            viewer.imageryLayers.addImageryProvider(new Cesium.IonImageryProvider({
              assetId: 3  // Bing Maps Aerial
            }))
            styleName = '卫星地图'
          } catch (error) {
            // 备用卫星图层
            viewer.imageryLayers.addImageryProvider(new Cesium.UrlTemplateImageryProvider({
              url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
              maximumLevel: 18,
              credit: '© Esri, DigitalGlobe, GeoEye, Earthstar Geographics, CNES/Airbus DS, USDA, USGS, AeroGRID, IGN, and the GIS User Community'
            }))
            styleName = '卫星地图'
          }
          break

        case 'light':
          // 浅色地图 - CartoDB Positron
          viewer.imageryLayers.addImageryProvider(new Cesium.UrlTemplateImageryProvider({
            url: 'https://cartodb-basemaps-a.global.ssl.fastly.net/light_all/{z}/{x}/{y}.png',
            maximumLevel: 18,
            credit: '© CartoDB, © OpenStreetMap contributors'
          }))
          styleName = '浅色地图'
          break

        case 'dark':
          // 深色地图 - CartoDB Dark Matter
          viewer.imageryLayers.addImageryProvider(new Cesium.UrlTemplateImageryProvider({
            url: 'https://cartodb-basemaps-a.global.ssl.fastly.net/dark_all/{z}/{x}/{y}.png',
            maximumLevel: 18,
            credit: '© CartoDB, © OpenStreetMap contributors'
          }))
          styleName = '深色地图'
          break
      }

      // uiStore.addNotification({
      //   type: 'success',
      //   message: `已切换到${styleName}`,
      //   duration: 2000
      // })
    }

    // 暴露方法给外部调用
    const focusOnFacility = (facilityType, gateNumber = null) => {
      if (!viewer) return

      let target = null

      switch (facilityType) {
        case 'damStart':
          target = locations.damStart
          break
        case 'damEnd':
          target = locations.damEnd
          break
        case 'gate':
          if (gateNumber === 1) target = locations.gate1
          else if (gateNumber === 2) target = locations.gate2
          else if (gateNumber === 3) target = locations.gate3
          else if (gateNumber === 4) target = locations.gate4
          else if (gateNumber === 5) target = locations.gate5
          break
      }

      if (target) {
        viewer.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(target.lon, target.lat, 1000),
          duration: 2.0
        })

        console.log(`🎯 已聚焦到: ${target.name}`)
      }
    }

    // 存储方法到cesiumStore
    cesiumStore.setFocusMethod(focusOnFacility)

    onMounted(() => {
      nextTick(() => {
        setTimeout(initializeCesium, 100)
      })
    })

    onUnmounted(() => {
      if (viewer) {
        viewer.destroy()
        viewer = null
      }
    })

    return {
      cesiumContainer,
      isInitializing,
      customInfoBox,
      closeCustomInfoBox
    }
  }
}
</script>

<style scoped>
.cesium-container {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 100%;
  background: #000;
  overflow: hidden;
}

#cesiumContainer {
  width: 100%;
  height: 100%;
  display: block;
  position: absolute;
  top: 0;
  left: 0;
}

/* 自定义信息框样式 */
.custom-info-box {
  position: absolute;
  background: rgba(255, 255, 255, 0.95);
  border: 2px solid #0066cc;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  max-width: 400px;
  min-width: 300px;
  z-index: 1000;
  font-family: Arial, sans-serif;
  backdrop-filter: blur(10px);
  animation: fadeInScale 0.3s ease-out;
}

@keyframes fadeInScale {
  from {
    opacity: 0;
    transform: scale(0.8);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.info-box-header {
  background: linear-gradient(135deg, #0066cc, #0052a3);
  color: white;
  padding: 12px 16px;
  border-radius: 6px 6px 0 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.info-box-header h4 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.close-btn {
  background: none;
  border: none;
  color: white;
  font-size: 20px;
  font-weight: bold;
  cursor: pointer;
  padding: 0;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
}

.close-btn:hover {
  background-color: rgba(255, 255, 255, 0.2);
}

.info-box-content {
  padding: 16px;
  max-height: 300px;
  overflow-y: auto;
  font-size: 14px;
  line-height: 1.5;
}

/* 滚动条样式 */
.info-box-content::-webkit-scrollbar {
  width: 6px;
}

.info-box-content::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.info-box-content::-webkit-scrollbar-thumb {
  background: #0066cc;
  border-radius: 3px;
}

.info-box-content::-webkit-scrollbar-thumb:hover {
  background: #0052a3;
}

.cesium-loading {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  color: white;
  z-index: 1000;
  background: rgba(0, 0, 0, 0.8);
  padding: 20px;
  border-radius: 8px;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(255, 255, 255, 0.3);
  border-top: 3px solid #64b5f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 16px;
}

.loading-text {
  font-size: 16px;
  color: #64b5f6;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
</style>
```

## src/components/panels/ControlPanel.vue

```
<template>
  <div class="control-panel" v-show="panels.control">
    <!-- 水坝设施控制 -->
    <div class="panel-section">
      <div class="panel-title">🏗️ 水坝设施</div>

      <div
          class="facility-item"
          v-for="facility in facilitiesList"
          :key="facility.key"
          @click="focusOnFacility(facility.type, facility.gateNumber)"
      >
        <div class="facility-name">{{ facility.name }}</div>
        <div
            class="facility-status"
            :class="getStatusClass(facility.key)"
        >
          {{ getStatusText(facility.key) }}
        </div>
      </div>
    </div>

    <!-- 地图样式控制 -->
    <div class="panel-section">
      <div class="panel-title">🗺️ 地图样式</div>

      <button
          v-for="style in mapStyles"
          :key="style.value"
          class="control-button map-style-button"
          :class="{ active: currentMapStyle === style.value }"
          @click="switchMapStyle(style.value, style.name)"
      >
        {{ style.icon }} {{ style.name }}
      </button>

      <div class="current-style">
        当前样式: <span>{{ mapStyleName }}</span>
      </div>
    </div>

    <!-- 系统控制 -->
    <div class="panel-section">
      <div class="panel-title">🎛️ 系统控制</div>

      <button class="control-button" @click="showWaterFlow">
        💧 {{ sceneSettings.showWaterFlow ? '隐藏' : '显示' }}水流方向
      </button>

      <button class="control-button" @click="toggleWaterLevel">
        📊 {{ sceneSettings.showWaterLevel ? '隐藏' : '显示' }}水位区域
      </button>

      <button class="control-button" @click="simulateFlood">
        ⚠️ 模拟洪水场景
      </button>

      <button class="control-button" @click="generateReport">
        📋 生成运行报告
      </button>

      <button class="control-button" @click="flyToOverview">
        🌍 总览视角
      </button>

      <button class="control-button" @click="resetScene">
        🔄 重置场景
      </button>
    </div>

    <!-- 性能控制 -->
    <div class="panel-section">
      <div class="panel-title">⚡ 性能控制</div>

      <button
          class="control-button"
          :class="{ active: sceneSettings.isPerformanceMode }"
          @click="togglePerformanceMode"
      >
        {{ sceneSettings.isPerformanceMode ? '🔥 节能模式' : '⚡ 正常模式' }}
      </button>

      <button
          class="control-button"
          :class="{ active: sceneSettings.isPaused }"
          @click="togglePause"
      >
        {{ sceneSettings.isPaused ? '▶️ 恢复渲染' : '⏸️ 暂停渲染' }}
      </button>

      <div class="performance-info" v-if="performanceInfo">
        <div class="info-item">
          帧率: <span>{{ performanceInfo.fps }}fps</span>
        </div>
        <div class="info-item">
          分辨率: <span>{{ performanceInfo.resolution }}%</span>
        </div>
        <div class="info-item">
          实体数: <span>{{ performanceInfo.entitiesCount }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import {computed, ref, onMounted, onUnmounted} from 'vue'
import {useUIStore} from '@/stores/ui'
import {useCesiumStore} from '@/stores/cesium'
import {useWaterDataStore} from '@/stores/waterData'

export default {
  name: 'ControlPanel',
  setup() {
    const uiStore = useUIStore()
    const cesiumStore = useCesiumStore()
    const waterDataStore = useWaterDataStore()

    const performanceInfo = ref(null)
    let perfTimer = null

    // 计算属性
    const panels = computed(() => uiStore.panels)
    const currentMapStyle = computed(() => uiStore.currentMapStyle)
    const mapStyleName = computed(() => uiStore.mapStyleName)
    const sceneSettings = computed(() => cesiumStore.sceneSettings)
    const facilities = computed(() => waterDataStore.facilities)

    // 设施列表
    const facilitiesList = [
      {key: 'damStart', name: '水坝起点', type: 'damStart'},
      {key: 'gate1', name: '1号闸门', type: 'gate', gateNumber: 1},
      {key: 'gate2', name: '2号闸门', type: 'gate', gateNumber: 2},
      {key: 'gate3', name: '3号闸门', type: 'gate', gateNumber: 3},
      {key: 'gate4', name: '4号闸门', type: 'gate', gateNumber: 4},
      {key: 'gate5', name: '5号闸门', type: 'gate', gateNumber: 5},
      {key: 'damEnd', name: '水坝终点', type: 'damEnd'}
    ]

    // 地图样式选项
    const mapStyles = [
      {value: 'osm', name: '标准地图', icon: '🌍'},
      {value: 'satellite', name: '卫星地图', icon: '🛰️'},
      {value: 'light', name: '浅色地图', icon: '☀️'},
      {value: 'dark', name: '深色地图', icon: '🌙'}
    ]

    // 方法
    const focusOnFacility = (facilityType, gateNumber = null) => {
      cesiumStore.focusOnFacility(facilityType, gateNumber)

      uiStore.addNotification({
        type: 'info',
        message: `正在聚焦到${getFacilityName(facilityType, gateNumber)}`,
        duration: 2000
      })
    }

    const getFacilityName = (facilityType, gateNumber) => {
      switch (facilityType) {
        case 'damStart':
          return '水坝起点'
        case 'damEnd':
          return '水坝终点'
        case 'gate':
          return `${gateNumber}号闸门`
        case 'sluiceGate':
          return '水闸道'
        default:
          return '设施'
      }
    }

    const getStatusClass = (facilityKey) => {
      const status = facilities.value[facilityKey]?.status || 'normal'
      return {
        'normal': status === 'normal',
        'warning': status === 'warning',
        'danger': status === 'danger'
      }
    }

    const getStatusText = (facilityKey) => {
      const status = facilities.value[facilityKey]?.status || 'normal'
      const statusMap = {
        'normal': '正常',
        'warning': '维护中',
        'danger': '异常'
      }
      return statusMap[status] || '未知'
    }

    const switchMapStyle = (style, name) => {
      uiStore.setMapStyle(style, name)

      uiStore.addNotification({
        type: 'success',
        message: `已切换到${name}`,
        duration: 2000
      })
    }

    const showWaterFlow = () => {
      cesiumStore.showWaterFlow()

      const isShowing = cesiumStore.sceneSettings.showWaterFlow
      uiStore.addNotification({
        type: 'info',
        message: `已${isShowing ? '显示' : '隐藏'}水流方向`,
        duration: 2000
      })
    }

    const toggleWaterLevel = () => {
      cesiumStore.toggleWaterLevel()

      const isShowing = cesiumStore.sceneSettings.showWaterLevel
      uiStore.addNotification({
        type: 'info',
        message: `已${isShowing ? '显示' : '隐藏'}水位区域`,
        duration: 2000
      })
    }

    const simulateFlood = () => {
      waterDataStore.simulateFlood()
      uiStore.showAlert()

      uiStore.addNotification({
        type: 'warning',
        message: '洪水模拟场景已启动',
        duration: 3000
      })
    }

    const generateReport = () => {
      const report = waterDataStore.generateReport()

      const reportText = `
📊 系统状态：${report.systemStatus}
💧 平均水位：${report.avgWaterLevel.toFixed(1)}m
🔄 闸门操作：${report.gateOperations}次
⚡ 发电量：${report.powerGeneration} kWh
🌊 调度水量：${(report.waterDispatched / 1000).toFixed(1)}万m³
      `.trim()

      uiStore.addNotification({
        type: 'success',
        title: '运行报告生成完成',
        message: reportText,
        duration: 8000
      })
    }

    const flyToOverview = () => {
      cesiumStore.flyToOverview()
    }

    const resetScene = () => {
      cesiumStore.resetScene()

      uiStore.addNotification({
        type: 'info',
        message: '场景已重置到初始状态',
        duration: 2000
      })
    }

    const togglePerformanceMode = () => {
      cesiumStore.togglePerformanceMode()
      updatePerformanceInfo()

      const mode = cesiumStore.sceneSettings.isPerformanceMode ? '节能' : '正常'
      uiStore.addNotification({
        type: 'success',
        message: `已切换到${mode}模式`,
        duration: 2000
      })
    }

    const togglePause = () => {
      cesiumStore.togglePause()
      updatePerformanceInfo()

      const status = cesiumStore.sceneSettings.isPaused ? '暂停' : '恢复'
      uiStore.addNotification({
        type: cesiumStore.sceneSettings.isPaused ? 'warning' : 'success',
        message: `已${status}渲染`,
        duration: 2000
      })
    }

    const updatePerformanceInfo = () => {
      performanceInfo.value = cesiumStore.getPerformanceInfo()
    }

    // 生命周期
    onMounted(() => {
      // 定期更新性能信息
      perfTimer = setInterval(updatePerformanceInfo, 1000)
      updatePerformanceInfo()
    })

    onUnmounted(() => {
      if (perfTimer) {
        clearInterval(perfTimer)
      }
    })

    return {
      panels,
      currentMapStyle,
      mapStyleName,
      sceneSettings,
      facilities,
      facilitiesList,
      mapStyles,
      performanceInfo,
      focusOnFacility,
      getStatusClass,
      getStatusText,
      switchMapStyle,
      showWaterFlow,
      toggleWaterLevel,
      simulateFlood,
      generateReport,
      flyToOverview,
      resetScene,
      togglePerformanceMode,
      togglePause
    }
  }
}
</script>

<style scoped>
.control-panel {
  position: absolute;
  left: 20px;
  top: 20px;
  width: 320px;
  max-height: calc(100vh - 140px); /* 减少高度，从100px改为140px */
  background: rgba(0, 0, 0, 0.85);
  border-radius: 12px;
  padding: 20px;
  z-index: 1000;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  overflow-y: auto;
}

.control-panel::-webkit-scrollbar {
  width: 6px;
}

.control-panel::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}

.control-panel::-webkit-scrollbar-thumb {
  background: rgba(100, 181, 246, 0.6);
  border-radius: 3px;
}

.control-panel::-webkit-scrollbar-thumb:hover {
  background: rgba(100, 181, 246, 0.8);
}

.panel-section {
  margin-bottom: 16px; /* 从20px减少到16px */
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px; /* 从15px减少到12px */
  color: #64b5f6;
  border-bottom: 2px solid #64b5f6;
  padding-bottom: 4px; /* 从5px减少到4px */
}

.facility-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 12px; /* 从8px减少到6px */
  margin: 3px 0; /* 从5px减少到3px */
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  border-left: 3px solid transparent;
}

.facility-item:hover {
  background: rgba(255, 255, 255, 0.1);
  border-left-color: #64b5f6;
  transform: translateX(2px);
}

.facility-name {
  font-weight: 500;
}

.facility-status {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 500;
}

.facility-status.normal {
  background: #4CAF50;
  color: white;
}

.facility-status.warning {
  background: #FF9800;
  color: white;
}

.facility-status.danger {
  background: #F44336;
  color: white;
}

.control-button {
  width: 100%;
  padding: 8px; /* 从10px减少到8px */
  margin: 4px 0; /* 从5px减少到4px */
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
  position: relative;
  overflow: hidden;
}

.control-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.control-button.active {
  background: linear-gradient(135deg, #4CAF50, #45a049);
  box-shadow: 0 2px 8px rgba(76, 175, 80, 0.4);
}

.control-button.active::after {
  content: '✓';
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  color: white;
  font-weight: bold;
}

.map-style-button:not(.active):hover {
  background: linear-gradient(135deg, #555, #666);
}

.current-style {
  font-size: 12px;
  color: #888;
  margin-top: 5px;
}

.current-style span {
  color: #64b5f6;
  font-weight: 500;
}

.performance-info {
  font-size: 12px;
  color: #888;
  margin-top: 10px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 3px;
}

.info-item span {
  color: #64b5f6;
  font-weight: 500;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .control-panel {
    left: 10px;
    top: 10px; /* 移动设备上也调整为更靠近顶部 */
    width: calc(100vw - 20px);
    max-width: 320px;
  }
}
</style>
```

## src/components/panels/DataPanel.vue

```
<template>
  <div class="data-panel" v-show="panels.data">
    <div class="panel-title">📊 实时数据</div>

    <!-- 基础水利数据 -->
    <div class="data-section">
      <div class="data-item">
        <div class="data-label">水库水位</div>
        <div
            class="data-value"
            :class="getWaterLevelClass()"
        >
          {{ waterData.waterLevel }}m
        </div>
      </div>

      <div class="data-item">
        <div class="data-label">入库流量</div>
        <div class="data-value">{{ waterData.inflow }} m³/s</div>
      </div>

      <div class="data-item">
        <div class="data-label">出库流量</div>
        <div class="data-value">{{ waterData.outflow }} m³/s</div>
      </div>

      <div class="data-item">
        <div class="data-label">流量平衡</div>
        <div
            class="data-value"
            :class="getFlowBalanceClass()"
        >
          {{ flowBalance > 0 ? '+' : '' }}{{ flowBalance }} m³/s
        </div>
      </div>

      <div class="data-item">
        <div class="data-label">闸门开度</div>
        <div class="data-value">{{ waterData.gateOpening }}%</div>
      </div>

      <div class="data-item">
        <div class="data-label">水质状况</div>
        <div
            class="data-value quality"
            :class="getQualityClass()"
        >
          {{ waterData.waterQuality }}
        </div>
      </div>

      <div class="data-item">
        <div class="data-label">降雨量</div>
        <div
            class="data-value"
            :class="getRainfallClass()"
        >
          {{ waterData.rainfall }}mm
        </div>
      </div>

      <div class="data-item">
        <div class="data-label">水温</div>
        <div class="data-value">{{ waterData.temperature }}°C</div>
      </div>

      <div class="data-item">
        <div class="data-label">浊度</div>
        <div class="data-value">{{ waterData.turbidity }} NTU</div>
      </div>
    </div>

    <!-- 系统状态 -->
    <div class="data-section">
      <div class="section-title">🔧 系统状态</div>

      <div class="data-item">
        <div class="data-label">整体状态</div>
        <div
            class="data-value status"
            :class="getSystemStatusClass()"
        >
          {{ getSystemStatusText() }}
        </div>
      </div>

      <div class="data-item">
        <div class="data-label">连接设备</div>
        <div class="data-value">{{ systemStatus.connectedDevices }}/24</div>
      </div>

      <div class="data-item">
        <div class="data-label">数据完整性</div>
        <div class="data-value">{{ systemStatus.dataIntegrity }}%</div>
      </div>

      <div class="data-item">
        <div class="data-label">系统运行时间</div>
        <div class="data-value">{{ systemStatus.uptime }}</div>
      </div>

      <div class="data-item">
        <div class="data-label">最后更新</div>
        <div class="data-value time">{{ formatTime(systemStatus.lastUpdate) }}</div>
      </div>
    </div>

    <!-- 设施状态摘要 -->
    <div class="data-section">
      <div class="section-title">🏗️ 设施状态</div>

      <div class="facility-summary">
        <div class="summary-item">
          <div class="summary-label">正常运行</div>
          <div class="summary-value normal">{{ normalCount }}</div>
        </div>

        <div class="summary-item">
          <div class="summary-label">维护中</div>
          <div class="summary-value warning">{{ warningCount }}</div>
        </div>

        <div class="summary-item">
          <div class="summary-label">异常</div>
          <div class="summary-value danger">{{ dangerCount }}</div>
        </div>
      </div>

      <!-- 有问题的设施列表 -->
      <div v-if="facilitiesWithIssues.length > 0" class="issues-list">
        <div class="issues-title">⚠️ 需要关注：</div>
        <div
            v-for="[key, facility] in facilitiesWithIssues"
            :key="key"
            class="issue-item"
            :class="facility.status"
        >
          <span class="issue-name">{{ facility.name }}</span>
          <span class="issue-status">{{ getStatusText(facility.status) }}</span>
        </div>
      </div>
    </div>

    <!-- 当前警报 -->
    <div v-if="criticalAlerts.length > 0" class="data-section">
      <div class="section-title">🚨 当前警报</div>

      <div
          v-for="alert in criticalAlerts.slice(0, 3)"
          :key="alert.id"
          class="alert-item"
          :class="alert.type"
      >
        <div class="alert-icon">{{ alert.icon }}</div>
        <div class="alert-text">{{ alert.message }}</div>
      </div>

      <div v-if="criticalAlerts.length > 3" class="more-alerts">
        还有 {{ criticalAlerts.length - 3 }} 条警报...
      </div>
    </div>
  </div>
</template>

<script>
import {computed} from 'vue'
import {useUIStore} from '@/stores/ui'
import {useWaterDataStore} from '@/stores/waterData'

export default {
  name: 'DataPanel',
  setup() {
    const uiStore = useUIStore()
    const waterDataStore = useWaterDataStore()

    // 计算属性
    const panels = computed(() => uiStore.panels)
    const waterData = computed(() => waterDataStore.waterData)
    const systemStatus = computed(() => waterDataStore.systemStatus)
    const facilities = computed(() => waterDataStore.facilities)
    const alerts = computed(() => waterDataStore.alerts)
    const waterLevelStatus = computed(() => waterDataStore.waterLevelStatus)
    const flowBalance = computed(() => waterDataStore.flowBalance)
    const facilitiesWithIssues = computed(() => waterDataStore.facilitiesWithIssues)
    const criticalAlerts = computed(() => waterDataStore.criticalAlerts)

    // 添加闸门警报计算属性
    const gateDetails = computed(() => waterDataStore.gateDetails)

    // 获取所有闸门警报
    const gateAlerts = computed(() => {
      const alerts = []
      if (gateDetails.value) {
        Object.entries(gateDetails.value).forEach(([gateId, gate]) => {
          if (gate.alerts && gate.alerts.length > 0) {
            gate.alerts.forEach((alertMsg, index) => {
              alerts.push({
                id: `${gateId}_${index}`,
                gateId,
                gateName: gate.name,
                message: alertMsg,
                severity: gate.status,
                temperature: gate.temperature,
                pressure: gate.pressure,
                vibration: gate.vibration
              })
            })
          }
        })
      }
      return alerts, gateDetails, gateAlerts
    })


    // 设施状态统计
    const normalCount = computed(() => {
      return Object.values(facilities.value).filter(f => f.status === 'normal').length
    })

    const warningCount = computed(() => {
      return Object.values(facilities.value).filter(f => f.status === 'warning').length
    })

    const dangerCount = computed(() => {
      return Object.values(facilities.value).filter(f => f.status === 'danger').length
    })

    // 方法
    const getWaterLevelClass = () => {
      const status = waterLevelStatus.value
      return {
        'level-low': status === 'low',
        'level-normal': status === 'normal',
        'level-high': status === 'high',
        'level-danger': status === 'danger'
      }
    }

    const getFlowBalanceClass = () => {
      const balance = flowBalance.value
      return {
        'positive': balance > 10,
        'negative': balance < -10,
        'balanced': Math.abs(balance) <= 10
      }
    }

    const getQualityClass = () => {
      const quality = waterData.value.waterQuality
      return {
        'quality-excellent': quality === '优',
        'quality-good': quality === '良',
        'quality-fair': quality === '中',
        'quality-poor': quality === '差'
      }
    }

    const getRainfallClass = () => {
      const rainfall = waterData.value.rainfall
      return {
        'rainfall-low': rainfall < 5,
        'rainfall-normal': rainfall >= 5 && rainfall < 20,
        'rainfall-high': rainfall >= 20 && rainfall < 50,
        'rainfall-extreme': rainfall >= 50
      }
    }

    const getSystemStatusClass = () => {
      const status = systemStatus.value.overall
      return {
        'status-normal': status === 'normal',
        'status-warning': status === 'warning',
        'status-danger': status === 'danger'
      }
    }

    const getSystemStatusText = () => {
      const status = systemStatus.value.overall
      const statusMap = {
        'normal': '正常',
        'warning': '警告',
        'danger': '异常'
      }
      return statusMap[status] || '未知'
    }

    const getStatusText = (status) => {
      const statusMap = {
        'normal': '正常',
        'warning': '维护中',
        'danger': '异常'
      }
      return statusMap[status] || '未知'
    }

    const formatTime = (date) => {
      if (!date) return '--'
      return new Date(date).toLocaleTimeString('zh-CN', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
    }

    return {
      panels,
      waterData,
      systemStatus,
      facilities,
      alerts,
      waterLevelStatus,
      flowBalance,
      facilitiesWithIssues,
      criticalAlerts,
      normalCount,
      warningCount,
      dangerCount,
      getWaterLevelClass,
      getFlowBalanceClass,
      getQualityClass,
      getRainfallClass,
      getSystemStatusClass,
      getSystemStatusText,
      getStatusText,
      formatTime
    }
  }
}
</script>

<style scoped>
.data-panel {
  position: absolute;
  right: 20px;
  top: 20px; /* 从80px改为20px，更靠近header */
  width: 300px;
  max-height: calc(100vh - 100px);
  background: rgba(0, 0, 0, 0.85);
  border-radius: 12px;
  padding: 20px;
  z-index: 1000;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  overflow-y: auto;
}

.data-panel::-webkit-scrollbar {
  width: 6px;
}

.data-panel::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}

.data-panel::-webkit-scrollbar-thumb {
  background: rgba(100, 181, 246, 0.6);
  border-radius: 3px;
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 15px;
  color: #64b5f6;
  border-bottom: 2px solid #64b5f6;
  padding-bottom: 5px;
}

.data-section {
  margin-bottom: 20px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 10px;
  color: #81c784;
  padding-bottom: 3px;
  border-bottom: 1px solid #81c784;
}

.data-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.data-item:last-child {
  border-bottom: none;
}

.data-label {
  color: #bbb;
  font-size: 14px;
  flex: 1;
}

.data-value {
  font-size: 15px;
  font-weight: 600;
  color: #64b5f6;
  text-align: right;
  min-width: 80px;
}

/* 水位状态颜色 */
.data-value.level-low {
  color: #4CAF50;
}

.data-value.level-normal {
  color: #64b5f6;
}

.data-value.level-high {
  color: #FF9800;
}

.data-value.level-danger {
  color: #F44336;
}

/* 流量平衡颜色 */
.data-value.positive {
  color: #4CAF50;
}

.data-value.negative {
  color: #F44336;
}

.data-value.balanced {
  color: #64b5f6;
}

/* 水质状态颜色 */
.data-value.quality-excellent {
  color: #4CAF50;
}

.data-value.quality-good {
  color: #8BC34A;
}

.data-value.quality-fair {
  color: #FF9800;
}

.data-value.quality-poor {
  color: #F44336;
}

/* 降雨量颜色 */
.data-value.rainfall-low {
  color: #4CAF50;
}

.data-value.rainfall-normal {
  color: #64b5f6;
}

.data-value.rainfall-high {
  color: #FF9800;
}

.data-value.rainfall-extreme {
  color: #F44336;
}

/* 系统状态颜色 */
.data-value.status-normal {
  color: #4CAF50;
}

.data-value.status-warning {
  color: #FF9800;
}

.data-value.status-danger {
  color: #F44336;
}

.data-value.time {
  font-family: 'Courier New', monospace;
  font-size: 12px;
}

/* 设施状态摘要 */
.facility-summary {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 10px;
}

.summary-item {
  text-align: center;
  padding: 8px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 6px;
}

.summary-label {
  font-size: 11px;
  color: #bbb;
  margin-bottom: 4px;
}

.summary-value {
  font-size: 18px;
  font-weight: bold;
}

.summary-value.normal {
  color: #4CAF50;
}

.summary-value.warning {
  color: #FF9800;
}

.summary-value.danger {
  color: #F44336;
}

/* 问题设施列表 */
.issues-list {
  margin-top: 10px;
}

.issues-title {
  font-size: 12px;
  color: #FF9800;
  margin-bottom: 5px;
  font-weight: 600;
}

.issue-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  margin: 2px 0;
  border-radius: 4px;
  font-size: 12px;
}

.issue-item.warning {
  background: rgba(255, 152, 0, 0.1);
  border-left: 3px solid #FF9800;
}

.issue-item.danger {
  background: rgba(244, 67, 54, 0.1);
  border-left: 3px solid #F44336;
}

.issue-name {
  color: #fff;
}

.issue-status {
  color: #bbb;
  font-size: 11px;
}

/* 警报项 */
.alert-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px;
  margin: 5px 0;
  border-radius: 6px;
  font-size: 12px;
}

.alert-item.warning {
  background: rgba(255, 152, 0, 0.1);
  border-left: 3px solid #FF9800;
}

.alert-item.danger {
  background: rgba(244, 67, 54, 0.1);
  border-left: 3px solid #F44336;
}

.alert-item.critical {
  background: rgba(244, 67, 54, 0.2);
  border-left: 3px solid #F44336;
}

.alert-icon {
  font-size: 14px;
  flex-shrink: 0;
}

.alert-text {
  color: #fff;
  line-height: 1.3;
}

.more-alerts {
  text-align: center;
  font-size: 11px;
  color: #888;
  margin-top: 5px;
  font-style: italic;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .data-panel {
    right: 10px;
    top: 10px; /* 移动设备上也调整为更靠近顶部 */
    width: calc(100vw - 20px);
    max-width: 300px;
  }

  .facility-summary {
    grid-template-columns: repeat(3, 1fr);
    gap: 4px;
  }

  .summary-item {
    padding: 6px;
  }

  .summary-value {
    font-size: 16px;
  }
}
</style>
```

## src/components/panels/ChartPanel.vue

```
<template>
  <div class="chart-panel">
    <div class="panel-title">📈 图表面板</div>
    <p style="color: #ccc;">图表面板开发中...</p>
  </div>
</template>

<script>
export default {
  name: 'ChartPanel'
}
</script>

<style scoped>
.chart-panel {
  position: absolute;
  bottom: 20px;
  right: 20px;
  width: 300px;
  height: 200px;
  background: rgba(0, 0, 0, 0.85);
  border-radius: 12px;
  padding: 15px;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 15px;
  color: #64b5f6;
  border-bottom: 2px solid #64b5f6;
  padding-bottom: 5px;
}
</style>
```

## src/components/panels/AlertPanel.vue

```
<template>
  <div v-if="false" class="alert-panel">
    <div class="panel-title">⚠️ 警报面板</div>
    <p style="color: white;">警报面板开发中...</p>
  </div>
</template>

<script>
export default {
  name: 'AlertPanel'
}
</script>

<style scoped>
.alert-panel {
  position: absolute;
  bottom: 20px;
  left: 20px;
  right: 20px;
  max-height: 150px;
  background: rgba(244, 67, 54, 0.9);
  border-radius: 8px;
  padding: 15px;
  z-index: 1000;
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 15px;
  color: white;
}
</style>
```

## src/stores/cesium.js

```
import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'

export const useCesiumStore = defineStore('cesium', () => {
    // Cesium viewer实例
    const viewer = ref(null)

    // 聚焦方法
    const focusMethod = ref(null)

    // 水流实体数组
    const waterEntities = ref([])

    // 场景设置
    const sceneSettings = reactive({
        isPerformanceMode: false, // 改为false，默认正常模式
        isPaused: false,
        showWaterFlow: false,
        showWaterLevel: false,
        targetFrameRate: 60, // 正常模式的帧率
        resolutionScale: 1.0 // 正常模式的分辨率
    })

    // 相机位置历史
    const cameraHistory = ref([])

    // Actions
    const setViewer = (cesiumViewer) => {
        viewer.value = cesiumViewer
        console.log('✅ Cesium Viewer 已设置到 store')
    }

    const setFocusMethod = (method) => {
        focusMethod.value = method
    }

    const focusOnFacility = (facilityType, gateNumber = null) => {
        if (focusMethod.value) {
            focusMethod.value(facilityType, gateNumber)
        }
    }

    const togglePerformanceMode = () => {
        if (!viewer.value) return

        sceneSettings.isPerformanceMode = !sceneSettings.isPerformanceMode

        if (sceneSettings.isPerformanceMode) {
            // 节能模式
            viewer.value.resolutionScale = 0.6
            viewer.value.targetFrameRate = 20
            viewer.value.scene.fog.enabled = false
            viewer.value.scene.skyAtmosphere.show = true
            viewer.value.scene.sun.show = true
            viewer.value.scene.globe.enableLighting = false
            sceneSettings.targetFrameRate = 20
            sceneSettings.resolutionScale = 0.6
            console.log('💡 切换到节能模式')
        } else {
            // 正常模式
            viewer.value.resolutionScale = 1
            viewer.value.targetFrameRate = 120
            viewer.value.scene.fog.enabled = false
            viewer.value.scene.skyAtmosphere.show = true
            viewer.value.scene.sun.show = true
            viewer.value.scene.globe.enableLighting = true
            sceneSettings.targetFrameRate = 60
            sceneSettings.resolutionScale = 1
            console.log('⚡ 切换到正常模式')
        }
    }

    const togglePause = () => {
        if (!viewer.value) return

        sceneSettings.isPaused = !sceneSettings.isPaused

        if (sceneSettings.isPaused) {
            viewer.value.scene.requestRenderMode = true
            viewer.value.scene.maximumRenderTimeChange = Infinity
            console.log('⏸️ 已暂停渲染')
        } else {
            viewer.value.scene.requestRenderMode = true
            viewer.value.scene.maximumRenderTimeChange = undefined
            console.log('▶️ 已恢复渲染')
        }
    }

    const showWaterFlow = () => {
        if (!viewer.value) return

        // 清除之前的水流箭头
        waterEntities.value.forEach(entity => {
            viewer.value.entities.remove(entity)
        })
        waterEntities.value = []

        if (sceneSettings.showWaterFlow) {
            sceneSettings.showWaterFlow = false
            console.log('🌊 已隐藏水流方向')
            return
        }

        // 创建水流箭头
        const damLine = [
            {lon: 120.7330000, lat: 30.2320000},
            {lon: 120.7360000, lat: 30.2300000},
            {lon: 120.7407750, lat: 30.2272100},
            {lon: 120.7455000, lat: 30.2244000},
            {lon: 120.7485000, lat: 30.2225000}
        ]

        for (let i = 0; i < damLine.length - 1; i++) {
            const start = damLine[i]
            const end = damLine[i + 1]
            const mid = {
                lon: (start.lon + end.lon) / 2,
                lat: (start.lat + end.lat) / 2
            }

            const arrow = viewer.value.entities.add({
                position: Cesium.Cartesian3.fromDegrees(mid.lon, mid.lat, 10),
                point: {
                    pixelSize: 8,
                    color: Cesium.Color.LIGHTBLUE,
                    outlineColor: Cesium.Color.BLUE,
                    outlineWidth: 1
                },
                label: {
                    text: '→',
                    font: '20pt sans-serif',
                    fillColor: Cesium.Color.CYAN,
                    outlineColor: Cesium.Color.BLUE,
                    outlineWidth: 1,
                    style: Cesium.LabelStyle.FILL_AND_OUTLINE
                }
            })

            waterEntities.value.push(arrow)
        }

        sceneSettings.showWaterFlow = true
        console.log('🌊 已显示水流方向')
    }

    const toggleWaterLevel = () => {
        if (!viewer.value) return

        sceneSettings.showWaterLevel = !sceneSettings.showWaterLevel

        if (sceneSettings.showWaterLevel) {
            // 显示水位区域
            const waterArea = viewer.value.entities.add({
                polygon: {
                    hierarchy: Cesium.Cartesian3.fromDegreesArray([
                        120.7200000, 30.2400000,
                        120.7600000, 30.2400000,
                        120.7600000, 30.2100000,
                        120.7200000, 30.2100000
                    ]),
                    material: Cesium.Color.BLUE.withAlpha(0.4),
                    outline: true,
                    outlineColor: Cesium.Color.BLUE,
                    heightReference: Cesium.HeightReference.CLAMP_TO_GROUND
                },
                name: '水位显示区域'
            })
            waterEntities.value.push(waterArea)
            console.log('📊 已显示水位区域')
        } else {
            // 清除水位显示
            waterEntities.value.forEach(entity => {
                if (entity.name === '水位显示区域') {
                    viewer.value.entities.remove(entity)
                }
            })
            waterEntities.value = waterEntities.value.filter(entity => entity.name !== '水位显示区域')
            console.log('📊 已隐藏水位区域')
        }
    }

    const saveCameraPosition = () => {
        if (!viewer.value) return

        const position = viewer.value.camera.position
        const cartographic = Cesium.Cartographic.fromCartesian(position)
        const longitude = Cesium.Math.toDegrees(cartographic.longitude)
        const latitude = Cesium.Math.toDegrees(cartographic.latitude)
        const height = cartographic.height

        cameraHistory.value.push({
            timestamp: new Date(),
            longitude,
            latitude,
            height,
            heading: Cesium.Math.toDegrees(viewer.value.camera.heading),
            pitch: Cesium.Math.toDegrees(viewer.value.camera.pitch),
            roll: Cesium.Math.toDegrees(viewer.value.camera.roll)
        })

        // 保持历史记录在合理范围内
        if (cameraHistory.value.length > 50) {
            cameraHistory.value.shift()
        }
    }

    const restoreCameraPosition = (index = -1) => {
        if (!viewer.value || cameraHistory.value.length === 0) return

        const position = index >= 0 ? cameraHistory.value[index] : cameraHistory.value[cameraHistory.value.length - 1]

        viewer.value.camera.setView({
            destination: Cesium.Cartesian3.fromDegrees(position.longitude, position.latitude, position.height),
            orientation: {
                heading: Cesium.Math.toRadians(position.heading),
                pitch: Cesium.Math.toRadians(position.pitch),
                roll: Cesium.Math.toRadians(position.roll)
            }
        })
    }

    const flyToOverview = () => {
        if (!viewer.value) return

        viewer.value.camera.flyTo({
            destination: Cesium.Cartesian3.fromDegrees(120.7407750, 30.2272100, 15000),
            orientation: {
                heading: Cesium.Math.toRadians(0),
                pitch: Cesium.Math.toRadians(-90),
                roll: 0.0
            },
            duration: 3.0
        })

        console.log('🌍 飞行到总览视角')
    }

    const resetScene = () => {
        if (!viewer.value) return

        // 清除所有水流实体
        waterEntities.value.forEach(entity => {
            viewer.value.entities.remove(entity)
        })
        waterEntities.value = []

        // 重置场景设置
        sceneSettings.showWaterFlow = false
        sceneSettings.showWaterLevel = false

        // 重置相机
        viewer.value.camera.setView({
            destination: Cesium.Cartesian3.fromDegrees(120.7407750, 30.2272100, 8000),
            orientation: {
                heading: Cesium.Math.toRadians(0),
                pitch: Cesium.Math.toRadians(-45),
                roll: 0.0
            }
        })

        console.log('🔄 场景已重置')
    }

    const getPerformanceInfo = () => {
        if (!viewer.value) return null

        return {
            fps: viewer.value.targetFrameRate,
            resolution: Math.round(viewer.value.resolutionScale * 100),
            isPerformanceMode: sceneSettings.isPerformanceMode,
            isPaused: sceneSettings.isPaused,
            entitiesCount: viewer.value.entities.values.length,
            primitivesCount: viewer.value.scene.primitives.length
        }
    }

    return {
        // 状态
        viewer,
        waterEntities,
        sceneSettings,
        cameraHistory,

        // Actions
        setViewer,
        setFocusMethod,
        focusOnFacility,
        togglePerformanceMode,
        togglePause,
        showWaterFlow,
        toggleWaterLevel,
        saveCameraPosition,
        restoreCameraPosition,
        flyToOverview,
        resetScene,
        getPerformanceInfo
    }
})
```

