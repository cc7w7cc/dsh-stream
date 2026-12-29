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
.st-wrap{flex:1;min-height:0;display:flex;flex-direction:column}
.st-volgroup{display:flex;align-items:center;gap:2px}
.st-vol{width:0;opacity:0;height:14px;appearance:none;background:transparent;cursor:pointer;transition:width .16s ease,opacity .16s ease}
.st-volgroup:hover .st-vol,.st-volgroup:focus-within .st-vol{width:62px;opacity:1}
@media (hover:none){.st-vol{width:62px;opacity:1}}
.st-vol::-webkit-slider-runnable-track{height:3px;border-radius:2px;background:rgba(255,255,255,.4)}
.st-vol::-webkit-slider-thumb{appearance:none;width:10px;height:10px;border-radius:50%;background:#fff;margin-top:-3.5px}
.st-vol::-moz-range-track{height:3px;border-radius:2px;background:rgba(255,255,255,.4)}
.st-vol::-moz-range-thumb{width:10px;height:10px;border:none;border-radius:50%;background:#fff}
.st-player{position:relative;flex:1;min-height:0;background:#000;outline:none;overflow:hidden}
.st-player video{width:100%;height:100%;object-fit:contain;background:#000;display:block}
.st-player.is-hidden{cursor:none}
.st-bigplay{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:64px;height:64px;border-radius:50%;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;background:rgba(20,20,22,.62);color:#fff;backdrop-filter:blur(6px);transition:transform .15s ease,background .15s ease}
.st-bigplay:hover{background:rgba(30,30,34,.82);transform:translate(-50%,-50%) scale(1.06)}
.st-speed-badge{position:absolute;top:10px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:2px;padding:4px 10px;border-radius:999px;background:rgba(229,72,77,.92);color:#fff;font-size:12px;font-weight:600;letter-spacing:.2px;box-shadow:0 4px 14px rgba(0,0,0,.4);pointer-events:none}
.st-speed-chev{font-size:9px;opacity:.9}
.st-notice{background:rgba(20,20,22,.86)}
.st-ui{position:absolute;left:0;right:0;bottom:0;padding:34px 10px 8px;background:linear-gradient(to top,rgba(0,0,0,.82),rgba(0,0,0,.42) 55%,transparent);opacity:1;transition:opacity .18s ease;user-select:none}
.st-player.is-hidden .st-ui{opacity:0;pointer-events:none}
.st-track{position:relative;height:14px;display:flex;align-items:center;cursor:pointer}
.st-track::before{content:"";position:absolute;left:0;right:0;height:3px;border-radius:2px;background:rgba(255,255,255,.28)}
.st-track:hover::before{height:5px}
.st-track-loaded{position:absolute;left:0;height:3px;border-radius:2px;background:rgba(255,255,255,.45)}
.st-track-played{position:absolute;left:0;height:3px;border-radius:2px;background:#e5484d}
.st-track:hover .st-track-loaded,.st-track:hover .st-track-played{height:5px}
.st-knob{position:absolute;width:11px;height:11px;border-radius:50%;background:#fff;transform:translateX(-50%);box-shadow:0 0 0 1px rgba(0,0,0,.25);opacity:0;transition:opacity .12s ease}
.st-track:hover .st-knob{opacity:1}
.st-row{display:flex;align-items:center;gap:2px;margin-top:2px;padding-right:44px}
.st-ibtn{appearance:none;background:none;border:none;color:#fff;cursor:pointer;font:inherit;font-size:12px;line-height:1;padding:6px 7px;border-radius:5px;opacity:.92;display:inline-flex;align-items:center;justify-content:center}
.st-ibtn:hover{background:rgba(255,255,255,.16);opacity:1}
.st-ibtn.on{color:#e5484d}
.st-time{font-size:11px;color:rgba(255,255,255,.8);font-variant-numeric:tabular-nums;padding:0 6px}
.st-spacer{flex:1}
.st-speed{position:relative}
.st-speed-menu{position:absolute;bottom:30px;right:0;background:rgba(24,24,26,.96);border:1px solid rgba(255,255,255,.12);border-radius:8px;padding:4px;display:flex;flex-direction:column;min-width:64px;box-shadow:0 8px 24px rgba(0,0,0,.45)}
.st-speed-menu button{appearance:none;background:none;border:none;color:#e8e8ea;font:inherit;font-size:12px;text-align:left;padding:5px 10px;border-radius:5px;cursor:pointer}
.st-speed-menu button:hover{background:rgba(255,255,255,.12)}
.st-speed-menu button.on{color:#e5484d}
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

		// Playback position, per URL, in this browser. A refresh then resumes where
		// the viewer stopped instead of dragging the timeline again.
		const POS_KEY = "dsh-stream-tab:position";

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

		const RATE_KEY = "dsh-stream-tab:rate";
		const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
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

		/**
		 * The player: an overlay control layer over a bare `<video>`, the way a
		 * streaming site draws it. Native controls are off because they cannot be
		 * styled, sit in a fixed strip, and look out of place in a narrow sidebar.
		 */
		function StreamStage({ url, onError }) {
			const playerRef = react.useRef(null);
			const videoRef = react.useRef(null);
			const hlsRef = react.useRef(null);
			const restoredRef = react.useRef(false);
			const lastActivity = react.useRef(Date.now());
			// Arrow keys do two things: a tap seeks, a hold speeds up. The distinction
			// is a delay: the timer arms the speed-up only after the key stays down.
			const holdRef = react.useRef({ held: false, timer: null, key: null });
			const [rate, setRate] = react.useState(readRate);
			const [playing, setPlaying] = react.useState(false);
			const [time, setTime] = react.useState(0);
			const [duration, setDuration] = react.useState(0);
			const [buffered, setBuffered] = react.useState(0);
			const [showUi, setShowUi] = react.useState(true);
			const [pip, setPip] = react.useState(false);
			const [speedOpen, setSpeedOpen] = react.useState(false);
			const [muted, setMuted] = react.useState(false);
			const [volume, setVolume] = react.useState(1);
			const [speeding, setSpeeding] = react.useState(false);
			const [notice, setNotice] = react.useState("");
			const noticeTimer = react.useRef(null);

			const isLive = !Number.isFinite(duration) || duration === 0;

			// A watchdog instead of a one-shot timer: the overlay hides itself after
			// IDLE_MS without activity while the picture is playing, even if some
			// stray event re-armed a timer along the way.
			const poke = react.useCallback(() => {
				lastActivity.current = Date.now();
				setShowUi(true);
			}, []);

			react.useEffect(() => {
				const tick = setInterval(() => {
					const video = videoRef.current;
					if (video === null) return;
					if (video.paused) return;
					if (Date.now() - lastActivity.current < IDLE_MS) return;
					setSpeedOpen(false);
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
			}, []);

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

				video.addEventListener("timeupdate", onTime);
				video.addEventListener("loadedmetadata", onDuration);
				video.addEventListener("durationchange", onDuration);
				video.addEventListener("progress", onProgress);
				video.addEventListener("play", onPlay);
				video.addEventListener("pause", onPause);
				video.addEventListener("volumechange", onVolume);
				video.addEventListener("enterpictureinpicture", onPip);
				video.addEventListener("leavepictureinpicture", onPip);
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
				video.currentTime = Math.min(Math.max(ratio, 0), 1) * video.duration;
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
				setSpeedOpen(false);
				const video = videoRef.current;
				if (video !== null) video.playbackRate = holdRef.current.held ? value * HOLD_RATE : value;
			};

			const togglePip = () => {
				const video = videoRef.current;
				if (video === null) return;
				if (document.pictureInPictureElement === video) document.exitPictureInPicture().catch(() => {});
				else if (typeof video.requestPictureInPicture === "function") video.requestPictureInPicture().catch(() => {});
			};

			const toggleFullscreen = () => {
				const wrap = videoRef.current?.parentElement?.parentElement;
				if (wrap === undefined || wrap === null) return;
				if (document.fullscreenElement === wrap) document.exitFullscreen().catch(() => {});
				else wrap.requestFullscreen().catch(() => {});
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

			const onKeyDown = (ev) => {
				const video = videoRef.current;
				if (video === null) return;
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

			const played = duration > 0 ? Math.min(time / duration, 1) : 0;
			const loadedRatio = duration > 0 ? Math.min(buffered / duration, 1) : 0;

			return h("div", {
				ref: playerRef,
				className: "st-player" + (showUi ? "" : " is-hidden"),
				tabIndex: 0,
				onKeyDown, onKeyUp, onBlur: endHold,
				onMouseMove: poke,
				onMouseLeave: () => setShowUi(false),
			},
				h("video", {
					ref: videoRef,
					playsInline: true,
					preload: "metadata",
					onClick: () => { toggle(); poke(); },
					onDoubleClick: toggleFullscreen,
				}),
				playing ? null : h("button", {
					type: "button",
					className: "st-bigplay",
					onClick: () => { toggle(); poke(); },
					title: "播放",
				}, h("svg", { width: 26, height: 26, viewBox: "0 0 24 24", "aria-hidden": "true" },
					h("path", { d: "M8 5.5v13l11-6.5z", fill: "currentColor" }))),
				speeding ? h("div", { className: "st-speed-badge" },
					h("span", { className: "st-speed-chev" }, "▶▶"), ` ${HOLD_RATE}× 加速中`) : null,
				notice !== "" && !speeding ? h("div", { className: "st-speed-badge st-notice" }, notice) : null,
				h("div", { className: "st-ui" },
					h("div", {
						className: "st-track",
						onPointerDown: (ev) => {
							const track = ev.currentTarget;
							const seekAt = (clientX) => {
								const rect = track.getBoundingClientRect();
								seekTo((clientX - rect.left) / Math.max(rect.width, 1));
							};
							seekAt(ev.clientX);
							const move = (moveEv) => seekAt(moveEv.clientX);
							const up = () => {
								window.removeEventListener("pointermove", move);
								window.removeEventListener("pointerup", up);
							};
							window.addEventListener("pointermove", move);
							window.addEventListener("pointerup", up);
						},
					},
						h("div", { className: "st-track-loaded", style: { width: `${loadedRatio * 100}%` } }),
						h("div", { className: "st-track-played", style: { width: `${played * 100}%` } }),
						isLive ? null : h("div", { className: "st-knob", style: { left: `${played * 100}%` } })),
					h("div", { className: "st-row" },
						h("button", { type: "button", className: "st-ibtn", onClick: () => { toggle(); poke(); }, title: playing ? "暂停" : "播放" },
							playing
								? h("svg", { width: 16, height: 16, viewBox: "0 0 24 24", "aria-hidden": "true" }, h("path", { d: "M7 5h4v14H7zM13 5h4v14h-4z", fill: "currentColor" }))
								: h("svg", { width: 16, height: 16, viewBox: "0 0 24 24", "aria-hidden": "true" }, h("path", { d: "M8 5.5v13l11-6.5z", fill: "currentColor" }))),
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
						h("span", { className: "st-time" }, isLive ? "直播" : `${clock(time)} / ${clock(duration)}`),
						h("div", { className: "st-spacer" }),
						h("div", { className: "st-speed" },
							h("button", {
								type: "button", className: "st-ibtn", onClick: () => { setSpeedOpen((open) => !open); poke(); },
								title: "播放速度",
							}, `${rate}×`),
							speedOpen ? h("div", { className: "st-speed-menu" },
								RATES.map((value) => h("button", {
									key: value, type: "button",
									className: value === rate ? "on" : "",
									onClick: () => pickRate(value),
								}, `${value}×`))) : null),
						h("button", { type: "button", className: "st-ibtn" + (pip ? " on" : ""), onClick: togglePip, title: "画中画" }, "PiP"),
						h("button", { type: "button", className: "st-ibtn", onClick: toggleFullscreen, title: "全屏" },
							h("svg", { width: 15, height: 15, viewBox: "0 0 24 24", "aria-hidden": "true" },
								h("path", { d: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5", stroke: "currentColor", strokeWidth: 1.8, fill: "none", strokeLinecap: "round" }))))));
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
					h("button", { className: "st-btn st-btn-main", type: "button", onClick: open }, "播放")),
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
