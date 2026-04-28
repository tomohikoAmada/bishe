<template>
  <Teleport to="body">
    <div class="notification-container">
      <TransitionGroup name="notification" tag="div">
        <div
            v-for="notification in notifications"
            :key="notification.id"
            :class="['notification', `notification-${notification.type}`]"
            @click="removeNotification(notification.id)"
        >
          <div class="notification-icon">
            {{ getIcon(notification.type) }}
          </div>
          <div class="notification-content">
            <div class="notification-title" v-if="notification.title">
              {{ notification.title }}
            </div>
            <div class="notification-message">
              {{ notification.message }}
            </div>
          </div>
          <div class="notification-close">×</div>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script>
import {computed} from 'vue'
import {useUIStore} from '@/stores/ui'

export default {
  name: 'Notification',
  setup() {
    const uiStore = useUIStore()

    const notifications = computed(() => uiStore.notifications)

    const getIcon = (type) => {
      const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
      }
      return icons[type] || icons.info
    }

    const removeNotification = (id) => {
      uiStore.removeNotification(id)
    }

    return {
      notifications,
      getIcon,
      removeNotification
    }
  }
}
</script>

<style scoped>
.notification-container {
  position: fixed;
  top: 80px;
  right: var(--spacing-lg);
  z-index: var(--z-notification);
  pointer-events: none;
}

.notification {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-sm);
  min-width: 300px;
  max-width: 400px;
  padding: var(--spacing-md);
  margin-bottom: var(--spacing-sm);
  border-radius: var(--border-radius);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  cursor: pointer;
  pointer-events: auto;
  transition: all var(--transition-normal);
}

.notification:hover {
  transform: translateX(-5px);
}

.notification-success {
  background: rgba(76, 175, 80, 0.9);
  border-left: 4px solid var(--status-success);
}

.notification-error {
  background: rgba(244, 67, 54, 0.9);
  border-left: 4px solid var(--status-danger);
}

.notification-warning {
  background: rgba(255, 152, 0, 0.9);
  border-left: 4px solid var(--status-warning);
}

.notification-info {
  background: rgba(33, 150, 243, 0.9);
  border-left: 4px solid var(--status-info);
}

.notification-icon {
  font-size: 18px;
  flex-shrink: 0;
}

.notification-content {
  flex: 1;
}

.notification-title {
  font-weight: 600;
  margin-bottom: var(--spacing-xs);
  color: var(--text-primary);
}

.notification-message {
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.4;
}

.notification-close {
  font-size: 18px;
  font-weight: bold;
  color: var(--text-primary);
  opacity: 0.7;
  cursor: pointer;
  flex-shrink: 0;
}

.notification-close:hover {
  opacity: 1;
}

/* 动画效果 */
.notification-enter-active {
  transition: all 0.3s ease;
}

.notification-leave-active {
  transition: all 0.3s ease;
}

.notification-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.notification-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

.notification-move {
  transition: transform 0.3s ease;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .notification-container {
    top: 60px;
    right: var(--spacing-md);
    left: var(--spacing-md);
  }

  .notification {
    min-width: auto;
    max-width: none;
  }
}
</style>