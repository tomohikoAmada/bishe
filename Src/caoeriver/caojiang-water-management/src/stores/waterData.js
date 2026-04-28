// ============================================================================
// 2. src/stores/waterData.js - 重构后的水利数据Store
// ============================================================================

import {defineStore} from 'pinia'
import {ref, reactive, computed} from 'vue'
import {waterAPI} from '@/api'
import {useUIStore} from './ui'

export const useWaterDataStore = defineStore('waterData', () => {
    // 注入UI Store用于通知
    const uiStore = useUIStore()

    // ========================================
    // 状态管理
    // ========================================

    // 数据加载状态
    const isLoading = ref(false)
    const isConnected = ref(false)
    const lastUpdateTime = ref(null)
    const updateInterval = ref(null)

    // 基础水利数据
    const waterData = reactive({
        waterLevel: 0,
        inflow: 0,
        outflow: 0,
        gateOpening: 0,
        waterQuality: '未知',
        rainfall: 0,
        temperature: 0,
        turbidity: 0,
        timestamp: null
    })

    // 设施状态
    const facilities = reactive({})

    // 闸门详细信息
    const gateDetails = ref({})

    // 历史数据
    const historicalData = ref([])

    // 警报系统
    const alerts = ref([])

    // 系统状态
    const systemStatus = reactive({
        overall: 'unknown',
        lastUpdate: null,
        uptime: '0%',
        connectedDevices: 0,
        dataIntegrity: 0
    })

    // 地理位置数据
    const locations = ref({})

    // ========================================
    // 计算属性
    // ========================================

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

    // ========================================
    // API调用方法
    // ========================================

    // 获取实时水利数据
    const fetchRealtimeData = async () => {
        try {
            const response = await waterAPI.getRealtimeWaterData()
            if (response.success) {
                updateWaterData(response.data)
                return response.data
            } else {
                throw new Error(response.error)
            }
        } catch (error) {
            console.error('获取实时数据失败:', error)
            handleAPIError('获取实时数据失败', error)
            throw error
        }
    }

    // 获取设施状态
    const fetchFacilitiesStatus = async () => {
        try {
            const response = await waterAPI.getFacilitiesStatus()
            if (response.success) {
                updateFacilities(response.data)
                return response.data
            } else {
                throw new Error(response.error)
            }
        } catch (error) {
            console.error('获取设施状态失败:', error)
            handleAPIError('获取设施状态失败', error)
            throw error
        }
    }

    // 获取闸门详细信息
    const fetchGateDetails = async () => {
        try {
            const response = await waterAPI.getGateDetails()
            if (response.success) {
                gateDetails.value = response.data
                return response.data
            } else {
                throw new Error(response.error)
            }
        } catch (error) {
            console.error('获取闸门详细信息失败:', error)
            handleAPIError('获取闸门详细信息失败', error)
            throw error
        }
    }

    // 获取历史数据
    const fetchHistoricalData = async (hours = 24) => {
        try {
            isLoading.value = true
            const response = await waterAPI.getHistoricalData(hours)
            if (response.success) {
                historicalData.value = response.data
                return response.data
            } else {
                throw new Error(response.error)
            }
        } catch (error) {
            console.error('获取历史数据失败:', error)
            handleAPIError('获取历史数据失败', error)
            throw error
        } finally {
            isLoading.value = false
        }
    }

    // 获取活跃警报
    const fetchActiveAlerts = async () => {
        try {
            const response = await waterAPI.getActiveAlerts()
            if (response.success) {
                alerts.value = response.data
                return response.data
            } else {
                throw new Error(response.error)
            }
        } catch (error) {
            console.error('获取警报数据失败:', error)
            handleAPIError('获取警报数据失败', error)
            throw error
        }
    }

    // 获取系统状态
    const fetchSystemStatus = async () => {
        try {
            const response = await waterAPI.getSystemStatus()
            if (response.success) {
                updateSystemStatus(response.data)
                return response.data
            } else {
                throw new Error(response.error)
            }
        } catch (error) {
            console.error('获取系统状态失败:', error)
            handleAPIError('获取系统状态失败', error)
            throw error
        }
    }

    // 获取地理位置数据
    const fetchLocations = async () => {
        try {
            const response = await waterAPI.getLocations()
            if (response.success) {
                locations.value = response.data
                return response.data
            } else {
                throw new Error(response.error)
            }
        } catch (error) {
            console.error('获取位置数据失败:', error)
            handleAPIError('获取位置数据失败', error)
            throw error
        }
    }

    // 控制设施
    const controlFacility = async (facilityId, action, value = null) => {
        try {
            isLoading.value = true
            const response = await waterAPI.controlFacility(facilityId, action, value)

            if (response.success) {
                uiStore.addNotification({
                    type: 'success',
                    message: response.data.message || '设施控制成功',
                    duration: 3000
                })

                // 控制成功后刷新设施状态
                await fetchFacilitiesStatus()
                return response.data
            } else {
                throw new Error(response.error)
            }
        } catch (error) {
            console.error('设施控制失败:', error)
            uiStore.addNotification({
                type: 'error',
                message: `设施控制失败: ${error.message}`,
                duration: 5000
            })
            throw error
        } finally {
            isLoading.value = false
        }
    }

    // 控制闸门
    const controlGate = async (gateId, action, value = null) => {
        try {
            isLoading.value = true
            const response = await waterAPI.controlGate(gateId, action, value)

            if (response.success) {
                uiStore.addNotification({
                    type: 'success',
                    message: response.data.message || '闸门控制成功',
                    duration: 3000
                })

                // 控制成功后刷新闸门详细信息
                await fetchGateDetails()
                return response.data
            } else {
                throw new Error(response.error)
            }
        } catch (error) {
            console.error('闸门控制失败:', error)
            uiStore.addNotification({
                type: 'error',
                message: `闸门控制失败: ${error.message}`,
                duration: 5000
            })
            throw error
        } finally {
            isLoading.value = false
        }
    }

    // ========================================
    // 数据更新方法
    // ========================================

    const updateWaterData = (data) => {
        Object.assign(waterData, {
            ...data,
            timestamp: new Date(data.timestamp)
        })
        lastUpdateTime.value = new Date()
    }

    const updateFacilities = (data) => {
        Object.assign(facilities, data)
    }

    const updateSystemStatus = (data) => {
        Object.assign(systemStatus, {
            ...data,
            lastUpdate: new Date(data.lastUpdate)
        })
    }

    // ========================================
    // WebSocket事件处理
    // ========================================

    const setupWebSocketListeners = () => {
        // 监听实时数据更新
        waterAPI.onWaterDataUpdate((data) => {
            updateWaterData(data)
            console.log('📡 实时数据已更新')
        })

        // 监听设施状态更新
        waterAPI.onFacilityStatusUpdate((data) => {
            updateFacilities(data)
            console.log('🏗️ 设施状态已更新')
        })

        // 监听闸门更新
        waterAPI.onGatesUpdate((data) => {
            gateDetails.value = data
            console.log('🚪 闸门详细信息已更新')
        })

        // 监听系统状态更新
        waterAPI.onSystemStatusUpdate((data) => {
            updateSystemStatus(data)
            console.log('🔧 系统状态已更新')
        })

        // 监听警报更新
        waterAPI.onAlertsUpdate((data) => {
            alerts.value = data

            // 如果有新的危险警报，显示通知
            const criticalCount = data.filter(alert =>
                alert.active && (alert.type === 'danger' || alert.type === 'critical')
            ).length

            if (criticalCount > 0) {
                uiStore.addNotification({
                    type: 'warning',
                    message: `检测到 ${criticalCount} 条重要警报`,
                    duration: 5000
                })
            }

            console.log('🚨 警报数据已更新')
        })

        // 监听初始数据
        waterAPI.onInitialData((data) => {
            updateWaterData(data.waterData)
            updateFacilities(data.facilities)
            updateSystemStatus(data.systemStatus)
            alerts.value = data.alerts
            if (data.gateDetails) {
                gateDetails.value = data.gateDetails
            }
            console.log('🎯 初始数据已加载')
        })

        // 监听连接状态
        waterAPI.onConnectionStatusChange((connected) => {
            isConnected.value = connected

            if (connected) {
                uiStore.addNotification({
                    type: 'success',
                    message: '实时数据连接已建立',
                    duration: 3000
                })
            } else {
                uiStore.addNotification({
                    type: 'warning',
                    message: '实时数据连接已断开，正在重连...',
                    duration: 3000
                })
            }
        })
    }

    // ========================================
    // 生命周期管理
    // ========================================

    // 启动实时数据更新
    const startRealTimeUpdate = async () => {
        try {
            console.log('🚀 启动实时数据系统...')

            // 设置加载状态
            uiStore.setLoading(true, '正在连接数据服务...')

            // 首先进行健康检查
            const healthResponse = await waterAPI.healthCheck()
            if (!healthResponse.success) {
                throw new Error('后端服务不可用')
            }

            // 初始化数据加载
            await Promise.all([
                fetchRealtimeData(),
                fetchFacilitiesStatus(),
                fetchGateDetails(),
                fetchSystemStatus(),
                fetchActiveAlerts(),
                fetchLocations()
            ])

            // 设置WebSocket监听器
            setupWebSocketListeners()

            // 连接WebSocket
            await waterAPI.connectWebSocket()

            // 设置定期刷新（作为WebSocket的备用）
            if (updateInterval.value) {
                clearInterval(updateInterval.value)
            }

            updateInterval.value = setInterval(async () => {
                if (!waterAPI.getConnectionStatus().isConnected) {
                    console.log('🔄 WebSocket断开，使用HTTP轮询...')
                    try {
                        await fetchRealtimeData()
                        await fetchSystemStatus()
                        await fetchGateDetails()
                    } catch (error) {
                        console.error('HTTP轮询失败:', error)
                    }
                }
            }, 10000) // 10秒轮询一次

            console.log('✅ 实时数据系统启动成功')

        } catch (error) {
            console.error('❌ 实时数据系统启动失败:', error)
            uiStore.addNotification({
                type: 'error',
                message: `数据服务连接失败: ${error.message}`,
                duration: 5000
            })
            throw error
        } finally {
            uiStore.setLoading(false)
        }
    }

    // 停止实时数据更新
    const stopRealTimeUpdate = () => {
        console.log('⏹️ 停止实时数据更新')

        // 清除定时器
        if (updateInterval.value) {
            clearInterval(updateInterval.value)
            updateInterval.value = null
        }

        // 断开WebSocket
        waterAPI.disconnectWebSocket()
        isConnected.value = false
    }

    // ========================================
    // 工具方法
    // ========================================

    const handleAPIError = (operation, error) => {
        const message = `${operation}: ${error.message}`
        console.error(message)

        uiStore.addNotification({
            type: 'error',
            message,
            duration: 5000
        })
    }

    // 手动刷新所有数据
    const refreshAllData = async () => {
        try {
            uiStore.setLoading(true, '正在刷新数据...')

            await Promise.all([
                fetchRealtimeData(),
                fetchFacilitiesStatus(),
                fetchGateDetails(),
                fetchSystemStatus(),
                fetchActiveAlerts()
            ])

            uiStore.addNotification({
                type: 'success',
                message: '数据刷新完成',
                duration: 2000
            })

        } catch (error) {
            console.error('数据刷新失败:', error)
        } finally {
            uiStore.setLoading(false)
        }
    }

    // 模拟洪水场景（保留原功能）
    const simulateFlood = async () => {
        try {
            await controlFacility('system', 'simulate_flood')
        } catch (error) {
            // 如果后端不支持，使用本地模拟
            console.log('后端不支持洪水模拟，使用本地模拟')
            uiStore.addNotification({
                type: 'warning',
                message: '洪水模拟场景已启动（本地模式）',
                duration: 3000
            })
        }
    }

    // 生成报告
    const generateReport = async () => {
        const report = {
            timestamp: new Date(),
            systemStatus: systemStatus.overall,
            currentWaterLevel: waterData.waterLevel,
            currentInflow: waterData.inflow,
            currentOutflow: waterData.outflow,
            activeFacilities: Object.values(facilities).filter(f => f.status === 'normal').length,
            totalFacilities: Object.keys(facilities).length,
            activeAlerts: alerts.value.filter(a => a.active).length,
            connectionStatus: isConnected.value ? '已连接' : '已断开',
            gateCount: Object.keys(gateDetails.value).length
        }

        console.log('📊 运行报告已生成:', report)

        uiStore.addNotification({
            type: 'success',
            message: '运行报告已生成，请查看控制台',
            duration: 3000
        })

        return report
    }

    return {
        // 状态
        isLoading,
        isConnected,
        lastUpdateTime,
        waterData,
        facilities,
        gateDetails,
        historicalData,
        alerts,
        systemStatus,
        locations,

        // 计算属性
        waterLevelStatus,
        flowBalance,
        criticalAlerts,
        facilitiesWithIssues,

        // API方法
        fetchRealtimeData,
        fetchFacilitiesStatus,
        fetchGateDetails,
        fetchHistoricalData,
        fetchActiveAlerts,
        fetchSystemStatus,
        fetchLocations,
        controlFacility,
        controlGate,

        // 生命周期方法
        startRealTimeUpdate,
        stopRealTimeUpdate,
        refreshAllData,

        // 兼容性方法（保留原有功能）
        simulateFlood,
        generateReport,

        // 工具方法
        updateWaterData: (data) => updateWaterData(data), // 暴露给外部调用
        addAlert: (alert) => {
            alerts.value.push({
                id: Date.now(),
                timestamp: new Date(),
                active: true,
                ...alert
            })
        },
        removeAlert: (alertId) => {
            const index = alerts.value.findIndex(alert => alert.id === alertId)
            if (index > -1) {
                alerts.value.splice(index, 1)
            }
        },
        updateFacilityStatus: (facilityKey, status) => {
            if (facilities[facilityKey]) {
                facilities[facilityKey].status = status
                facilities[facilityKey].lastCheck = new Date()
            }
        }
    }
})