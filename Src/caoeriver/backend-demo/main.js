const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');
const http = require('http');

// 创建Express应用
const app = express();
const server = http.createServer(app);

// 中间件
app.use(cors()); // 允许跨域
app.use(express.json()); // 解析JSON

// ============================================================================
// 模拟数据生成器
// ============================================================================

// 当前实时数据
let currentWaterData = {
    waterLevel: 23.5,
    inflow: 145,
    outflow: 128,
    gateOpening: 65,
    waterQuality: '优',
    rainfall: 2.3,
    temperature: 22.5,
    turbidity: 1.2,
    timestamp: new Date()
};

// 详细闸门数据
let gateDetails = {
    gate1: {
        id: 'gate1',
        name: '1号闸门',
        opening: 55.0,           // 开启度 (%)
        flowRate: 25.5,          // 通过流量 (m³/s)
        temperature: 22.1,       // 闸门温度 (°C)
        vibration: 0.15,         // 振动级别 (mm/s)
        pressure: 1.85,          // 水压 (MPa)
        motorCurrent: 12.5,      // 电机电流 (A)
        operationHours: 2450,    // 运行小时数
        lastMaintenance: new Date('2024-01-15'),
        status: 'normal',
        alerts: [],
        position: {lon: 120.735996, lat: 30.230256}
    },
    gate2: {
        id: 'gate2',
        name: '2号闸门',
        opening: 60.0,
        flowRate: 28.2,
        temperature: 23.5,
        vibration: 0.25,
        pressure: 1.92,
        motorCurrent: 13.8,
        operationHours: 2380,
        lastMaintenance: new Date('2024-01-10'),
        status: 'warning',
        alerts: ['温度偏高'],
        position: {lon: 120.736805, lat: 30.229281}
    },
    gate3: {
        id: 'gate3',
        name: '3号闸门',
        opening: 65.0,
        flowRate: 32.1,
        temperature: 21.8,
        vibration: 0.12,
        pressure: 1.88,
        motorCurrent: 11.9,
        operationHours: 2520,
        lastMaintenance: new Date('2024-01-20'),
        status: 'normal',
        alerts: [],
        position: {lon: 120.737529, lat: 30.228610}
    },
    gate4: {
        id: 'gate4',
        name: '4号闸门',
        opening: 70.0,
        flowRate: 35.8,
        temperature: 22.7,
        vibration: 0.18,
        pressure: 1.95,
        motorCurrent: 14.2,
        operationHours: 2610,
        lastMaintenance: new Date('2024-01-25'),
        status: 'normal',
        alerts: [],
        position: {lon: 120.738219, lat: 30.227945}
    },
    gate5: {
        id: 'gate5',
        name: '5号闸门',
        opening: 75.0,
        flowRate: 38.9,
        temperature: 24.1,
        vibration: 0.22,
        pressure: 1.98,
        motorCurrent: 15.1,
        operationHours: 2720,
        lastMaintenance: new Date('2024-01-30'),
        status: 'normal',
        alerts: [],
        position: {lon: 120.739103, lat: 30.227100}
    }
};

// 设施状态数据
let facilities = {
    damStart: {name: '水坝起点', status: 'normal', lastCheck: new Date()},
    damEnd: {name: '水坝终点', status: 'normal', lastCheck: new Date()},
    gate1: {name: '1号闸门', status: 'normal', lastCheck: new Date()},
    gate2: {name: '2号闸门', status: 'warning', lastCheck: new Date()},
    gate3: {name: '3号闸门', status: 'normal', lastCheck: new Date()},
    gate4: {name: '4号闸门', status: 'normal', lastCheck: new Date()},
    gate5: {name: '5号闸门', status: 'normal', lastCheck: new Date()}
};

// 历史数据（保存最近24小时，每10分钟一个点）
let historicalData = [];

// 警报数据
let alerts = [
    {
        id: 1,
        type: 'warning',
        icon: '🔧',
        message: '2号闸站正在进行例行维护',
        timestamp: new Date(),
        active: true
    }
];

// 系统状态
let systemStatus = {
    overall: 'normal',
    lastUpdate: new Date(),
    uptime: '99.8%',
    connectedDevices: 24,
    dataIntegrity: 98.5
};

// 地理位置数据（固定的）
const locations = {
    damStart: {lon: 120.734882, lat: 30.231245, name: '水坝起点'},
    damEnd: {lon: 120.740008, lat: 30.226421, name: '水坝终点'},
    gate1: {lon: 120.735996, lat: 30.230256, name: '1号闸门'},
    gate2: {lon: 120.736123, lat: 30.229876, name: '2号闸门'},
    gate3: {lon: 120.736445, lat: 30.229234, name: '3号闸门'},
    gate4: {lon: 120.737001, lat: 30.228654, name: '4号闸门'},
    gate5: {lon: 120.737789, lat: 30.228123, name: '5号闸门'}
};

// ============================================================================
// 数据更新函数
// ============================================================================

function updateWaterData() {
    // 模拟水位变化 (±0.3米)
    currentWaterData.waterLevel += (Math.random() - 0.5) * 0.6;
    currentWaterData.waterLevel = Math.max(20, Math.min(28, currentWaterData.waterLevel));
    currentWaterData.waterLevel = parseFloat(currentWaterData.waterLevel.toFixed(2));

    // 模拟流量变化
    currentWaterData.inflow += (Math.random() - 0.5) * 10;
    currentWaterData.inflow = Math.max(100, Math.min(200, currentWaterData.inflow));
    currentWaterData.inflow = parseFloat(currentWaterData.inflow.toFixed(1));

    currentWaterData.outflow += (Math.random() - 0.5) * 8;
    currentWaterData.outflow = Math.max(90, Math.min(180, currentWaterData.outflow));
    currentWaterData.outflow = parseFloat(currentWaterData.outflow.toFixed(1));

    // 模拟闸门开度变化
    currentWaterData.gateOpening += (Math.random() - 0.5) * 4;
    currentWaterData.gateOpening = Math.max(0, Math.min(100, currentWaterData.gateOpening));
    currentWaterData.gateOpening = parseFloat(currentWaterData.gateOpening.toFixed(1));

    // 模拟降雨量变化
    if (Math.random() < 0.1) { // 10%概率下雨
        currentWaterData.rainfall = parseFloat((Math.random() * 5).toFixed(2));
    } else {
        currentWaterData.rainfall = Math.max(0, currentWaterData.rainfall - 0.1);
    }

    // 模拟温度变化
    currentWaterData.temperature += (Math.random() - 0.5) * 1;
    currentWaterData.temperature = Math.max(15, Math.min(35, currentWaterData.temperature));
    currentWaterData.temperature = parseFloat(currentWaterData.temperature.toFixed(1));

    // 模拟浊度变化
    currentWaterData.turbidity += (Math.random() - 0.5) * 0.2;
    currentWaterData.turbidity = Math.max(0.5, Math.min(3.0, currentWaterData.turbidity));
    currentWaterData.turbidity = parseFloat(currentWaterData.turbidity.toFixed(2));

    // 随机变化水质
    if (Math.random() < 0.05) {
        const qualities = ['优', '良', '中'];
        currentWaterData.waterQuality = qualities[Math.floor(Math.random() * qualities.length)];
    }

    currentWaterData.timestamp = new Date();
}

function updateGateDetails() {
    Object.keys(gateDetails).forEach(gateId => {
        const gate = gateDetails[gateId];

        // 模拟开启度变化 (±2%)
        gate.opening += (Math.random() - 0.5) * 4;
        gate.opening = Math.max(0, Math.min(100, gate.opening));
        gate.opening = parseFloat(gate.opening.toFixed(1));

        // 根据开启度计算流量 (开启度越大，流量越大)
        const baseFlow = (gate.opening / 100) * 45; // 最大45 m³/s
        gate.flowRate = baseFlow + (Math.random() - 0.5) * 5;
        gate.flowRate = Math.max(0, parseFloat(gate.flowRate.toFixed(1)));

        // 模拟温度变化
        gate.temperature += (Math.random() - 0.5) * 1.0;
        gate.temperature = Math.max(15, Math.min(35, gate.temperature));
        gate.temperature = parseFloat(gate.temperature.toFixed(1));

        // 模拟振动变化
        gate.vibration += (Math.random() - 0.5) * 0.05;
        gate.vibration = Math.max(0.05, Math.min(0.5, gate.vibration));
        gate.vibration = parseFloat(gate.vibration.toFixed(2));

        // 模拟水压变化
        gate.pressure += (Math.random() - 0.5) * 0.1;
        gate.pressure = Math.max(1.0, Math.min(2.5, gate.pressure));
        gate.pressure = parseFloat(gate.pressure.toFixed(2));

        // 模拟电机电流 (与开启度相关)
        const baseCurrent = (gate.opening / 100) * 20; // 最大20A
        gate.motorCurrent = baseCurrent + (Math.random() - 0.5) * 2;
        gate.motorCurrent = Math.max(0, parseFloat(gate.motorCurrent.toFixed(1)));

        // 增加运行小时数
        gate.operationHours += 0.001; // 每次更新增加一点点

        // 随机生成状态变化
        if (Math.random() < 0.05) { // 5%概率状态变化
            const statuses = ['normal', 'warning', 'normal', 'normal']; // normal概率更高
            gate.status = statuses[Math.floor(Math.random() * statuses.length)];
        }

        // 基于参数生成警报
        gate.alerts = [];
        if (gate.temperature > 30) gate.alerts.push('温度过高');
        if (gate.vibration > 0.3) gate.alerts.push('振动异常');
        if (gate.pressure > 2.2) gate.alerts.push('水压过高');
        if (gate.motorCurrent > 18) gate.alerts.push('电机负载过高');

        // 同步到 facilities 数据
        if (facilities[gateId]) {
            facilities[gateId].status = gate.status;
            facilities[gateId].lastCheck = new Date();
        }
    });
}

function updateFacilities() {
    // 随机更新设施状态
    Object.keys(facilities).forEach(facilityId => {
        if (Math.random() < 0.1) { // 10%概率状态变化
            const statuses = ['normal', 'warning', 'normal', 'normal']; // normal概率更高
            facilities[facilityId].status = statuses[Math.floor(Math.random() * statuses.length)];
            facilities[facilityId].lastCheck = new Date();
        }
    });
}

function saveHistoricalData() {
    // 保存当前数据到历史记录
    historicalData.push({
        timestamp: new Date(),
        waterLevel: currentWaterData.waterLevel,
        inflow: currentWaterData.inflow,
        outflow: currentWaterData.outflow
    });

    // 只保留最近144个点（24小时，每10分钟一个点）
    if (historicalData.length > 144) {
        historicalData.shift();
    }
}

function generateAlerts() {
    // 基于设施状态生成警报
    Object.keys(facilities).forEach(facilityId => {
        const facility = facilities[facilityId];
        if (facility.status === 'warning' || facility.status === 'danger') {
            // 检查是否已有该设施的警报
            const existingAlert = alerts.find(alert =>
                alert.message.includes(facility.name) && alert.active
            );

            if (!existingAlert && Math.random() < 0.3) {
                const newAlert = {
                    id: Date.now(),
                    type: facility.status,
                    icon: facility.status === 'warning' ? '⚠️' : '🚨',
                    message: `${facility.name}状态异常，请检查`,
                    timestamp: new Date(),
                    active: true
                };
                alerts.push(newAlert);
            }
        }
    });

    // 清理过期警报（1小时后）
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    alerts = alerts.filter(alert => new Date(alert.timestamp) > oneHourAgo);
}

function updateSystemStatus() {
    // 根据设施状态更新系统整体状态
    const facilityStatuses = Object.values(facilities).map(f => f.status);

    if (facilityStatuses.includes('critical')) {
        systemStatus.overall = 'critical';
    } else if (facilityStatuses.includes('danger')) {
        systemStatus.overall = 'danger';
    } else if (facilityStatuses.includes('warning')) {
        systemStatus.overall = 'warning';
    } else {
        systemStatus.overall = 'normal';
    }

    systemStatus.lastUpdate = new Date();
    systemStatus.connectedDevices = 20 + Math.floor(Math.random() * 10);
    systemStatus.dataIntegrity = 95 + Math.random() * 5;
    systemStatus.dataIntegrity = parseFloat(systemStatus.dataIntegrity.toFixed(1));
}

// ============================================================================
// REST API 路由
// ============================================================================

// 获取实时水利数据
app.get('/api/water/realtime', (req, res) => {
    res.json(currentWaterData);
});

// 获取设施状态
app.get('/api/facilities/status', (req, res) => {
    res.json(facilities);
});

// 获取所有闸门详细数据
app.get('/api/gates/details', (req, res) => {
    res.json(gateDetails);
});

// 获取单个闸门数据
app.get('/api/gates/:gateId', (req, res) => {
    const { gateId } = req.params;
    const gate = gateDetails[gateId];

    if (!gate) {
        return res.status(404).json({ error: '闸门不存在' });
    }

    res.json(gate);
});

// 控制单个闸门
app.post('/api/gates/:gateId/control', (req, res) => {
    const { gateId } = req.params;
    const { action, value } = req.body;

    const gate = gateDetails[gateId];
    if (!gate) {
        return res.status(404).json({ error: '闸门不存在' });
    }

    console.log(`🚪 控制${gate.name}: ${action} - ${value || ''}`);

    // 模拟控制操作
    let success = Math.random() > 0.1; // 90%成功率
    let message = '';

    switch (action) {
        case 'setOpening':
            if (value >= 0 && value <= 100) {
                gate.opening = parseFloat(value);
                message = `${gate.name}开启度已设置为${value}%`;
            } else {
                success = false;
                message = '开启度值无效 (0-100%)';
            }
            break;
        case 'open':
            gate.opening = 100;
            message = `${gate.name}已完全开启`;
            break;
        case 'close':
            gate.opening = 0;
            message = `${gate.name}已关闭`;
            break;
        case 'emergency_stop':
            gate.status = 'danger';
            gate.alerts.push('紧急停止');
            message = `${gate.name}紧急停止已激活`;
            break;
        default:
            success = false;
            message = '未知操作';
    }

    res.json({
        success: success,
        message: success ? message : '操作失败，请重试',
        gateId: gateId,
        action: action,
        currentOpening: gate.opening,
        timestamp: new Date()
    });
});

// 获取闸门历史数据
app.get('/api/gates/:gateId/history', (req, res) => {
    const { gateId } = req.params;
    const hours = parseInt(req.query.hours) || 24;

    // 模拟生成历史数据
    const history = [];
    const gate = gateDetails[gateId];

    if (!gate) {
        return res.status(404).json({ error: '闸门不存在' });
    }

    for (let i = hours * 6; i > 0; i--) { // 每10分钟一个点
        const timestamp = new Date(Date.now() - i * 10 * 60 * 1000);
        history.push({
            timestamp,
            opening: gate.opening + (Math.random() - 0.5) * 10,
            flowRate: gate.flowRate + (Math.random() - 0.5) * 5,
            temperature: gate.temperature + (Math.random() - 0.5) * 2,
            vibration: gate.vibration + (Math.random() - 0.5) * 0.1
        });
    }

    res.json(history);
});

// 获取历史数据
app.get('/api/history', (req, res) => {
    const hours = parseInt(req.query.hours) || 24;
    const pointsToReturn = Math.min(hours * 6, historicalData.length); // 每小时6个点
    const startIndex = Math.max(0, historicalData.length - pointsToReturn);

    res.json(historicalData.slice(startIndex));
});

// 获取活跃警报
app.get('/api/alerts/active', (req, res) => {
    const activeAlerts = alerts.filter(alert => alert.active);
    res.json(activeAlerts);
});

// 获取系统状态
app.get('/api/system/status', (req, res) => {
    res.json(systemStatus);
});

// 获取地理位置数据
app.get('/api/locations', (req, res) => {
    res.json(locations);
});

// 控制设施（模拟）
app.post('/api/facilities/control', (req, res) => {
    const { facilityId, action, value } = req.body;

    if (!facilityId || !action) {
        return res.status(400).json({ error: '缺少必要参数' });
    }

    // 模拟控制操作
    console.log(`控制指令: ${facilityId} - ${action} - ${value || ''}`);

    // 模拟操作结果
    const success = Math.random() > 0.1; // 90%成功率

    res.json({
        success: success,
        message: success ? '操作成功' : '操作失败，请重试',
        facilityId: facilityId,
        action: action,
        timestamp: new Date()
    });
});

// 健康检查
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date(),
        message: '水利监控系统运行正常'
    });
});

// ============================================================================
// WebSocket 实时推送
// ============================================================================

const wss = new WebSocket.Server({ server });

wss.on('connection', (ws) => {
    console.log('🔌 新的WebSocket连接');

    // 发送初始数据（包含闸门详情）
    ws.send(JSON.stringify({
        type: 'initial_data',
        data: {
            waterData: currentWaterData,
            facilities: facilities,
            systemStatus: systemStatus,
            alerts: alerts.filter(a => a.active),
            gateDetails: gateDetails  // ⭐ 新增闸门详情
        }
    }));

    ws.on('close', () => {
        console.log('🔌 WebSocket连接断开');
    });
});

// 广播数据更新
function broadcastUpdate(type, data) {
    const message = JSON.stringify({ type, data, timestamp: new Date() });

    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    });
}

// ============================================================================
// 定时任务
// ============================================================================

// 每3秒更新实时数据
setInterval(() => {
    updateWaterData();
    broadcastUpdate('water_data_update', currentWaterData);
}, 3000);

// 每5秒更新闸门数据
setInterval(() => {
    updateGateDetails();
    broadcastUpdate('gates_update', gateDetails);
}, 5000);

// 每10秒更新设施状态
setInterval(() => {
    updateFacilities();
    broadcastUpdate('facility_status', facilities);
}, 10000);

// 每30秒更新系统状态
setInterval(() => {
    updateSystemStatus();
    broadcastUpdate('system_status', systemStatus);
}, 30000);

// 每分钟生成警报
setInterval(() => {
    generateAlerts();
    const activeAlerts = alerts.filter(a => a.active);
    broadcastUpdate('alerts_update', activeAlerts);
}, 60000);

// 每10分钟保存历史数据
setInterval(saveHistoricalData, 10 * 60 * 1000);

// ============================================================================
// 启动服务器
// ============================================================================

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
    console.log(`
🚀 水利监控系统后端启动成功!
📡 HTTP API: http://localhost:${PORT}
🔌 WebSocket: ws://localhost:${PORT}
  
📋 可用的API接口:
   GET  /api/water/realtime        - 实时水利数据
   GET  /api/facilities/status     - 设施状态
   GET  /api/gates/details         - 🆕 所有闸门详细数据
   GET  /api/gates/:gateId         - 🆕 单个闸门数据
   POST /api/gates/:gateId/control - 🆕 控制单个闸门
   GET  /api/gates/:gateId/history - 🆕 闸门历史数据
   GET  /api/history?hours=24      - 历史数据
   GET  /api/alerts/active         - 活跃警报
   GET  /api/system/status         - 系统状态
   GET  /api/locations             - 地理位置
   POST /api/facilities/control    - 设施控制
   GET  /health                    - 健康检查

🌊 数据模拟器已启动，正在生成模拟数据...
🚪 闸门详细数据已初始化，包含5个闸门的完整传感器数据
  `);

    // 启动时生成一些初始历史数据
    console.log('📊 正在生成初始历史数据...');
    for (let i = 144; i > 0; i--) {
        const pastTime = new Date(Date.now() - i * 10 * 60 * 1000);
        updateWaterData();
        historicalData.push({
            timestamp: pastTime,
            waterLevel: currentWaterData.waterLevel,
            inflow: currentWaterData.inflow,
            outflow: currentWaterData.outflow
        });
    }
    console.log('✅ 初始历史数据生成完成');

    // 初始化闸门数据
    console.log('🚪 正在初始化闸门详细数据...');
    updateGateDetails();
    console.log('✅ 闸门数据初始化完成');
});