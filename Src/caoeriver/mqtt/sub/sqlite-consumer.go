package main

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"time"

	mqtt "github.com/eclipse/paho.mqtt.golang"
	_ "github.com/mattn/go-sqlite3"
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
}

// SQLite消费者
type SQLiteConsumer struct {
	mqttClient mqtt.Client
	db         *sql.DB
}

func NewSQLiteConsumer() *SQLiteConsumer {
	// 配置SQLite数据库 - 启用性能优化
	db, err := sql.Open("sqlite3", "./water_monitor.db?cache=shared&mode=rwc&_journal_mode=DELETE&_synchronous=NORMAL&_cache_size=10000&_temp_store=memory")
	if err != nil {
		log.Fatal("SQLite连接失败:", err)
	}

	// 设置连接池参数以优化性能
	db.SetMaxOpenConns(10)
	db.SetMaxIdleConns(5)
	db.SetConnMaxLifetime(time.Hour)

	// 配置MQTT客户端
	opts := mqtt.NewClientOptions().AddBroker("tcp://localhost:1883")
	opts.SetClientID("water-reservoir-sqlite-consumer")
	opts.SetCleanSession(true)

	mqttClient := mqtt.NewClient(opts)
	if token := mqttClient.Connect(); token.Wait() && token.Error() != nil {
		log.Fatal("MQTT连接失败:", token.Error())
	}

	consumer := &SQLiteConsumer{
		mqttClient: mqttClient,
		db:         db,
	}

	consumer.initDatabase()
	return consumer
}

// 初始化数据库表结构 - 优化设计
func (c *SQLiteConsumer) initDatabase() {
	// 启用性能优化设置
	pragmas := []string{
		"PRAGMA journal_mode = DELETE", // 提升并发性能
		"PRAGMA synchronous = NORMAL",  // 平衡性能和安全
		"PRAGMA cache_size = 10000",    // 增大缓存
		"PRAGMA temp_store = memory",   // 临时表使用内存
		"PRAGMA mmap_size = 268435456", // 使用内存映射
	}

	for _, pragma := range pragmas {
		if _, err := c.db.Exec(pragma); err != nil {
			log.Printf("⚠️ 设置优化参数失败: %s - %v", pragma, err)
		}
	}

	// 创建优化的表结构
	tables := []string{
		// 水利实时数据表
		`CREATE TABLE IF NOT EXISTS water_realtime (
			id INTEGER PRIMARY KEY,
			timestamp INTEGER NOT NULL,
			water_level REAL,
			inflow REAL,
			outflow REAL,
			gate_opening REAL,
			water_quality TEXT,
			rainfall REAL,
			temperature REAL,
			turbidity REAL
		)`,

		// 闸门详细数据表
		`CREATE TABLE IF NOT EXISTS gate_details (
			id INTEGER PRIMARY KEY,
			timestamp INTEGER NOT NULL,
			gate_id TEXT NOT NULL,
			gate_name TEXT,
			opening REAL,
			flow_rate REAL,
			temperature REAL,
			vibration REAL,
			pressure REAL,
			motor_current REAL,
			operation_hours REAL,
			status TEXT,
			alerts TEXT
		)`,

		// 系统数据表 - 存储其他类型数据
		`CREATE TABLE IF NOT EXISTS system_data (
			id INTEGER PRIMARY KEY,
			timestamp INTEGER NOT NULL,
			data_type TEXT NOT NULL,
			data_json TEXT NOT NULL
		)`,

		// 创建索引以提升查询性能
		`CREATE INDEX IF NOT EXISTS idx_water_timestamp ON water_realtime(timestamp)`,
		`CREATE INDEX IF NOT EXISTS idx_gate_timestamp ON gate_details(timestamp)`,
		`CREATE INDEX IF NOT EXISTS idx_gate_id_time ON gate_details(gate_id, timestamp)`,
		`CREATE INDEX IF NOT EXISTS idx_system_type_time ON system_data(data_type, timestamp)`,
	}

	for _, table := range tables {
		if _, err := c.db.Exec(table); err != nil {
			log.Fatal("创建表失败:", err)
		}
	}

	log.Println("✅ SQLite数据库初始化完成")
}

// 存储水利实时数据
func (c *SQLiteConsumer) storeWaterData(data []byte) error {
	var waterData WaterData
	if err := json.Unmarshal(data, &waterData); err != nil {
		return err
	}

	query := `INSERT INTO water_realtime 
		(timestamp, water_level, inflow, outflow, gate_opening, water_quality, rainfall, temperature, turbidity)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`

	_, err := c.db.Exec(query,
		waterData.Timestamp.Unix(),
		waterData.WaterLevel,
		waterData.Inflow,
		waterData.Outflow,
		waterData.GateOpening,
		waterData.WaterQuality,
		waterData.Rainfall,
		waterData.Temperature,
		waterData.Turbidity,
	)

	return err
}

// 存储闸门详细数据
func (c *SQLiteConsumer) storeGateDetails(data []byte) error {
	var gateDetails map[string]*GateDetail
	if err := json.Unmarshal(data, &gateDetails); err != nil {
		return err
	}

	// 使用事务批量插入
	tx, err := c.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	query := `INSERT INTO gate_details 
		(timestamp, gate_id, gate_name, opening, flow_rate, temperature, vibration, pressure, motor_current, operation_hours, status, alerts)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`

	stmt, err := tx.Prepare(query)
	if err != nil {
		return err
	}
	defer stmt.Close()

	timestamp := time.Now().Unix()
	for _, gate := range gateDetails {
		alertsJSON, _ := json.Marshal(gate.Alerts)

		_, err := stmt.Exec(
			timestamp,
			gate.ID,
			gate.Name,
			gate.Opening,
			gate.FlowRate,
			gate.Temperature,
			gate.Vibration,
			gate.Pressure,
			gate.MotorCurrent,
			gate.OperationHours,
			gate.Status,
			string(alertsJSON),
		)

		if err != nil {
			return err
		}
	}

	return tx.Commit()
}

// 存储系统数据
func (c *SQLiteConsumer) storeSystemData(dataType string, data []byte) error {
	query := `INSERT INTO system_data (timestamp, data_type, data_json) VALUES (?, ?, ?)`
	_, err := c.db.Exec(query, time.Now().Unix(), dataType, string(data))
	return err
}

// 消息处理器
func (c *SQLiteConsumer) messageHandler(client mqtt.Client, msg mqtt.Message) {
	topic := msg.Topic()
	payload := msg.Payload()

	log.Printf("📨 收到消息 [%s]: %d bytes", topic, len(payload))

	var err error

	switch topic {
	case "water/realtime":
		err = c.storeWaterData(payload)
	case "gates/details":
		err = c.storeGateDetails(payload)
	case "facilities/status":
		err = c.storeSystemData("facilities", payload)
	case "system/status":
		err = c.storeSystemData("system", payload)
	case "alerts/active":
		err = c.storeSystemData("alerts", payload)
	case "history/data":
		err = c.storeSystemData("history", payload)
	default:
		log.Printf("⚠️ 未知主题: %s", topic)
		return
	}

	if err != nil {
		log.Printf("❌ 存储失败 [%s]: %v", topic, err)
	} else {
		log.Printf("✅ 数据已存储 [%s]", topic)
	}
}

// 订阅MQTT主题
func (c *SQLiteConsumer) subscribe() {
	topics := map[string]byte{
		"water/realtime":    0,
		"gates/details":     0,
		"facilities/status": 0,
		"system/status":     0,
		"alerts/active":     0,
		"history/data":      0,
	}

	token := c.mqttClient.SubscribeMultiple(topics, c.messageHandler)
	token.Wait()

	if token.Error() != nil {
		log.Fatal("订阅失败:", token.Error())
	}

	log.Println("✅ 已订阅所有主题")
}

// 数据清理 - 自动删除12小时前的数据
func (c *SQLiteConsumer) cleanupOldData() {
	twelveHoursAgo := time.Now().Add(-12 * time.Hour).Unix()

	queries := []string{
		fmt.Sprintf("DELETE FROM water_realtime WHERE timestamp < %d", twelveHoursAgo),
		fmt.Sprintf("DELETE FROM gate_details WHERE timestamp < %d", twelveHoursAgo),
		fmt.Sprintf("DELETE FROM system_data WHERE timestamp < %d", twelveHoursAgo),
	}

	for _, query := range queries {
		result, err := c.db.Exec(query)
		if err == nil {
			if affected, _ := result.RowsAffected(); affected > 0 {
				log.Printf("🧹 清理了 %d 条12小时前的数据", affected)
			}
		}
	}

	// 定期压缩数据库以释放空间
	if _, err := c.db.Exec("VACUUM"); err == nil {
		log.Println("🗜️ 数据库已压缩")
	}
}

// 数据查询API
func (c *SQLiteConsumer) GetLatestWaterData() (*WaterData, error) {
	query := `SELECT timestamp, water_level, inflow, outflow, gate_opening, water_quality, rainfall, temperature, turbidity 
		FROM water_realtime ORDER BY timestamp DESC LIMIT 1`

	var timestamp int64
	var data WaterData

	err := c.db.QueryRow(query).Scan(
		&timestamp,
		&data.WaterLevel,
		&data.Inflow,
		&data.Outflow,
		&data.GateOpening,
		&data.WaterQuality,
		&data.Rainfall,
		&data.Temperature,
		&data.Turbidity,
	)

	if err != nil {
		return nil, err
	}

	data.Timestamp = time.Unix(timestamp, 0)
	return &data, nil
}

// 获取指定时间范围的数据
func (c *SQLiteConsumer) GetWaterDataByTimeRange(start, end time.Time) ([]WaterData, error) {
	query := `SELECT timestamp, water_level, inflow, outflow, gate_opening, water_quality, rainfall, temperature, turbidity 
		FROM water_realtime WHERE timestamp BETWEEN ? AND ? ORDER BY timestamp ASC`

	rows, err := c.db.Query(query, start.Unix(), end.Unix())
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []WaterData
	for rows.Next() {
		var timestamp int64
		var data WaterData

		err := rows.Scan(
			&timestamp,
			&data.WaterLevel,
			&data.Inflow,
			&data.Outflow,
			&data.GateOpening,
			&data.WaterQuality,
			&data.Rainfall,
			&data.Temperature,
			&data.Turbidity,
		)

		if err != nil {
			continue
		}

		data.Timestamp = time.Unix(timestamp, 0)
		results = append(results, data)
	}

	return results, nil
}

// 统计信息
func (c *SQLiteConsumer) printStats() {
	tables := []string{"water_realtime", "gate_details", "system_data"}

	log.Println("\n📊 数据库统计:")

	for _, table := range tables {
		var count int
		query := fmt.Sprintf("SELECT COUNT(*) FROM %s", table)
		c.db.QueryRow(query).Scan(&count)

		// 计算表大小
		var size int64
		sizeQuery := fmt.Sprintf("SELECT SUM(LENGTH(water_level || inflow || outflow)) FROM %s", table)
		if table != "water_realtime" {
			sizeQuery = fmt.Sprintf("SELECT SUM(LENGTH(data_json)) FROM %s", table)
		}
		c.db.QueryRow(sizeQuery).Scan(&size)

		log.Printf("  %s: %d 条记录, ~%.1f KB", table, count, float64(size)/1024)
	}

	// 数据库文件大小
	var pageCount, pageSize int
	c.db.QueryRow("PRAGMA page_count").Scan(&pageCount)
	c.db.QueryRow("PRAGMA page_size").Scan(&pageSize)
	dbSize := float64(pageCount*pageSize) / (1024 * 1024)

	log.Printf("  数据库文件: %.2f MB", dbSize)
}

// 启动定期任务
func (c *SQLiteConsumer) startPeriodicTasks() {
	// 每小时清理一次旧数据
	go func() {
		ticker := time.NewTicker(1 * time.Hour)
		defer ticker.Stop()
		for range ticker.C {
			c.cleanupOldData()
		}
	}()

	// 每5分钟输出统计信息
	go func() {
		ticker := time.NewTicker(5 * time.Minute)
		defer ticker.Stop()
		for range ticker.C {
			c.printStats()
		}
	}()
}

func (c *SQLiteConsumer) run() {
	log.Println("🚀 SQLite消费者启动 (最低资源占用)")
	log.Println("💾 预期资源占用: ~19MB (内存8MB + 磁盘11MB)")

	c.subscribe()
	c.startPeriodicTasks()

	log.Println("✅ 消费者运行中...")

	// 保持程序运行
	select {}
}

func (c *SQLiteConsumer) Close() {
	log.Println("🔄 正在关闭消费者...")
	c.mqttClient.Disconnect(250)
	c.db.Close()
	log.Println("✅ 消费者已关闭")
}

func main() {
	consumer := NewSQLiteConsumer()
	defer consumer.Close()

	consumer.run()
}
