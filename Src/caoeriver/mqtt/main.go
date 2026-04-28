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
		time.Date(2025, 6, 18, 3, 5, 30, 0, time.UTC),
		time.Date(2025, 6, 19, 11, 10, 19, 0, time.UTC),
		time.Date(2025, 6, 20, 12, 15, 15, 0, time.UTC),
		time.Date(2025, 6, 21, 13, 20, 47, 0, time.UTC),
		time.Date(2025, 6, 22, 14, 22, 59, 0, time.UTC),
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
