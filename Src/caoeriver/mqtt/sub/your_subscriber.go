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
