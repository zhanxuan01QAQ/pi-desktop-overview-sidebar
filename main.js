"use strict";

/**
 * 会话概览侧栏 — 主进程占位
 *
 * 界面与数据都在渲染层模块 renderer/overview.mjs 里（DOM 注入 + window.piDesktop 只读桥接）。
 * 主进程不需要任何能力。
 */

async function onLoad() {}

async function onUnload() {}

module.exports = { onLoad, onUnload };
