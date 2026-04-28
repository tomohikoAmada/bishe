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
import {ref, onMounted, onUnmounted, watch, nextTick, reactive, computed} from 'vue'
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

    const waterData = computed(() => waterDataStore.waterData)
    const facilities = computed(() => waterDataStore.facilities)
    const gateDetails = computed(() => waterDataStore.gateDetails) // ⭐ 新增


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

    // 获取闸门实时数据
    const getGateRealTimeData = (gateKey) => {
      // ⭐ 优先使用详细闸门数据，如果没有则使用计算值
      const detailedGate = gateDetails.value[gateKey]

      if (detailedGate) {
        // 使用真实的后端闸门数据
        return {
          opening: detailedGate.opening?.toFixed(1) || '数据加载中...',
          flow: detailedGate.flowRate?.toFixed(1) || '数据加载中...',
          status: detailedGate.status || 'normal',
          lastCheck: detailedGate.lastMaintenance ?
              new Date(detailedGate.lastMaintenance).toLocaleString('zh-CN') :
              '数据加载中...',
          waterLevel: waterData.value.waterLevel?.toFixed(1) || '数据加载中...',
          temperature: detailedGate.temperature?.toFixed(1) || '数据加载中...',
          vibration: detailedGate.vibration?.toFixed(2) || '数据加载中...',
          pressure: detailedGate.pressure?.toFixed(2) || '数据加载中...',
          motorCurrent: detailedGate.motorCurrent?.toFixed(1) || '数据加载中...',
          operationHours: Math.round(detailedGate.operationHours) || 0,
          alerts: detailedGate.alerts || []
        }
      } else {
        // // 降级方案：使用计算值（如果后端数据不可用）
        // const facility = facilities.value[gateKey] || {}
        // const currentWater = waterData.value
        //
        // const gateOpenings = {
        //   gate1: Math.max(0, Math.min(100, currentWater.gateOpening - 10)),
        //   gate2: Math.max(0, Math.min(100, currentWater.gateOpening - 5)),
        //   gate3: currentWater.gateOpening,
        //   gate4: Math.max(0, Math.min(100, currentWater.gateOpening + 5)),
        //   gate5: Math.max(0, Math.min(100, currentWater.gateOpening + 10))
        // }
        //
        // const gateFlows = {
        //   gate1: Math.round(currentWater.outflow * 0.15),
        //   gate2: Math.round(currentWater.outflow * 0.18),
        //   gate3: Math.round(currentWater.outflow * 0.22),
        //   gate4: Math.round(currentWater.outflow * 0.20),
        //   gate5: Math.round(currentWater.outflow * 0.25)
        // }
        //
        // return {
        //   opening: (gateOpenings[gateKey] || currentWater.gateOpening).toFixed(1),
        //   flow: gateFlows[gateKey] || Math.round(currentWater.outflow * 0.2),
        //   status: facility.status || 'normal',
        //   lastCheck: facility.lastCheck ?
        //       new Date(facility.lastCheck).toLocaleString('zh-CN') :
        //       '数据加载中...',
        //   waterLevel: currentWater.waterLevel?.toFixed(1) || '数据加载中...',
        //   temperature: currentWater.temperature?.toFixed(1) || '数据加载中...',
        //   vibration: '数据加载中...',
        //   pressure: '数据加载中...',
        //   motorCurrent: '数据加载中...',
        //   operationHours: 0,
        //   alerts: []
        // }
      }
    }

    const generateGateDescription = (gateName, gateKey, location) => {
      const gateData = getGateRealTimeData(gateKey)
      const statusColors = {
        normal: '#28a745',
        warning: '#ffc107',
        danger: '#dc3545'
      }
      const statusTexts = {
        normal: '正常运行',
        warning: '维护中',
        danger: '异常'
      }

      // 构建警报显示
      const alertsHtml = gateData.alerts && gateData.alerts.length > 0 ?
          `<div style="margin-top: 8px; padding: 6px; background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 4px;">
       <strong style="color: #856404;">⚠️ 警报:</strong><br>
       ${gateData.alerts.map(alert => `<small style="color: #856404;">• ${alert}</small>`).join('<br>')}
     </div>` : ''

      return `
    <div style="font-family: Arial, sans-serif; color: #333;">
      <h3 style="color: #0066cc; margin-bottom: 10px;">🚪 ${gateName}</h3>

      <!-- 基本信息 -->
      <div style="margin-bottom: 8px;">
        <strong>位置:</strong> ${location.lon.toFixed(6)}, ${location.lat.toFixed(6)}
      </div>
      <div style="margin-bottom: 8px;">
        <strong>状态:</strong>
        <span style="color: ${statusColors[gateData.status]}; font-weight: bold;">
          ${statusTexts[gateData.status]}
        </span>
      </div>

      <!-- 运行参数 -->
      <div style="margin-bottom: 8px;">
        <strong>开启度:</strong>
        <span style="color: #007bff; font-weight: bold;">${gateData.opening}%</span>
      </div>
      <div style="margin-bottom: 8px;">
        <strong>通过流量:</strong>
        <span style="color: #17a2b8; font-weight: bold;">${gateData.flow} m³/s</span>
      </div>
      <div style="margin-bottom: 8px;">
        <strong>水位:</strong>
        <span style="color: #6f42c1; font-weight: bold;">${gateData.waterLevel} m</span>
      </div>

      <!-- 传感器数据 -->
      <div style="margin-bottom: 8px;">
        <strong>闸门温度:</strong> ${gateData.temperature}°C
      </div>
      <div style="margin-bottom: 8px;">
        <strong>振动级别:</strong> ${gateData.vibration} mm/s
      </div>
      <div style="margin-bottom: 8px;">
        <strong>水压:</strong> ${gateData.pressure} MPa
      </div>
      <div style="margin-bottom: 8px;">
        <strong>电机电流:</strong> ${gateData.motorCurrent} A
      </div>

      <!-- 维护信息 -->
      <div style="margin-bottom: 8px;">
        <strong>运行时间:</strong> ${gateData.operationHours} 小时
      </div>
      <div style="margin-bottom: 8px;">
        <strong>最后检查:</strong> ${gateData.lastCheck}
      </div>

      ${alertsHtml}

      <div style="margin-top: 10px; padding: 8px; background: #f8f9fa; border-left: 4px solid #0066cc;">
        <small>✨ <strong>实时数据</strong> - 数据来源：后端API服务</small>
        <br><small>📡 数据更新频率：每5秒</small>
      </div>
    </div>
  `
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
            // 检测是否为移动端（宽度小于高度）
            const isMobile = window.innerWidth < window.innerHeight
            const containerRect = cesiumContainer.value.getBoundingClientRect()
            
            let left, top

            if (isMobile) {
              // 移动端：信息框居中显示
              left = (containerRect.width - 400) / 2  // 400px是信息框宽度
              top = (containerRect.height - 300) / 2  // 300px是信息框高度
              
              // 确保不超出边界
              left = Math.max(20, Math.min(left, containerRect.width - 420))
              top = Math.max(20, Math.min(top, containerRect.height - 320))
              
              console.log(`📱 移动端：信息框居中显示 (${left}, ${top})`)
            } else {
              // PC端：保持原有逻辑，在点击位置附近显示
              const position = event.position
              
              // 调整信息框位置，避免被遮挡
              left = position.x + 20
              top = position.y - 50

              // 边界检查
              if (left + 400 > containerRect.width) {
                left = position.x - 420 // 显示在左侧
              }
              if (top < 20) {
                top = 20
              }
              if (top + 300 > containerRect.height) {
                top = containerRect.height - 320
              }
              
              console.log(`💻 PC端：信息框在点击位置附近显示 (${left}, ${top})`)
            }

            // ⭐ 获取实时描述内容
            const description = entity.description.getValue ?
                entity.description.getValue() :
                entity.description

            showCustomInfoBox(entity.name, description, left, top)

            console.log(`📍 点击了设施: ${entity.name} (显示实时数据)`)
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
        {location: locations.gate1, name: '1号闸门', key: 'gate1', color: Cesium.Color.ORANGE},
        {location: locations.gate2, name: '2号闸门', key: 'gate2', color: Cesium.Color.YELLOW},
        {location: locations.gate3, name: '3号闸门', key: 'gate3', color: Cesium.Color.CYAN},
        {location: locations.gate4, name: '4号闸门', key: 'gate4', color: Cesium.Color.MAGENTA},
        {location: locations.gate5, name: '5号闸门', key: 'gate5', color: Cesium.Color.LIME}
      ]

      gates.forEach((gate, index) => {
        viewer.entities.add({
          position: Cesium.Cartesian3.fromDegrees(gate.location.lon, gate.location.lat),
          name: gate.name,
          description: new Cesium.CallbackProperty(() => {
            return generateGateDescription(gate.name, gate.key, gate.location)
          }, false),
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
          gateNumber: index + 1,
          gateKey: gate.key  // ⭐ 新增：存储闸门标识
        })
      })

      console.log('✅ 5个闸门已创建完成（实时数据驱动）')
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

    // 监听数据变化，自动更新显示
    watch([waterData, facilities], () => {
      console.log('🔄 水利数据已更新，闸门信息将自动刷新')
    }, {deep: true})

    onMounted(() => {
      nextTick(() => {
        setTimeout(initializeCesium, 100)
      })
      
      // 监听窗口大小变化，重新计算信息框位置
      window.addEventListener('resize', handleWindowResize)
    })

    onUnmounted(() => {
      if (viewer) {
        viewer.destroy()
        viewer = null
      }
      
      // 移除窗口大小变化监听
      window.removeEventListener('resize', handleWindowResize)
    })

    // 窗口大小变化处理函数
    const handleWindowResize = () => {
      // 如果信息框正在显示，重新计算位置
      if (customInfoBox.show) {
        const isMobile = window.innerWidth < window.innerHeight
        const containerRect = cesiumContainer.value.getBoundingClientRect()
        
        if (isMobile) {
          // 移动端：重新居中
          const left = Math.max(20, Math.min((containerRect.width - 400) / 2, containerRect.width - 420))
          const top = Math.max(20, Math.min((containerRect.height - 300) / 2, containerRect.height - 320))
          
          customInfoBox.style.left = left + 'px'
          customInfoBox.style.top = top + 'px'
          
          console.log('📱 窗口大小变化：重新居中信息框')
        }
      }
    }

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

/* 移动端特殊样式 */
@media (max-aspect-ratio: 1/1) {
  .custom-info-box {
    max-width: 90vw;
    min-width: 280px;
    border-radius: 12px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  }

  .info-box-header {
    padding: 16px 20px;
    border-radius: 10px 10px 0 0;
  }

  .info-box-header h4 {
    font-size: 18px;
  }

  .close-btn {
    width: 32px;
    height: 32px;
    font-size: 24px;
    min-width: 32px; /* 确保触摸区域足够大 */
  }

  .info-box-content {
    padding: 20px;
    max-height: 60vh;
    font-size: 16px;
    line-height: 1.6;
  }

  /* 移动端滚动条样式 */
  .info-box-content::-webkit-scrollbar {
    width: 8px;
  }

  .info-box-content::-webkit-scrollbar-track {
    background: #f5f5f5;
    border-radius: 4px;
  }

  .info-box-content::-webkit-scrollbar-thumb {
    background: #0066cc;
    border-radius: 4px;
    min-height: 40px; /* 确保滚动条足够大，便于触摸 */
  }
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

.slide-panel-right-enter-active, .slide-panel-right-leave-active {
  transition: transform 0.3s, opacity 0.3s;
}
.slide-panel-right-enter-from, .slide-panel-right-leave-to {
  transform: translateX(100%);
  opacity: 0;
}

@media (max-width: 768px) {
  .header {
    height: var(--header-height-mobile);
    padding: 0 var(--spacing-md);
  }
  .header-left .title {
    font-size: 16px;
  }
  .header-right {
    gap: var(--spacing-xs);
  }
  .status-indicator, .time-indicator {
    font-size: 10px;
    padding: 2px 6px;
  }
  .quick-actions {
    gap: 2px;
  }
}
</style>