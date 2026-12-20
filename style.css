:root {
  --bg: #09090f;
  --card: rgba(20, 20, 32, 0.78);
  --border: rgba(255, 255, 255, 0.1);
  --text: #f3f4f6;
  --muted: #9ca3af;
  --primary: #7c3aed;
  --accent: #06b6d4;
  --success: #10b981;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  font-family: "Inter", system-ui, -apple-system, sans-serif;
}

body {
  min-height: 100vh;
  background: var(--bg);
  color: var(--text);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  overflow-x: hidden;
  position: relative;
}

/* Ambient Background Glows */
.bg-glow {
  position: fixed;
  width: 420px;
  height: 420px;
  border-radius: 50%;
  filter: blur(120px);
  opacity: 0.28;
  z-index: -1;
  pointer-events: none;
}
.glow-1 {
  background: var(--primary);
  top: -100px;
  left: -80px;
}
.glow-2 {
  background: var(--accent);
  bottom: -100px;
  right: -80px;
}

.container {
  width: 100%;
  max-width: 560px;
}

.header {
  text-align: center;
  margin-bottom: 28px;
}

.logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.logo-icon {
  font-size: 1.8rem;
}

.logo h1 {
  font-size: 2rem;
  font-weight: 800;
  background: linear-gradient(135deg, #c4b5fd, var(--accent));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.subtitle {
  color: var(--muted);
  font-size: 0.95rem;
}

.card {
  background: var(--card);
  backdrop-filter: blur(18px);
  border: 1px solid var(--border);
  border-radius: 20px;
  padding: 32px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}

/* Drop Zone */
.drop-zone {
  border: 2px dashed rgba(124, 58, 237, 0.5);
  border-radius: 16px;
  padding: 40px 24px;
  text-align: center;
  cursor: pointer;
  transition: all 0.25s ease;
}

.drop-zone:hover,
.drop-zone.dragover {
  border-color: var(--accent);
  background: rgba(6, 182, 212, 0.06);
  transform: translateY(-2px);
}

.drop-icon {
  font-size: 2.8rem;
  margin-bottom: 12px;
}

.drop-zone h2 {
  font-size: 1.15rem;
  margin-bottom: 6px;
}

.drop-zone p {
  font-size: 0.85rem;
  color: var(--muted);
  margin-bottom: 18px;
}

/* Buttons */
.btn-primary,
.btn-secondary {
  border: none;
  border-radius: 10px;
  padding: 12px 22px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.15s ease, opacity 0.2s ease, box-shadow 0.2s ease;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.btn-primary {
  width: 100%;
  color: #fff;
  background: linear-gradient(135deg, var(--primary), var(--accent));
  box-shadow: 0 8px 24px rgba(124, 58, 237, 0.35);
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 28px rgba(6, 182, 212, 0.4);
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
  border: 1px solid var(--border);
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.14);
}

.btn-text {
  background: none;
  border: none;
  color: #f87171;
  font-size: 0.85rem;
  cursor: pointer;
}

/* File Panel */
.file-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(255, 255, 255, 0.04);
  padding: 14px 16px;
  border-radius: 12px;
  margin-bottom: 20px;
}

.file-details {
  display: flex;
  flex-direction: column;
  gap: 3px;
  overflow: hidden;
}

.file-name {
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 340px;
}

.file-size {
  font-size: 0.8rem;
  color: var(--muted);
}

.options-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin-bottom: 22px;
}

.option-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.option-group label {
  font-size: 0.8rem;
  color: var(--muted);
}

select {
  background: #141422;
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 0.9rem;
  outline: none;
}

/* Fast Conversion Animation */
.progress-panel {
  text-align: center;
  padding: 16px 0;
}

.equalizer {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 6px;
  height: 48px;
  margin-bottom: 18px;
}

.equalizer span {
  width: 6px;
  height: 12px;
  border-radius: 99px;
  background: linear-gradient(to top, var(--primary), var(--accent));
  animation: pulseBar 0.45s ease-in-out infinite alternate;
}

.equalizer span:nth-child(2) { animation-delay: 0.08s; }
.equalizer span:nth-child(3) { animation-delay: 0.16s; }
.equalizer span:nth-child(4) { animation-delay: 0.24s; }
.equalizer span:nth-child(5) { animation-delay: 0.12s; }
.equalizer span:nth-child(6) { animation-delay: 0.28s; }
.equalizer span:nth-child(7) { animation-delay: 0.06s; }
.equalizer span:nth-child(8) { animation-delay: 0.2s; }

@keyframes pulseBar {
  from { height: 10px; opacity: 0.5; }
  to { height: 46px; opacity: 1; }
}

.progress-bar {
  width: 100%;
  height: 10px;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 99px;
  overflow: hidden;
  margin: 14px 0 8px;
}

.progress-fill {
  height: 100%;
  width: 0%;
  background: linear-gradient(90deg, var(--primary), var(--accent));
  border-radius: 99px;
  transition: width 0.12s linear;
}

.progress-percent {
  font-size: 0.85rem;
  color: var(--accent);
  font-weight: 700;
}

/* Result Panel */
.result-panel {
  text-align: center;
}

.success-badge {
  display: inline-block;
  padding: 6px 14px;
  border-radius: 99px;
  background: rgba(16, 185, 129, 0.15);
  color: var(--success);
  font-weight: 600;
  font-size: 0.85rem;
  margin-bottom: 12px;
}

.result-name {
  font-weight: 600;
  margin-bottom: 14px;
  word-break: break-all;
}

audio {
  width: 100%;
  margin-bottom: 20px;
}

.result-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.hidden {
  display: none !important;
}
