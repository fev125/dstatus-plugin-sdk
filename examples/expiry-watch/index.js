"use strict";

/**
 * 到期提醒（expiry-watch）
 *
 * 每小时检查一次节点到期时间（节点视图 expireAt，毫秒时间戳，可能为 null），
 * 列出 N 天内到期的节点；节点第一次进入「N 天内到期」窗口时发一条通知，
 * 离开窗口（续费、改到期时间、删除）后再进入才会再发。
 *
 * 只经 ctx 与宿主交互：nodes:read / timers / storage / notify / http:admin / tools。
 *
 * 资源口径：
 * - 定时器 1 个（每小时）；节点列表按 100/页顺序翻页，同一时刻只有一个列表请求在途。
 * - 存储：集合 notified 每个已处理节点 1 条（带 sid，节点删除时随之删除）。
 *   最近一次检查的名单只放内存，重启后重新检查。
 * - 日志：每次检查最多 1 条 info（有变化时）+ 出错时 1 条 error。
 */

const CHECK_INTERVAL_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_DAYS = 7;
const MIN_DAYS = 1;
const MAX_DAYS = 365;
const PAGE_LIMIT = 100;

const EVENT_KEY = "nodeExpiring";
const COLL_NOTIFIED = "notified";
const MAX_TOOL_ROWS = 50;
const MAX_NOTIFICATION_ROWS = 50;
const MAX_NOTIFICATION_LENGTH = 2000;

/** @type {any} */
let host = null;
/** 当前生效的提醒天数 */
let currentDays = DEFAULT_DAYS;
let offsetMinutes = 0;
let listing = null;
/** 最近一次检查结果 */
let lastScan = null;
/** 正在进行中的检查（Promise），用于合并并发请求 */
let scanning = null;

// ---------------------------------------------------------------------------
// 工具函数
// ---------------------------------------------------------------------------

/** 把任意输入规整成合法天数；不合法返回 null */
function normalizeDays(value) {
  if (typeof value === "string" && value.trim() !== "") value = Number(value);
  if (typeof value !== "number" || !Number.isInteger(value)) return null;
  if (value < MIN_DAYS || value > MAX_DAYS) return null;
  return value;
}

function daysFromSettings(settings) {
  const d = normalizeDays(settings && settings.days);
  return d === null ? DEFAULT_DAYS : d;
}

/** 以主控业务时区的日历日期计算：今天为 0，昨天为 -1 */
function daysLeft(expireAt, now) {
  const offsetMs = offsetMinutes * 60_000;
  return Math.floor((expireAt + offsetMs) / DAY_MS) - Math.floor((now + offsetMs) / DAY_MS);
}

function businessTime(ms) {
  return new Date(ms + offsetMinutes * 60_000).toISOString();
}

function describeLeft(left) {
  if (left < 0) return `已过期 ${-left} 天`;
  if (left === 0) return "今天到期";
  return `剩 ${left} 天`;
}

// ---------------------------------------------------------------------------
// 节点与存储
// ---------------------------------------------------------------------------

/** 顺序翻页取全部节点（宿主要求同一时刻只能有一个列表请求在途） */
async function readNodePages() {
  const all = [];
  let offset = 0;
  do {
    const res = await host.nodes.list({ offset, limit: PAGE_LIMIT });
    if (res.nextOffset === undefined) throw new Error("请更新主控以支持节点续读");
    all.push(...res.items);
    offset = res.nextOffset;
  } while (offset !== null);
  return all;
}

// 定时检查、后台接口和工具共用这一轮分页，避免触发宿主的 PLUGIN_BACKPRESSURE。
function listAllNodes() {
  if (!listing) {
    listing = readNodePages().finally(() => {
      listing = null;
    });
  }
  return listing;
}

/** 读出所有「已提醒」记录，返回 Map<sid, { key, value, version }> */
async function loadNotified() {
  const coll = host.storage.collection(COLL_NOTIFIED);
  const map = new Map();
  let cursor;
  for (let guard = 0; guard < 1000; guard += 1) {
    const res = await coll.list({ limit: 200, cursor });
    for (const item of res.items || []) map.set(item.key, item);
    if (!res.next) break;
    cursor = res.next;
  }
  return map;
}

function notificationText(items) {
  const lines = [];
  let length = 0;
  for (const item of items.slice(0, MAX_NOTIFICATION_ROWS)) {
    const line = `${item.name}：${item.expireDate}（${describeLeft(item.daysLeft)}）`;
    // 给最后一行「等 N 个」预留空间，过长的名单保留完整行。
    if (length + line.length + 1 > MAX_NOTIFICATION_LENGTH - 32) break;
    lines.push(line);
    length += line.length + 1;
  }
  if (lines.length < items.length) lines.push(`等 ${items.length} 个节点`);
  return lines.join("\n");
}

function notificationMessage({ delivered, held, reason }) {
  if (held) return "通知已暂存，免打扰结束后处理";
  if (delivered) return "已发通知";
  if (reason === "通知规则策略跳过" || reason === "NO_CHANNELS")
    return "通知未发送，请检查通知规则和渠道";
  return "通知发送失败，请查看主控通知记录";
}

// ---------------------------------------------------------------------------
// 核心：检查
// ---------------------------------------------------------------------------

/**
 * 执行一次检查。
 * @param {{ dryRun?: boolean, trigger: string }} opts dryRun 时不发通知、不写存储、不更新缓存
 */
async function runScan(opts) {
  const dryRun = Boolean(opts && opts.dryRun);
  const trigger = (opts && opts.trigger) || "unknown";
  const now = Date.now();
  const days = currentDays;

  const nodes = await listAllNodes();
  const expiring = [];
  for (const n of nodes) {
    if (!n || typeof n.sid !== "string") continue;
    const expireAt =
      typeof n.expireAt === "number" && Number.isFinite(n.expireAt) ? n.expireAt : null;
    if (expireAt === null) continue;
    const left = daysLeft(expireAt, now);
    if (left > days) continue;
    expiring.push({
      sid: n.sid,
      name: n.name || n.sid,
      group: n.group && n.group.name ? n.group.name : null,
      online: Boolean(n.online),
      expireAt,
      expireDate: businessTime(expireAt).slice(0, 10),
      daysLeft: left
    });
  }
  expiring.sort((a, b) => a.expireAt - b.expireAt);

  // 与「已提醒」记录对比，找出新进入窗口的与已离开窗口的
  const notified = await loadNotified();
  const inWindow = new Set(expiring.map((x) => x.sid));
  const entered = expiring.filter((x) => !notified.has(x.sid));
  const left = [...notified.keys()].filter((sid) => !inWindow.has(sid));

  const scan = {
    checkedAt: now,
    days,
    total: nodes.length,
    items: expiring,
    newlyEntered: entered.length,
    notification: null
  };

  if (dryRun) return scan;

  // 1) 离开窗口的：删掉记录，下次再进入会重新提醒
  const coll = host.storage.collection(COLL_NOTIFIED);
  for (const sid of left) {
    try {
      await coll.delete(sid);
    } catch (err) {
      host.log.warn("清理已提醒记录失败", { sid, code: err && err.code });
    }
  }

  // 2) 新进入窗口的：发一条通知（汇总），再逐个记录
  if (entered.length > 0) {
    const title = `有 ${entered.length} 个节点将在 ${days} 天内到期`;
    try {
      const result = await host.notify(EVENT_KEY, title, notificationText(entered));
      scan.notification = {
        delivered: result.delivered,
        held: result.held,
        message: notificationMessage(result)
      };
      if (!result.delivered && !result.held) host.log.warn(scan.notification.message);
    } catch (err) {
      scan.notification = {
        delivered: false,
        held: false,
        message: "通知发送失败，请查看主控日志"
      };
      host.log.warn(scan.notification.message, { code: err && err.code });
    }

    // 同一次入窗只尝试一次，避免关闭规则或渠道故障时每小时重复发送。
    for (const x of entered) {
      const value = { notifiedAt: now };
      try {
        await coll.insert(x.sid, value, { sid: x.sid });
      } catch (err) {
        if (err && err.code === "PLUGIN_STORAGE_EXISTS") {
          // 并发或上次写了一半：覆盖即可
          try {
            await coll.put(x.sid, value, { sid: x.sid });
          } catch (e2) {
            host.log.warn("记录已提醒节点失败", { sid: x.sid, code: e2 && e2.code });
          }
        } else {
          host.log.warn("记录已提醒节点失败", { sid: x.sid, code: err && err.code });
        }
      }
    }
  }

  if (entered.length > 0 || left.length > 0) {
    host.log.info(
      `到期检查完成：${expiring.length} 个在 ${days} 天内到期，新进入 ${entered.length}，离开 ${left.length}`,
      {
        trigger
      }
    );
  }

  lastScan = scan;
  return scan;
}

/** 合并并发：同一时刻只跑一次非 dryRun 的检查 */
function scanOnce(trigger) {
  if (scanning) {
    return scanning.then((scan) => (scan.days === currentDays ? scan : scanOnce(trigger)));
  }
  scanning = runScan({ trigger })
    .catch((err) => {
      host.log.error("到期检查失败", {
        trigger,
        code: err && err.code,
        message: err && err.message
      });
      throw err;
    })
    .finally(() => {
      scanning = null;
    });
  return scanning;
}

/** 给页面与工具的只读视图 */
function viewOf(scan) {
  return {
    days: scan ? scan.days : currentDays,
    checkedAt: scan ? scan.checkedAt : null,
    checkedTime: scan ? businessTime(scan.checkedAt).slice(0, 16).replace("T", " ") : null,
    total: scan ? scan.total : null,
    items: scan ? scan.items : []
  };
}

// ---------------------------------------------------------------------------
// 设置
// ---------------------------------------------------------------------------

async function loadDays() {
  try {
    const settings = await host.settings.get();
    currentDays = daysFromSettings(settings);
  } catch (err) {
    host.log.warn("读取设置失败，使用缺省天数", { code: err && err.code });
    currentDays = DEFAULT_DAYS;
  }
}

/** 修改天数（整份替换设置，带修订号防并发覆盖；冲突重试一次） */
async function setDays(days) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const cur = await host.settings.getWithRevision();
    // set 会整份替换设置，先保留这次未修改的字段。
    const value = { ...cur.settings, days };
    try {
      await host.settings.set(value, { expectedRevision: cur.revision });
      currentDays = days;
      return;
    } catch (err) {
      if (err && err.code === "PLUGIN_SETTINGS_CONFLICT" && attempt === 0) continue;
      throw err;
    }
  }
}

// ---------------------------------------------------------------------------
// 后台接口（页面经 DStatusPlugin.api 调用）
// ---------------------------------------------------------------------------

function httpError(status, errorCode, message) {
  return { status, json: { success: false, errorCode, message } };
}

async function handleHttp(req) {
  const method = String(req.method || "GET").toUpperCase();
  const path = String(req.path || "/");

  // GET /expiring：读取最近的检查；冷启动或设置刚变动时先给一份只读预览。
  if (method === "GET" && path === "/expiring") {
    try {
      const scan = lastScan?.days === currentDays ? lastScan : await runScan({ dryRun: true });
      return { status: 200, json: { success: true, data: viewOf(scan) } };
    } catch (err) {
      return httpError(502, "SCAN_FAILED", `检查失败：${(err && err.message) || "未知错误"}`);
    }
  }

  // POST /check ：立即检查；dryRun 时只算不发不写
  if (method === "POST" && path === "/check") {
    try {
      const dryRun = req.dryRun === true;
      const scan = dryRun ? await runScan({ dryRun }) : await scanOnce("http:manual");
      return {
        status: 200,
        json: {
          success: true,
          data: {
            ...viewOf(scan),
            dryRun,
            newlyEntered: scan.newlyEntered,
            notification: scan.notification
          }
        }
      };
    } catch (err) {
      return httpError(502, "SCAN_FAILED", `检查失败：${(err && err.message) || "未知错误"}`);
    }
  }

  return httpError(404, "NOT_FOUND", `没有这个接口：${method} ${path}`);
}

// ---------------------------------------------------------------------------
// AI / MCP 工具
// ---------------------------------------------------------------------------

async function toolList(args) {
  let scan = lastScan;
  try {
    if ((args && args.refresh) || !scan || scan.days !== currentDays)
      scan = await runScan({ dryRun: true });
  } catch (err) {
    return {
      ok: false,
      code: "SCAN_FAILED",
      message: `检查失败：${(err && err.message) || "未知错误"}`
    };
  }
  const v = viewOf(scan);
  return {
    ok: true,
    days: v.days,
    checkedAt: v.checkedAt,
    count: v.items.length,
    truncated: v.items.length > MAX_TOOL_ROWS,
    items: v.items.slice(0, MAX_TOOL_ROWS).map((x) => ({
      sid: x.sid,
      name: x.name,
      group: x.group,
      expireAt: x.expireAt,
      expireDate: x.expireDate,
      daysLeft: x.daysLeft,
      status: describeLeft(x.daysLeft)
    }))
  };
}

async function toolSetDays(args, meta) {
  const days = normalizeDays(args && args.days);
  if (days === null) {
    return {
      ok: false,
      code: "INVALID_DAYS",
      message: `days 必须是 ${MIN_DAYS}–${MAX_DAYS} 的整数`
    };
  }
  const from = currentDays;
  if (meta && meta.dryRun) {
    return {
      ok: true,
      dryRun: true,
      from,
      to: days,
      changed: from !== days,
      message: `将把提醒天数从 ${from} 改为 ${days}（预览，未保存）`
    };
  }
  if (from === days)
    return { ok: true, from, to: days, changed: false, message: `提醒天数已经是 ${days}` };
  try {
    await setDays(days);
  } catch (err) {
    return {
      ok: false,
      code: (err && err.code) || "SETTINGS_WRITE_FAILED",
      message: `保存设置失败：${(err && err.message) || "未知错误"}`
    };
  }
  // 天数变了，窗口随之变化，立即重算一次（失败不影响设置已保存的结果）
  scanOnce("tool:setDays").catch(() => {});
  return { ok: true, from, to: days, changed: true, message: `提醒天数已从 ${from} 改为 ${days}` };
}

// ---------------------------------------------------------------------------
// 生命周期
// ---------------------------------------------------------------------------

async function start(ctx) {
  host = ctx;
  lastScan = null;
  await loadDays();
  const capabilities = await ctx.host.capabilities();
  offsetMinutes = capabilities.host.timezone.offsetMinutes;

  ctx.settings.onChange((settings) => {
    const next = daysFromSettings(settings);
    if (next !== currentDays) {
      currentDays = next;
      scanOnce("settings:change").catch(() => {});
    }
  });

  ctx.http.handle(handleHttp);
  ctx.tools.handle("expiry_watch_list", toolList);
  ctx.tools.handle("expiry_watch_set_days", toolSetDays);

  await ctx.timers.every("hourly-check", CHECK_INTERVAL_MS, async () => {
    try {
      await scanOnce("timer");
    } catch (_) {
      // 已在 scanOnce 里记日志；不让定时器抛错拖垮插件
    }
  });

  // 定时器第一次要等一个间隔才触发；启动后先跑一次，不阻塞 start（15 秒上限）
  scanOnce("start").catch(() => {});
}

async function stop(ctx, { reason } = {}) {
  // 宿主清掉定时器，并在 stop 返回后释放插件运行实例。
  if (reason === "disabled") ctx.log.info("到期提醒已关闭；已提醒记录保留，重新开启后继续");
}

module.exports = { start, stop };
