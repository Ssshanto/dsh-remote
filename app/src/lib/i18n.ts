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
  'http://100.x.y.z:8790 或局域网 IP': 'http://100.x.y.z:8790 or LAN IP',
  '在电脑端设备列表里显示的名字': 'The name shown in the host device list',
  '将电脑上的配对二维码放入框内': 'Put the pairing QR code from your computer in the frame',
  '关闭扫码': 'Close scanner',
  '需要相机权限才能扫描二维码': 'Camera permission is required to scan the QR code',
  '也可以返回上一页，手动输入 Host 地址与配对码。': 'You can also go back and enter the host address and pairing code by hand.',
  '允许使用相机': 'Allow camera',
  'Host 地址格式不正确，示例：http://192.168.1.23:8790': 'Host address is not valid. Example: http://192.168.1.23:8790',
  '无法连接 Host，请检查局域网或 Tailscale 连接': 'Cannot reach the host. Check the LAN or relay connection.',
  '连接 Host 超时': 'Timed out connecting to the host',
  'Host 协议版本不兼容（': 'Host protocol is not compatible (',
  'Host 协议版本不兼容': 'Host protocol is not compatible',
  '），请升级 App 或插件': '). Please upgrade the app or the plugin.',
  'Host 协议版本不兼容，请升级 App 或插件': 'Host protocol is not compatible. Please upgrade the app or the plugin.',
  '未知错误': 'Unknown error',
  'Host 内部错误': 'Host internal error',
  '请求参数不合法': 'Invalid request parameters',
  '配对码错误或已过期': 'Wrong pairing code, or it has expired',
  '配对失败次数过多，请 5 分钟后再试': 'Too many pairing failures. Try again in 5 minutes.',
  '会话不存在或已被删除': 'Session does not exist or was deleted',
  '会话当前不可用': 'Session is not available',
  '实时连接暂不可用': 'Live connection is temporarily unavailable',
  '审批已过期或已在桌面端处理': 'Approval expired, or it was already handled on the desktop',
  '请求过于频繁，请稍后再试': 'Too many requests. Try again later.',
  '请求的内容不存在': 'Requested content does not exist',
  'DSH 未允许访问此文件': 'DSH did not allow access to this file',
  '桌面端暂不支持此功能，请更新插件或 DSH': 'The desktop does not support this yet. Update the plugin or DSH.',
  '请求已取消': 'Request cancelled',
  '实时连接已断开': 'Live connection closed',
  '请求失败（': 'Request failed (',
  '请求超时': 'Request timed out',
  '网络请求失败': 'Network request failed',
  '协议不兼容：': 'Protocol not compatible: ',
  'Host 返回了无法解析的 JSON': 'Host returned JSON that could not be parsed',
  'Host 返回的配对结果缺少 token': 'Pairing result had no token',
  '缺少设备 token，无法建立实时连接': 'Missing device token; cannot open the live connection',
  'Host 未返回新会话 id': 'Host did not return a new session id',
  '会话列表分页异常，请重试': 'Session list paging failed. Try again.',
  '会话实时连接已关闭，请重新打开对话': 'Live connection closed. Reopen the conversation.',
  '会话已从 Host 移除': 'Session was removed from the host',
  '尚未打开会话': 'No conversation open',
  '未指定项目': 'No project',
  '未指定工作目录': 'No working directory',
  '我的项目': 'My project',
  '项目 16': 'Project 16',
  '还没有会话': 'No conversations yet',
  '在电脑上开始一个会话，或点下方按钮新建一个。': 'Start a conversation on your computer, or tap the button below to create one.',
  '先扫描电脑上的配对二维码，或手动输入地址与配对码。': 'Scan the pairing QR on your computer, or enter the address and code by hand.',
  '展开项目，继续对话': 'Expand the project to continue a conversation',
  '打开设置': 'Open settings',
  '打开对话 ': 'Open conversation ',
  '在项目 ': 'In project ',
  ' 中新建对话': ' start a new conversation',
  ' 个项目，': ' projects,',
  '断线中，连接恢复后可继续操作': 'Disconnected. You can continue when the connection returns.',
  '断开连接': 'Disconnect',
  '断开后会清除本机保存的 token，需要重新扫描二维码配对。': 'Disconnecting clears the saved token; you will pair again with the QR code.',
  '断开': 'Disconnect',
  '将断开当前连接并返回配对页。': 'This closes the connection and returns to pairing.',
  '移除设备': 'Remove device',
  '确定从 Host 移除「': 'Remove “',
  '」吗？': '” from the host?',
  '移除': 'Remove',
  '已配对设备（': 'Paired devices (',
  '移除设备 ': 'Remove device ',
  '暂不设备列表': 'No devices',
  '暂无设备列表': 'No devices yet',
  '未知平台': 'Unknown platform',
  '未知设备': 'Unknown device',
  'DSH 版本': 'DSH version',
  '协议': 'Protocol',
  'DSH Remote 移动协议 v': 'DSH Remote mobile protocol v',
  '连接方式': 'Transport',
  '默认目录': 'Default directory',
  '（不兼容）': ' (incompatible)',
  'Host 协议版本为 v': 'Host protocol is v',
  '，App 只支持 v': ', the app supports v',
  '，请升级其中一端。': '. Upgrade one of them.',
  '此设备不支持系统分享': 'This device does not support system sharing',
  '无法打开链接': 'Cannot open link',
  '无法打开此文件链接': 'Cannot open this file link',
  '本地语音输入': 'Local voice input',
  '请安装支持本地语音的 Android APK': 'Install the Android APK that supports local voice',
  '此版本不支持本地语音': 'This build does not support local voice',
  '模型下载失败，请重试': 'Model download failed. Try again.',
  '下载已取消': 'Download cancelled',
  '请在系统设置中允许麦克风权限': 'Allow microphone permission in system settings',
  '请回到对话页面后开始录音': 'Return to the conversation before recording',
  '普通话': 'Mandarin',
  '粤语': 'Cantonese',
  '英语': 'English',
  '日语': 'Japanese',
  '韩语': 'Korean',
  '已就绪': 'Ready',
  '正在校验': 'Verifying',
  '删除语音模型': 'Delete voice model',
  '删除后需重新下载才能使用语音输入。': 'Voice input needs a fresh download after deleting.',
  '删除失败': 'Delete failed',
  '取消下载': 'Cancel download',
  '删除模型': 'Delete model',
  '识别语言：': 'Recognition language: ',
  '无法保存语言设置': 'Could not save the language setting',
  '离线识别，录音留在手机。约 241 MB，使用国内镜像下载。': 'Offline recognition; audio stays on the phone. About 241 MB from a mirror.',
  '请安装支持本地语音的 Android APK。': 'Install the Android APK that supports local voice.',
  '下载失败': 'Download failed',
  '下载中…': 'Downloading…',
  '下载 / 分享': 'Download / share',
  '正在读取文件…': 'Reading file…',
  '加载更早的消息': 'Load earlier messages',
  '给 DSH 发消息…': 'Message DSH…',
  '完成': 'Done',
  '发送失败，点按重试': 'Send failed. Tap to retry.',
  '未命名任务': 'Untitled task',
  '收起': 'Collapse',
  '展开': 'Expand',
  '图片': 'Image',
  '（图片）': '(image)',
  '（图片 ×': '(images ×',
  '历史': 'History',
  '历史消息': 'History',
  '待确认': 'Awaiting review',
  '新回复正在输出': 'New reply streaming',
  '新回复正在输出更多内容': 'New reply streaming more',
  '思考内容': 'Thinking',
  '回复': 'Reply',
  '无计量': 'No usage',
  '未连接': 'Not connected',
  '已连接': 'Connected',
  '连接异常': 'Connection problem',
  '收起工作板': 'Collapse task board',
  '展开工作板': 'Expand task board',
  '关闭提示': 'Dismiss tip',
  '向你提问': 'Asking you',
  '调用 MCP 工具': 'Call MCP tool',
  '正在读取内容': 'Reading',
  '运行检查': 'Run check',
  '运行 ': 'Run ',
  ' 看结果': ' and read the result',
  '运行 `npm test` 看结果': 'Run `npm test` and read the result',
  '收起项目': 'Collapse project',
  '本轮完成 · ': 'Turn complete · ',
  '本轮完成': 'Turn complete',
  '此次改动快照已释放，无法还原当时的差异。': 'That change snapshot was released; the diff cannot be restored.',
  '二进制文件': 'Binary file',
  '文件过大，无法预览差异': 'File too large to preview the diff',
  '没有可展示的文本差异': 'No textual diff to show',
  '此文件使用简化差异展示。': 'This file uses a simplified diff.',
  '查看当前文件': 'View current file',
  '此历史改动快照已在桌面释放，无法还原当时的文件差异。': 'That historical snapshot was released on the desktop; the diff cannot be restored.',
  '显示更多（': 'Show more (',
  '正在读取差异…': 'Reading diff…',
  '刚刚': 'just now',
  '昨天': 'yesterday',
  '昨天 ': 'yesterday ',
  '3 分钟前': '3 minutes ago',
  '2 小时前': '2 hours ago',
  '11月9日': 'Nov 9',
  ' 分钟前': ' min ago',
  ' 小时前': ' h ago',
  ' 天前': ' d ago',
  '月': 'month',
  '日': 'day',
  '正在创建…': 'Creating…',
  '局域网 / Tailscale · HTTP + SSE': 'LAN / Tailscale · HTTP + SSE',
  'DSH Remote 应用': 'DSH Remote app',
  '用量 ': 'Usage ',
  '正在读取文件改动…': 'Reading file changes…',
  '回到最新消息': 'Back to latest',
  '回到最新': 'Jump to latest',
  '交付文件': 'Delivered files',
  '解释一下这段报错是什么意思': 'Explain what this error means',
  '跑一下测试，把失败的修掉': 'Run the tests and fix the failures',
  '看看这个目录里都放了什么': 'Show me what is in this directory',
  '请先在设置页下载并校验语音模型。': 'Download and verify the voice model in Settings first.',
  '去设置': 'Open settings',
  '无法开始录音': 'Cannot start recording',
  '没有识别到语音': 'No speech detected',
  '请靠近麦克风后重试。': 'Move closer to the microphone and try again.',
  '识别失败': 'Recognition failed',
  '需要相册权限': 'Photo permission required',
  '允许访问相册后才能选择图片附件。': 'Allow photo access to attach images.',
  '图片太大': 'Image too large',
  '单张图片需小于 5MB，请选择更小的图片。': 'Each image must be under 5 MB. Pick a smaller one.',
  '选择图片失败': 'Could not pick the image',
  '正在本地识别…': 'Recognizing locally…',
  '正在聆听 ': 'Listening ',
  ' 秒': ' s',
  '结果将填入输入框': 'The result goes into the input box',
  '最多 90 秒，完成后可编辑': 'Up to 90 seconds; you can edit it after',
  '添加图片': 'Add image',
  '最多 4 张，单张 ≤ 5MB': 'Up to 4 images, 5 MB each',
  '已允许本次工具运行': 'Tool run allowed once',
  '已拒绝本次工具运行': 'Tool run denied',
  '工具调用待确认': 'Tool call awaiting approval',
  '允许一次': 'Allow once',
  '已拒绝': 'Denied',
  '请更新电脑端 DSH Remote 插件，并启用 DSH 消息反馈服务。': 'Update the DSH Remote plugin on the desktop and enable the message feedback service.',
  '操作未完成': 'Operation incomplete',
  '此消息缺少历史序号，暂不能创建分支。': 'This message has no history index, so it cannot be branched.',
  '已复制消息': 'Message copied',
  '复制消息': 'Copy message',
  '好的回答': 'Good answer',
  '坏的回答': 'Bad answer',
  '在新对话中分支': 'Branch into a new conversation',
  '查看子智能体，共 ': 'View sub-agents, ',
  ' 个': '',
  '子智能体': 'Sub-agents',
  '认证已失效，需要重新配对': 'Authentication expired. Pair again.',
  '正在连接电脑上的 DSH…': 'Connecting to DSH on your computer…',
  '连接已断开，正在自动重连…': 'Disconnected. Reconnecting…',
  '尚未连接': 'Not connected',
  '用户发送的图片': 'Image from the user',
  '发送中…': 'Sending…',
  '图片暂不可用': 'Image unavailable',
  '是否允许执行工具？': 'Allow this tool to run?',
  '工具：': 'Tool: ',
  '宿主请求执行工具，请选择是否允许。': 'The host asks to run a tool. Choose whether to allow it.',
  '关闭子智能体列表': 'Close sub-agent list',
  '查看子智能体 ': 'View sub-agent ',
  '未运行': 'Not running',
  '当前对话派生的任务与运行状态': 'Tasks this conversation spawned, and their state',
  '重新获取': 'Reload',
  '当前对话还没有子智能体': 'This conversation has no sub-agents yet',
  '关闭模型选择': 'Close model picker',
  '宿主没有提供可切换的模型': 'The host offers no models to switch to',
  '切换代码换行': 'Toggle line wrapping',
  '复制代码': 'Copy code',
  '复制失败': 'Copy failed',
  '换行': 'Wrap',
  '[打开原网页](': '[Open original](',
  '执行中': 'Running',
  '无输出': 'No output',
  '收起工具调用': 'Collapse tool call',
  '展开工具调用': 'Expand tool call',
  '网页内容已截取，可打开原网页阅读完整内容。': 'Page content was truncated. Open the original for the full text.',
  '待处理': 'Pending',
  '进行中': 'In progress',
  '已取消': 'Cancelled',
  '收起思考过程': 'Collapse reasoning',
  '展开思考过程': 'Expand reasoning',
  '正在思考': 'Thinking',
  '思考过程': 'Reasoning',
  '模型正在处理': 'The model is working',
  '允许本次执行': 'Allow this run',
  '拒绝执行': 'Deny',
  '工具执行确认': 'Confirm tool run',
  '正在提交': 'Submitting',
  '等待确认': 'Waiting for approval',
  '运行中，点右侧停止…': 'Running. Tap stop on the right…',
  '新会话': 'New session',
  '更多选项': 'More options',
  '切换模型': 'Switch model',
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
