# 开发说明

## 结构

```
lib/index.js        Host 半体：hls.js 分发、播放历史存档
lib/vendor/hls.light.min.js  内置 hls.js
client/client.js    Client 半体：右侧栏页面类型 stream-video、播放器、设置面板
```

## Host 路由

| 路由 | 方法 | 说明 |
|---|---|---|
| `/dsh-stream/hls.js` | GET / HEAD | 内置 hls.js 构建（长缓存） |
| `/dsh-stream/links` | GET / POST | 读取 / 保存上次播放的地址 |

播放状态存在 `<DSH_HOME>/stream.json`（兼容旧文件 `stream-tab.json`）。

## 播放器实现要点

- 页面类型 `stream-video`，`keepMounted`，切会话不销毁播放器；
- `m3u8` 用 hls.js（Host 提供，不走外网 CDN），`mp4/webm` 走 `<video>`；
- 画面比例用容器查询单位（`cqw/cqh`）量 `.st-fit`，不把 `container-type` 放在 `.st-player` 上，否则网页全屏的 `fixed` 后代铺不满页面；
- 根元素 CSS 变量只使用 DSH 主题 token（`bg-layer-1/2/3`、`border-l1/l2`、`label-*`、`brand-primary`、`state-error-primary`）。

## localStorage

`dsh-stream:position`、`dsh-stream:rate`、`dsh-stream:aspect`、`dsh-stream:autonext`（旧键 `dsh-stream-tab:*` 会在启动时迁移）。
