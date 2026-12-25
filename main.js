"use strict";

/**
 * 会话概览侧栏 — 插件主进程（v0.4.0 悬浮概览版）
 *
 * 概览完全由渲染层 renderer/overview.mjs 在宿主窗口内直接采集、渲染并注入 DOM，
 * 不需要独立视图、快照存储、命令队列或任何 plugin.call 通道。
 * 本模块只保留插件生命周期空实现：onLoad / onUnload。
 *
 * 文档预览已拆分为独立插件 io.github.zhanxuan01qaq.document-preview，
 * 与本插件通过窗口事件 pi-document-preview:open 解耦。
 */

async function onLoad() {}

async function onUnload() {}

module.exports = { onLoad, onUnload };
