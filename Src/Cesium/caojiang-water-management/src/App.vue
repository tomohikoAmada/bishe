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