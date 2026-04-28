<template>
  <div class="chart-panel">
    <div class="panel-title">📈 图表面板</div>
    <p style="color: #ccc;">图表面板开发中...</p>
  </div>
</template>

<script>
export default {
  name: 'ChartPanel'
}
</script>

<style scoped>
.chart-panel {
  position: absolute;
  bottom: 20px;
  right: 20px;
  width: 300px;
  height: 200px;
  background: rgba(0, 0, 0, 0.85);
  border-radius: 12px;
  padding: 15px;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 15px;
  color: #64b5f6;
  border-bottom: 2px solid #64b5f6;
  padding-bottom: 5px;
}
</style>