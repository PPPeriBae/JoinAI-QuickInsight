import { NextApiRequest, NextApiResponse } from 'next';
import fs from 'fs';
import path from 'path';

// 临时存储HTML内容的Map
const htmlStorage = new Map<string, string>();

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  if (req.method === 'POST') {
    // 存储HTML内容
    const { html } = req.body;
    if (!html || typeof html !== 'string') {
      return res.status(400).json({ error: 'HTML content is required' });
    }

    const htmlId = Array.isArray(id) ? id[0] : id;
    if (!htmlId) {
      return res.status(400).json({ error: 'ID is required' });
    }

    htmlStorage.set(htmlId, html);
    return res.status(200).json({ success: true });
  }

  if (req.method === 'GET') {
    // 获取HTML内容
    const htmlId = Array.isArray(id) ? id[0] : id;
    if (!htmlId) {
      return res.status(400).json({ error: 'ID is required' });
    }

    const html = htmlStorage.get(htmlId);
    if (!html) {
      return res.status(404).json({ error: 'HTML not found' });
    }

    // 设置正确的Content-Type
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
