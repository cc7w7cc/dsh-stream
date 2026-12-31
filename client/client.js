// dsh-stream client half — a right-sidebar tab that plays a network stream.
//
// The tab is a real right-sidebar page (kind `stream-video`), so it docks beside
// Files/Documents, survives Session switches (`keepMounted`), and keeps playing
// while the model works. HLS (`m3u8`) is handled by the hls.js build the Host
// serves at /dsh-stream/hls.js; everything else goes straight into <video>.
window.__ModuleLoader__.load({
	id: "dsh-stream",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		var react = require("react");
		var h = react.createElement;

		const name = "stream-client";
		// `sidebarRightTabs` registers the page type and `sidebarRight` opens it;
		// both are Client services, so they must be declared or the property get
		// throws before apply() can run.
		const inject = ["slots", "sidebarRightTabs", "sidebarRight"];
		const KIND = "stream-video";
		const TAB_ID = "dsh-stream/stream";
		const HLS_URL = "/dsh-stream/hls.js";
		const LINKS_URL = "/dsh-stream/links";

		const CSS = `
.st-root{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-layer-2)}
.st-bar{display:flex;gap:6px;padding:8px;border-bottom:1px solid var(--dsw-alias-border-l2);align-items:center;flex-wrap:wrap}
.st-input{flex:1;min-width:120px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);height:30px;font:inherit;color:var(--dsw-alias-label-primary);border-radius:7px;padding:0 9px;font-size:12px;box-sizing:border-box}
.st-input:focus-visible{outline:none;border-color:var(--dsw-alias-brand-primary)}
.st-btn{appearance:none;font:inherit;cursor:pointer;border:none;background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);border-radius:8px;padding:5px 12px;font-size:12px;line-height:1.5;white-space:nowrap;transition:background .12s ease,transform .08s ease}
.st-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
.st-btn:active{background:var(--dsw-alias-interactive-bg-active);transform:scale(.97)}
.st-btn-main{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-layer-3);border-color:transparent}
.st-btn-play{display:inline-flex;align-items:center;justify-content:center;padding:0 10px;height:30px}
.st-wrap{flex:1;min-height:0;display:flex;flex-direction:column}
.st-volgroup{display:flex;align-items:center;gap:2px}
.st-vol{width:0;opacity:0;height:14px;appearance:none;background:transparent;cursor:pointer;transition:width .16s ease,opacity .16s ease}
.st-volgroup:hover .st-vol,.st-volgroup:focus-within .st-vol{width:62px;opacity:1}
@media (hover:none){.st-vol{width:62px;opacity:1}}
.st-vol::-webkit-slider-runnable-track{height:3px;border-radius:2px;background:rgba(255,255,255,.4)}
.st-vol::-webkit-slider-thumb{appearance:none;width:10px;height:10px;border-radius:50%;background:#fff;margin-top:-3.5px}
.st-vol::-moz-range-track{height:3px;border-radius:2px;background:rgba(255,255,255,.4)}
.st-vol::-moz-range-thumb{width:10px;height:10px;border:none;border-radius:50%;background:#fff}
.st-player{position:relative;flex:1;min-height:0;background:#000;outline:none;overflow:hidden;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}
.st-fit video{-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;touch-action:none}
/* 比例用容器单位量，所以量的是这一层而不是 .st-player：给 .st-player 加
   container-type 会让它成为 fixed 后代的包含块，网页全屏就铺不满页面了。 */
.st-fit{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;container-type:size;touch-action:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}
.st-fit video{width:100%;height:100%;object-fit:contain;background:#000;display:block}
.st-fit video[data-fit="cover"]{object-fit:cover}
/* 固定比例：盒子按比例居中，画面用 fill 拉伸填满这个盒子——只改盒子不改 object-fit
   的话，画面仍按自己的比例 letterbox，看着和「适应」没区别。 */
.st-fit video[data-fit="16:9"]{width:min(100cqw,calc(100cqh * 16 / 9));height:auto;aspect-ratio:16/9;object-fit:fill}
.st-fit video[data-fit="4:3"]{width:min(100cqw,calc(100cqh * 4 / 3));height:auto;aspect-ratio:4/3;object-fit:fill}
.st-fit video[data-fit="1:1"]{width:min(100cqw,100cqh);height:auto;aspect-ratio:1/1;object-fit:fill}
.st-player.st-web-full{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;border-radius:0;padding:0;z-index:9999;background:#000}
.st-player.is-hidden{cursor:none}
.st-bigplay{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:64px;height:64px;border-radius:50%;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;background:rgba(20,20,22,.62);color:#fff;backdrop-filter:blur(6px);transition:transform .15s ease,background .15s ease}
.st-bigplay:hover{background:rgba(30,30,34,.82);transform:translate(-50%,-50%) scale(1.06)}
.st-bigplay:active{background:rgba(229,72,77,.9);transform:translate(-50%,-50%) scale(.97)}
.st-speed-badge{position:absolute;top:10px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:2px;padding:4px 10px;border-radius:999px;background:rgba(229,72,77,.92);color:#fff;font-size:12px;font-weight:600;letter-spacing:.2px;box-shadow:0 4px 14px rgba(0,0,0,.4);pointer-events:none}
.st-speed-chev{font-size:9px;opacity:.9}
.st-notice{background:rgba(20,20,22,.86)}
.st-ui{position:absolute;left:0;right:0;bottom:0;padding:34px 10px 8px;background:linear-gradient(to top,rgba(0,0,0,.82),rgba(0,0,0,.42) 55%,transparent);opacity:1;transition:opacity .18s ease;user-select:none}
.st-player.is-hidden .st-ui{opacity:0;pointer-events:none}
.st-track{position:relative;height:14px;display:flex;align-items:center;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.st-track::before{content:"";position:absolute;left:0;right:0;height:3px;border-radius:2px;background:rgba(255,255,255,.28)}
.st-track:hover::before{height:5px}
.st-track-loaded{position:absolute;left:0;height:3px;border-radius:2px;background:rgba(255,255,255,.45)}
.st-track-played{position:absolute;left:0;height:3px;border-radius:2px;background:#e5484d}
.st-track:hover .st-track-loaded,.st-track:hover .st-track-played{height:5px}
.st-knob{position:absolute;width:11px;height:11px;border-radius:50%;background:#fff;transform:translateX(-50%);box-shadow:0 0 0 1px rgba(0,0,0,.25);opacity:0;transition:opacity .12s ease}
.st-knob.is-scrub{opacity:1;transform:translateX(-50%) scale(1.35);filter:blur(.4px);box-shadow:0 0 14px 4px rgba(255,255,255,.55),0 0 0 1px rgba(0,0,0,.25);transition:left .04s linear,transform .12s ease,box-shadow .12s ease}
.st-knob-glow{position:absolute;width:11px;height:11px;border-radius:50%;background:#fff;transform:translateX(-50%);filter:blur(5px);opacity:0;pointer-events:none;transition:left .26s cubic-bezier(.22,.61,.36,1),opacity .18s ease}
.st-knob-glow.is-scrub{opacity:.75}
.st-track-played{transition:width .12s linear}
.st-track:hover .st-knob{opacity:1}
@media (hover:none){.st-track{height:24px}.st-track::before{height:4px}.st-track-loaded,.st-track-played{height:4px}.st-knob{opacity:1;width:14px;height:14px}
.st-row{gap:4px}
.st-ibtn{padding:10px 11px}
.st-time{font-size:12px}
.st-chip{padding:8px 12px;font-size:12px}
.st-ui{padding:38px 12px 10px}}
.st-row{display:flex;align-items:center;gap:2px;margin-top:2px}
.st-ibtn{appearance:none;background:none;border:none;color:#fff;cursor:pointer;font:inherit;font-size:12px;line-height:1;padding:6px 7px;border-radius:5px;opacity:.92;display:inline-flex;align-items:center;justify-content:center}
.st-ibtn:hover{background:rgba(255,255,255,.16);opacity:1}
.st-ibtn:active{background:rgba(255,255,255,.28);transform:scale(.92)}
.st-ibtn.on{color:#e5484d}
.st-ibtn.is-off{opacity:.35;cursor:not-allowed}
.st-ibtn.is-off:hover{background:none;opacity:.35}
.st-time{font-size:11px;color:rgba(255,255,255,.8);font-variant-numeric:tabular-nums;padding:0 6px}
.st-spacer{flex:1}
.st-setwrap{position:relative;display:inline-flex;align-items:center}
.st-set{position:absolute;bottom:34px;right:0;width:228px;max-width:calc(100vw - 24px);box-sizing:border-box;background:rgba(24,24,26,.97);border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:9px 10px 10px;display:flex;flex-direction:column;gap:6px;box-shadow:0 10px 28px rgba(0,0,0,.5);color:#e8e8ea;z-index:2}
.st-set-title{font-size:12px;font-weight:600;color:#fff}
.st-set-label{font-size:11px;color:rgba(255,255,255,.6);margin-top:2px}
.st-chips{display:flex;flex-wrap:wrap;gap:4px}
.st-chip{appearance:none;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#e8e8ea;font:inherit;font-size:11px;line-height:1;padding:5px 8px;border-radius:6px;cursor:pointer;transition:background .12s ease,border-color .12s ease,transform .08s ease}
.st-chip:hover{background:rgba(255,255,255,.14)}
.st-chip:active{transform:scale(.94)}
.st-chip:hover{background:rgba(255,255,255,.14)}
.st-chip.on{background:#e5484d;border-color:#e5484d;color:#fff;font-weight:600}
.st-chip.on:active{transform:scale(.94)}
.st-chip.is-off{opacity:.35;cursor:not-allowed}
.st-chip.is-off:hover{background:rgba(255,255,255,.06)}
.st-set-row{display:flex;align-items:center;gap:6px;margin-top:2px}
.st-set-name{flex:1;font-size:12px;color:#e8e8ea}
.st-set-hint{flex:none;font-size:11px;color:rgba(255,255,255,.55)}
.st-switch{position:relative;width:34px;height:18px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.12);cursor:pointer;padding:0;appearance:none;transition:background .15s ease}
.st-switch-dot{position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:transform .15s ease}
.st-switch.on{background:#e5484d;border-color:#e5484d}
.st-switch.on .st-switch-dot{transform:translateX(16px)}
.st-empty{color:#9aa0a6;font-size:12px;padding:16px;text-align:center;line-height:1.7}
.st-list{max-height:34%;overflow:auto;border-top:1px solid var(--dsw-alias-border-l2);padding:6px}
.st-item{display:flex;gap:6px;align-items:center;padding:4px 6px;border-radius:6px;font-size:12px}
.st-item:hover{background:var(--dsw-alias-bg-layer-3)}
.st-link{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;color:var(--dsw-alias-label-primary);background:none;border:none;font:inherit;text-align:left;padding:0}
.st-link small{display:block;color:var(--dsw-alias-label-tertiary);font-size:10px;overflow:hidden;text-overflow:ellipsis}
.st-del{appearance:none;background:none;border:none;cursor:pointer;color:var(--dsw-alias-label-tertiary);font-size:12px;padding:0 4px}
.st-del:hover{color:var(--dsw-alias-state-error-primary,#f66)}
.st-err{padding:8px;font-size:12px;color:var(--dsw-alias-state-error-primary,#f66);word-break:break-all}
`;

		function styleOnce() {
			if (document.getElementById("dsh-stream-style") !== null) return;
			const el = document.createElement("style");
			el.id = "dsh-stream-style";
			el.textContent = CSS;
			document.head.appendChild(el);
		}

		/** Upper-case kind is what `openTab` names; the title is read on every call. */
		function streamDefinition() {
			return {
				id: TAB_ID,
				kind: KIND,
				keepMounted: true,
				priority: "extension",
				title: () => "串流",
				guide: [{
					id: "stream-video",
					order: 200,
					title: () => "视频串流",
					description: () => "粘贴 m3u8 / mp4 链接，在右侧播放",
				}],
			};
		}

		function loadHls() {
			if (window.Hls !== undefined) return Promise.resolve(window.Hls);
			if (loadHls.pending !== undefined) return loadHls.pending;
			loadHls.pending = new Promise((resolve, reject) => {
				const script = document.createElement("script");
				script.src = HLS_URL;
				script.async = true;
				script.onload = () => {
					if (window.Hls !== undefined) resolve(window.Hls);
					else reject(new Error("hls.js loaded but window.Hls is missing"));
				};
				script.onerror = () => reject(new Error("无法加载 hls.js（Host 路由 /dsh-stream/hls.js）"));
				document.head.appendChild(script);
			});
			return loadHls.pending;
		}

		function isHls(url) {
			const path = url.split("#")[0].split("?")[0].toLowerCase();
			return path.endsWith(".m3u8") || path.endsWith(".m3u");
		}

		// Playback position, per URL, in this browser. A refresh then resumes where
		// the viewer stopped instead of dragging the timeline again.
		// 插件之前叫 dsh-stream-tab，把旧的 localStorage 键迁过来一次。
		(function migrateStorage() {
			try {
				const store = window.localStorage;
				if (store === undefined || store === null) return;
				const legacy = [];
				for (let i = 0; i < store.length; i++) {
					const key = store.key(i);
					if (typeof key === "string" && key.startsWith("dsh-stream-tab:")) legacy.push(key);
				}
				for (const key of legacy) {
					const next = key.replace("dsh-stream-tab:", "dsh-stream:");
					if (store.getItem(next) === null) store.setItem(next, store.getItem(key));
					store.removeItem(key);
				}
			} catch (e) { /* storage blocked */ }
		})();

		const POS_KEY = "dsh-stream:position";

		function readPosition(url) {
			try {
				const raw = window.localStorage.getItem(POS_KEY);
				if (raw === null) return 0;
				const saved = JSON.parse(raw);
				if (saved === null || typeof saved !== "object") return 0;
				if (saved.url !== url) return 0;
				const time = Number(saved.time);
				return Number.isFinite(time) && time > 1 ? time : 0;
			} catch (e) {
				return 0;
			}
		}

		function writePosition(url, time) {
			if (!Number.isFinite(time) || time < 1) return;
			try {
				window.localStorage.setItem(POS_KEY, JSON.stringify({ url, time }));
			} catch (e) {}
		}

		const RATE_KEY = "dsh-stream:rate";
		const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
		const ASPECT_KEY = "dsh-stream:aspect";
		/** `contain` = 适应（默认）, `cover` = 填充，其余是固定比例。 */
		const ASPECTS = ["contain", "cover", "16:9", "4:3", "1:1"];
		const ASPECT_LABELS = { contain: "适应", cover: "填充", "16:9": "16:9", "4:3": "4:3", "1:1": "1:1" };
		const AUTONEXT_KEY = "dsh-stream:autonext";
		const HOLD_RATE = 3;
		/** How long a direction key must stay down before it becomes a speed-up. */
		const HOLD_DELAY_MS = 260;
		/** Idle time before the overlay controls fade out during playback. */
		const IDLE_MS = 1000;
		/** Distance a direction-key tap moves the playhead. */
		const TAP_SEEK_SECONDS = 15;

		function readRate() {
			try {
				const value = Number(window.localStorage.getItem(RATE_KEY));
				return RATES.indexOf(value) >= 0 ? value : 1;
			} catch (e) {
				return 1;
			}
		}

		function writeRate(rate) {
			try { window.localStorage.setItem(RATE_KEY, String(rate)); } catch (e) {}
		}

		function readAspect() {
			try {
				const value = window.localStorage.getItem(ASPECT_KEY);
				return ASPECTS.indexOf(value) >= 0 ? value : "contain";
			} catch (e) {
				return "contain";
			}
		}

		function writeAspect(aspect) {
			try { window.localStorage.setItem(ASPECT_KEY, aspect); } catch (e) {}
		}

		function readAutoNext() {
			try {
				return window.localStorage.getItem(AUTONEXT_KEY) === "1";
			} catch (e) {
				return false;
			}
		}

		function writeAutoNext(on) {
			try { window.localStorage.setItem(AUTONEXT_KEY, on ? "1" : "0"); } catch (e) {}
		}

		/** 数字前紧贴的字母只有像 `ep` / `第` 这样的集数前缀才认，`mp4`、`h264` 不算。 */
		const EPISODE_PREFIX = /^(?:ep|episode|e|s|part|vol)$/i;

		/**
		 * 带签名的地址（`?sign=…&t=…`）换一个文件名签名就失效，服务端会 403。
		 * 这种地址无法推断下一集：按钮直接禁用并说明原因，免得点出一堆打不开的地址。
		 */
		const SIGNED_QUERY = /(?:^|&)(?:sign|signature|sig|token|t|expire|expires|auth_key|key|md5|hash)=/i;

		function isSignedUrl(url) {
			const query = url.split("#")[0].split("?")[1];
			return typeof query === "string" && SIGNED_QUERY.test(query);
		}

		/**
		 * 从地址**路径**里找最后一个可当集数的数字段（`_01.mp4`、`ep12.m3u8`、`第3集`、`/12/`），
		 * 位数原样保留，好让 01 → 02 而不是 01 → 2。只扫路径：`host:8088` 的端口和
		 * 查询串里的 `t=1798664400` 都不算集数。数字后紧跟字母的（`1080p`、`mp4`）跳过。
		 * 找不到返回 null。
		 */
		function findEpisode(url) {
			if (typeof url !== "string" || url === "") return null;
			const withoutQuery = url.split("#")[0].split("?")[0];
			// Skip `scheme://host[:port]`, so a port never looks like an episode.
			let pathStart = 0;
			const schemeAt = withoutQuery.indexOf("://");
			if (schemeAt >= 0) {
				const slash = withoutQuery.indexOf("/", schemeAt + 3);
				pathStart = slash < 0 ? withoutQuery.length : slash;
			}
			const path = withoutQuery.slice(pathStart);
			const re = /\d+/g;
			let found = null;
			let match = re.exec(path);
			while (match !== null) {
				const start = match.index;
				const end = start + match[0].length;
				if (!/[0-9A-Za-z]/.test(path.charAt(end))) {
					let prefix = "";
					let i = start - 1;
					while (i >= 0 && /[A-Za-z]/.test(path.charAt(i))) {
						prefix = path.charAt(i) + prefix;
						i -= 1;
					}
					// 前面不是字母（分隔符）就是独立的数字段；是字母则必须是集数前缀。
					if (i === start - 1 || EPISODE_PREFIX.test(prefix)) {
						found = { start: start + pathStart, end: end + pathStart, digits: match[0] };
					}
				}
				match = re.exec(path);
			}
			return found;
		}

		const MAX_EPISODE_DIGITS = 9;

		/** 上一集 / 下一集（step 为 ±1）；没有序号、地址带签名或会越界时返回空串。 */
		function stepUrl(url, step) {
			if (typeof url !== "string" || url === "") return "";
			// A signed address only works for the file it was signed for.
			if (isSignedUrl(url)) return "";
			const found = findEpisode(url);
			if (found === null) return "";
			const value = Number(found.digits) + step;
			if (!Number.isSafeInteger(value) || value < 0) return "";
			const next = String(value).padStart(found.digits.length, "0");
			if (next.length > MAX_EPISODE_DIGITS) return "";
			return url.slice(0, found.start) + next + url.slice(found.end);
		}

		// 圆角播放三角：左边一条圆弧上，右侧顶点居中，和矮胖的直角三角相比重心更稳。
		const PLAY_PATH = "M9.2 5.9c0-1 1.1-1.6 1.9-1.1l8.6 5.2c.8.5.8 1.6 0 2.1l-8.6 5.2c-.8.5-1.9-.1-1.9-1.1V5.9z";

		const SVG_ICON = (...paths) => h("svg", { width: 16, height: 16, viewBox: "0 0 24 24", "aria-hidden": "true" }, ...paths);
		const SVG_ICON_LG = (...paths) => h("svg", { width: 18, height: 18, viewBox: "0 0 24 24", "aria-hidden": "true" }, ...paths);
		const FILL_PATH = (d) => h("path", { d, fill: "currentColor" });
		const STROKE_PATH = (d, width) => h("path", { d, stroke: "currentColor", strokeWidth: width ?? 1.7, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" });

		/**
		 * The player: an overlay control layer over a bare `<video>`, the way a
		 * streaming site draws it. Native controls are off because they cannot be
		 * styled, sit in a fixed strip, and look out of place in a narrow sidebar.
		 */
		function StreamStage({ url, onError, onNavigate }) {
			const playerRef = react.useRef(null);
			const videoRef = react.useRef(null);
			const hlsRef = react.useRef(null);
			const restoredRef = react.useRef(false);
			const noRestoreRef = react.useRef(false);
			const setWrapRef = react.useRef(null);
			const lastActivity = react.useRef(Date.now());
			// Arrow keys do two things: a tap seeks, a hold speeds up. The distinction
			// is a delay: the timer arms the speed-up only after the key stays down.
			const holdRef = react.useRef({ held: false, timer: null, key: null });
			// 触屏长按快进：pointerdown 起计时，松手恢复；长按触发后抑制这次 click。
			const pressRef = react.useRef({ pointerId: null, suppressClick: false, timer: null });
			const brightnessRef = react.useRef(1);
			// 记录最近一次按下是鼠标还是触屏：鼠标点击沿用桌面行为（切换播放），触屏才用手机那套。
			const lastPointerRef = react.useRef('mouse');
			const [rate, setRate] = react.useState(readRate);
			const [aspect, setAspect] = react.useState(readAspect);
			const [autoNext, setAutoNext] = react.useState(readAutoNext);
			const [playing, setPlaying] = react.useState(false);
			const [time, setTime] = react.useState(0);
			const [duration, setDuration] = react.useState(0);
			const [buffered, setBuffered] = react.useState(0);
			const [showUi, setShowUi] = react.useState(true);
			const [scrub, setScrub] = react.useState(null);
			const [brightness, setBrightness] = react.useState(1);
			const [pip, setPip] = react.useState(false);
			const [setOpen, setSetOpen] = react.useState(false);
			const [webFull, setWebFull] = react.useState(false);
			const [muted, setMuted] = react.useState(false);
			const [volume, setVolume] = react.useState(1);
			const [speeding, setSpeeding] = react.useState(false);
			const [notice, setNotice] = react.useState("");
			const noticeTimer = react.useRef(null);
			// The source effect re-runs on a URL change only, so the settings it reads
			// are mirrored into refs: putting them in its dependency list would tear
			// down and reload the stream on every toggle.
			const autoNextRef = react.useRef(autoNext);
			const setOpenRef = react.useRef(setOpen);
			react.useEffect(() => { autoNextRef.current = autoNext; }, [autoNext]);
			react.useEffect(() => { setOpenRef.current = setOpen; }, [setOpen]);

			const isLive = !Number.isFinite(duration) || duration === 0;

			// A watchdog instead of a one-shot timer: the overlay hides itself after
			// IDLE_MS without activity while the picture is playing, even if some
			// stray event re-armed a timer along the way. An open settings panel
			// counts as activity, otherwise it would fade out under the cursor.
			const poke = react.useCallback(() => {
				lastActivity.current = Date.now();
				setShowUi(true);
			}, []);

			react.useEffect(() => {
				const tick = setInterval(() => {
					const video = videoRef.current;
					if (video === null) return;
					if (video.paused) return;
					if (setOpenRef.current) return;
					if (Date.now() - lastActivity.current < IDLE_MS) return;
					setShowUi(false);
				}, 250);
				return () => clearInterval(tick);
			}, []);

			const flashNotice = react.useCallback((text) => {
				setNotice(text);
				if (noticeTimer.current !== null) clearTimeout(noticeTimer.current);
				noticeTimer.current = setTimeout(() => setNotice(""), 900);
			}, []);

			react.useEffect(() => () => {
				if (noticeTimer.current !== null) clearTimeout(noticeTimer.current);
				if (pressRef.current.timer !== null) clearTimeout(pressRef.current.timer);
			}, []);

			// 上一集 / 下一集：地址里的序号 ±1，交给标签页换 URL 走同一条播放路径。
			const goEpisode = react.useCallback((step) => {
				const next = stepUrl(url, step);
				if (next === "" || typeof onNavigate !== "function") return false;
				noRestoreRef.current = true;
				const video = videoRef.current;
				if (video !== null) { try { video.currentTime = 0; } catch (e) {} }
				onNavigate(next);
				return true;
			}, [url, onNavigate]);

			// Esc leaves web-fullscreen wherever the focus happens to be.
			react.useEffect(() => {
				if (!webFull) return undefined;
				const onEsc = (ev) => { if (ev.key === "Escape") setWebFull(false); };
				document.addEventListener("keydown", onEsc);
				return () => document.removeEventListener("keydown", onEsc);
			}, [webFull]);

			// Wheel over the picture walks the volume. The listener is attached by hand
			// because React's wheel handler is passive and could not stop the page from
			// scrolling underneath the cursor.
			react.useEffect(() => {
				const element = playerRef.current;
				if (element === null) return undefined;
				const onWheel = (ev) => {
					const video = videoRef.current;
					if (video === null) return;
					ev.preventDefault();
					const step = ev.deltaY < 0 ? 0.05 : -0.05;
					const next = Math.min(Math.max(video.volume + step, 0), 1);
					video.volume = next;
					if (next > 0 && video.muted) video.muted = false;
					setMuted(video.muted);
					flashNotice(`音量 ${Math.round(next * 100)}%`);
					poke();
				};
				element.addEventListener("wheel", onWheel, { passive: false });
				return () => element.removeEventListener("wheel", onWheel);
			}, [flashNotice, poke]);

			// ---- source wiring -------------------------------------------------
			react.useEffect(() => {
				const video = videoRef.current;
				if (video === null || url === "") return undefined;
				let cancelled = false;
				// A 上一集/下一集 switch starts at 0 even for a URL watched before.
				const skipRestore = noRestoreRef.current;
				noRestoreRef.current = false;

				const detach = () => {
					if (hlsRef.current !== null) {
						try { hlsRef.current.destroy(); } catch (e) {}
						hlsRef.current = null;
					}
					video.removeAttribute("src");
					try { video.load(); } catch (e) {}
				};

				const restore = () => {
					if (restoredRef.current) return;
					restoredRef.current = true;
					if (skipRestore) return;
					const saved = readPosition(url);
					if (saved === 0) return;
					const total = video.duration;
					if (Number.isFinite(total) && total > 0 && saved >= total - 2) return;
					try { video.currentTime = saved; } catch (e) {}
				};
				const remember = () => {
					if (!Number.isFinite(video.duration) || video.duration === Infinity) return;
					writePosition(url, video.currentTime);
				};

				let lastSave = 0;
				const onTime = () => {
					setTime(video.currentTime);
					const now = Date.now();
					if (now - lastSave < 5000) return;
					lastSave = now;
					remember();
				};
				const onDuration = () => { setDuration(video.duration); restore(); };
				const onProgress = () => {
					const ranges = video.buffered;
					if (ranges.length === 0) { setBuffered(0); return; }
					setBuffered(ranges.end(ranges.length - 1));
				};
				const onPlay = () => { setPlaying(true); poke(); };
				const onPause = () => { setPlaying(false); setShowUi(true); remember(); };
				const onPip = () => setPip(document.pictureInPictureElement === video);
				const onVolume = () => { setMuted(video.muted); setVolume(video.volume); };
				// 自动切集：播完接下一集，地址里没有序号时只提示不动。
				const onEnded = () => {
					if (!autoNextRef.current) return;
					if (!goEpisode(1)) flashNotice("没有下一集");
				};

				video.addEventListener("timeupdate", onTime);
				video.addEventListener("loadedmetadata", onDuration);
				video.addEventListener("durationchange", onDuration);
				video.addEventListener("progress", onProgress);
				video.addEventListener("play", onPlay);
				video.addEventListener("pause", onPause);
				video.addEventListener("volumechange", onVolume);
				video.addEventListener("enterpictureinpicture", onPip);
				video.addEventListener("leavepictureinpicture", onPip);
				video.addEventListener("ended", onEnded);
				restoredRef.current = false;

				const teardown = () => {
					video.removeEventListener("timeupdate", onTime);
					video.removeEventListener("loadedmetadata", onDuration);
					video.removeEventListener("durationchange", onDuration);
					video.removeEventListener("progress", onProgress);
					video.removeEventListener("play", onPlay);
					video.removeEventListener("pause", onPause);
					video.removeEventListener("volumechange", onVolume);
					video.removeEventListener("enterpictureinpicture", onPip);
					video.removeEventListener("leavepictureinpicture", onPip);
					video.removeEventListener("ended", onEnded);
					detach();
				};

				const begin = () => {
					video.playbackRate = rate;
					video.play().catch(() => {});
				};

				if (!isHls(url) || video.canPlayType("application/vnd.apple.mpegurl") !== "") {
					video.src = url;
					begin();
					return teardown;
				}

				loadHls().then((Hls) => {
					if (cancelled) return;
					if (!Hls.isSupported()) { onError("这个浏览器不支持 HLS"); return; }
					const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
					hlsRef.current = hls;
					hls.on(Hls.Events.ERROR, (_event, data) => {
						if (data?.fatal === true) onError(`HLS 播放失败：${data.details ?? data.type ?? "unknown"}`);
					});
					hls.loadSource(url);
					hls.attachMedia(video);
					hls.on(Hls.Events.MANIFEST_PARSED, begin);
				}).catch((error) => { if (!cancelled) onError(error.message); });

				return () => { cancelled = true; teardown(); };
			}, [url]);

			// ---- actions -------------------------------------------------------
			const toggle = () => {
				const video = videoRef.current;
				if (video === null) return;
				if (video.paused) video.play().catch(() => {});
				else video.pause();
			};

			const seekTo = (ratio) => {
				const video = videoRef.current;
				if (video === null) return;
				if (!Number.isFinite(video.duration) || video.duration === 0) return;
				const clamped = Math.min(Math.max(ratio, 0), 1);
				video.currentTime = clamped * video.duration;
				setTime(video.currentTime);
				setScrub(clamped);
				poke();
			};

			const seekBy = (delta) => {
				const video = videoRef.current;
				if (video === null) return;
				const total = video.duration;
				const target = video.currentTime + delta;
				video.currentTime = Number.isFinite(total) ? Math.min(Math.max(target, 0), total) : Math.max(target, 0);
				poke();
			};

			const pickRate = (value) => {
				setRate(value);
				writeRate(value);
				const video = videoRef.current;
				if (video !== null) video.playbackRate = holdRef.current.held ? value * HOLD_RATE : value;
			};

			const pickAspect = (value) => {
				setAspect(value);
				writeAspect(value);
			};

			const toggleAutoNext = () => {
				const next = !autoNext;
				setAutoNext(next);
				writeAutoNext(next);
			};

			const togglePip = () => {
				const video = videoRef.current;
				if (video === null) return;
				if (document.pictureInPictureElement === video) document.exitPictureInPicture().catch(() => {});
				else if (typeof video.requestPictureInPicture === "function") video.requestPictureInPicture().catch(() => {});
			};

			const toggleFullscreen = () => {
				// 全屏对象是播放器本身（不含上面的地址栏），和网页全屏铺的是同一块画面。
				const player = playerRef.current;
				if (player === null) return;
				if (document.fullscreenElement === player) document.exitFullscreen().catch(() => {});
				else player.requestFullscreen().catch(() => {});
			};

			// 网页全屏：铺满页面本身（`position:fixed`），不走 Fullscreen API，Esc 退出。
			const toggleWebFull = () => {
				const next = !webFull;
				setWebFull(next);
				if (next) flashNotice("网页全屏 · Esc 退出");
				poke();
			};

			const endHold = () => {
				const state = holdRef.current;
				if (state.timer !== null) {
					clearTimeout(state.timer);
					state.timer = null;
					state.key = null;
				}
				if (!holdRef.current.held) return;
				holdRef.current.held = false;
				setSpeeding(false);
				const video = videoRef.current;
				if (video !== null) video.playbackRate = rate;
			};

			// 触屏手势：按住不动 = 3× 快进；横向滑动 = 拖动进度（进度条跟着手指走）；
			// 左半边上下 = 亮度，右半边上下 = 音量；轻点 = 显示/隐藏控制栏；点中间 = 播放/暂停。
			const startTouchHold = (ev) => {
				lastPointerRef.current = ev.pointerType || 'mouse';
				if (ev.pointerType === "mouse") return;
				const video = videoRef.current;
				if (video === null) return;
				// 手势在画面内处理，不再冒泡到根节点（根节点的 pointerdown 会 poke 出底部控制栏）。
				ev.stopPropagation();
				const rect = (ev.currentTarget instanceof Element ? ev.currentTarget : video).getBoundingClientRect();
				const press = pressRef.current;
				if (press.timer !== null) return;
				press.pointerId = ev.pointerId;
				press.suppressClick = false;
				press.startX = ev.clientX;
				press.startY = ev.clientY;
				press.startTime = video.currentTime;
				press.duration = video.duration;
				press.width = Math.max(rect.width, 1);
				press.height = Math.max(rect.height, 1);
				press.left = ev.clientX < rect.left + rect.width / 2;
				press.startVolume = video.muted ? 0 : video.volume;
				press.startBrightness = brightnessRef.current;
				press.mode = null;
				try { video.setPointerCapture?.(ev.pointerId); } catch (e) {}
				press.timer = setTimeout(() => {
					press.timer = null;
					if (press.mode !== null) return;
					press.suppressClick = true;
					holdRef.current.held = true;
					setSpeeding(true);
					const target = videoRef.current;
					if (target !== null) target.playbackRate = rate * HOLD_RATE;
				}, HOLD_DELAY_MS);
			};
			const moveTouchHold = (ev) => {
				if (ev.pointerType === "mouse") return;
				const press = pressRef.current;
				if (press.pointerId === null || ev.pointerId !== press.pointerId) return;
				const video = videoRef.current;
				if (video === null) return;
				const dx = ev.clientX - press.startX;
				const dy = ev.clientY - press.startY;
				if (press.mode === null) {
					const adx = Math.abs(dx);
					const ady = Math.abs(dy);
					const dist = Math.max(adx, ady);
					// 按住不动/微抖：留给长按加速计时器；已在加速时要把手指移得更远才切换，
					// 否则按住时的手抖会被误判成横向拖动进度/竖滑调亮度。
					const slop = holdRef.current.held ? 26 : 12;
					if (dist < slop) return;
					press.mode = adx > ady ? "seek" : press.left ? "brightness" : "volume";
					press.suppressClick = true;
					if (press.timer !== null) { clearTimeout(press.timer); press.timer = null; }
					if (holdRef.current.held) endHold();
					poke();
				}
				// 拖动过程中持续续期，否则 1 秒后控制栏自动隐藏（进度条就看不见了）。
				poke();
				if (press.mode === "seek") {
					const dur = Number.isFinite(press.duration) && press.duration > 0 ? press.duration : video.duration;
					if (!Number.isFinite(dur) || dur <= 0) return;
					const target = Math.min(Math.max(press.startTime + (dx / press.width) * dur, 0), dur);
					video.currentTime = target;
					setTime(target);
					setScrub(target / dur);
					flashNotice(`${clock(target)} / ${clock(dur)}`);
					return;
				}
				if (press.mode === "brightness") {
					const value = Math.min(Math.max(press.startBrightness - (dy / press.height) * 2.4, 0), 1);
					brightnessRef.current = value;
					setBrightness(value);
					flashNotice(`亮度 ${Math.round(value * 100)}%`);
					return;
				}
				// volume
				const next = Math.min(Math.max(press.startVolume - (dy / press.height) * 2.4, 0), 1);
				video.volume = next;
				video.muted = next === 0;
				setVolume(next);
				setMuted(next === 0);
				flashNotice(`音量 ${Math.round(next * 100)}%`);
			};
			const endTouchHold = (ev) => {
				const press = pressRef.current;
				if (press.pointerId === null) return;
				if (ev !== undefined && ev.pointerId !== undefined && ev.pointerId !== press.pointerId) return;
				press.pointerId = null;
				if (press.timer !== null) { clearTimeout(press.timer); press.timer = null; }
				if (holdRef.current.held) endHold();
				if (press.mode === "seek") {
					window.setTimeout(() => { setScrub(null); }, 150);
				}
				press.mode = null;
				window.setTimeout(() => { pressRef.current.suppressClick = false; }, 400);
			};

			const onKeyDown = (ev) => {
				const video = videoRef.current;
				if (video === null) return;
				if (ev.key === "Escape" && webFull) { ev.preventDefault(); setWebFull(false); return; }
				if (ev.key === " " || ev.key === "k") { ev.preventDefault(); toggle(); return; }
				if (ev.key === "f") { ev.preventDefault(); toggleFullscreen(); return; }
				if (ev.key === "m") {
					ev.preventDefault();
					video.muted = !video.muted;
					setMuted(video.muted);
					flashNotice(video.muted ? "静音" : `音量 ${Math.round(video.volume * 100)}%`);
					return;
				}
				if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
					ev.preventDefault();
					// Up/Down walk the volume in 10% steps; raising it also unmutes.
					const step = ev.key === "ArrowUp" ? 0.1 : -0.1;
					const next = Math.min(Math.max(video.volume + step, 0), 1);
					video.volume = next;
					if (next > 0 && video.muted) video.muted = false;
					setMuted(video.muted);
					flashNotice(`音量 ${Math.round(next * 100)}%`);
					poke();
					return;
				}
				if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
				ev.preventDefault();
				if (ev.repeat) return;
				const state = holdRef.current;
				if (state.timer !== null) return;
				state.key = ev.key;
				state.timer = setTimeout(() => {
					state.timer = null;
					state.held = true;
					setSpeeding(true);
					const target = videoRef.current;
					if (target !== null) target.playbackRate = rate * HOLD_RATE;
				}, HOLD_DELAY_MS);
			};
			const onKeyUp = (ev) => {
				if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
				ev.preventDefault();
				const state = holdRef.current;
				if (state.timer !== null) {
					// Released before the threshold: a tap, so move the playhead.
					clearTimeout(state.timer);
					state.timer = null;
					state.key = null;
					seekBy(ev.key === "ArrowRight" ? TAP_SEEK_SECONDS : -TAP_SEEK_SECONDS);
					return;
				}
				endHold();
			};

			const clock = (seconds) => {
				if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
				const total = Math.floor(seconds);
				const h = Math.floor(total / 3600);
				const m = Math.floor((total % 3600) / 60);
				const s = total % 60;
				const pad = (n) => String(n).padStart(2, "0");
				return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
			};

			const played = scrub !== null ? scrub : (duration > 0 ? Math.min(time / duration, 1) : 0);
			const shownTime = scrub !== null && duration > 0 ? scrub * duration : time;
			const loadedRatio = duration > 0 ? Math.min(buffered / duration, 1) : 0;

			const prevUrl = stepUrl(url, -1);
			const nextUrl = stepUrl(url, 1);
			const numbered = findEpisode(url) !== null;
			const signed = isSignedUrl(url);
			// Say exactly why a button is off: signed addresses cannot be guessed,
			// and a URL without a number has no neighbour either.
			const blocked = signed ? "地址带签名参数，换集需要重新获取地址" : (!numbered ? "地址里没有序号，无法推断" : "");
			const prevTitle = blocked !== "" ? `${blocked}上一集` : (prevUrl === "" ? "已经是第一集" : "上一集");
			const nextTitle = blocked !== "" ? `${blocked}下一集` : (nextUrl === "" ? "已经是最后一集" : "下一集");

			return h("div", {
				ref: playerRef,
				className: "st-player" + (webFull ? " st-web-full" : "") + (showUi ? "" : " is-hidden"),
				tabIndex: 0,
				onKeyDown, onKeyUp, onBlur: endHold,
				onMouseMove: poke,
				onMouseLeave: () => {
					// 设置面板开着就把控制栏留着，否则鼠标一离开面板就跟着消失了。
					if (setOpenRef.current) return;
					setShowUi(false);
				},
				onPointerDown: (ev) => {
					lastPointerRef.current = ev.pointerType || 'mouse';
					// Clicking the picture closes the settings panel; clicking inside it does not.
					if (setOpen) {
						const wrap = setWrapRef.current;
						if (!(wrap !== null && ev.target instanceof Node && wrap.contains(ev.target))) setSetOpen(false);
					}
					// 视频上的点击由 click 处理显示/隐藏；其它位置按下就唤醒控制栏。
					if (ev.target instanceof HTMLVideoElement) return;
					poke();
				},
			},
				h("div", {
					className: "st-fit",
					onPointerDown: startTouchHold,
					onPointerMove: moveTouchHold,
					onPointerUp: endTouchHold,
					onPointerCancel: endTouchHold,
					onPointerLeave: endTouchHold,
					onContextMenu: (ev) => ev.preventDefault(),
				},
					h("video", {
						ref: videoRef,
						playsInline: true,
						preload: "metadata",
						"data-fit": aspect,
						style: brightness !== 1 ? { filter: `brightness(${brightness})` } : undefined,
						onClick: (ev) => {
							if (pressRef.current.suppressClick) return;
							// 桌面（鼠标）：点画面 = 播放/暂停（沿用原来的行为）。
							if (lastPointerRef.current !== "touch") { toggle(); poke(); return; }
							// 触屏：点中间 = 播放/暂停；点其它位置 = 显示/隐藏控制栏。
							const player = playerRef.current;
							if (player !== null) {
								const rect = player.getBoundingClientRect();
								const midX = rect.left + rect.width / 2;
								const midY = rect.top + rect.height / 2;
								const inCenter = Math.abs(ev.clientX - midX) < rect.width * 0.22 && Math.abs(ev.clientY - midY) < rect.height * 0.22;
								if (inCenter) { toggle(); poke(); return; }
							}
							if (showUi) { setShowUi(false); } else { poke(); }
						},
						onDoubleClick: toggleFullscreen,
					})),
				playing ? null : h("button", {
					type: "button",
					className: "st-bigplay",
					onClick: () => { toggle(); poke(); },
					title: "播放",
					"aria-label": "播放",
				}, h("svg", { width: 28, height: 28, viewBox: "0 0 24 24", "aria-hidden": "true" },
					h("path", { d: "M8 5.5v13l11-6.5z", fill: "currentColor" }))),
				speeding ? h("div", { className: "st-speed-badge" },
					h("span", { className: "st-speed-chev" }, "▶▶"), ` ${HOLD_RATE}× 加速中`) : null,
				notice !== "" && !speeding ? h("div", { className: "st-speed-badge st-notice" }, notice) : null,
				h("div", { className: "st-ui" },
					h("div", {
						className: "st-track",
						onPointerDown: (ev) => {
							ev.preventDefault();
							ev.stopPropagation();
							const track = ev.currentTarget;
							const seekAt = (clientX) => {
								const rect = track.getBoundingClientRect();
								seekTo((clientX - rect.left) / Math.max(rect.width, 1));
							};
							seekAt(ev.clientX);
							try { track.setPointerCapture?.(ev.pointerId); } catch (e) {}
							const move = (moveEv) => seekAt(moveEv.clientX);
							const up = () => {
								window.removeEventListener("pointermove", move);
								window.removeEventListener("pointerup", up);
								window.removeEventListener("pointercancel", up);
								window.setTimeout(() => setScrub(null), 120);
							};
							window.addEventListener("pointermove", move);
							window.addEventListener("pointerup", up);
							window.addEventListener("pointercancel", up);
						},
					},
						h("div", { className: "st-track-loaded", style: { width: `${loadedRatio * 100}%` } }),
						h("div", { className: "st-track-played", style: { width: `${played * 100}%` } }),
						isLive ? null : h("div", { className: "st-knob-glow" + (scrub !== null ? " is-scrub" : ""), style: { left: `${played * 100}%` } }),
						isLive ? null : h("div", { className: "st-knob" + (scrub !== null ? " is-scrub" : ""), style: { left: `${played * 100}%` } })),
					h("div", { className: "st-row" },
						h("button", {
							type: "button", className: "st-ibtn",
							onClick: () => { toggle(); poke(); },
							title: playing ? "暂停" : "播放",
							"aria-label": playing ? "暂停" : "播放",
						}, playing
							? SVG_ICON_LG(h("rect", { x: 7.1, y: 5.2, width: 3.6, height: 13.6, rx: 1.5, fill: "currentColor" }), h("rect", { x: 13.3, y: 5.2, width: 3.6, height: 13.6, rx: 1.5, fill: "currentColor" }))
							: SVG_ICON_LG(FILL_PATH(PLAY_PATH))),
						h("button", {
							type: "button",
							className: "st-ibtn" + (prevUrl === "" ? " is-off" : ""),
							onClick: () => { if (!goEpisode(-1)) flashNotice(prevTitle); poke(); },
							title: prevTitle,
							"aria-label": prevTitle,
							"aria-disabled": prevUrl === "" ? "true" : "false",
						}, SVG_ICON(
							FILL_PATH("M7 6h2.2v12H7z"),
							FILL_PATH("M19 6v12l-8.6-6z"))),
						h("button", {
							type: "button",
							className: "st-ibtn" + (nextUrl === "" ? " is-off" : ""),
							onClick: () => { if (!goEpisode(1)) flashNotice(nextTitle); poke(); },
							title: nextTitle,
							"aria-label": nextTitle,
							"aria-disabled": nextUrl === "" ? "true" : "false",
						}, SVG_ICON(
							FILL_PATH("M5 6v12l8.6-6z"),
							FILL_PATH("M14.8 6H17v12h-2.2z"))),
						h("div", { className: "st-volgroup" },
						h("button", {
							type: "button", className: "st-ibtn" + (muted ? " on" : ""),
							onClick: () => { const video = videoRef.current; if (video !== null) { video.muted = !video.muted; setMuted(video.muted); } poke(); },
							title: muted ? "取消静音" : "静音",
							"aria-label": muted ? "取消静音" : "静音",
						}, muted
							? h("svg", { width: 15, height: 15, viewBox: "0 0 24 24", "aria-hidden": "true" },
								h("path", { d: "M4 9h3l4-3.5v13L7 15H4z", fill: "currentColor" }),
								h("path", { d: "M15 9.5l5 5M20 9.5l-5 5", stroke: "currentColor", strokeWidth: 1.8, fill: "none", strokeLinecap: "round" }))
							: h("svg", { width: 15, height: 15, viewBox: "0 0 24 24", "aria-hidden": "true" },
								h("path", { d: "M4 9h3l4-3.5v13L7 15H4z", fill: "currentColor" }),
								h("path", { d: "M14.5 8.6a4.6 4.6 0 010 6.8M17 6.2a8 8 0 010 11.6", stroke: "currentColor", strokeWidth: 1.6, fill: "none", strokeLinecap: "round" }))),
						h("input", {
							className: "st-vol",
							type: "range",
							min: 0,
							max: 100,
							step: 1,
							value: String(Math.round((muted ? 0 : volume) * 100)),
							"aria-label": "音量",
							title: "音量",
							onPointerDown: (ev) => ev.stopPropagation(),
							onChange: (ev) => {
								const video = videoRef.current;
								const next = Number(ev.target.value) / 100;
								if (video !== null) {
									video.volume = next;
									video.muted = next === 0;
								}
								setVolume(next);
								setMuted(next === 0);
							},
						})),
						h("span", { className: "st-time", title: "播放进度" }, isLive ? "直播" : `${clock(shownTime)} / ${clock(duration)}`),
						h("div", { className: "st-spacer" }),
						h("div", { className: "st-setwrap", ref: setWrapRef },
							h("button", {
								type: "button", className: "st-ibtn" + (setOpen ? " on" : ""),
								onClick: () => { setSetOpen((open) => !open); poke(); },
								title: "设置", "aria-label": "设置", "aria-expanded": setOpen ? "true" : "false",
							}, SVG_ICON(
								h("circle", { cx: 12, cy: 12, r: 3.1, stroke: "currentColor", strokeWidth: 1.6, fill: "none" }),
								STROKE_PATH("M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z", 1.5))),
							setOpen ? h("div", { className: "st-set", role: "dialog", "aria-label": "播放设置" },
								h("div", { className: "st-set-title" }, "播放设置"),
								h("div", { className: "st-set-label" }, "播放速度"),
								h("div", { className: "st-chips" }, RATES.map((value) => h("button", {
									key: value, type: "button",
									className: "st-chip" + (value === rate ? " on" : ""),
									title: `播放速度 ${value}×`,
									onClick: () => pickRate(value),
								}, `${value}×`))),
								h("div", { className: "st-set-label" }, "画面比例"),
								h("div", { className: "st-chips" }, ASPECTS.map((value) => h("button", {
									key: value, type: "button",
									className: "st-chip" + (value === aspect ? " on" : ""),
									title: `画面比例：${ASPECT_LABELS[value]}`,
									onClick: () => pickAspect(value),
								}, ASPECT_LABELS[value]))),
								h("div", { className: "st-set-row" },
									h("span", { className: "st-set-name", title: "播完一集自动播下一集" }, "自动切集"),
									h("button", {
										type: "button",
										className: "st-switch" + (autoNext ? " on" : ""),
										role: "switch",
										"aria-checked": autoNext ? "true" : "false",
										"aria-label": "自动切集",
										title: autoNext ? "自动切集：开" : "自动切集：关",
										onClick: toggleAutoNext,
									}, h("span", { className: "st-switch-dot" })))) : null),

						h("button", {
							type: "button", className: "st-ibtn" + (pip ? " on" : ""),
							onClick: togglePip, title: "画中画", "aria-label": "画中画",
						}, SVG_ICON(
							h("rect", { x: 3, y: 5, width: 18, height: 14, rx: 2.5, stroke: "currentColor", strokeWidth: 1.7, fill: "none" }),
							h("rect", { x: 12, y: 12, width: 7, height: 4, rx: 1, fill: "currentColor" }))),
						h("button", {
							type: "button", className: "st-ibtn" + (webFull ? " on" : ""),
							onClick: toggleWebFull,
							title: webFull ? "退出网页全屏（Esc）" : "网页全屏（铺满页面）",
							"aria-label": webFull ? "退出网页全屏" : "网页全屏",
						}, SVG_ICON(
							h("rect", { x: 2.5, y: 4.5, width: 19, height: 15, rx: 2, stroke: "currentColor", strokeWidth: 1.6, fill: "none" }),
							h("rect", { x: 5.5, y: 7.5, width: 13, height: 9, rx: 1, fill: "currentColor" }))),
						h("button", {
							type: "button", className: "st-ibtn",
							onClick: toggleFullscreen,
							title: "全屏（整屏）", "aria-label": "全屏",
						}, SVG_ICON(STROKE_PATH("M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5", 1.8))))));
		}

		/**
		 * The tab body: one URL field, one play button, the player.
		 *
		 * The field is uncontrolled on purpose: the address is only meaningful at
		 * play time, so keeping every keystroke in React state bought nothing and
		 * made an empty field impossible to leave empty (the restore pass kept
		 * writing the remembered URL back). Clearing the field and pressing play
		 * forgets the remembered address and stops the stream.
		 */
		function StreamTab() {
			const inputRef = react.useRef(null);
			const [playing, setPlaying] = react.useState("");
			const [error, setError] = react.useState("");
			const [loaded, setLoaded] = react.useState(false);
			const persist = react.useCallback((lastUrl) => {
				fetch(LINKS_URL, {
					method: "POST",
					credentials: "same-origin",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({ links: [], lastUrl: lastUrl ?? "" }),
				}).catch(() => {});
			}, []);

			// The one place that changes the stream: the field, 上一集/下一集 and
			// 自动切集 all go through it, so the URL field and the saved last URL
			// stay in step with what is on screen.
			const navigate = react.useCallback((next) => {
				setError("");
				setPlaying(next);
				persist(next);
				const field = inputRef.current;
				if (field !== null) field.value = next;
			}, [persist]);

			react.useEffect(() => {
				styleOnce();
				let cancelled = false;
				fetch(LINKS_URL, { credentials: "same-origin" })
					.then((res) => res.json())
					.then((data) => {
						if (cancelled) return;
						setLoaded(true);
						const last = data.ok === true && data.state && typeof data.state.lastUrl === "string" ? data.state.lastUrl : "";
						// Only adopt the remembered URL into an untouched field.
						const field = inputRef.current;
						if (last !== "" && field !== null && field.value === "") {
							field.value = last;
							setPlaying(last);
						}
					})
					.catch(() => { if (!cancelled) setLoaded(true); });
				return () => { cancelled = true; };
			}, []);

			const open = () => {
				const field = inputRef.current;
				const next = field === null ? "" : field.value.trim();
				setError("");
				if (next === "") {
					setPlaying("");
					persist("");
					return;
				}
				setPlaying(next);
				persist(next);
			};

			return h("div", { className: "st-root" },
				h("div", { className: "st-bar" },
					h("input", {
						ref: inputRef,
						className: "st-input",
						placeholder: "m3u8 / mp4 / http 串流地址",
						spellCheck: false,
						onKeyDown: (ev) => { if (ev.key === "Enter") open(); },
					}),
					h("button", {
						className: "st-btn st-btn-main st-btn-play",
						type: "button",
						onClick: open,
						title: "播放这个地址",
						"aria-label": "播放",
					}, SVG_ICON_LG(FILL_PATH(PLAY_PATH)))),
				error !== "" ? h("div", { className: "st-err" }, error) : null,
				playing === ""
					? h("div", { className: "st-stage" }, h("div", { className: "st-empty" },
						loaded ? "粘贴一个串流地址，点「播放」。" : "加载中…",
						h("br"), "m3u8 用内置 hls.js 播放；mp4 / webm 走浏览器原生播放器。"))
					: h(StreamStage, { url: playing, onError: setError, onNavigate: navigate }));
		}

		function apply(ctx) {
			ctx.effect(() => {
				const tabs = ctx.sidebarRightTabs;
				if (tabs === undefined || typeof tabs.register !== "function") {
					console.error("[stream] sidebarRightTabs is unavailable");
					return () => {};
				}
				return tabs.register(streamDefinition());
			}, "stream: page type");

			ctx.inject(["slots"], (scope) => {
				if (!scope || !scope.slots || typeof scope.slots.register !== "function") return;
				// The cell key is the type's `id`, not its kind: the owner dispatches
				// "the id of the type in force for tab.kind".
				scope.slots.inject("sidebar.right.pane.tab", () => scope.slots.register(
					{ name: "sidebar.right.pane.tab", key: TAB_ID },
					() => h(StreamTab)));
			});
		}

		exports.name = name;
		exports.inject = inject;
		exports.apply = apply;
		exports.__test = { StreamTab, StreamStage, isHls, findEpisode, stepUrl };
		return module.exports;
	}
});
