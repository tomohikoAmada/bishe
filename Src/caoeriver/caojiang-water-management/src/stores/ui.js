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