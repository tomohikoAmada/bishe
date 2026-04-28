import {createApp} from 'vue'
import {createPinia} from 'pinia'
import App from './App.vue'

// 导入样式
import './styles/main.css'

// Cesium配置
import * as Cesium from 'cesium'

// 设置Cesium Ion访问令牌
Cesium.Ion.defaultAccessToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJlMmI3ZmI1MS0xODAwLTRkYmUtOGViOS1kZDc0MmM3MTVkZmMiLCJpZCI6MzE0NDA5LCJpYXQiOjE3NTA1NzMwMTF9.MUVohrn9eYr3zuvFoAsZEHldc5-NnivhUEhsLGhrxDM'

// 创建Vue应用
const app = createApp(App)

// 创建Pinia store
const pinia = createPinia()

// 注册插件
app.use(pinia)

// 挂载应用
app.mount('#app')

// 隐藏初始加载动画
setTimeout(() => {
    const loadingElement = document.getElementById('initial-loading')
    if (loadingElement) {
        loadingElement.style.opacity = '0'
        loadingElement.style.transition = 'opacity 0.5s ease'
        setTimeout(() => {
            loadingElement.style.display = 'none'
        }, 500)
    }
}, 1000)

console.log('🌊 曹娥江水利工程数字孪生管理系统已启动')