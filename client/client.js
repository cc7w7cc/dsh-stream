// dsh-stream-tab client half — a right-sidebar tab that plays a network stream.
//
// The tab is a real right-sidebar page (kind `stream-video`), so it docks beside
// Files/Documents, survives Session switches (`keepMounted`), and keeps playing
// while the model works. HLS (`m3u8`) is handled by the hls.js build the Host
// serves at /dsh-stream/hls.js; everything else goes straight into <video>.
window.__ModuleLoader__.load({
	id: "dsh-stream-tab",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		var react = require("react");
		var h = react.createElement;

		const name = "stream-tab-client";
		// `sidebarRightTabs` registers the page type and `sidebarRight` opens it;
		// both are Client services, so they must be declared or the property get
		// throws before apply() can run.
		const inject = ["slots", "sidebarRightTabs", "sidebarRight"];
		const KIND = "stream-video";
		const TAB_ID = "dsh-stream-tab/stream";
		const HLS_URL = "/dsh-stream/hls.js";
		const LINKS_URL = "/dsh-stream/links";

		const CSS = `
.st-root{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-layer-2)}
.st-bar{display:flex;gap:6px;padding:8px;border-bottom:1px solid var(--dsw-alias-border-l2);align-items:center;flex-wrap:wrap}
.st-input{flex:1;min-width:120px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);height:30px;font:inherit;color:var(--dsw-alias-label-primary);border-radius:7px;padding:0 9px;font-size:12px;box-sizing:border-box}
.st-input:focus-visible{outline:none;border-color:var(--dsw-alias-brand-primary)}
.st-btn{appearance:none;font:inherit;cursor:pointer;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);border-radius:7px;padding:4px 11px;font-size:12px;line-height:1.5;white-space:nowrap}
.st-btn:hover{background:var(--dsw-alias-bg-layer-4,var(--dsw-alias-bg-layer-3))}
.st-btn-main{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-layer-3);border-color:transparent}
.st-stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;background:#000;position:relative}
.st-stage video{width:100%;height:100%;object-fit:contain;background:#000}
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
			if (document.getElementById("dsh-stream-tab-style") !== null) return;
			const el = document.createElement("style");
			el.id = "dsh-stream-tab-style";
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

		/** One <video> plus whatever player implementation the URL needs. */
		function StreamStage({ url, onError }) {
			const videoRef = react.useRef(null);
			const hlsRef = react.useRef(null);

			react.useEffect(() => {
				const video = videoRef.current;
				if (video === null || url === "") return undefined;
				let cancelled = false;

				const detach = () => {
					if (hlsRef.current !== null) {
						try { hlsRef.current.destroy(); } catch (e) {}
						hlsRef.current = null;
					}
					video.removeAttribute("src");
					try { video.load(); } catch (e) {}
				};
				if (!isHls(url)) {
					video.src = url;
					video.play().catch(() => {});
					return detach;
				}
				// Native HLS (Safari) needs no library; Chromium does.
				if (video.canPlayType("application/vnd.apple.mpegurl") !== "") {
					video.src = url;
					video.play().catch(() => {});
					return detach;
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
					hls.on(Hls.Events.MANIFEST_PARSED, () => { video.play().catch(() => {}); });
				}).catch((error) => { if (!cancelled) onError(error.message); });
				return () => { cancelled = true; detach(); };
			}, [url]);

			return h("div", { className: "st-stage" },
				h("video", {
					ref: videoRef,
					controls: true,
					playsInline: true,
					preload: "metadata",
				}));
		}

		/** The tab body: URL bar, stage, and the saved list. */
		function StreamTab() {
			const [url, setUrl] = react.useState("");
			const [playing, setPlaying] = react.useState("");
			const [links, setLinks] = react.useState([]);
			const [error, setError] = react.useState("");
			const [loaded, setLoaded] = react.useState(false);

			const persist = react.useCallback((nextLinks, lastUrl) => {
				setLinks(nextLinks);
				fetch(LINKS_URL, {
					method: "POST",
					credentials: "same-origin",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({ links: nextLinks, lastUrl: lastUrl ?? "" }),
				}).catch(() => {});
			}, []);

			react.useEffect(() => {
				styleOnce();
				let cancelled = false;
				fetch(LINKS_URL, { credentials: "same-origin" })
					.then((res) => res.json())
					.then((data) => {
						if (cancelled) return;
						setLoaded(true);
						if (data.ok === true && data.state) {
							const saved = Array.isArray(data.state.links) ? data.state.links : [];
							setLinks(saved);
							if (typeof data.state.lastUrl === "string" && data.state.lastUrl !== "") {
								setUrl(data.state.lastUrl);
								setPlaying(data.state.lastUrl);
							}
						}
					})
					.catch(() => { if (!cancelled) setLoaded(true); });
				return () => { cancelled = true; };
			}, []);

			const open = (raw) => {
				const next = String(raw ?? "").trim();
				if (next === "") return;
				setError("");
				setUrl(next);
				setPlaying(next);
				persist(links, next);
			};

			return h("div", { className: "st-root" },
				h("div", { className: "st-bar" },
					h("input", {
						className: "st-input",
						value: url,
						placeholder: "m3u8 / mp4 / http 串流地址",
						spellCheck: false,
						onChange: (ev) => setUrl(ev.target.value),
						onKeyDown: (ev) => { if (ev.key === "Enter") open(ev.currentTarget.value); },
					}),
					h("button", { className: "st-btn st-btn-main", type: "button", onClick: () => open(url) }, "播放")),
				error !== "" ? h("div", { className: "st-err" }, error) : null,
				playing === ""
					? h("div", { className: "st-stage" }, h("div", { className: "st-empty" },
						loaded ? "粘贴一个串流地址，点「播放」。" : "加载中…",
						h("br"), "m3u8 用内置 hls.js 播放；mp4 / webm 走浏览器原生播放器。"))
					: h(StreamStage, { url: playing, onError: setError }));
		}

		function apply(ctx) {
			ctx.effect(() => {
				const tabs = ctx.sidebarRightTabs;
				if (tabs === undefined || typeof tabs.register !== "function") {
					console.error("[stream-tab] sidebarRightTabs is unavailable");
					return () => {};
				}
				return tabs.register(streamDefinition());
			}, "stream-tab: page type");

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
		exports.__test = { StreamTab, isHls };
		return module.exports;
	}
});
