/**
 * 健康检查API端点
 * 用于Docker健康检查和生产环境监控
 */

export default function handler(req, res) {
  try {
    // 基本健康检查信息
    const healthInfo = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      version: process.env.npm_package_version || '2.0.0',
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        external: Math.round(process.memoryUsage().external / 1024 / 1024),
        rss: Math.round(process.memoryUsage().rss / 1024 / 1024)
      },
      system: {
        platform: process.platform,
        arch: process.arch,
        nodeVersion: process.version,
        pid: process.pid
      }
    };

    // 检查关键服务状态
    const checks = {
      database: 'ok', // 如果有数据库连接，在这里检查
      filesystem: checkFilesystem(),
      memory: checkMemory(),
      api: 'ok'
    };

    // 计算总体健康状态
    const allChecksOk = Object.values(checks).every(status => status === 'ok');
    
    const response = {
      ...healthInfo,
      checks,
      overall: allChecksOk ? 'healthy' : 'unhealthy'
    };

    // 根据健康状态返回相应的HTTP状态码
    const statusCode = allChecksOk ? 200 : 503;
    
    res.status(statusCode).json(response);
    
  } catch (error) {
    console.error('Health check error:', error);
    
    res.status(503).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: error.message,
      overall: 'unhealthy'
    });
  }
}

/**
 * 检查文件系统状态
 */
function checkFilesystem() {
  try {
    const fs = require('fs');
    const path = require('path');
    
    // 检查关键目录是否可访问
    const criticalPaths = [
      '/usr/src/app',
      '/usr/src/app/logs',
      '/usr/src/app/.next'
    ];
    
    for (const dirPath of criticalPaths) {
      if (fs.existsSync(dirPath)) {
        // 尝试写入测试文件
        const testFile = path.join(dirPath, '.health-check');
        fs.writeFileSync(testFile, 'ok');
        fs.unlinkSync(testFile);
      }
    }
    
    return 'ok';
  } catch (error) {
    console.error('Filesystem check failed:', error);
    return 'error';
  }
}

/**
 * 检查内存使用情况
 */
function checkMemory() {
  try {
    const memUsage = process.memoryUsage();
    const heapUsedMB = memUsage.heapUsed / 1024 / 1024;
    const heapTotalMB = memUsage.heapTotal / 1024 / 1024;
    
    // 如果堆内存使用超过90%，标记为警告
    const memoryUsagePercent = (heapUsedMB / heapTotalMB) * 100;
    
    if (memoryUsagePercent > 90) {
      return 'warning';
    }
    
    return 'ok';
  } catch (error) {
    console.error('Memory check failed:', error);
    return 'error';
  }
}
