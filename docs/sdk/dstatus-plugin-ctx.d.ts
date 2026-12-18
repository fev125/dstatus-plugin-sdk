// DStatus 插件后端 SDK（协议 2）TypeScript 类型声明
// 供编辑器补全、JSDoc 标注（@param {import("../../docs/sdk/dstatus-plugin-ctx").PluginContext} ctx）与 AI Agent 离线查阅。
// 所有方法均异步（除 log、storage.collection 与监听/处理函数注册），入参与返回值均须可 JSON 序列化。

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;
export interface JsonObject {
  [key: string]: JsonValue;
}
export type JsonArray = JsonValue[];

export type Unsubscribe = () => void;

export interface PluginError extends Error {
  code: string;
  details?: Record<string, unknown>;
}

export interface PluginLogger {
  debug(message: string, meta?: JsonObject): void;
  info(message: string, meta?: JsonObject): void;
  warn(message: string, meta?: JsonObject): void;
  error(message: string, meta?: JsonObject): void;
}

export interface PluginSettingsRevision<T extends JsonObject = JsonObject> {
  settings: T;
  revision: number;
}

export interface PluginSettings {
  get<T extends JsonObject = JsonObject>(): Promise<T>;
  getWithRevision<T extends JsonObject = JsonObject>(): Promise<PluginSettingsRevision<T>>;
  set<T extends JsonObject = JsonObject>(
    value: T,
    options?: { expectedRevision?: number | null }
  ): Promise<{ revision: number }>;
  onChange<T extends JsonObject = JsonObject>(listener: (settings: T) => void): Unsubscribe;
}

export interface PluginHostCapabilities {
  protocols: number[];
  methods: string[];
  host: {
    version: string | null;
    timezone: {
      label: string;
      offsetMinutes: number;
    };
  };
}

export interface PluginHost {
  capabilities(): Promise<PluginHostCapabilities>;
}

export interface PluginTimers {
  /** 固定间隔定时器（intervalMs >= 1000，每插件最多 8 个，不重叠触发） */
  every(name: string, intervalMs: number, handler: () => void | Promise<void>): Promise<null>;
  clear(name: string): Promise<null>;
}

export interface PluginStorageRecord<T extends JsonValue = JsonValue> {
  key: string;
  value: T;
  version: number;
  sid: string | null;
  updatedAt: number;
}

export interface PluginStorageWriteResult {
  key: string;
  version: number;
  sid?: string | null;
  updatedAt: number;
}

export interface PluginStorageDeleteResult {
  deleted: boolean;
  conflict?: boolean;
  currentVersion?: number | null;
}

export interface PluginStorageListResult<T extends JsonValue = JsonValue> {
  items: PluginStorageRecord<T>[];
  next: string | null;
}

export interface PluginStorageCollection {
  get<T extends JsonValue = JsonValue>(key: string): Promise<PluginStorageRecord<T> | null>;
  insert<T extends JsonValue = JsonValue>(
    key: string,
    value: T,
    options?: { sid?: string | null }
  ): Promise<PluginStorageWriteResult>;
  put<T extends JsonValue = JsonValue>(
    key: string,
    value: T,
    options?: { sid?: string | null }
  ): Promise<PluginStorageWriteResult>;
  update<T extends JsonValue = JsonValue>(
    key: string,
    value: T,
    options: { expectedVersion: number; sid?: string | null }
  ): Promise<PluginStorageWriteResult>;
  delete(
    key: string,
    options?: { expectedVersion?: number }
  ): Promise<PluginStorageDeleteResult>;
  list<T extends JsonValue = JsonValue>(options?: {
    prefix?: string | null;
    sid?: string | null;
    limit?: number;
    cursor?: string | null;
  }): Promise<PluginStorageListResult<T>>;
  count(options?: { prefix?: string | null; sid?: string | null }): Promise<number>;
}

export interface PluginStorage {
  collection(name: string): PluginStorageCollection;
}

export interface PluginSecretStatus {
  name: string;
  configured: boolean;
  last4: string | null;
  updatedAt: number | null;
}

export interface PluginSecrets {
  set(name: string, value: string): Promise<{ name: string; configured: true; last4: string; updatedAt: number }>;
  get(name: string): Promise<string>;
  status(name: string): Promise<PluginSecretStatus>;
  delete(name: string): Promise<{ name: string; deleted: true }>;
}

export interface PluginNode {
  sid: string;
  name: string;
  group: { id: string; name: string };
  merchant: { id: number; name: string } | null;
  tags: string[];
  online: boolean;
  publicIp: {
    ipv4: string | null;
    ipv6: string | null;
    updatedAt: number | null;
    stale: boolean;
  } | null;
  expireAt: number | null;
}

export interface PluginNodesListResult {
  items: PluginNode[];
  total: number;
  page: number;
  limit: number;
  truncated: boolean;
  nextOffset: number | null;
}

export interface PluginNodes {
  list(options?: { page?: number; limit?: number; offset?: number }): Promise<PluginNodesListResult>;
  get(sid: string): Promise<PluginNode | null>;
  onUpdated(listener: (event: { sid: string }) => void): Unsubscribe;
  onRemoved(listener: (event: { sid: string }) => void): Unsubscribe;
}

export interface PluginTrafficItem {
  sid: string;
  usedBytes: number | null;
  limitBytes: number | null;
  unitBase: 1024 | 1000;
  unlimited: boolean;
  ratioPercent: number | null;
  direction: string | null;
  periodStartAt: number | null;
  periodEndAt: number | null;
  periodLabel: string | null;
  completeness: "complete" | "partial" | "unavailable";
  mayOvercount: boolean;
  note: string | null;
}

export interface PluginTrafficResult {
  items: PluginTrafficItem[];
  total: number;
  page: number;
  limit: number;
  computedAt: number;
}

export interface PluginUptimeCoverage {
  onlineSeconds: number;
  offlineSeconds: number;
  unknownSeconds: number;
  availability: number | null;
}

export interface PluginUptimeItem {
  sid: string;
  removed: boolean;
  onlineSeconds: number;
  offlineSeconds: number;
  unknownSeconds: number;
  availability: number | null;
  outageCount: number;
  ongoing: boolean;
}

export interface PluginUptimeResult {
  from: number;
  to: number;
  state: "ready" | "partial" | "accumulating" | "unavailable";
  reason: string | null;
  totals: PluginUptimeCoverage | null;
  items: PluginUptimeItem[];
  total: number;
  page: number;
  limit: number;
}

export interface PluginMetrics {
  traffic(options?: { sids?: string[]; page?: number; limit?: number }): Promise<PluginTrafficResult>;
  uptime(options: { from: number; to: number; page?: number; limit?: number }): Promise<PluginUptimeResult>;
}

export interface PluginNotifyResult {
  delivered: boolean;
  held: boolean;
  reason: string | null;
}

export interface PluginHttpRequest {
  method: string;
  path: string;
  query: Record<string, string | string[]>;
  body: JsonValue | null;
  adminId: string | null;
  dryRun: boolean;
}

export interface PluginHttpResponse {
  status?: number;
  json?: JsonValue | null;
}

export interface PluginHttp {
  handle(
    handler: (
      req: PluginHttpRequest,
      context: { signal: AbortSignal }
    ) => PluginHttpResponse | void | Promise<PluginHttpResponse | void>
  ): Unsubscribe;
}

export interface PluginTools {
  handle<TArgs extends JsonObject = JsonObject>(
    name: string,
    handler: (
      args: TArgs,
      context: { dryRun: boolean; signal: AbortSignal }
    ) => JsonValue | void | Promise<JsonValue | void>
  ): () => boolean;
}

export interface PluginNetFetchInit {
  method?: string;
  headers?: Record<string, string>;
  body?: string | JsonValue | null;
  signal?: AbortSignal;
  maxResponseBytes?: number;
  skipBodyOnError?: boolean;
}

export interface PluginNetFetchResponse {
  status: number;
  headers: Record<string, string>;
  text: string;
  bodySkipped?: true;
}

export interface PluginNet {
  fetch(url: string, init?: PluginNetFetchInit): Promise<PluginNetFetchResponse>;
}

export interface PluginContext {
  readonly id: string;
  readonly log: PluginLogger;
  readonly settings: PluginSettings;
  readonly timers: PluginTimers;
  readonly storage: PluginStorage;
  readonly secrets: PluginSecrets;
  readonly nodes: PluginNodes;
  readonly metrics: PluginMetrics;
  notify(eventKey: string, title?: string, text?: string): Promise<PluginNotifyResult>;
  readonly tools: PluginTools;
  readonly http: PluginHttp;
  readonly net: PluginNet;
  readonly host: PluginHost;
}

export type PluginStopReason =
  | "disabled"
  | "shutdown"
  | "upgrade"
  | "retry"
  | "uninstall"
  | "rollback"
  | "revoked"
  | "dev-mode-off";

export interface PluginModule {
  start(ctx: PluginContext): void | Promise<void>;
  stop(ctx: PluginContext, info: { reason: PluginStopReason }): unknown | Promise<unknown>;
  migrate?(ctx: PluginContext, info: { from: number; to: number }): void | Promise<void>;
}
