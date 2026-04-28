import {defineStore} from 'pinia'
import {ref, reactive} from 'vue'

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