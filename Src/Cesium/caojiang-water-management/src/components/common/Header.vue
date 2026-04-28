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