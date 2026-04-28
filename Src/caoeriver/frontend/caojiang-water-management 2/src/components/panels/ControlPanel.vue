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

      <!-- <button class="control-button" @click="showWaterFlow">
        💧 {{ sceneSettings.showWaterFlow ? '隐藏' : '显示' }}水流方向
      </button> -->

      <!-- <button class="control-button" @click="toggleWaterLevel">
        📊 {{ sceneSettings.showWaterLevel ? '隐藏' : '显示' }}水位区域
      </button> -->

      <!-- <button class="control-button" @click="simulateFlood">
        ⚠️ 模拟洪水场景
      </button> -->

      <button class="control-button" @click="goToGrafana">
        📋 BI 报表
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

    const goToGrafana = () => {
      window.open('https://grafana-bi.caoeriver.nanoblade.top', '_blank');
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
      togglePause,
      goToGrafana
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
    position: fixed;
    left: 0;
    top: 0;
    width: 100vw;
    height: 100vh;
    max-width: none;
    max-height: none;
    z-index: 2000;
    border-radius: 0;
    padding: 20px 10px 10px 10px;
    animation: slideInLeft 0.3s;
  }
}
.slide-panel-enter-active, .slide-panel-leave-active {
  transition: transform 0.3s, opacity 0.3s;
}
.slide-panel-enter-from, .slide-panel-leave-to {
  transform: translateX(-100%);
  opacity: 0;
}
@keyframes slideInLeft {
  from { transform: translateX(-100%); }
  to { transform: translateX(0); }
}
</style>