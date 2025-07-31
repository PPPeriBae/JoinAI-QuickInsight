/**
 * 简化版Chart.js替代方案
 * 当Chart.js无法正常工作时的备用图表库
 */

// 简单的Chart构造函数
function Chart(ctx, config) {
    this.ctx = ctx;
    this.config = config;
    this.canvas = ctx.canvas;
    this.data = config.data;
    this.options = config.options || {};
    this.type = config.type;
    
    // 立即渲染图表
    this.render();
}

Chart.prototype.render = function() {
    const canvas = this.canvas;
    const ctx = this.ctx;
    const data = this.data;
    const type = this.type;
    
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 设置画布大小
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    
    const width = rect.width;
    const height = rect.height;
    const padding = 40;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    
    if (type === 'bar') {
        this.renderBarChart(ctx, data, padding, chartWidth, chartHeight);
    } else if (type === 'line') {
        this.renderLineChart(ctx, data, padding, chartWidth, chartHeight);
    }
};

Chart.prototype.renderBarChart = function(ctx, data, padding, chartWidth, chartHeight) {
    const labels = data.labels;
    const dataset = data.datasets[0];
    const values = dataset.data;
    const maxValue = Math.max(...values);
    const barWidth = chartWidth / labels.length * 0.6;
    const barSpacing = chartWidth / labels.length;
    
    // 绘制坐标轴
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    
    // Y轴
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, padding + chartHeight);
    ctx.stroke();
    
    // X轴
    ctx.beginPath();
    ctx.moveTo(padding, padding + chartHeight);
    ctx.lineTo(padding + chartWidth, padding + chartHeight);
    ctx.stroke();
    
    // 绘制柱状图
    ctx.fillStyle = dataset.backgroundColor || '#3b82f6';
    
    values.forEach((value, index) => {
        const barHeight = (value / maxValue) * chartHeight;
        const x = padding + index * barSpacing + (barSpacing - barWidth) / 2;
        const y = padding + chartHeight - barHeight;
        
        ctx.fillRect(x, y, barWidth, barHeight);
        
        // 绘制标签
        ctx.fillStyle = '#374151';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(labels[index], x + barWidth / 2, padding + chartHeight + 20);
        
        // 绘制数值
        ctx.fillText(value.toString(), x + barWidth / 2, y - 5);
        
        ctx.fillStyle = dataset.backgroundColor || '#3b82f6';
    });
};

Chart.prototype.renderLineChart = function(ctx, data, padding, chartWidth, chartHeight) {
    const labels = data.labels;
    const dataset = data.datasets[0];
    const values = dataset.data;
    const maxValue = Math.max(...values);
    const minValue = Math.min(...values);
    const valueRange = maxValue - minValue;
    const pointSpacing = chartWidth / (labels.length - 1);
    
    // 绘制坐标轴
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    
    // Y轴
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, padding + chartHeight);
    ctx.stroke();
    
    // X轴
    ctx.beginPath();
    ctx.moveTo(padding, padding + chartHeight);
    ctx.lineTo(padding + chartWidth, padding + chartHeight);
    ctx.stroke();
    
    // 绘制网格线
    ctx.strokeStyle = '#f3f4f6';
    ctx.lineWidth = 0.5;
    for (let i = 1; i < 5; i++) {
        const y = padding + (chartHeight / 5) * i;
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(padding + chartWidth, y);
        ctx.stroke();
    }
    
    // 绘制折线
    ctx.strokeStyle = dataset.borderColor || '#10b981';
    ctx.lineWidth = 3;
    ctx.beginPath();
    
    values.forEach((value, index) => {
        const x = padding + index * pointSpacing;
        const y = padding + chartHeight - ((value - minValue) / valueRange) * chartHeight;
        
        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });
    
    ctx.stroke();
    
    // 绘制数据点
    ctx.fillStyle = dataset.borderColor || '#10b981';
    values.forEach((value, index) => {
        const x = padding + index * pointSpacing;
        const y = padding + chartHeight - ((value - minValue) / valueRange) * chartHeight;
        
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // 绘制标签
        ctx.fillStyle = '#374151';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(labels[index], x, padding + chartHeight + 20);
        
        ctx.fillStyle = dataset.borderColor || '#10b981';
    });
};

// 导出Chart构造函数到全局
if (typeof window !== 'undefined') {
    window.Chart = Chart;
}

// 添加一些Chart.js兼容的静态方法
Chart.register = function() {
    // 兼容性方法，不需要实际实现
};

Chart.defaults = {
    responsive: true,
    maintainAspectRatio: false
};

console.log('Simple Chart.js 替代库已加载');
