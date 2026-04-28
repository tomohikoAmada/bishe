<template>
  <div v-if="false" class="alert-panel">
    <div class="panel-title">⚠️ 警报面板</div>
    <p style="color: white;">警报面板开发中...</p>
  </div>
</template>

<script>
export default {
  name: 'AlertPanel'
}
</script>

<style scoped>
.alert-panel {
  position: absolute;
  bottom: 20px;
  left: 20px;
  right: 20px;
  max-height: 150px;
  background: rgba(244, 67, 54, 0.9);
  border-radius: 8px;
  padding: 15px;
  z-index: 1000;
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 15px;
  color: white;
}
</style>