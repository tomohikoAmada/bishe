import {createPinia} from 'pinia'

// 创建pinia实例
const pinia = createPinia()

// 开发环境下启用调试
if (import.meta.env.DEV) {
    pinia.use(({store}) => {
        store.$subscribe((mutation, state) => {
            console.log(`[${store.$id}] ${mutation.type}:`, mutation.payload)
        })
    })
}

export default pinia