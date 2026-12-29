# dsh-stream-tab

给 DeepSeek Harness 的**右侧栏**加一个「串流」标签页：贴一个网络串流地址
（`m3u8` / `mp4` / `webm` / 普通 http 视频），在右侧播放，**模型跑任务时也能继续看**。

## 它做什么

- 注册一个右侧栏页面类型 `stream-video`，和 Files / 文档并排，标签名叫「串流」；
- `keepMounted`：切会话、切标签、停靠都不销毁播放器，视频不中断；
- 顶部输入框贴地址 → 「播放」；「收藏」把地址存进列表；
- 列表存在 `<DSH_HOME>/stream-tab.json`，点条目直接切换；
- `m3u8` 用插件自带的 hls.js（由 Host 路由 `/dsh-stream/hls.js` 提供，不依赖外网 CDN）；
  `mp4` / `webm` 走浏览器原生播放器；
- 侧栏底部有一个播放器图标，点一下打开串流标签页。

## 路由

| 路由 | 方法 | 说明 |
|---|---|---|
| `/dsh-stream/hls.js` | GET / HEAD | 内置的 hls.js 构建（长缓存） |
| `/dsh-stream/links` | GET / POST | 读取 / 保存收藏列表和上次播放的地址 |

## 限制

- **RTSP / RTMP 不能直接播**：浏览器不支持这两个协议，需要服务端转封装成 HLS 才行；
- HLS 分片若跨域，服务端必须给 `Access-Control-Allow-Origin`，否则 hls.js 取不到分片；
- 只做了「一个标签页一个播放器」，不做画中画悬浮窗。

## 安装

```sh
dsh plugin --profile web add /path/to/dsh-stream-tab
```
