# n8n · MiniMax H3

导入 video.json。仅手动触发。为 Quote、Create、Status 分别选择同一条 HTTP Header Auth 凭据，名称 Authorization，值为 Bearer 加空格及项目 API Key。不要把密钥粘到 Code 节点。文档见 [vgenv](https://vgenv.com/en/minimax-h3-api)。

在 Prepare 设置提示词，首次运行默认只报价。核对 Quote 的 price.currency 和 amount_micros。需要付费时在 Prepare 填写相同币种和微单位整数、唯一的 8–80 位 submissionKey，手动重新运行。价格不一致走 Quote only。报价不锁价。创建后每 10 秒轮询，最多 180 次；中断或超时先查原 ID，重试相同任务保持同一键。Result 含私密临时链接。分享前清除凭据、执行数据和批准参数。

## Google Sheets → Drive

sheets-to-drive.json 是第二个独立模板。在 Read ten rows 中替换 REPLACE_SHEET_ID，选择 Google Sheets OAuth2 凭据。在 Archive 中设置私有目标文件夹 ID 和 Google Drive 凭据。三个 vgenv API 节点使用相同 Header Auth；Fetch video 不使用任何凭据。Products 表 A2:C11 按列提供唯一行键（8–70 位字母数字、下划线或短横线）、提示词、可选 HTTPS 首帧。最多十行，逐条执行；推进下一批时替换表格范围并保持每行键唯一。

默认只查价。核对每行 Quote 结果后，在 Prepare 配置统一币种和每条批准的微单位金额，全部匹配行均会付费，最多十笔。仅使用自己审核过的只读表格，禁止在别人可改写的表格中开启付费。遇到价格差异跳过该行，异常停止。轮询单条最长约 30 分钟，整批最多 1800 次状态查询。中断后先核对已归档文件，重复运行可能重复保存文件。仅在本地验证了结构与分支，Google OAuth、二进制下载及实际归档需在目标实例验收。
