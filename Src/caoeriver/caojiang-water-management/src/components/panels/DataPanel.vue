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
          {{ flowBalance > 0 ? '+' : '' }}{{ formatNumber(flowBalance) }} m³/s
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

      <!-- 有问题的设施列表和闸门警报 -->
      <div v-if="facilitiesWithIssues.length > 0 || gateAlerts.length > 0" class="issues-list">
        <div class="issues-title">⚠️ 需要关注：</div>

        <!-- 设施状态问题 -->
        <div
            v-for="[key, facility] in facilitiesWithIssues"
            :key="key"
            class="issue-item"
            :class="facility.status"
        >
          <span class="issue-name">{{ facility.name }}</span>
          <span class="issue-status">{{ getStatusText(facility.status) }}</span>
        </div>

        <!-- 闸门警报 -->
        <div
            v-for="alert in gateAlerts"
            :key="alert.id"
            class="issue-item gate-alert"
            :class="alert.severity"
        >
          <span class="issue-name">{{ alert.gateName }}</span>
          <span class="issue-status alert-detail">
            ⚠️ {{ alert.message }}
            <span v-if="alert.message.includes('温度')" class="alert-value">
              ({{ alert.temperature }}°C)
            </span>
            <span v-if="alert.message.includes('压')" class="alert-value">
              ({{ alert.pressure }} MPa)
            </span>
            <span v-if="alert.message.includes('振动')" class="alert-value">
              ({{ alert.vibration }} mm/s)
            </span>
          </span>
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
      return alerts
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

    const formatNumber = (num) => {
      if (typeof num !== 'number') return num
      return parseFloat(num.toFixed(2))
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
      gateDetails,
      gateAlerts,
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
      formatTime,
      formatNumber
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

/* 闸门警报样式 */
.issue-item.gate-alert {
  flex-direction: column;
  align-items: flex-start;
  padding: 6px 8px;
}

.issue-item.gate-alert .issue-name {
  margin-bottom: 2px;
  font-weight: 600;
}

.alert-detail {
  font-size: 11px;
  color: #ffcc80;
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.alert-value {
  color: #ff9800;
  font-weight: 600;
  background: rgba(255, 152, 0, 0.2);
  padding: 1px 4px;
  border-radius: 3px;
  font-size: 10px;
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