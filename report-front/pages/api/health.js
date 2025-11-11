export default function handler(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'report-frontend',
    timestamp: new Date().toISOString(),
    version: '5.0.0',
    mode: 'offline'
  });
}
