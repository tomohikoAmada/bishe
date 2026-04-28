## node.js（后端demo）

```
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
```

## go（同学写的）

```
package main

import (
	"encoding/json"
	"fmt"
	"math/rand"
	"sort"
	"time"

	mqtt "github.com/eclipse/paho.mqtt.golang"
)

const gateCount = 6

type GateInfo struct {
	ID           string  `json:"id"`
	Name         string  `json:"name"`
	WaterLevel   float64 `json:"waterLevel"`
	Inflow       float64 `json:"inflow"`
	Outflow      float64 `json:"outflow"`
	GateOpening  int     `json:"gateOpening"`
	WaterQuality string  `json:"waterQuality"`
	Rainfall     float64 `json:"rainfall"`
	Temperature  float64 `json:"temperature"`
	Turbidity    float64 `json:"turbidity"`
	Pressure     float64 `json:"pressure"`
}

type SummaryInfo struct {
	WaterLevel   float64 `json:"waterLevel"`
	Inflow       float64 `json:"inflow"`
	Outflow      float64 `json:"outflow"`
	GateOpening  float64 `json:"gateOpening"`
	WaterQuality string  `json:"waterQuality"`
	Rainfall     float64 `json:"rainfall"`
	Temperature  float64 `json:"temperature"`
	Turbidity    float64 `json:"turbidity"`
	Timestamp    string  `json:"timestamp"`
}

type RainState int

const (
	Sunny RainState = iota
	RainStart
	RainPeak
	RainEnd
)

type RainSimulator struct {
	state     RainState
	rainLevel float64
}

func (r *RainSimulator) Next() float64 {
	switch r.state {
	case Sunny:
		if rand.Float64() < 0.05 {
			r.state = RainStart
			r.rainLevel = 0.1
		} else {
			r.rainLevel = 0
		}
	case RainStart:
		r.rainLevel += 0.1
		if r.rainLevel >= 1.0 {
			r.rainLevel = 1.0
			r.state = RainPeak
		}
	case RainPeak:
		if rand.Float64() < 0.3 {
			r.state = RainEnd
		}
	case RainEnd:
		r.rainLevel -= 0.1
		if r.rainLevel <= 0 {
			r.rainLevel = 0
			r.state = Sunny
		}
	}
	return r.rainLevel
}

func simulateWaterLevel(old float64, raining bool) float64 {
	target := 2.0
	if raining {
		target = 3.0
	}
	delta := rand.Float64()*0.04 - 0.02 + (target-old)*0.02
	val := old + delta
	if val < 0 {
		val = 0
	} else if val > 4 {
		val = 4
	}
	return val
}

func simulateTurbidity(old float64) float64 {
	delta := rand.Float64()*0.04 - 0.02 + (1-old)*0.01
	val := old + delta
	if val < 0 {
		val = 0
	} else if val > 2 {
		val = 2
	}
	return val
}

func simulateInflow(waterLevel float64) float64 {
	return waterLevel * 8
}

func simulateOutflow(waterLevel float64, opening int) float64 {
	return float64(opening) / 100 * waterLevel * 30
}

func simulatePressure(opening int, level float64) float64 {
	if opening == 0 {
		return 100 * (level/4 - level/16)
	}
	return 100*level/4 + rand.Float64()*2 - 1
}

func simulateTemp(month int) float64 {
	if month >= 10 || month <= 2 {
		return rand.Float64()*1 + 5
	} else if month >= 6 && month <= 9 {
		return rand.Float64()*1 + 25
	}
	return rand.Float64()*1 + 15
}

func judgeQuality(turb float64) string {
	if turb > 1.2 {
		return "优"
	} else if turb > 0.6 {
		return "良"
	}
	return "差"
}

func main() {
	rand.Seed(time.Now().UnixNano())
	opts := mqtt.NewClientOptions().AddBroker("tcp://localhost:1883")
	opts.SetClientID("reservoir-simulator")
	client := mqtt.NewClient(opts)
	if token := client.Connect(); token.Wait() && token.Error() != nil {
		panic(token.Error())
	}
	defer client.Disconnect(250)

	rainSim := RainSimulator{state: Sunny, rainLevel: 0}
	switch2 := [gateCount]int{60, 0, 0, 0, 0, 0}
	turbidity := [gateCount]float64{1, 1, 1, 1, 1, 1}
	waterLevel := [gateCount]float64{2, 2, 2, 2, 2, 2}
	ticker := time.NewTicker(5 * time.Second)
	defer ticker.Stop()

	for {
		<-ticker.C
		var gates []GateInfo
		var totalLevel, totalIn, totalOut, totalOpen, totalTemp, totalTurb float64
		qualityCount := map[string]int{}
		timestamp := time.Now().Format("2006-01-02 15:04:05")
		month := int(time.Now().Month())
		rain := rainSim.Next()
		rainfall := rain * rand.Float64() * 10
		temp := simulateTemp(month)

		for i := 0; i < gateCount; i++ {
			waterLevel[i] = simulateWaterLevel(waterLevel[i], rain > 0)
			turbidity[i] = simulateTurbidity(turbidity[i])
			in := simulateInflow(waterLevel[i])
			out := simulateOutflow(waterLevel[i], switch2[i])
			pres := simulatePressure(switch2[i], waterLevel[i])
			qual := judgeQuality(turbidity[i])

			gates = append(gates, GateInfo{
				ID:           fmt.Sprintf("gate%d", i+1),
				Name:         fmt.Sprintf("%d号闸门", i+1),
				WaterLevel:   waterLevel[i],
				Inflow:       in,
				Outflow:      out,
				GateOpening:  switch2[i],
				WaterQuality: qual,
				Rainfall:     rainfall,
				Temperature:  temp,
				Turbidity:    turbidity[i],
				Pressure:     pres,
			})

			totalLevel += waterLevel[i]
			totalIn += in
			totalOut += out
			totalOpen += float64(switch2[i])
			totalTemp += temp
			totalTurb += turbidity[i]
			qualityCount[qual]++
		}

		// 汇总
		keys := []string{"优", "良", "差"}
		sort.Slice(keys, func(i, j int) bool {
			return qualityCount[keys[i]] > qualityCount[keys[j]]
		})

		summary := SummaryInfo{
			WaterLevel:   totalLevel / gateCount,
			Inflow:       totalIn,
			Outflow:      totalOut,
			GateOpening:  totalOpen / gateCount,
			WaterQuality: keys[0],
			Rainfall:     rainfall,
			Temperature:  totalTemp / gateCount,
			Turbidity:    totalTurb / gateCount,
			Timestamp:    timestamp,
		}

		gateData, _ := json.Marshal(gates)
		sumData, _ := json.Marshal(summary)
		token1 := client.Publish("reservoir/gates", 0, false, gateData)
		token1.Wait()
		fmt.Println("✅ 已发布 reservoir/gates")

		token2 := client.Publish("reservoir/summary", 0, false, sumData)
		token2.Wait()
		fmt.Println("✅ 已发布 reservoir/summary")
	}
}
```

```
package main

import (
	"fmt"
	"os"

	mqtt "github.com/eclipse/paho.mqtt.golang"
)

func main() {
	// MQTT Broker 地址
	broker := "tcp://localhost:1883"
	clientID := "go_mqtt_subscriber"

	// 创建客户端选项
	opts := mqtt.NewClientOptions()
	opts.AddBroker(broker)
	opts.SetClientID(clientID)
	opts.SetCleanSession(true)

	// 消息回调函数
	opts.SetDefaultPublishHandler(func(client mqtt.Client, msg mqtt.Message) {
		fmt.Printf("收到主题：%s\n消息内容：%s\n\n", msg.Topic(), string(msg.Payload()))
	})

	// 创建客户端
	client := mqtt.NewClient(opts)
	if token := client.Connect(); token.Wait() && token.Error() != nil {
		fmt.Println("连接失败:", token.Error())
		os.Exit(1)
	}
	fmt.Println("已连接到 MQTT Broker")

	// 订阅主题
	topic := "reservoir/#"
	if token := client.Subscribe(topic, 0, nil); token.Wait() && token.Error() != nil {
		fmt.Println("订阅失败:", token.Error())
		os.Exit(1)
	}
	fmt.Printf("已订阅主题: %s\n", topic)

	// 阻塞主线程，让程序一直运行
	select {}
}
```

## node.js go-mqtt

### node.js

```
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

mqttClient.on('message', (topic, message) => {
    try {
        const data = JSON.parse(message.toString());
        console.log(`📨 收到MQTT消息 [${topic}]`);

        switch (topic) {
            case 'water/realtime':
                currentWaterData = data;
                broadcastUpdate('water_data_update', currentWaterData);
                break;

            case 'gates/details':
                gateDetails = data;
                broadcastUpdate('gates_update', gateDetails);
                break;

            case 'facilities/status':
                facilities = data;
                broadcastUpdate('facility_status', facilities);
                break;

            case 'system/status':
                systemStatus = data;
                broadcastUpdate('system_status', systemStatus);
                break;

            case 'alerts/active':
                alerts = data;
                broadcastUpdate('alerts_update', alerts);
                break;

            case 'history/data':
                historicalData = data;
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
    const {gateId} = req.params;
    const gate = gateDetails[gateId];

    if (!gate) {
        return res.status(404).json({error: '闸门不存在'});
    }

    res.json(gate);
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
                gate.opening = parseFloat(value);
                message = `${gate.name}开启度已设置为${value}%`;

                // 发送控制指令到MQTT (可选)
                mqttClient.publish('gates/control', JSON.stringify({
                    gateId: gateId,
                    action: action,
                    value: value,
                    timestamp: new Date()
                }));
            } else {
                success = false;
                message = '开启度值无效 (0-100%)';
            }
            break;
        case 'open':
            gate.opening = 100;
            message = `${gate.name}已完全开启`;
            mqttClient.publish('gates/control', JSON.stringify({
                gateId: gateId,
                action: action,
                timestamp: new Date()
            }));
            break;
        case 'close':
            gate.opening = 0;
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
        currentOpening: gate.opening,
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
    ws.send(JSON.stringify({
        type: 'initial_data',
        data: {
            waterData: currentWaterData,
            facilities: facilities,
            systemStatus: systemStatus,
            alerts: alerts.filter(a => a.active),
            gateDetails: gateDetails
        }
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
    const message = JSON.stringify({type, data, timestamp: new Date()});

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
```

### go-mqtt

```
package main

import (
	"encoding/json"
	"fmt"
	"log"
	"math"
	"math/rand"
	"time"

	mqtt "github.com/eclipse/paho.mqtt.golang"
)

// 数据结构定义
type WaterData struct {
	WaterLevel   float64   `json:"waterLevel"`
	Inflow       float64   `json:"inflow"`
	Outflow      float64   `json:"outflow"`
	GateOpening  float64   `json:"gateOpening"`
	WaterQuality string    `json:"waterQuality"`
	Rainfall     float64   `json:"rainfall"`
	Temperature  float64   `json:"temperature"`
	Turbidity    float64   `json:"turbidity"`
	Timestamp    time.Time `json:"timestamp"`
}

type Position struct {
	Lon float64 `json:"lon"`
	Lat float64 `json:"lat"`
}

type GateDetail struct {
	ID              string    `json:"id"`
	Name            string    `json:"name"`
	Opening         float64   `json:"opening"`
	FlowRate        float64   `json:"flowRate"`
	Temperature     float64   `json:"temperature"`
	Vibration       float64   `json:"vibration"`
	Pressure        float64   `json:"pressure"`
	MotorCurrent    float64   `json:"motorCurrent"`
	OperationHours  float64   `json:"operationHours"`
	LastMaintenance time.Time `json:"lastMaintenance"`
	Status          string    `json:"status"`
	Alerts          []string  `json:"alerts"`
	Position        Position  `json:"position"`
}

type Facility struct {
	Name      string    `json:"name"`
	Status    string    `json:"status"`
	LastCheck time.Time `json:"lastCheck"`
}

type Alert struct {
	ID        int64     `json:"id"`
	Type      string    `json:"type"`
	Icon      string    `json:"icon"`
	Message   string    `json:"message"`
	Timestamp time.Time `json:"timestamp"`
	Active    bool      `json:"active"`
}

type SystemStatus struct {
	Overall          string    `json:"overall"`
	LastUpdate       time.Time `json:"lastUpdate"`
	Uptime           string    `json:"uptime"`
	ConnectedDevices int       `json:"connectedDevices"`
	DataIntegrity    float64   `json:"dataIntegrity"`
}

type HistoricalPoint struct {
	Timestamp  time.Time `json:"timestamp"`
	WaterLevel float64   `json:"waterLevel"`
	Inflow     float64   `json:"inflow"`
	Outflow    float64   `json:"outflow"`
}

// 模拟器状态
type Simulator struct {
	client       mqtt.Client
	waterData    WaterData
	gateDetails  map[string]*GateDetail
	facilities   map[string]*Facility
	alerts       []*Alert
	systemStatus SystemStatus
	historical   []HistoricalPoint
	alertCounter int64
}

func NewSimulator() *Simulator {
	// MQTT客户端配置
	opts := mqtt.NewClientOptions().AddBroker("tcp://localhost:1883")
	opts.SetClientID("water-reservoir-simulator")
	opts.SetCleanSession(true)

	client := mqtt.NewClient(opts)
	if token := client.Connect(); token.Wait() && token.Error() != nil {
		log.Fatal("MQTT连接失败:", token.Error())
	}

	sim := &Simulator{
		client:       client,
		gateDetails:  make(map[string]*GateDetail),
		facilities:   make(map[string]*Facility),
		alerts:       make([]*Alert, 0),
		historical:   make([]HistoricalPoint, 0),
		alertCounter: 1,
	}

	sim.initializeData()
	return sim
}

func (s *Simulator) initializeData() {
	// 初始化水利数据
	s.waterData = WaterData{
		WaterLevel:   23.5,
		Inflow:       145.0,
		Outflow:      128.0,
		GateOpening:  65.0,
		WaterQuality: "优",
		Rainfall:     2.3,
		Temperature:  22.5,
		Turbidity:    1.2,
		Timestamp:    time.Now(),
	}

	// 初始化闸门详细数据
	gatePositions := []Position{
		{120.735996, 30.230256},
		{120.736805, 30.229281},
		{120.737529, 30.228610},
		{120.738219, 30.227945},
		{120.739103, 30.227100},
	}

	maintenanceDates := []time.Time{
		time.Date(2024, 1, 15, 0, 0, 0, 0, time.UTC),
		time.Date(2024, 1, 10, 0, 0, 0, 0, time.UTC),
		time.Date(2024, 1, 20, 0, 0, 0, 0, time.UTC),
		time.Date(2024, 1, 25, 0, 0, 0, 0, time.UTC),
		time.Date(2024, 1, 30, 0, 0, 0, 0, time.UTC),
	}

	for i := 1; i <= 5; i++ {
		gateId := fmt.Sprintf("gate%d", i)
		s.gateDetails[gateId] = &GateDetail{
			ID:              gateId,
			Name:            fmt.Sprintf("%d号闸门", i),
			Opening:         55.0 + float64(i)*5.0,
			FlowRate:        25.5 + float64(i)*2.5,
			Temperature:     22.1 + float64(i)*0.4,
			Vibration:       0.15 + float64(i)*0.02,
			Pressure:        1.85 + float64(i)*0.03,
			MotorCurrent:    12.5 + float64(i)*0.5,
			OperationHours:  2450.0 + float64(i)*50.0,
			LastMaintenance: maintenanceDates[i-1],
			Status:          "normal",
			Alerts:          make([]string, 0),
			Position:        gatePositions[i-1],
		}
	}

	// 给gate2设置warning状态
	s.gateDetails["gate2"].Status = "warning"
	s.gateDetails["gate2"].Alerts = []string{"温度偏高"}

	// 初始化设施状态
	facilityNames := map[string]string{
		"damStart": "水坝起点",
		"damEnd":   "水坝终点",
		"gate1":    "1号闸门",
		"gate2":    "2号闸门",
		"gate3":    "3号闸门",
		"gate4":    "4号闸门",
		"gate5":    "5号闸门",
	}

	for id, name := range facilityNames {
		status := "normal"
		if id == "gate2" {
			status = "warning"
		}
		s.facilities[id] = &Facility{
			Name:      name,
			Status:    status,
			LastCheck: time.Now(),
		}
	}

	// 初始化系统状态
	s.systemStatus = SystemStatus{
		Overall:          "normal",
		LastUpdate:       time.Now(),
		Uptime:           "99.8%",
		ConnectedDevices: 24,
		DataIntegrity:    98.5,
	}

	// 初始化警报
	s.alerts = append(s.alerts, &Alert{
		ID:        s.alertCounter,
		Type:      "warning",
		Icon:      "🔧",
		Message:   "2号闸站正在进行例行维护",
		Timestamp: time.Now(),
		Active:    true,
	})
	s.alertCounter++

	// 生成初始历史数据（最近24小时，每10分钟一个点）
	for i := 144; i > 0; i-- {
		pastTime := time.Now().Add(-time.Duration(i) * 10 * time.Minute)
		s.historical = append(s.historical, HistoricalPoint{
			Timestamp:  pastTime,
			WaterLevel: s.waterData.WaterLevel + (rand.Float64()-0.5)*2,
			Inflow:     s.waterData.Inflow + (rand.Float64()-0.5)*20,
			Outflow:    s.waterData.Outflow + (rand.Float64()-0.5)*16,
		})
	}
}

func (s *Simulator) updateWaterData() {
	// 模拟水位变化 (±0.3米)
	s.waterData.WaterLevel += (rand.Float64() - 0.5) * 0.6
	s.waterData.WaterLevel = math.Max(20, math.Min(28, s.waterData.WaterLevel))

	// 模拟流量变化
	s.waterData.Inflow += (rand.Float64() - 0.5) * 10
	s.waterData.Inflow = math.Max(100, math.Min(200, s.waterData.Inflow))

	s.waterData.Outflow += (rand.Float64() - 0.5) * 8
	s.waterData.Outflow = math.Max(90, math.Min(180, s.waterData.Outflow))

	// 模拟闸门开度变化
	s.waterData.GateOpening += (rand.Float64() - 0.5) * 4
	s.waterData.GateOpening = math.Max(0, math.Min(100, s.waterData.GateOpening))

	// 模拟降雨量变化
	if rand.Float64() < 0.1 { // 10%概率下雨
		s.waterData.Rainfall = rand.Float64() * 5
	} else {
		s.waterData.Rainfall = math.Max(0, s.waterData.Rainfall-0.1)
	}

	// 模拟温度变化
	s.waterData.Temperature += (rand.Float64() - 0.5) * 1
	s.waterData.Temperature = math.Max(15, math.Min(35, s.waterData.Temperature))

	// 模拟浊度变化
	s.waterData.Turbidity += (rand.Float64() - 0.5) * 0.2
	s.waterData.Turbidity = math.Max(0.5, math.Min(3.0, s.waterData.Turbidity))

	// 随机变化水质
	if rand.Float64() < 0.05 {
		qualities := []string{"优", "良", "中"}
		s.waterData.WaterQuality = qualities[rand.Intn(len(qualities))]
	}

	s.waterData.Timestamp = time.Now()
}

func (s *Simulator) updateGateDetails() {
	for _, gate := range s.gateDetails {
		// 模拟开启度变化 (±2%)
		gate.Opening += (rand.Float64() - 0.5) * 4
		gate.Opening = math.Max(0, math.Min(100, gate.Opening))

		// 根据开启度计算流量 (开启度越大，流量越大)
		baseFlow := (gate.Opening / 100) * 45 // 最大45 m³/s
		gate.FlowRate = baseFlow + (rand.Float64()-0.5)*5
		gate.FlowRate = math.Max(0, gate.FlowRate)

		// 模拟温度变化
		gate.Temperature += (rand.Float64() - 0.5) * 1.0
		gate.Temperature = math.Max(15, math.Min(35, gate.Temperature))

		// 模拟振动变化
		gate.Vibration += (rand.Float64() - 0.5) * 0.05
		gate.Vibration = math.Max(0.05, math.Min(0.5, gate.Vibration))

		// 模拟水压变化
		gate.Pressure += (rand.Float64() - 0.5) * 0.1
		gate.Pressure = math.Max(1.0, math.Min(2.5, gate.Pressure))

		// 模拟电机电流 (与开启度相关)
		baseCurrent := (gate.Opening / 100) * 20 // 最大20A
		gate.MotorCurrent = baseCurrent + (rand.Float64()-0.5)*2
		gate.MotorCurrent = math.Max(0, gate.MotorCurrent)

		// 增加运行小时数
		gate.OperationHours += 0.001

		// 随机生成状态变化
		if rand.Float64() < 0.05 { // 5%概率状态变化
			statuses := []string{"normal", "warning", "normal", "normal"} // normal概率更高
			gate.Status = statuses[rand.Intn(len(statuses))]
		}

		// 基于参数生成警报
		gate.Alerts = make([]string, 0)
		if gate.Temperature > 30 {
			gate.Alerts = append(gate.Alerts, "温度过高")
		}
		if gate.Vibration > 0.3 {
			gate.Alerts = append(gate.Alerts, "振动异常")
		}
		if gate.Pressure > 2.2 {
			gate.Alerts = append(gate.Alerts, "水压过高")
		}
		if gate.MotorCurrent > 18 {
			gate.Alerts = append(gate.Alerts, "电机负载过高")
		}

		// 同步到设施数据
		if facility, exists := s.facilities[gate.ID]; exists {
			facility.Status = gate.Status
			facility.LastCheck = time.Now()
		}
	}
}

func (s *Simulator) updateFacilities() {
	// 随机更新设施状态
	for _, facility := range s.facilities {
		if rand.Float64() < 0.1 { // 10%概率状态变化
			statuses := []string{"normal", "warning", "normal", "normal"} // normal概率更高
			facility.Status = statuses[rand.Intn(len(statuses))]
			facility.LastCheck = time.Now()
		}
	}
}

func (s *Simulator) saveHistoricalData() {
	// 保存当前数据到历史记录
	s.historical = append(s.historical, HistoricalPoint{
		Timestamp:  time.Now(),
		WaterLevel: s.waterData.WaterLevel,
		Inflow:     s.waterData.Inflow,
		Outflow:    s.waterData.Outflow,
	})

	// 只保留最近144个点（24小时，每10分钟一个点）
	if len(s.historical) > 144 {
		s.historical = s.historical[1:]
	}
}

func (s *Simulator) generateAlerts() {
	// 基于设施状态生成警报
	for _, facility := range s.facilities {
		if facility.Status == "warning" || facility.Status == "danger" {
			// 检查是否已有该设施的警报
			hasExisting := false
			for _, alert := range s.alerts {
				if alert.Active && alert.Message == fmt.Sprintf("%s状态异常，请检查", facility.Name) {
					hasExisting = true
					break
				}
			}

			if !hasExisting && rand.Float64() < 0.3 {
				icon := "⚠️"
				if facility.Status == "danger" {
					icon = "🚨"
				}

				newAlert := &Alert{
					ID:        s.alertCounter,
					Type:      facility.Status,
					Icon:      icon,
					Message:   fmt.Sprintf("%s状态异常，请检查", facility.Name),
					Timestamp: time.Now(),
					Active:    true,
				}
				s.alerts = append(s.alerts, newAlert)
				s.alertCounter++
			}
		}
	}

	// 清理过期警报（1小时后）
	oneHourAgo := time.Now().Add(-time.Hour)
	activeAlerts := make([]*Alert, 0)
	for _, alert := range s.alerts {
		if alert.Timestamp.After(oneHourAgo) {
			activeAlerts = append(activeAlerts, alert)
		}
	}
	s.alerts = activeAlerts
}

func (s *Simulator) updateSystemStatus() {
	// 根据设施状态更新系统整体状态
	hasCritical := false
	hasDanger := false
	hasWarning := false

	for _, facility := range s.facilities {
		switch facility.Status {
		case "critical":
			hasCritical = true
		case "danger":
			hasDanger = true
		case "warning":
			hasWarning = true
		}
	}

	if hasCritical {
		s.systemStatus.Overall = "critical"
	} else if hasDanger {
		s.systemStatus.Overall = "danger"
	} else if hasWarning {
		s.systemStatus.Overall = "warning"
	} else {
		s.systemStatus.Overall = "normal"
	}

	s.systemStatus.LastUpdate = time.Now()
	s.systemStatus.ConnectedDevices = 20 + rand.Intn(10)
	s.systemStatus.DataIntegrity = 95 + rand.Float64()*5
}

func (s *Simulator) publishData(topic string, data interface{}) {
	jsonData, err := json.Marshal(data)
	if err != nil {
		log.Printf("序列化数据失败: %v", err)
		return
	}

	token := s.client.Publish(topic, 0, false, jsonData)
	token.Wait()

	if token.Error() != nil {
		log.Printf("发布到 %s 失败: %v", topic, token.Error())
	} else {
		log.Printf("✅ 已发布到 %s", topic)
	}
}

func (s *Simulator) getActiveAlerts() []*Alert {
	activeAlerts := make([]*Alert, 0)
	for _, alert := range s.alerts {
		if alert.Active {
			activeAlerts = append(activeAlerts, alert)
		}
	}
	return activeAlerts
}

func (s *Simulator) run() {
	log.Println("🚀 水利监控数据模拟器启动")
	log.Println("📊 开始生成模拟数据...")

	// 每3秒更新实时数据
	go func() {
		ticker := time.NewTicker(3 * time.Second)
		defer ticker.Stop()
		for range ticker.C {
			s.updateWaterData()
			s.publishData("water/realtime", s.waterData)
		}
	}()

	// 每5秒更新闸门数据
	go func() {
		ticker := time.NewTicker(5 * time.Second)
		defer ticker.Stop()
		for range ticker.C {
			s.updateGateDetails()
			s.publishData("gates/details", s.gateDetails)
		}
	}()

	// 每10秒更新设施状态
	go func() {
		ticker := time.NewTicker(10 * time.Second)
		defer ticker.Stop()
		for range ticker.C {
			s.updateFacilities()
			s.publishData("facilities/status", s.facilities)
		}
	}()

	// 每30秒更新系统状态
	go func() {
		ticker := time.NewTicker(30 * time.Second)
		defer ticker.Stop()
		for range ticker.C {
			s.updateSystemStatus()
			s.publishData("system/status", s.systemStatus)
		}
	}()

	// 每分钟生成警报
	go func() {
		ticker := time.NewTicker(time.Minute)
		defer ticker.Stop()
		for range ticker.C {
			s.generateAlerts()
			s.publishData("alerts/active", s.getActiveAlerts())
		}
	}()

	// 每10分钟保存历史数据
	go func() {
		ticker := time.NewTicker(10 * time.Minute)
		defer ticker.Stop()
		for range ticker.C {
			s.saveHistoricalData()
			s.publishData("history/data", s.historical)
		}
	}()

	// 发送初始数据
	s.publishData("water/realtime", s.waterData)
	s.publishData("gates/details", s.gateDetails)
	s.publishData("facilities/status", s.facilities)
	s.publishData("system/status", s.systemStatus)
	s.publishData("alerts/active", s.getActiveAlerts())
	s.publishData("history/data", s.historical)

	log.Println("✅ 数据模拟器运行中...")

	// 保持程序运行
	select {}
}

func main() {
	rand.Seed(time.Now().UnixNano())

	simulator := NewSimulator()
	defer simulator.client.Disconnect(250)

	simulator.run()
}

```

