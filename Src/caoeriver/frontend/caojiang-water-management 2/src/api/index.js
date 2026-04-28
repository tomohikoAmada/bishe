// ============================================================================
// 1. src/api/index.js - API服务模块
// ============================================================================

// API配置
const API_CONFIG = {
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001',
    timeout: 10000,
    retryAttempts: 3,
    retryDelay: 1000
}

// WebSocket配置
const WS_CONFIG = {
    url: import.meta.env.VITE_WS_URL || 'ws://localhost:3001',
    reconnectAttempts: 5,
    reconnectDelay: 2000
}

// HTTP请求工具类
class ApiService {
    constructor() {
        this.baseURL = API_CONFIG.baseURL
        this.timeout = API_CONFIG.timeout
    }

    async request(url, options = {}) {
        const defaultOptions = {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
            timeout: this.timeout,
            ...options
        }

        const fullUrl = `${this.baseURL}${url}`

        try {
            const controller = new AbortController()
            const timeoutId = setTimeout(() => controller.abort(), this.timeout)

            const response = await fetch(fullUrl, {
                ...defaultOptions,
                signal: controller.signal
            })

            clearTimeout(timeoutId)

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`)
            }

            const data = await response.json()
            return {success: true, data}

        } catch (error) {
            console.error(`API请求失败 [${options.method || 'GET'} ${url}]:`, error.message)
            return {success: false, error: error.message}
        }
    }

    // GET请求
    async get(url) {
        return this.request(url, {method: 'GET'})
    }

    // POST请求
    async post(url, data) {
        return this.request(url, {
            method: 'POST',
            body: JSON.stringify(data)
        })
    }

    // PUT请求
    async put(url, data) {
        return this.request(url, {
            method: 'PUT',
            body: JSON.stringify(data)
        })
    }

    // DELETE请求
    async delete(url) {
        return this.request(url, {method: 'DELETE'})
    }
}

// 创建API服务实例
const apiService = new ApiService()

// WebSocket管理类
class WebSocketManager {
    constructor() {
        this.ws = null
        this.listeners = new Map()
        this.reconnectAttempts = 0
        this.maxReconnectAttempts = WS_CONFIG.reconnectAttempts
        this.reconnectDelay = WS_CONFIG.reconnectDelay
        this.isConnecting = false
        this.shouldReconnect = true
    }

    connect() {
        if (this.isConnecting || (this.ws && this.ws.readyState === WebSocket.OPEN)) {
            return Promise.resolve()
        }

        this.isConnecting = true

        return new Promise((resolve, reject) => {
            try {
                console.log('🔌 正在连接WebSocket...')
                this.ws = new WebSocket(WS_CONFIG.url)

                this.ws.onopen = () => {
                    console.log('✅ WebSocket连接成功')
                    this.isConnecting = false
                    this.reconnectAttempts = 0
                    this.emit('connected')
                    resolve()
                }

                this.ws.onmessage = (event) => {
                    try {
                        const message = JSON.parse(event.data)
                        console.log('📥 收到WebSocket消息:', message.type)
                        this.emit(message.type, message.data)
                    } catch (error) {
                        console.error('❌ 解析WebSocket消息失败:', error)
                    }
                }

                this.ws.onclose = (event) => {
                    console.log('🔌 WebSocket连接关闭:', event.code, event.reason)
                    this.isConnecting = false
                    this.emit('disconnected')

                    if (this.shouldReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
                        this.scheduleReconnect()
                    }
                }

                this.ws.onerror = (error) => {
                    console.error('❌ WebSocket连接错误:', error)
                    this.isConnecting = false
                    reject(error)
                }

            } catch (error) {
                this.isConnecting = false
                console.error('❌ WebSocket连接失败:', error)
                reject(error)
            }
        })
    }

    scheduleReconnect() {
        this.reconnectAttempts++
        const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1) // 指数退避

        console.log(`🔄 ${delay}ms后尝试重连 (${this.reconnectAttempts}/${this.maxReconnectAttempts})`)

        setTimeout(() => {
            if (this.shouldReconnect) {
                this.connect().catch(() => {
                    // 重连失败，继续尝试
                })
            }
        }, delay)
    }

    disconnect() {
        this.shouldReconnect = false
        if (this.ws) {
            this.ws.close()
            this.ws = null
        }
    }

    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, [])
        }
        this.listeners.get(event).push(callback)
    }

    off(event, callback) {
        if (this.listeners.has(event)) {
            const callbacks = this.listeners.get(event)
            const index = callbacks.indexOf(callback)
            if (index > -1) {
                callbacks.splice(index, 1)
            }
        }
    }

    emit(event, data) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).forEach(callback => {
                try {
                    callback(data)
                } catch (error) {
                    console.error(`WebSocket事件处理器错误 [${event}]:`, error)
                }
            })
        }
    }

    send(data) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(data))
        } else {
            console.warn('WebSocket未连接，无法发送消息')
        }
    }

    getReadyState() {
        return this.ws ? this.ws.readyState : WebSocket.CLOSED
    }

    isConnected() {
        return this.ws && this.ws.readyState === WebSocket.OPEN
    }
}

// 创建WebSocket管理器实例
const wsManager = new WebSocketManager()

// 水利监控API类
class WaterMonitoringAPI {
    constructor() {
        this.api = apiService
        this.ws = wsManager
    }

    // ========================================
    // REST API 方法
    // ========================================

    // 获取实时水利数据
    async getRealtimeWaterData() {
        return this.api.get('/api/water/realtime')
    }

    // 获取设施状态
    async getFacilitiesStatus() {
        return this.api.get('/api/facilities/status')
    }

    // 获取历史数据
    async getHistoricalData(hours = 24) {
        return this.api.get(`/api/history?hours=${hours}`)
    }

    // 获取活跃警报
    async getActiveAlerts() {
        return this.api.get('/api/alerts/active')
    }

    // 获取系统状态
    async getSystemStatus() {
        return this.api.get('/api/system/status')
    }

    // 获取地理位置数据
    async getLocations() {
        return this.api.get('/api/locations')
    }

    // 控制设施
    async controlFacility(facilityId, action, value = null) {
        return this.api.post('/api/facilities/control', {
            facilityId,
            action,
            value
        })
    }

    // 健康检查
    async healthCheck() {
        return this.api.get('/health')
    }

    // ========================================
    // WebSocket 方法
    // ========================================

    // 获取所有闸门详细数据
    async getGateDetails() {
        return this.api.get('/api/gates/details')
    }

// 获取单个闸门数据
    async getGateData(gateId) {
        return this.api.get(`/api/gates/${gateId}`)
    }

// 控制单个闸门
    async controlGate(gateId, action, value = null) {
        return this.api.post(`/api/gates/${gateId}/control`, {
            action,
            value
        })
    }

// 获取闸门历史数据
    async getGateHistory(gateId, hours = 24) {
        return this.api.get(`/api/gates/${gateId}/history?hours=${hours}`)
    }

    // 监听闸门数据更新
    onGatesUpdate(callback) {
        this.ws.on('gates_update', callback)
    }

    // 连接WebSocket
    async connectWebSocket() {
        return this.ws.connect()
    }

    // 断开WebSocket
    disconnectWebSocket() {
        this.ws.disconnect()
    }

    // 监听实时数据更新
    onWaterDataUpdate(callback) {
        this.ws.on('water_data_update', callback)
    }

    // 监听设施状态更新
    onFacilityStatusUpdate(callback) {
        this.ws.on('facility_status', callback)
    }

    // 监听系统状态更新
    onSystemStatusUpdate(callback) {
        this.ws.on('system_status', callback)
    }

    // 监听警报更新
    onAlertsUpdate(callback) {
        this.ws.on('alerts_update', callback)
    }

    // 监听初始数据
    onInitialData(callback) {
        this.ws.on('initial_data', callback)
    }

    // 监听连接状态
    onConnectionStatusChange(callback) {
        this.ws.on('connected', () => callback(true))
        this.ws.on('disconnected', () => callback(false))
    }

    // 移除事件监听器
    off(event, callback) {
        this.ws.off(event, callback)
    }

    // 获取WebSocket连接状态
    getConnectionStatus() {
        return {
            isConnected: this.ws.isConnected(),
            readyState: this.ws.getReadyState()
        }
    }
}

// 导出API实例
export const waterAPI = new WaterMonitoringAPI()
export default waterAPI