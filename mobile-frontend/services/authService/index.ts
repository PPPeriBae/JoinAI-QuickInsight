/**
 * 认证服务统一入口
 * 根据环境变量 VITE_ENV 动态选择认证实现
 * - dev: 使用无认证版本（方便本地开发）
 * - test/prod: 使用正常的 SSO 认证
 */

import { verifyTicket as verifyTicketNoAuth } from '../authService-noauth';
import { verifyTicket as verifyTicketAuth } from '../authService';

const env = import.meta.env.VITE_ENV || (import.meta.env.DEV ? 'dev' : 'test');

// 根据环境变量选择认证实现
export const verifyTicket = env === 'dev' ? verifyTicketNoAuth : verifyTicketAuth;
