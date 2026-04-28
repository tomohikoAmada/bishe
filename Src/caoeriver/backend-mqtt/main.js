const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');
const http = require('http');
const mqtt = require('mqtt');

// 创建Express应用
const app = express();
const server = http.createServer(app);

// 中间件
app.use(cors()); // 允许跨域
app.use(express.json()); // 解析JSON

// ============================================================================
// 数据存储
// ============================================================================

// 从MQTT接收的数据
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

let gateDetails = {};
let facilities = {};
let alerts = [];
let systemStatus = {
    overall: 'normal',
    lastUpdate: new Date(),
    uptime: '99.8%',
    connectedDevices: 24,
    dataIntegrity: 98.5
};
let historicalData = [];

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
// MQTT客户端设置
// ============================================================================

const mqttClient = mqtt.connect('mqtt://localhost:1883', {
    clientId: 'nodejs-water-server',
    clean: true
});

mqttClient.on('connect', () => {
    console.log('🔌 MQTT客户端已连接');

    // 订阅所有数据主题
    const topics = [
        'water/realtime',
        'gates/details',
        'facilities/status',
        'system/status',
        'alerts/active',
        'history/data'
    ];

    topics.forEach(topic => {
        mqttClient.subscribe(topic, (err) => {
            if (err) {
                console.error(`❌ 订阅主题 ${topic} 失败:`, err);
            } else {
                console.log(`✅ 已订阅主题: ${topic}`);
            }
        });
    });
});

// 数值格式化函数 - 保留两位小数
function formatNumber(num) {
    if (typeof num !== 'number' || !isFinite(num)) return num;
    return Math.round(num * 100) / 100;
}

// 递归格式化对象中的所有数值
function formatObjectNumbers(obj) {
    if (obj === null || typeof obj !== 'object') {
        return typeof obj === 'number' ? formatNumber(obj) : obj;
    }

    if (Array.isArray(obj)) {
        return obj.map(item => formatObjectNumbers(item));
    }

    const formatted = {};
    for (const [key, value] of Object.entries(obj)) {
        if (typeof value === 'number') {
            formatted[key] = formatNumber(value);
        } else if (typeof value === 'object' && value !== null) {
            formatted[key] = formatObjectNumbers(value);
        } else {
            formatted[key] = value;
        }
    }
    return formatted;
}

// 强制格式化所有接收到的数据
function deepFormatData(data) {
    console.log(`🔧 格式化数据前: ${JSON.stringify(data).substring(0, 100)}...`);
    const formatted = formatObjectNumbers(data);
    console.log(`✅ 格式化数据后: ${JSON.stringify(formatted).substring(0, 100)}...`);
    return formatted;
}

mqttClient.on('message', (topic, message) => {
    try {
        const rawData = JSON.parse(message.toString());
        console.log(`📨 收到MQTT消息 [${topic}]`);

        // 强制格式化所有数值为两位小数
        const formattedData = deepFormatData(rawData);

        switch (topic) {
            case 'water/realtime':
                // 预计算流量平衡，避免前端精度问题
                if (formattedData.inflow && formattedData.outflow) {
                    formattedData.flowBalance = formatNumber(formattedData.inflow - formattedData.outflow);
                }
                currentWaterData = formattedData;
                broadcastUpdate('water_data_update', currentWaterData);
                break;

            case 'gates/details':
                gateDetails = formattedData;
                broadcastUpdate('gates_update', gateDetails);
                break;

            case 'facilities/status':
                facilities = formattedData;
                broadcastUpdate('facility_status', facilities);
                break;

            case 'system/status':
                systemStatus = formattedData;
                broadcastUpdate('system_status', systemStatus);
                break;

            case 'alerts/active':
                alerts = formattedData;
                broadcastUpdate('alerts_update', alerts);
                break;

            case 'history/data':
                historicalData = formattedData;
                // 历史数据不需要实时广播
                break;
        }
    } catch (error) {
        console.error(`❌ 解析MQTT消息失败 [${topic}]:`, error);
    }
});

mqttClient.on('error', (error) => {
    console.error('❌ MQTT连接错误:', error);
});

mqttClient.on('disconnect', () => {
    console.log('🔌 MQTT客户端断开连接');
});

// ============================================================================
// REST API 路由
// ============================================================================

// 获取实时水利数据（包含预计算的衍生数据）
app.get('/api/water/realtime', (req, res) => {
    const data = deepFormatData(currentWaterData);

    // 添加预计算的衍生数据，避免前端精度问题
    if (data.inflow && data.outflow) {
        data.flowBalance = formatNumber(data.inflow - data.outflow);
        data.flowEfficiency = formatNumber((data.outflow / data.inflow) * 100); // 百分比
    }

    res.json(data);
});

// 新增：获取需要关注的事项 (聚合所有警报和异常)
app.get('/api/attention/required', (req, res) => {
    const attentionItems = [];

    // 1. 活跃警报
    const activeAlerts = alerts.filter(alert => alert.active);
    activeAlerts.forEach(alert => {
        attentionItems.push({
            id: `alert_${alert.id}`,
            type: 'alert',
            severity: alert.type, // warning, danger, critical
            title: '系统警报',
            message: alert.message,
            icon: alert.icon,
            timestamp: alert.timestamp,
            source: 'system'
        });
    });

    // 2. 设施异常状态
    Object.entries(facilities).forEach(([facilityId, facility]) => {
        if (facility.status !== 'normal') {
            attentionItems.push({
                id: `facility_${facilityId}`,
                type: 'facility_status',
                severity: facility.status,
                title: '设施状态异常',
                message: `${facility.name}状态为${facility.status}`,
                icon: facility.status === 'danger' ? '🚨' : '⚠️',
                timestamp: facility.lastCheck,
                source: facilityId,
                location: locations[facilityId] || null
            });
        }
    });

    // 3. 闸门警报
    Object.entries(gateDetails).forEach(([gateId, gate]) => {
        if (gate.alerts && gate.alerts.length > 0) {
            gate.alerts.forEach((alertMsg, index) => {
                attentionItems.push({
                    id: `gate_${gateId}_${index}`,
                    type: 'gate_alert',
                    severity: gate.status,
                    title: `${gate.name}警报`,
                    message: alertMsg,
                    icon: '🚪',
                    timestamp: new Date(),
                    source: gateId,
                    gateInfo: {
                        name: gate.name,
                        opening: formatNumber(gate.opening),
                        temperature: formatNumber(gate.temperature),
                        vibration: formatNumber(gate.vibration),
                        pressure: formatNumber(gate.pressure)
                    },
                    location: gate.position
                });
            });
        }
    });

    // 4. 数据质量问题
    if (currentWaterData.waterQuality === '中' || currentWaterData.waterQuality === '差') {
        attentionItems.push({
            id: 'water_quality',
            type: 'water_quality',
            severity: 'warning',
            title: '水质异常',
            message: `当前水质等级：${currentWaterData.waterQuality}`,
            icon: '💧',
            timestamp: currentWaterData.timestamp,
            source: 'water_monitoring',
            details: {
                turbidity: formatNumber(currentWaterData.turbidity),
                temperature: formatNumber(currentWaterData.temperature)
            }
        });
    }

    // 5. 系统状态异常
    if (systemStatus.overall !== 'normal') {
        attentionItems.push({
            id: 'system_status',
            type: 'system_status',
            severity: systemStatus.overall,
            title: '系统状态异常',
            message: `系统整体状态：${systemStatus.overall}`,
            icon: '🖥️',
            timestamp: systemStatus.lastUpdate,
            source: 'system',
            details: {
                connectedDevices: systemStatus.connectedDevices,
                dataIntegrity: formatNumber(systemStatus.dataIntegrity)
            }
        });
    }

    // 6. 维护提醒 (基于运行小时数)
    Object.entries(gateDetails).forEach(([gateId, gate]) => {
        const hoursSinceLastMaintenance = (new Date() - new Date(gate.lastMaintenance)) / (1000 * 60 * 60);
        if (hoursSinceLastMaintenance > 720) { // 30天
            attentionItems.push({
                id: `maintenance_${gateId}`,
                type: 'maintenance_due',
                severity: 'warning',
                title: '维护提醒',
                message: `${gate.name}需要例行维护`,
                icon: '🔧',
                timestamp: new Date(),
                source: gateId,
                details: {
                    lastMaintenance: gate.lastMaintenance,
                    operationHours: formatNumber(gate.operationHours),
                    daysSinceLastMaintenance: Math.floor(hoursSinceLastMaintenance / 24)
                }
            });
        }
    });

    // 按严重性和时间排序
    attentionItems.sort((a, b) => {
        const severityOrder = {'critical': 0, 'danger': 1, 'warning': 2, 'normal': 3};
        const severityDiff = severityOrder[a.severity] - severityOrder[b.severity];
        if (severityDiff !== 0) return severityDiff;
        return new Date(b.timestamp) - new Date(a.timestamp);
    });

    const response = {
        total: attentionItems.length,
        critical: attentionItems.filter(item => item.severity === 'critical').length,
        danger: attentionItems.filter(item => item.severity === 'danger').length,
        warning: attentionItems.filter(item => item.severity === 'warning').length,
        items: deepFormatData(attentionItems),
        lastUpdate: new Date()
    };

    res.json(response);
});

// 新增：获取特定类型的关注事项
app.get('/api/attention/type/:type', (req, res) => {
    const {type} = req.params;
    const validTypes = ['alert', 'facility_status', 'gate_alert', 'water_quality', 'system_status', 'maintenance_due'];

    if (!validTypes.includes(type)) {
        return res.status(400).json({error: '无效的关注事项类型'});
    }

    // 重用上面的逻辑，但只返回特定类型
    // 这里可以调用上面的逻辑并过滤
    res.json({message: `获取${type}类型的关注事项`, type});
});

// 新增：标记关注事项为已处理
app.post('/api/attention/:itemId/resolve', (req, res) => {
    const {itemId} = req.params;
    const {resolvedBy, notes} = req.body;

    // 这里可以记录处理日志
    console.log(`关注事项 ${itemId} 已被 ${resolvedBy} 处理: ${notes}`);

    res.json({
        success: true,
        message: '关注事项已标记为已处理',
        itemId,
        resolvedBy,
        resolvedAt: new Date(),
        notes
    });
});

// 获取设施状态
app.get('/api/facilities/status', (req, res) => {
    const data = deepFormatData(facilities);
    res.json(data);
});

// 获取所有闸门详细数据
app.get('/api/gates/details', (req, res) => {
    const data = deepFormatData(gateDetails);
    res.json(data);
});

// 获取单个闸门数据
app.get('/api/gates/:gateId', (req, res) => {
    const {gateId} = req.params;
    const gate = gateDetails[gateId];

    if (!gate) {
        return res.status(404).json({error: '闸门不存在'});
    }

    const data = deepFormatData(gate);
    res.json(data);
});

// 控制单个闸门
app.post('/api/gates/:gateId/control', (req, res) => {
    const {gateId} = req.params;
    const {action, value} = req.body;

    const gate = gateDetails[gateId];
    if (!gate) {
        return res.status(404).json({error: '闸门不存在'});
    }

    console.log(`🚪 控制${gate.name}: ${action} - ${value || ''}`);

    // 模拟控制操作
    let success = Math.random() > 0.1; // 90%成功率
    let message = '';

    switch (action) {
        case 'setOpening':
            if (value >= 0 && value <= 100) {
                gate.opening = formatNumber(parseFloat(value));
                message = `${gate.name}开启度已设置为${value}%`;

                // 发送控制指令到MQTT (可选)
                mqttClient.publish('gates/control', JSON.stringify({
                    gateId: gateId,
                    action: action,
                    value: formatNumber(parseFloat(value)),
                    timestamp: new Date()
                }));
            } else {
                success = false;
                message = '开启度值无效 (0-100%)';
            }
            break;
        case 'open':
            gate.opening = 100.00;
            message = `${gate.name}已完全开启`;
            mqttClient.publish('gates/control', JSON.stringify({
                gateId: gateId,
                action: action,
                timestamp: new Date()
            }));
            break;
        case 'close':
            gate.opening = 0.00;
            message = `${gate.name}已关闭`;
            mqttClient.publish('gates/control', JSON.stringify({
                gateId: gateId,
                action: action,
                timestamp: new Date()
            }));
            break;
        case 'emergency_stop':
            gate.status = 'danger';
            gate.alerts.push('紧急停止');
            message = `${gate.name}紧急停止已激活`;
            mqttClient.publish('gates/control', JSON.stringify({
                gateId: gateId,
                action: action,
                timestamp: new Date()
            }));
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
        currentOpening: formatNumber(gate.opening),
        timestamp: new Date()
    });
});

// 获取闸门历史数据
app.get('/api/gates/:gateId/history', (req, res) => {
    const {gateId} = req.params;
    const hours = parseInt(req.query.hours) || 24;

    // 模拟生成历史数据
    const history = [];
    const gate = gateDetails[gateId];

    if (!gate) {
        return res.status(404).json({error: '闸门不存在'});
    }

    for (let i = hours * 6; i > 0; i--) { // 每10分钟一个点
        const timestamp = new Date(Date.now() - i * 10 * 60 * 1000);
        const historyPoint = {
            timestamp,
            opening: gate.opening + (Math.random() - 0.5) * 10,
            flowRate: gate.flowRate + (Math.random() - 0.5) * 5,
            temperature: gate.temperature + (Math.random() - 0.5) * 2,
            vibration: gate.vibration + (Math.random() - 0.5) * 0.1
        };
        history.push(deepFormatData(historyPoint));
    }

    res.json(history);
});

// 获取历史数据
app.get('/api/history', (req, res) => {
    const hours = parseInt(req.query.hours) || 24;
    const pointsToReturn = Math.min(hours * 6, historicalData.length); // 每小时6个点
    const startIndex = Math.max(0, historicalData.length - pointsToReturn);

    const data = deepFormatData(historicalData.slice(startIndex));
    res.json(data);
});

// 获取活跃警报
app.get('/api/alerts/active', (req, res) => {
    const activeAlerts = alerts.filter(alert => alert.active);
    const data = deepFormatData(activeAlerts);
    res.json(data);
});

// 获取系统状态
app.get('/api/system/status', (req, res) => {
    const data = deepFormatData(systemStatus);
    res.json(data);
});

// 获取地理位置数据
app.get('/api/locations', (req, res) => {
    res.json(locations);
});

// 控制设施（模拟）
app.post('/api/facilities/control', (req, res) => {
    const {facilityId, action, value} = req.body;

    if (!facilityId || !action) {
        return res.status(400).json({error: '缺少必要参数'});
    }

    // 模拟控制操作
    console.log(`控制指令: ${facilityId} - ${action} - ${value || ''}`);

    // 发送控制指令到MQTT
    mqttClient.publish('facilities/control', JSON.stringify({
        facilityId: facilityId,
        action: action,
        value: value,
        timestamp: new Date()
    }));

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
        message: '水利监控系统运行正常',
        mqttConnected: mqttClient.connected
    });
});

// ============================================================================
// WebSocket 实时推送
// ============================================================================

const wss = new WebSocket.Server({server});

wss.on('connection', (ws) => {
    console.log('🔌 新的WebSocket连接');

    // 发送初始数据（包含闸门详情）
    const initialData = {
        waterData: currentWaterData,
        facilities: facilities,
        systemStatus: systemStatus,
        alerts: alerts.filter(a => a.active),
        gateDetails: gateDetails
    };

    ws.send(JSON.stringify({
        type: 'initial_data',
        data: deepFormatData(initialData)
    }));

    ws.on('close', () => {
        console.log('🔌 WebSocket连接断开');
    });

    ws.on('error', (error) => {
        console.log('🔌 WebSocket错误:', error);
    });
});

// 广播数据更新
function broadcastUpdate(type, data) {
    const formattedData = deepFormatData(data);
    const message = JSON.stringify({
        type,
        data: formattedData,
        timestamp: new Date()
    });

    console.log(`📡 广播更新 [${type}]: ${JSON.stringify(formattedData).substring(0, 100)}...`);

    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    });
}

// ============================================================================
// 启动服务器
// ============================================================================

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
    console.log(`
🚀 水利监控系统后端启动成功!
📡 HTTP API: http://localhost:${PORT}
🔌 WebSocket: ws://localhost:${PORT}
📨 MQTT Broker: mqtt://localhost:1883
  
📋 可用的API接口:
   GET  /api/water/realtime        - 实时水利数据
   GET  /api/facilities/status     - 设施状态
   GET  /api/gates/details         - 所有闸门详细数据
   GET  /api/gates/:gateId         - 单个闸门数据
   POST /api/gates/:gateId/control - 控制单个闸门
   GET  /api/gates/:gateId/history - 闸门历史数据
   GET  /api/history?hours=24      - 历史数据
   GET  /api/alerts/active         - 活跃警报
   GET  /api/system/status         - 系统状态
   GET  /api/locations             - 地理位置
   POST /api/facilities/control    - 设施控制
   GET  /health                    - 健康检查

🔄 数据流: Go模拟器 → MQTT → Node.js → WebSocket/REST API → 前端
📊 等待来自Go模拟器的MQTT数据...
  `);
});