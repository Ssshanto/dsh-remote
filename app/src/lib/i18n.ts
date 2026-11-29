/**
 * Minimal i18n for the fork.
 *
 * Keys are the original Chinese strings, so an untranslated string degrades to
 * the upstream text instead of a missing-key placeholder. English lives in
 * `en`; the device default is used on first launch.
 *
 *   const t = useT()
 *   <Text>{t('连接')}</Text>
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type Lang = 'zh' | 'en';

const STORAGE_KEY = 'dsh.lang';

let current: Lang = 'en';
let loaded = false;
const listeners = new Set<() => void>();

export const english: Record<string, string> = {
  // ── connect screen ────────────────────────────────────────────────────────
  '请输入 Host 地址，例如 http://192.168.1.23:8790': 'Enter the host address, for example http://192.168.1.23:8790',
  '请输入 6 位数字配对码': 'Enter the 6-digit pairing code',
  '二维码内容无法识别，请扫描 DSH 配对页上的二维码': 'Unrecognized QR code. Scan the QR code on the DSH pairing page.',
  '二维码里没有配对码，请在电脑上刷新配对页后重试': 'No pairing code in the QR. Refresh the pairing page on the computer and try again.',
  '正在恢复连接…': 'Restoring connection…',
  '连接未恢复': 'Connection not restored',
  '无法连接 Host，请检查网络后重试。': 'Cannot reach the host. Check your network and try again.',
  '重试': 'Retry',
  '返回连接': 'Back to connect',
  '用手机连接你的 DeepSeek Harness': 'Control your DeepSeek Harness from your phone',
  '连接 Host': 'Connect to host',
  'Host 地址': 'Host address',
  '配对码': 'Pairing code',
  '设备名称': 'Device name',
  '6 位数字': '6-digit code',
  'Android 手机': 'Android phone',
  '连接': 'Connect',
  '扫描二维码': 'Scan QR code',
  '支持局域网直连与 Tailscale 远程连接': 'LAN direct, or remote over Tailscale',
  '远程连接前，请先在手机打开 Tailscale': 'Turn on Tailscale on the phone for remote access',

  // ── shared ────────────────────────────────────────────────────────────────
  '设置': 'Settings',
  '取消': 'Cancel',
  '确定': 'OK',
  '保存': 'Save',
  '删除': 'Delete',
  '关闭': 'Close',
  '返回': 'Back',
  '加载中…': 'Loading…',
  '刷新': 'Refresh',
  '复制': 'Copy',
  '已复制': 'Copied',
  '发送': 'Send',
  '停止': 'Stop',
  '允许': 'Allow',
  '拒绝': 'Deny',
  '批准': 'Approve',
  // ── frequent labels ───────────────────────────────────────────────────────
  '运行命令': 'Run command',
  '认证已失效，请重新配对': 'Authentication expired. Pair again.',
  '重新配对': 'Pair again',
  '新回复': 'New reply',
  '运行中': 'Running',
  '去配对': 'Pair now',
  '未分组': 'Ungrouped',
  '用量未记录': 'Usage not recorded',
  '读代码': 'Read code',
  '读取文件': 'Read file',
  '编辑文件': 'Edit file',
  '搜索内容': 'Search',
  '读取网页': 'Read page',
  '更新任务': 'Update task',
  ' 个对话': ' conversations',
  '尚未连接 Host': 'Not connected to a host',
  '项目 ': 'Project ',
  '未命名对话': 'Untitled conversation',
  '未知设备': 'Unknown device',
  '连接中…': 'Connecting…',
  '正在加载…': 'Loading…',
  '新建会话': 'New session',
  '新建对话': 'New conversation',
  '项目': 'Projects',
  '会话': 'Sessions',
  '消息': 'Messages',
  '工具': 'Tools',
  '模型': 'Model',
  '审批': 'Approval',
  '权限': 'Permission',
  '文件': 'Files',
  '附件': 'Attachments',
  '语音': 'Voice',
  '关于': 'About',
  '版本': 'Version',
  '地址': 'Address',
  '名称': 'Name',
  '平台': 'Platform',
  '协议版本': 'Protocol',
  '插件版本': 'Plugin version',
  '刷新设备': 'Refresh devices',
  '已配对设备': 'Paired devices',
  '最近活跃': 'last active',
  '本机': 'This machine',
  '自动': 'Auto',
  '下载': 'Download',
  '未下载': 'Not downloaded',
  '连接、设备与版本信息': 'Connection, devices and versions',
  '方言': 'Dialect',
  '网络': 'Network',
  '全部': 'All',
  '更多': 'More',
  '暂无': 'None',
  '详情': 'Details',
  '结果': 'Result',
  '耗时': 'Duration',
  '输出': 'Output',
  '错误': 'Error',
  '成功': 'Success',
  '失败': 'Failed',
  '等待中': 'Waiting',
  '已完成': 'Completed',
};

export function t(key: string): string {
  if (current === 'zh') return key;
  return english[key] ?? key;
}

declare global {
  // eslint-disable-next-line no-var
  var __t: ((key: string) => string) | undefined;
}

// The build-time transform (babel-plugin-i18n.cjs) emits globalThis.__t(...).
globalThis.__t = t;

export function getLanguage(): Lang {
  return current;
}

export async function initLanguage(): Promise<void> {
  if (loaded) return;
  loaded = true;
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (stored === 'zh' || stored === 'en') {
      current = stored;
      emit();
    }
  } catch {
    // keep the default
  }
}

export async function setLanguage(lang: Lang): Promise<void> {
  current = lang;
  emit();
  try {
    await AsyncStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // persistence is best-effort
  }
}

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The current language, re-rendering the caller when it changes. */
export function useLanguage(): Lang {
  return useSyncExternalStore(subscribe, getLanguage, getLanguage);
}

/** Re-renders the caller when the language changes. */
export function useT(): (key: string) => string {
  useSyncExternalStore(subscribe, getLanguage, getLanguage);
  return t;
}
