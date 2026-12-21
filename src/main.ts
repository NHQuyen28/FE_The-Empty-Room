import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { router } from './router'
import './style.css'
import App from './App.vue'

const app = createApp(App)
app.use(createPinia())
app.use(router)

// Đợi router.beforeEach (bao gồm trao đổi SSO ?code=... từ Unity) hoàn tất trước khi mount <App />
// để không có bất kỳ request nền nào bắn đi bằng token cũ song song với SSO exchange.
void router.isReady().finally(() => {
  app.mount('#app')
})
