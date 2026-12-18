# 后台入口与 AI 工具索引

主控自带的功能。写插件前先查这里，已经有的不要重复做。这是功能清单，**不是插件能调用的接口**：插件只能用开发指南第 4 节的 `ctx` 能力。

## 后台入口

### 核心管理

- 控制台（`/admin/dashboard`）
- 服务器管理（`/admin/servers`）
  - 服务器列表（`/admin/servers#list`）
  - 主动模式节点（`/admin/servers#active-probes`）
  - 分组管理（`/admin/groups`）
  - 商家管理（`/admin/merchants`）
  - 自动发现（`/admin/autodiscovery`）
- 网络监控（`/admin/monitor`）
  - 监控列表（`/admin/monitor#monitor-targets`）
  - 节点视角（`/admin/monitor#monitor-nodes`）
  - 监控设置（`/admin/monitor#monitor-settings`）
  - 运行状态（`/admin/monitor#monitor-observability`）
- 通知管理（`/admin/notification`）
  - 通知规则（`/admin/notification#tasks`）
  - 接收入口（`/admin/notification#inbound`）
  - 通知记录（`/admin/notification#events`）

### 系统

- 系统设置（`/admin/settings`）
- 插件（`/admin/plugins`）
- 授权管理（`/admin/license-management`）

### 工具

- 定时任务（`/admin/scheduled-tasks`）
- 公开素材（`/admin/file-management`）
- 日志管理（`/admin/log-management`）
- 高级分析（`/admin/analytics`）
- 账单报告（`/admin/billing-report`）
- SSH 脚本（`/admin/ssh_scripts`）

## AI 助手与 MCP 工具

站长在主控的 AI 助手或 MCP 客户端里能直接用这些工具；名字后是中文名与用途。

### 查询

- `status` 读取站点概况：站点概览（版本、运行时、数据库类型、节点数量）
- `servers` 读取节点列表：节点列表（名称/在线状态/分组名/标签名及 SSH 地址摘要：host/port/ipv6/landedIp；不展示凭据或原始 data）。
- `notification_health` 检查通知是否正常：通知系统诊断（通道就绪/错误计数等，已脱敏）
- `alerts_recent` 查看最近告警：最近告警事件摘要（按类型汇总并列出受影响节点摘要，每台带 id 短编号；完整 sid 仅 includeId=true 时返回）
- `notification_events_recent` 查看最近的通知：最近通知投递留痕摘要（聚合计数，不回显正文/请求体/响应体）
- `nodes_snapshot` 读取所有节点实时数据：节点实时指标快照（CPU/内存/磁盘百分比、系统负载+在线状态；每台带 id 短编号，只用来填工具参数、不写进回答，完整 sid 只在 includeId=true 时给出）。
- `node_snapshot` 读取节点实时数据：单节点实时指标快照（按 sid 或 name 选择；名字对上多台时返回候选、不替你挑；默认不输出 sid）；metrics.fullestDisk 是最满盘，specs 为 CPU 核数与内存、交换、磁盘总量（GiB）
- `monitor_targets` 读取监控目标：网络监控目标列表（名称/区域及区域 id/模式/类型、host/port 及顶层 defaultSchedule 探测调度参数；不展示凭据或原始对象）
- `tcping_series` 读取延迟数据：TCPing 延迟/丢包趋势（1h/4h/24h/7d/30d 摘要版，含 P50/P95/P99/最小/最大延迟与实际数据覆盖边界 coverage）
- `http_series` 查看 HTTP 可用率与延迟：HTTP 可用率与延迟摘要（1h/4h/24h/7d/30d）；原始逐点观测保留 7 天，长期汇总不含 P95。
- `alerts_list` 查看告警列表：按节点查询最近告警，硬盘事件带 mount（默认窗口 24h；默认不输出 event_id/sid）
- `alert_event` 查看告警详情：单条告警事件 + 投递链路聚合（按 eventId 查询）
- `traffic_series` 读取流量数据：节点流量用量/配额（used/limit/remaining）+ 近24h/31d/12m 曲线（按 sid 或 name）；数值是字节，带 unit_base=1000 的节点换算 GB/TB 按 1000 进位，否则按 1024
- `load_series` 读取负载数据：节点负载/带宽时间序列：cpu/mem/swap 为百分比，ibw/obw 为整机除 lo 外所有网卡合计的入/出带宽，单位 bytes/s（换算 Mbps 乘 8 再除以 1000000），不分网卡；granularity=m|h，默认 h
- `metrics_ranking` 读取负载排行：所有节点一段时间内的负载排行，一次查完：metric=cpu|mem|swap|ibw|obw（ibw/obw 单位 bytes/s），hours 默认 24，by=avg|max 按平均值或峰值排，order=desc|asc，返回前 limit 台的平均值、峰值与样本数。
- `disk_forecast` 读取硬盘写满预测：所有节点每块硬盘的占用与写满预测，一次查完：当前占用、剩余空间、每天增长多少（GiB）、按趋势还有几天写满；快满的排前面。
- `disk_series` 读取磁盘历史：一台节点每块硬盘最近一段时间的占用历史：range=7d|30d|90d（默认 7d），按天给出占用百分比与 GiB，以及期间增长了多少。
- `node_groups` 读取分组：节点分组列表（id/name/isDefault）
- `node_tags` 读取节点标签：节点标签总览：每个标签名及带该标签的节点数 nodeCount；与 servers 的标签筛选同口径（按名称认同一个标签，只去首尾空白、区分大小写，不含系统「购买同款」购买链接标签）。
- `agent_status` 查看 Agent 状态：节点被控 Agent 汇总：agentVersion 为 Agent 版本（如 agent-v2.3.3）；capabilities 为 Agent 声明的能力（如 mtr_ipv6、tcping_ipv6），Agent 领过任务后才知道，capabilitiesKnown=false 表示未知（较旧的被动模式 Agent、离线节点或主控刚重启），不能当成不支持。
- `site_config_summary` 读取站点设置：站点配置安全摘要（仅名称与 URL 等非凭据字段）
- `notification_channel_readiness` 检查通知渠道：通知通道就绪状态（不含 token/secret）
- `runtime_status` 查看主控运行状态：DStatus 运行时状态（Node 版本、uptime、数据库模式）
- `merchants_list` 读取商家：读取商家列表（仅 id、name、adminUrl、affUrl）
- `merchant_aff_tag_settings_get` 读取推广标签设置：读取购买同款与商家名称标签注入设置
- `personalization_get` 读取个性化设置：读取个性化页的全站设置：默认明暗、配色、壁纸、毛玻璃、首页模块（资产预览、地区分布与 2D/3D 地图、节点情况、网络情况）、卡片字段、网速单位、游客可见项、顶部导航、页脚；大屏主题与自定义 CSS 只给开关状态
- `plugins_list` 查看插件：读取后台「插件」页的内置插件：id、名称、说明、分组、是否开启（enabled，站长的选择）与运行状态（state：enabled/disabled/failed 等，失败时带 error）。
- `groups_list` 读取分组：读取分组列表（仅 id、name、top、isDefault、serverCount）
- `alert_rules_list` 读取通知规则：读取告警规则列表（业务字段投影；不含渠道 token/secret/password 或 Webhook headers）
- `alert_rule_get` 查看通知规则：按 id 读取一条告警规则（安全投影，不含渠道凭据）
- `notification_channels_list` 读取通知渠道：读取通知渠道列表。
- `notification_channel_get` 查看通知渠道：按 type（及 webhook 的 id）读取一条通知渠道。
- `billing_summary` 读取账单汇总：节点成本按币种汇总月/年等价（amountMajor 主单位，原币不跨币种相加）；totalCny 是折成人民币的合计，回答花费时以它为主，excludedCurrencies 是缺汇率未计入的币种。
- `server_costs_list` 读取服务器费用：节点成本列表：sid/name、商家名、amountMajor+currency（另附人民币折算 amountCny，缺汇率为 null）、单独记录的收机溢价 purchasePremium（原币 amount 和 currency）、billingCycle、到期/续费时间（UTC ISO+epoch）。
- `merchant_costs_list` 读取商家费用：按商家聚合节点成本；原币金额按 currency 分组不混币种，totalCny 为折成人民币的合计。
- `renewals_list` 读取续费提醒：续费日历与到期节点，每条附人民币折算 amountCny。
- `ops_logs_recent` 读取运行日志：最近日志（timestamp/level/module/message/安全 context）。
- `scheduled_tasks_list` 读取定时任务：定时任务列表：名称、enabled、schedule/nextRun/lastRun/lastStatus。
- `auto_discovery_list` 读取自动发现：自动发现 pending/approved 节点（sid/name/status/发现时间/来源/IP）。
- `ssh_scripts_list` 读取脚本库：SSH 脚本元数据（id/name/description/tags/updatedAt/available）。
- `ssh_script_get` 查看脚本：读取一条 SSH 脚本。
- `analytics_overview` 读取分析概览：高级分析聚合：节点/网络/负载/流量/告警。
- `node_enrollment_status` 查看节点接入状态：查询节点接入授权的有效期、状态与已接入节点数量
- `streaming_unlock_status` 查看解锁检测状态：查询指定节点的原生流媒体/AI 检测状态、已有范围和报告摘要；按 sid 或唯一准确名称选择。
- `streaming_unlock_reports` 读取解锁检测报告：读取指定节点原生流媒体/AI 报告；省略 reportId 返回 IPv4、IPv6 出口各最多7份历史报告，按新到旧排列，同一次检测 IPv4 在前；family 标明出口类型；报告 taskId 对应发起返回的 agentTaskId。
- `mtr_overview_query` 检索节点路由监控概览：分页检索节点路由检测覆盖、绑定方案、线路标签与异常状态（支持关键词、分组、标签、方案、目标主机、线路标签、通信模式或只看异常筛选）；默认每页 25 台、上限 50 台，只返回精简摘要防止上下文膨胀
- `mtr_policies_list` 查看路由监控方案：分页列出可复用的路由监控方案（目标集合、检测周期、动态/指定作用范围、覆盖节点数与健康统计），并返回内置快捷预设 presetId 列表
- `mtr_schedules_list` 查看路由检测计划：分页列出某节点的路由检测（MTR）定时计划、所属方案、运行状态与名额，可按启用状态、方案或目标筛选
- `mtr_route_board` 查看节点路由与变更记录：一次读取节点的全部路由监控目标现态（线路识别、延迟、丢包、瓶颈跳、连续稳定时长、30 天路由变更次数）及指定目标的逐跳路径、上次历史路径与路由变更记录；比 mtr_snapshots_list 更轻，适合排查绕路与路由变更。
- `mtr_snapshots_list` 查看路由检测记录：分页列出节点的路由检测记录摘要（默认最近 10 条、不含逐跳明细，防止上下文膨胀）；需要看逐跳路径时传 includeHops=true（单次自动限制最多 3 条，只返回精简 8 字段逐跳）
- `network_diagnose_result` 读取诊断结果：读取 network_diagnose 返回的诊断任务结果；还在进行时最多等 20 秒，仍未完成就返回当前状态，稍后再查
- `storage_overview` 查看存储与保留策略：数据库类型与大小、各类数据的占用，以及每类数据保留多久（与设置中心「数据库与存储 · 存储占用与保留策略」同一口径，如网络质量 TCPing 分钟/5 分钟/小时/天/月级各保留几天）。
- `monitor_regions_list` 查看监控地区：列出网络监控的地区（监控目标按地区分组）
- `monitor_settings_get` 查看监控设置：读取网络监控的设置：探测参数（间隔、包数、超时等）、并发上限、服务状态页设置，以及首页三网展示目标（全站默认与单台覆盖概览）
- `server_isp_targets_get` 查看节点三网展示目标：读取单台节点的首页三网展示配置：监控目标（本机覆盖、全站默认、本机可用非 HTTP 目标及生效层级）与三网回程线路名称（手动覆盖、MTR 自动识别结果及生效层级）
- `topology_snapshot` 查询实时网络拓扑图谱：读取当前实时网络语义拓扑图谱与全网体检情报：直接提供可读的端到端多跳转发链路（forwardingChains）、各层级节点（blueprintStages）、每台节点的 stageDepth/isPrimaryBackbone/directCnInbound/forwardedOnly/trafficSharePct/upstreamNodes/downstreamNodes、30m 均值与 24h 流量、账单与闲置浪费候选、旧探针待升级列表、高重传/高延迟跨跳链路、配额告警与出站生态。
- `topology_history` 查询历史网络拓扑与变更事件：读取网络拓扑历史三层滚存流量（24h/7d 小时、30d/90d 按天、1y/all 按月）以及结构变更差分事件（链路新建、链路消失、节点角色变化）。

### 修改

- `merchant_create` 新建商家：创建商家；URL 仅允许不含 userinfo 的 http/https
- `merchant_update` 修改商家：按 id 完整更新商家名称、后台地址和推广地址
- `merchant_delete` 删除商家：按 id 删除商家
- `merchant_aff_tag_settings_update` 修改推广标签设置：更新购买同款与商家名称标签注入设置；不执行存量补全
- `personalization_update` 修改个性化设置：修改个性化页的全站设置（对所有访客生效，不是个人偏好）；只传要改的项，其余不变；校验与个性化页保存一致；dryRun 只预览。
- `plugin_set_enabled` 启用或停用插件：开启或关闭一个内置插件（对整个站点生效）。
- `plugin_dev_mode_off` 关闭插件开发者模式：关闭插件开发者模式：所有开发中的插件（plugins_list 里 dev=true，没经官方市场审核）立即停止，数据与设置保留。
- `group_create` 新建分组：创建分组；ID 与默认排序沿用后台语义
- `group_update` 修改分组：按 id 修改分组名称或排序
- `group_delete` 删除分组：按 id 删除分组；禁止删除默认组，并迁移成员、重算主分组
- `group_set_default` 设置默认分组：保留兼容工具；仅 id=default 幂等成功，不支持切换到其他分组
- `groups_reorder` 调整分组顺序：按 items[{id,top}] 更新分组排序
- `monitor_target_create` 新建监控目标：创建 TCPing/HTTP 监控目标。
- `monitor_target_update` 修改监控目标：按 id 完整更新 TCPing/HTTP 监控目标，语义与后台一致。
- `monitor_target_rename` 修改监控目标：只修改监控目标显示名称。
- `monitor_target_delete` 删除监控目标：按 id 删除监控目标；会取消在途任务、清理 tcping/probe 历史，并按后台语义软删 HTTP availability 规则。
- `alert_rule_create` 新建通知规则：创建普通告警规则；builtin 仅由系统迁移建立。
- `alert_rule_update` 修改通知规则：按 id 更新告警规则。
- `alert_rule_delete` 删除通知规则：按 id 软删除普通告警规则；事件与投递留痕保留。
- `alert_rule_set_enabled` 启用或停用通知规则：按 id 启用或停用告警规则
- `alert_rule_test` 发送告警测试：对已有规则做真实测试发送（参数 id/sid/stage）；会写 event 与 delivery，不新增 preview/dryRun。
- `notification_channel_update` 修改通知渠道：字段级 patch 现有渠道非核心配置。
- `notification_webhook_create` 新建 Webhook：创建 Webhook 渠道。
- `notification_webhook_update` 修改 Webhook：按 id 字段级更新 Webhook，只传要改的字段，未传的保持原值。
- `notification_webhook_delete` 删除 Webhook：按 id 删除 Webhook 渠道，并重载现有 provider 缓存。
- `auto_discovery_approve` 批准自动发现的节点：批准一台自动发现的待审核节点，批准后开始上报数据；分组与通信方式不填沿用节点登记时的值；受节点数上限限制
- `auto_discovery_reject` 拒绝自动发现的节点：拒绝一台自动发现的待审核节点，从待审核列表移除，不会加入节点
- `node_enrollment_prepare` 生成安装命令：生成统一节点接入命令；validityMinutes 为正整数，null 表示永久，省略时采用用户在自动发现设置中的默认值；通信方式同样可采用用户默认偏好
- `node_enrollment_revoke` 撤销节点接入：撤销节点接入授权并停止后续安装；已接入节点不受影响
- `server_install_agent` 安装 Agent：在已配置节点上通过 SSH 安装或更新被控 Agent；SSH 凭据仅本次调用有效，失败返回脱敏稳定错误码
- `server_create` 新建节点：创建节点（canonical 字段）；agent 可携带用户确认的主动/被动模式和端口；不自动安装 Agent；dryRun 零写，recordOnly 可跳过测连
- `server_update` 修改节点：稀疏更新节点（canonical patch）；reportServer 可能 pending；不暴露 raw data/内部 Agent 状态；改 ssh.host 或 ssh.port 时，节点已保存的 SSH 密码不会带到新地址：同一次给 ssh.password（可用安全输入代号，请求代号时不带 sid），改用私钥登录给 ssh.password: null
- `streaming_unlock_run` 运行流媒体解锁检测：按节点已有范围发起一次原生 Agent 流媒体/AI 检测。
- `server_renew` 节点续费：给节点手动续费一期：从“当前到期日与今天中较晚的那天”往后顺延 1 个月 / 3 个月 / 1 年（与节点列表的续费按钮相同）
- `server_set_expire` 修改节点到期日：把节点到期日改成指定日期（北京时间当天 23:59:59 到期）
- `server_auto_renew_confirm` 确认自动续费：确认一次处于观察期（renewals_list / 节点账单状态为 observing）的自动续费，确认后不再等待节点在线判断
- `traffic_period_reset` 重置当期流量基线：中途手动重置节点当期流量起点（如 VPS 商家面板中途付费清零流量后）：以当前上下行累计字节作为新基线，本期已用立即归零并清除旧校准；历史流量、日归档与账单保留，下个自然周期仍按原重置规则清零。
- `scheduled_task_create` 新建定时任务：新建定时任务。
- `scheduled_task_update` 修改定时任务：修改定时任务：只传要改的项；params 整体替换（改节点脚本时把 sid、script 一起传）；类型不能改
- `scheduled_task_delete` 删除定时任务：删除一个定时任务（不影响已产生的运行记录）
- `scheduled_task_run_now` 立即运行定时任务：立即运行一次定时任务（不改变计划）；返回执行编号，结果稍后在 scheduled_tasks_list 的最近状态里查看
- `probe_upgrade` 升级 Agent：把一台节点的被控 Agent 升级到最新版：已是最新则跳过；主动模式且版本支持时下发升级任务，否则经 SSH 升级并核对版本（与节点列表的升级按钮相同）。
- `probes_bulk_upgrade` 批量升级 Agent：一次升级多台节点的被控 Agent，只需用户确认一次：逐台按 probe_upgrade 的规则执行（最多 4 台同时），返回每台结果——已是最新、已下发升级任务、经 SSH 升级完成，或面板没法替它升级、需要到机器上执行节点的「安装/更新脚本」
- `servers_bulk_edit` 批量修改节点：一次修改多台节点的同一批设置（与节点列表的批量编辑相同）：只传要改的字段；groupIds 会替换为指定分组；逐台写入，返回每台成败；改 sshPort 时，保存了 SSH 密码且端口有变化的节点不改，需到节点编辑页重新填写密码
- `server_delete` 删除节点：删除一台节点（与后台节点列表的删除相同）：它的监控历史、流量、告警记录等一并删除，不能恢复；默认保留账单记录，retainBillingHistory=false 时一并删除。
- `mtr_policy_upsert` 新建或更新路由监控方案：新建或修改一条可复用的路由监控方案（目标集合 + 检测周期/发包数 + 动态/全量/指定节点范围），改一次自动同步覆盖的全部节点；支持 presetId 一键预设、monitorTargetIds 复用网络质量目标，并支持 dryRun=true 只预览影响范围与预计增删计划数而不写库（需要路由检测授权）
- `mtr_policy_delete` 删除路由监控方案：删除一条路由监控方案并清理其派生的受管计划与快捷告警规则；默认 retainHistory=true 保留历史快照，支持 dryRun=true 预检（需要路由检测授权）
- `mtr_schedule_create` 新建路由检测计划：给节点新建独立路由检测（MTR）定时计划：按小时 / 天 / 周检测到目标的路由；多台节点建议优先用 mtr_policy_upsert（需要路由检测授权）
- `mtr_schedule_update` 修改路由检测计划：修改节点的路由检测计划：只传要改的项（需要路由检测授权）
- `mtr_schedule_delete` 删除路由检测计划：删除节点的一个路由检测计划（关联的路由变化告警规则一并处理，与后台删除相同）；默认保留已有检测记录（需要路由检测授权）
- `mtr_schedules_batch_apply` 批量管理路由检测计划：跨多个节点、分组、标签或全部节点批量新建/更新/启停/删除路由检测计划，或直接把节点绑定/移出已有监控方案（bindPolicyIds）；天然幂等，支持 dryRun=true 预检并只返回精简统计（需要路由检测授权）
- `mtr_snapshot_delete` 删除路由检测记录：删除节点的一条路由检测记录（需要路由检测授权）
- `monitor_region_create` 新建监控地区：新建网络监控地区
- `monitor_region_update` 修改监控地区：修改监控地区的名称与说明（名称必填）
- `monitor_region_delete` 删除监控地区：删除监控地区；地区下还有监控目标时会拒绝，需先迁移或删除目标
- `monitor_settings_update` 修改监控设置：修改网络监控设置，只传要改的组：schedule 探测参数（只改传入项，其余保持当前值）、concurrency 并发上限、statusPage 服务状态页、ispDisplayTargets 全站三网展示目标（电信 telecom / 联通 unicom / 移动 mobile 各传非 HTTP 监控目标 id 数组；空数组恢复智能归网，不覆盖单台节点已锁定配置）、ispRoutePolicy 全站三网线路择优策略（preferBest 为 true 时同运营商多条 MTR 优先显示更优质线路，false 时取最新一条）
- `server_isp_targets_update` 修改节点三网展示目标：设置单台节点首页三网模式展示的监控目标和/或手动线路名称；监控目标传 [] 恢复跟随全站，routes 中某运营商传 null 或空字符串恢复 MTR 自动识别
- `monitor_targets_batch_create` 批量新建监控目标：按节点或分组批量新建监控目标（每台节点一个目标，检测它的地址）；仅支持 tcping 与 ping；默认跳过已存在的
- `monitor_targets_batch_delete` 批量删除监控目标：批量删除监控目标（逐个走与单个删除相同的流程：取消在途任务、清理历史），返回每个的成败
- `topology_patch_apply` 应用网络拓扑布局与分组补丁：向网络拓扑写入轻量架构蓝图与覆盖补丁（可重命名/增删动态层级 stages 1..6、指定节点层级 stage 1..6、调整层内排序 order、常驻置顶 pin='core'、自定义别名/角色/备注、增删逻辑线；不会冻结实时流量，换线加机仍自动汇入）。

### 服务器命令

- `terminal_execute` 在服务器上执行命令：在指定 sid 节点执行非交互式单行 shell 命令。
- `terminal_execute_batch` 在多台服务器上执行命令：在多台服务器上并行执行同一条非交互式单行 shell 命令，等待结束并返回完成、失败、跳过与停止数量及逐台精简输出。
- `terminal_cancel` 停止命令：取消尚未完成的终端执行

### 命令输出

- `terminal_status` 查看命令进度：查询终端执行状态
- `terminal_output_lines` 查看命令输出：读取终端执行输出片段
- `terminal_output_search` 搜索命令输出：在可读取终端输出中搜索文本

### 服务器文件

- `file_read` 读取文件：按行分页读取指定 sid 节点上的 UTF-8 文本文件
- `file_edit` 修改文件：对指定 sid 节点上的 UTF-8 文本文件做精确唯一匹配编辑（可 dryRun）。
- `file_upload` 上传文件：上传文件到指定 sid 节点：小文件 put；大文件/二进制 start→chunk→finish（可 abort）。
- `file_download` 下载文件：从指定 sid 节点下载文件：小文件 get；大文件/二进制 start→chunk（可 abort）

### 安全填写密码与密钥

- `secure_input_request` 请求安全输入：需要密码、私钥、API Key 等敏感信息时优先调用此工具，不要让用户在对话里直接发送。
- `secure_input_status` 查询安全输入状态：查询安全输入代号的状态：pending 用户还没填写，ready 已填写可直接使用，expired 已失效（过期、作废、不存在或面板已重启，需重新请求用户填写）；不返回填写内容

### 网页搜索与读取

- `web_search` 搜索网页：在公开网页上搜索最新资料（版本、公告、价格、故障信息、文档等），返回标题、链接和摘要。
- `web_fetch` 读取网页：读取一个公开网页的正文（只支持 http/https 公网地址），返回网页标题与正文节选。

### 网络诊断

- `network_diagnose` 网络诊断：从节点发起一次网络诊断（与节点详情的诊断工具相同）：mtr 路由追踪、tcping 端口连通、iperf3 带宽测试。
