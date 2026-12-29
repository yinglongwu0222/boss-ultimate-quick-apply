// ==UserScript==
// @name         BOSS Zhipin Ultimate Quick Apply — Zero-Flicker Stay · Auto Next · Multi-Round Cruise
// @name:zh-CN   BOSS直聘极速原生海投引擎（零闪烁留页 · 自动下一岗 · 多轮刷新接力巡航）
// @name:zh      BOSS直聘极速原生海投引擎（零闪烁留页 · 自动下一岗 · 多轮刷新接力巡航）
// @namespace    https://boss-quickapply.ultimate.dev/
// @version      2.3.0
// @description  Native quick-apply & multi-round cruise engine for BOSS Zhipin (zhipin.com): 100% official "Apply" channel with zero forged requests; pre-paint zero-flicker auto "Stay on Page"; smooth auto-advance to next job with centered scroll, lazy-loading & JD scroll reset; humanized multi-round Batch Cruise (1–4 rounds, auto-reload relay with automatic Expect/Industry tab & city filter restore, between-round cooldown, HR activity & JD keyword funnel, instant captcha/limit circuit breaker, auto-pause on tab switch, Esc emergency stop & live decision log); Shift+Click direct chat, conflict-free hotkeys, local application ledger with CSV/JSON export, adaptive light/dark theme, and EN/ZH bilingual UI following system language.
// @description:zh-CN  BOSS直聘原生海投效率油猴脚本：100% 走官方原生「立即沟通」通道与风控签名，零伪造请求；首帧前同步隐形拦截「已向BOSS发送消息」弹窗并触发原生「留在此页」，肉眼零闪烁；投递确认后自动丝滑切至左侧下一岗位、居中跟滚、触底懒加载、右侧职位详情回顶；内置「安全拟人多轮批量巡航」引擎（每轮 15~50 岗、支持 1~4 轮自动刷新接力、刷新后精准归位原期望/行业标签与地点筛选、轮间护号冷却、僵尸HR/关键词/同公司去重漏斗、验证码/上限瞬时硬熔断、切页自动暂停、Esc 急停、透明流水日志）；支持 Shift+点击直达聊天、零冲突键盘流、投递账本与表格/备份导出、自适应深浅双主题及中英双语（默认跟随系统语言）。
// @description:zh     BOSS直聘原生海投效率油猴脚本：100% 走官方原生「立即沟通」通道与风控签名，零伪造请求；首帧前同步隐形拦截「已向BOSS发送消息」弹窗并触发原生「留在此页」，肉眼零闪烁；投递确认后自动丝滑切至左侧下一岗位、居中跟滚、触底懒加载、右侧职位详情回顶；内置「安全拟人多轮批量巡航」引擎（每轮 15~50 岗、支持 1~4 轮自动刷新接力、刷新后精准归位原期望/行业标签与地点筛选、轮间护号冷却、僵尸HR/关键词/同公司去重漏斗、验证码/上限瞬时硬熔断、切页自动暂停、Esc 急停、透明流水日志）；支持 Shift+点击直达聊天、零冲突键盘流、投递账本与表格/备份导出、自适应深浅双主题及中英双语（默认跟随系统语言）。
// @author       yinglongwu0222
// @license      免费开源·禁止商用（详见仓库 LICENSE 文件）
// @homepageURL  https://github.com/yinglongwu0222/boss-ultimate-quick-apply
// @supportURL   https://github.com/yinglongwu0222/boss-ultimate-quick-apply/issues
// @downloadURL  https://raw.githubusercontent.com/yinglongwu0222/boss-ultimate-quick-apply/main/boss-ultimate-quick-apply.user.js
// @updateURL    https://raw.githubusercontent.com/yinglongwu0222/boss-ultimate-quick-apply/main/boss-ultimate-quick-apply.user.js
// @match        https://www.zhipin.com/*
// @exclude      https://www.zhipin.com/web/common/security-check*
// @icon         https://www.zhipin.com/favicon.ico
// @run-at       document-start
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM_addValueChangeListener
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_openInTab
// @grant        unsafeWindow
// @connect      raw.githubusercontent.com
// ==/UserScript==

(function () {
    'use strict';

    // 仅在顶层窗口运行，杜绝 iframe 污染
    if (window.top !== window.self) return;

    const INSTANCE_FLAG = '__BOSS_ULT_QUICK_APPLY_V1__';
    if (window[INSTANCE_FLAG]) return;
    window[INSTANCE_FLAG] = true;

    const win = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

    /* =========================================================================
     * 0. 全局常量、默认配置、安全校验与零 innerHTML DOM/SVG 构建引擎
     * ========================================================================= */

    const VERSION = '2.3.0';
    const UPDATE_SCRIPT_URL = 'https://raw.githubusercontent.com/yinglongwu0222/boss-ultimate-quick-apply/main/boss-ultimate-quick-apply.user.js';
    const UPDATE_HOMEPAGE_URL = 'https://github.com/yinglongwu0222/boss-ultimate-quick-apply';
    const STORAGE_MISSING = '__BQA_MISSING_SENTINEL__';
    const RELAY_SESSION_KEY = '__boss_ult_v2_relay__';
    const RELAY_TTL_MS = 180 * 1000;
    const TAB_ID = `b_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

    const KEYS = Object.freeze({
        CONFIG: 'bqa_v1_config',
        HISTORY: 'bqa_v1_history',
        STATS: 'bqa_v1_stats',
        DOCK: 'bqa_v1_dock_pos',
        LEARNED_SEL: 'bqa_v1_learned_dialog_sel',
    });

    const VALID_UI_LANGS = new Set(['auto', 'en', 'zh']);
    const VALID_ADVANCE_PACING = new Set(['instant', 'smooth', 'relaxed']);
    const VALID_TOAST_POS = new Set(['top-right', 'bottom-right', 'bottom-center']);
    const VALID_BATCH_SPEED = new Set(['safe', 'balanced', 'fast']);

    const DEFAULT_CONFIG = Object.freeze({
        uiLang: 'auto',                // 界面语言：'auto'(跟随系统) | 'en' | 'zh'
        enabled: true,                 // 总开关：零闪烁原生自动「留在此页」
        autoAdvance: true,             // 投递成功后自动滑到左侧下一岗位
        advancePacing: 'smooth',       // 切下一岗确认节奏：'instant'(90ms) | 'smooth'(220ms) | 'relaxed'(420ms)
        skipAppliedJobs: true,         // 自动切下一岗时，智能跳过本机/页面已投过的岗位
        resetDetailScroll: true,       // 切到下一岗后，右侧 JD 自动平滑回到顶部
        autoLoadMore: true,            // 刷到左侧列表底部时，自动触发原生懒加载/翻页提醒
        markAppliedCard: true,         // 在左侧已投岗位卡片上显示极简 BOSS 青色「已投」微标
        showToast: true,               // 显示不遮挡角落微提示（含一键「去沟通」与「回看」）
        toastPosition: 'bottom-right', // 微提示位置：'bottom-right' | 'top-right' | 'bottom-center'
        shiftBypass: true,             // 按住 Shift 点击「立即沟通」时临时放行原弹窗/不切下一岗
        enableHotkeys: true,           // 开启零冲突键盘流：J/→ 下一岗 · K/← 上一岗 · Enter/D 投递 · S 收藏 · Alt+B 面板
        showFloatingDock: true,        // 显示左下角极简可拖拽悬浮胶囊（关闭后仍可 Alt+B 或油猴菜单唤出）
        dailyWarnThreshold: 95,        // 今日投递接近平台常规上限时的温和提醒阈值（0=关闭）
        // ===== v2.1 安全拟人多轮批量巡航引擎配置 =====
        batchMaxCount: 25,             // 每轮最大投递数（默认 25 岗，支持 15/25/35/50）
        batchRounds: 1,                // 连续巡航轮数（1~4 轮；>1 时每轮结束自动刷新页面并切回原标签）
        batchRoundCooldownSec: 20,     // 轮间刷新归位后的护号冷却秒数（10 / 20 / 45 秒）
        batchRestoreExpectTab: true,   // 刷新后自动精准切回刷新前的求职期望/行业标签
        batchSpeed: 'safe',            // 拟人节拍：'safe'(3.5~6.8s) | 'balanced'(2.2~4.2s) | 'fast'(1.3~2.4s)
        batchSkipInactiveHr: true,     // 自动跳过僵尸 HR（半年前活跃/年前活跃）
        batchStrictActiveHr: false,    // 仅投高活跃 HR（在线/刚刚/今日/昨日/本周活跃）
        batchDedupeCompany: true,      // 同公司去重（今日/本轮已投过同公司自动跳过，防重复轰炸）
        batchPauseOnHidden: true,      // 切标签页或最小化时自动暂停，切回自动继续
        batchSimulateRead: true,       // 拟人轻滚右侧 JD 再沟通，更像真人且方便目视把关
        batchMatchJdContent: true,     // 黑名单深度扫描职位描述正文（JD 内容）与岗位标签
        batchIncludeMatchJd: false,    // 白名单默认严格只匹配岗位标题（防 JD 正文顺口提到通用词导致误放行）
        batchIncludeKw: '',            // 必含关键词（留空=不过滤；逗号/空格分隔，命中任意即可）
        batchExcludeKw: '外包, 驻场',  // 屏蔽关键词（标题/公司/标签/JD正文命中即平滑跳过）
    });

    /* =========================================================================
     * 0.5 中英双语国际化引擎（EN / ZH · 默认跟随系统/浏览器语言 · 实时热切换）
     * ========================================================================= */

    const I18N = Object.freeze({
        en: {
            timeJustNow: 'Just now',
            timeMinsAgo: '{n}m ago',
            timeHoursAgo: '{n}h ago',
            jobUnnamed: 'Untitled Job',
            jobCurrentFallback: 'Current Job',
            jobUnknown: 'Unknown Job',
            labelEmpty: 'empty',
            labelCurrentTab: 'Current Tab',
            labelCurrentList: 'Current List',
            labelDefaultList: 'Default List',
            labelRecDefault: 'Recommended / Default',
            labelCitySuffix: ' · City "{city}"',
            labelTabPrefix: 'Tab: {tab}',
            labelCityPrefix: 'City: {city}',
            labelPrevAppliedTotal: 'Prev. total applied: {count}',
            labelLockTab: 'Tab "{tab}"',
            labelLockCity: 'City "{city}"',
            labelLockHint: 'Locked {locked} · ',
            labelUnidentifiedJob: 'Unrecognized job',
            labelUnidentifiedCompany: 'Unrecognized company',

            descSrcDom: 'DOM Text',
            descSrcSemantic: 'Semantic Block',
            descSrcFallback: 'Fallback Parser',
            descSrcApi: 'Passive API',
            descSrcNone: 'Not captured',

            cardBadgeText: 'Applied',
            cardBadgeTitle: 'Greeting sent via BOSS Ultimate Quick Apply',

            errPlatformStatusCode: 'Platform returned status {code}',
            errPlatformLimitOrVerify: 'Platform verification or chat limit detected',
            errApplyConfirmTimeout: 'Apply confirmation timed out',
            errApplyTimeoutWait: 'Timed out waiting for platform apply confirmation',
            errNativeClickFailed: 'Failed to trigger native click',
            errUnknownRuntime: 'Unknown runtime error',
            toastBreakerBatchTitle: 'Batch Cruise Halted · Check Platform Notice',
            toastBreakerManualTitle: 'Auto-Paused · Check Platform Notice',
            toastBreakerDefaultSub: 'Verification or chat limit detected; native dialog preserved',

            logQuotaDismissed: 'Auto-confirmed quota reminder ({remaining} left)',
            logQuotaDismissedSub: 'Chatted with {used} BOSSes today',
            toastQuotaTitle: 'Quota Notice: {used} chatted today · {remaining} left',
            toastQuotaSub: 'Auto-clicked OK to keep cruising seamlessly',

            toastAppliedTitle: 'Applied · {title}',
            toastDailyWarnSub: '{count} applied today — approaching daily limit',
            toastBatchProgressRound: 'R{cur}/{total} · {done}/{max}',
            toastBatchProgressSingle: 'Batch Cruise {done}/{max}',
            toastStayedAndAdvancing: 'Stayed on page · Advancing to next',
            toastStayedSilently: 'Silently stayed on page',
            toastBtnRewind: 'Back',
            toastBtnChat: 'Chat',

            toastFirstJob: 'Already at the first job in the list',
            toastNextPage: 'End of page · Moving to next page',
            toastListEndTitle: 'Reached end of current job list',
            toastListEndSubSkipped: 'No more unapplied jobs ahead — adjust filters to continue',
            toastListEndSubEnd: 'End of list reached',
            toastShiftBypassTitle: 'Shift Bypass · Native Dialog Allowed',
            toastShiftBypassSub: 'Will not auto-advance this time — chat directly',
            toastNoChatBtnFound: 'Chat button not found for current job',
            toastAlreadyChattedNext: 'Already contacted · Sliding to next job',
            toastAlreadyChatted: 'Already contacted this job',
            toastAutoAdvanceOn: 'Auto-advance after apply: ON',
            toastAutoAdvanceOff: 'Auto-advance OFF (stay on page only)',

            errCityBtnNotFound: 'City filter button not detected on page',
            errCityPanelOpenFailed: 'Failed to open native city picker',
            errCityNotFoundInPanel: 'City "{city}" not found in picker',
            errCityConfirmFailed: 'Could not confirm city switch back to "{city}"',
            errCityRestoreFallback: 'Failed to restore city "{city}"',
            errModalAfterReload: 'Popup detected after reload: {reason}',
            errModalSwitchingTab: 'Popup detected while switching tab: {reason}',
            errModalPrefix: 'Popup detected: {reason}',
            errModalBeforeApply: 'Popup detected before apply: {reason}',
            errModalDetected: 'Official popup or verification detected',
            errNoJobListAfterReload: 'Job list not detected after reload',
            errTabNotFound: 'Tab "{tab}" not found — stopped safely to avoid wrong feed',
            errTabSwitchVerifyFailed: 'Could not confirm switch back to "{tab}" — stopped safely',
            errFilterParamsLost: 'URL filter params lost after tab switch — stopped for safety',
            errEmptyRound: 'No new eligible jobs on page — stopped to prevent empty loops',
            errConsecutiveErrors: '3 consecutive unconfirmed applies — auto-stopped for safety',

            phaseHumanRest: 'Humanized rest',
            phaseSyncingCard: 'Syncing detail',
            phaseVisualCheck: 'Glancing JD',
            phasePausedHidden: 'Auto-paused (tab hidden)',
            phasePausedManual: 'Paused',
            phaseResuming: 'Resuming',
            phaseRestoreCity: 'Restoring city "{city}"',
            phaseRestoreTab: 'Restoring tab "{tab}"',
            phaseReloadRelay: 'Reloading for R{next}',
            phaseRelayWaitMount: 'R{cur}/{total} · Waiting for page',
            phaseRoundCooldown: 'R{cur} cooldown',
            phaseLoadingMore: 'Loading more jobs',
            phaseRoundStarting: 'Starting R{cur}/{total}',
            phaseBatchStarting: 'Starting cruise',
            phaseWaitNewList: 'Loading new list',
            phaseWaitNextPage: 'Loading next page',
            phaseSwitchingNext: 'Next job',
            phaseFiltering: 'Filtering',
            phaseSkipping: 'Skipping',
            phaseSendingGreet: 'Sending greeting',
            phaseRetryingAfterQuota: 'Retrying after notice',
            phaseQuotaDismissed: 'Notice confirmed',
            phaseErrorCooldown: 'Error cooldown',
            phaseRunning: 'Running',

            skipNoChatBtn: 'Chat button not found',
            skipBtnDisabled: 'Button disabled',
            skipAlreadyChatted: 'Already contacted',
            skipBtnAbnormal: 'Unexpected button state ({text})',
            skipLedgerApplied: 'Already in local ledger',
            skipSameCompanyToday: 'Same company applied today ({company})',
            skipBlacklistedHeader: 'Title/tag matched blacklist "{kw}"',
            skipJdUnloadedSafe: 'JD not loaded yet — safely skipped',
            skipBlacklistedJd: 'JD body matched blacklist "{kw}"',
            skipWhitelistTitleMiss: 'Job title missed whitelist',
            skipJdUnloadedWhitelist: 'JD not loaded — cannot verify whitelist',
            skipWhitelistFullMiss: 'Title & JD missed whitelist',
            skipZombieHr: 'Inactive HR ({activeDesc})',
            skipLowActivityHr: 'Low HR activity ({activeDesc})',
            skipBtnStateChanged: 'Button state changed',
            skipSelectionChanged: 'Selected job changed — prevented wrong apply',

            logPausedHidden: 'Tab switched away — auto-paused cruise',
            logPausedManual: 'Cruise manually paused',
            logResumedVisible: 'Returned to tab — auto-resumed cruise',
            logResumedManual: 'Cruise resumed',
            batchSummaryMultiRound: 'Round {cur}/{total} · Total applied {totalApplied} (this round {roundApplied} · skipped {totalSkipped})',
            batchSummarySingleRound: 'Applied {applied} · Skipped {skipped}',
            stopTitleManual: 'Batch Cruise Stopped',
            stopTitleEsc: 'Emergency Stop (Esc) · Cruise Ended',
            stopTitleCompletedMulti: 'All {total} Cruise Rounds Completed',
            stopTitleCompletedSingle: 'Batch Cruise Round Completed',
            stopTitleBreaker: 'Safety Breaker · Cruise Auto-Halted',
            stopTitleListEnd: 'Finished Scanning Current List',
            stopTitleEmptyRound: 'No New Jobs This Round — Auto-Stopped',
            stopTitleTabRestoreFailed: 'Target Tab Not Found — Stopped Safely',
            stopTitleCityRestoreFailed: 'City Filter Restore Failed — Stopped Safely',
            stopTitleFilterLost: 'Filters Changed — Stopped Safely',
            stopTitleConsecutiveErrors: 'Auto-Stopped After Repeated Errors',
            stopTitleRouteChanged: 'Left Job List — Cruise Stopped',
            stopTitleDefault: 'Batch Cruise Ended',
            stopToastSubWithMsg: '{msg} ({summary})',
            logRoundComplete: 'Round {cur}/{total} complete ({applied} applied)',
            logRoundCompleteSub: 'Reloading in 4s → "{tab}"{citySuffix} for R{next}',
            toastNextRoundTitle: 'Round {cur}/{total} Complete · Reloading Next',
            toastNextRoundSub: 'Reloading in 4s → "{tab}"{citySuffix} (Esc to cancel)',
            logRelayResumed: 'Reload relay synced · Preparing R{cur}/{total}',
            logNoMultiTabBar: 'Single-feed layout detected — continuing in default feed',
            logTabAlreadyAligned: 'Confirmed on tab "{tab}"',
            logTabRestored: 'Restored tab "{tab}"',
            logTabAlignedSub: 'Tab & job list aligned',
            logCityRestored: 'Restored city filter "{city}"',
            logCityRestoredSub: 'Job list refreshed',
            toastRoundReadyTitle: 'Round {cur}/{total} Ready · "{tab}"{citySuffix}',
            toastRoundReadySub: 'Cooling down {sec}s before resuming (Esc to cancel)',
            toastBatchSplitOnlyTitle: 'Open a BOSS Zhipin Job List Page to Cruise',
            toastBatchSplitOnlySub: 'Batch Cruise supports BOSS Zhipin split-view job lists',
            toastNoJobList: 'Job list not detected — wait for page to load',
            toastCloseModalFirst: 'Close the active popup/verification before starting',
            logBatchStarted: '{roundTag}Cruise started (cap: {max} jobs)',
            logBatchStartedSub: '{tabHint}Press Esc anytime for emergency stop',
            logPageFinishedNext: 'Page complete — advancing to next page',
            logDetailTimeoutSkip: 'Detail sync timed out — safely skipped',
            logSkippedJob: 'Skipped · {title}',
            logBatchApplied: 'Applied ({done}/{max}) · {title}',
            logUnconfirmedDelivery: 'Unconfirmed · {title}',
            logConsecutiveErrorsSub: 'Consecutive errors {count}/3',
            logSyncedTabSwitch: 'Synced target tab → "{tab}"',
            logSyncedCitySwitch: 'Synced city lock → "{city}"',
            logClearedCityLock: 'Cleared city lock',
            logRescanFromTop: 'Rescanning from top of new list',
            batchRoundPrefix: 'R{cur}/{total} · ',
            batchLogEmpty: 'Cruise not started · Every apply & skip reason will appear here',

            dockTitleIdle: 'Apply',
            dockTitleCruise: 'Cruise',
            dockTitleCruiseRound: 'Cruise {cur}/{total}',
            dockTitlePaused: 'Paused',
            dockTitlePausedRound: 'Paused {cur}/{total}',
            dockPhaseSec: '{phase} {sec}s',
            dockAdvanceTitleOn: 'Auto-advance to next job: ON (click to toggle)',
            dockAdvanceTitleOff: 'Auto-advance to next job: OFF (click to toggle)',
            dockAdvanceToggleTitle: 'Toggle auto-advance to next job',
            dockBatchStartTitle: 'Open Batch Cruise settings & start',
            dockBatchPauseToggleTitle: 'Pause / Resume Batch Cruise',
            dockPauseBatchTitle: 'Pause Batch Cruise',
            dockResumeBatchTitle: 'Resume Batch Cruise',
            dockBatchStopTitle: 'Emergency Stop Batch Cruise (Esc)',
            dockPanelTitle: 'Open BOSS Quick Apply Panel (Alt+B)',

            batchStatusReady: 'Ready',
            batchStatusRunningSec: '{prefix}{phase} ({sec}s)',
            batchStatusRunning: '{prefix}{phase}',
            batchStatusPausedHidden: 'Paused (tab hidden protection)',
            batchStatusPausedManual: 'Manually paused',
            batchStatusIdleMulti: 'Plan: {rounds} rounds × {max} jobs (restore "{tab}"{cityTag})',
            batchStatusIdleSingle: 'Locked "{tab}"{cityTag} · 100% Native',
            batchKwBlockedTag: ' (KW {count})',
            batchProgressInit: 'Applied 0/{max}',
            batchProgressMulti: 'R: {done}/{max} · All: {totalDone}{kwTag}',
            batchProgressSingle: 'Applied {done}/{max} · Skipped {skipped}{kwTag}',

            panelTitle: 'BOSS Ultimate Quick Apply v{version}',
            panelSub: '100% Native · Zero-Flicker Stay · Auto Next',
            btnCloseEsc: 'Close (Esc)',
            statToday: 'Applied Today',
            statTotal: 'Total Applied',
            statAdvance: 'Auto Advances',
            tabSettings: 'Settings',
            tabBatch: 'Cruise',
            tabLedger: 'Ledger',
            tabHelp: 'Help',

            optEnabledTitle: 'Zero-Flicker Auto "Stay on Page"',
            optEnabledDesc: '100% native channel; hides greeting popup pre-paint without blocking captchas/limits',
            optAutoAdvanceTitle: 'Auto-Advance to Next Job',
            optAutoAdvanceDesc: 'Smoothly selects and centers the next card after delivery is confirmed',
            optPacingTitle: 'Auto-Advance Pacing',
            optPacingDesc: 'Brief confirmation pause so you can verify each apply clearly',
            optPacingInstant: 'Instant',
            optPacingSmooth: 'Smooth',
            optPacingRelaxed: 'Relaxed',
            optSkipAppliedTitle: 'Skip Already-Applied Jobs',
            optSkipAppliedDesc: 'Automatically bypass jobs already recorded in your ledger or page',
            optResetScrollTitle: 'Auto-Scroll JD to Top',
            optResetScrollDesc: 'Start every next job cleanly from its title, salary, and top lines',
            optAutoLoadMoreTitle: 'Auto-Load More at List End',
            optAutoLoadMoreDesc: 'Trigger native lazy-loading when nearing the bottom of the job list',
            optMarkCardTitle: 'Show "Applied" Badge on Cards',
            optMarkCardDesc: 'Spot contacted jobs at a glance in the left-side card list',
            optShowToastTitle: 'Corner Toast Notices (Chat / Back)',
            optShowToastDesc: 'Unobtrusive glass toast (pauses on hover); turn off for pure silence',
            optToastPosTitle: 'Toast Position',
            optToastPosBR: 'Bottom-R',
            optToastPosTR: 'Top-R',
            optToastPosBC: 'Center',
            optShiftBypassTitle: 'Shift + Click Direct Chat',
            optShiftBypassDesc: 'Hold Shift when clicking Apply to keep the native dialog and chat immediately',
            optHotkeysTitle: 'Conflict-Free Keyboard Flow',
            optHotkeysDesc: 'J/→ Next · K/← Prev · Enter/D Apply · S Save (never hijacks JD scrolling)',
            optDockTitle: 'Show Floating Capsule Dock',
            optDockDesc: 'When hidden, open anytime via Alt+B or Tampermonkey menu',
            optUiLangTitle: 'Interface Language',
            optUiLangDesc: 'Auto follows your browser / OS language',
            optLangAuto: 'Auto',

            btnStartBatch: 'Start Batch Cruise from Current Job',
            btnPause: 'Pause',
            btnResumeCruise: 'Resume',
            btnStopEsc: 'Stop (Esc)',
            optBatchMaxTitle: 'Jobs per Round',
            optBatchMaxDesc: 'Stops or reloads for the next round once reached',
            optBatchMaxUnit: '{n}',
            optBatchRoundsTitle: 'Auto-Reload Rounds',
            optBatchRoundsDesc: 'When >1, reloads after each round for fresh recommendations',
            optBatchRoundUnit: '{n}×',
            optBatchCooldownTitle: 'Between-Round Cooldown',
            optBatchCooldownDesc: 'Safety buffer after reload & tab restore (press Esc to cancel)',
            optBatchCooldownUnit: '{n}s',
            optBatchRestoreTabTitle: 'Auto-Restore Tab & City After Reload',
            optBatchRestoreTabDesc: 'Prevents reset to "Recommended" or "Nationwide" — restores tab & city before resuming',
            optBatchSpeedTitle: 'Humanized Pacing',
            optBatchSpeedDesc: 'Double-jitter delay (Safe 3.5–6.8s · Balanced 2.2–4.2s · Fast 1.3–2.4s) + natural breaks',
            optSpeedSafe: 'Safe',
            optSpeedBalanced: 'Balanced',
            optSpeedFast: 'Fast',
            optSkipZombieTitle: 'Skip Inactive HRs',
            optSkipZombieDesc: 'Bypass HRs inactive for 6+ months / last year',
            optStrictHrTitle: 'Active HRs This Week Only',
            optStrictHrDesc: 'Stricter filter: Online / Just now / Today / Yesterday / 3d / This week only',
            optDedupeCompTitle: 'Deduplicate Company Daily',
            optDedupeCompDesc: 'Apply to at most 1 job per company per day/run',
            optPauseHiddenTitle: 'Auto-Pause on Tab Switch',
            optPauseHiddenDesc: 'Pauses when switching tabs/minimizing and resumes on return',
            optSimReadTitle: 'Simulate Reading JD',
            optSimReadDesc: 'Gently scrolls JD before applying (human-like + gives time to press Esc)',
            optMatchJdTitle: 'Blacklist Deep-Scan Full JD',
            optMatchJdDesc: 'Scans title, company, tags, and full JD body to catch hidden blocked keywords',
            optIncludeJdTitle: 'Whitelist Also Scans JD (Loose)',
            optIncludeJdDesc: 'Off by default = strict job-title matching; turn on to also match JD body',
            lblWhitelist: 'Required Keywords (Whitelist · Job Title Only by Default)',
            phWhitelist: 'Optional, e.g. 前端, 后端, 产品, AI (comma/space separated; matches any)',
            lblBlacklist: 'Blocked Keywords (Blacklist · Title / Company / Tags / JD)',
            phBlacklist: 'e.g. 外包, 驻场, 电销, 高提成, 客服 (skips on match)',
            btnKwSelfCheck: '🔍 Test Current Job (Inspect JD Capture & Filter Verdict)',
            kwCheckPass: '✅ Verdict: Current job [WILL APPLY]',
            kwCheckBlock: '⛔ Verdict: Current job [WILL SKIP] → {reason}',
            kwCheckJobLine: 'Current Job: {title} | {company}',
            kwCheckRuleLine: 'Active Rules: Whitelist {inc} ({incScope}) · Blacklist {exc} ({excScope})',
            kwCheckJdLine: 'Captured JD: {len} chars (Source: {src})',
            kwCheckSnippetLine: 'JD Preview: {snippet}',
            kwCheckNoJdHint: '(No JD captured — select a job card on the left first)',
            kwCheckListLine: 'Left List Quick Scan ({total} cards): {excHits} blacklist title/tag hits{incSuffix}',
            kwCheckListIncSuffix: ' · {miss} whitelist title misses',

            histSearchPlaceholder: 'Search applied title / company / city...',
            histFilterToday: 'Today',
            histFilterAll: 'All',
            histEmptySearch: 'No matching applications found',
            histEmptyToday: 'No applications today yet — click "Apply" on BOSS to begin',
            histEmptyAll: 'No application history yet',
            histBtnChat: 'Chat',
            histBtnJobTitle: 'Open job details',
            btnExportCsv: 'Export CSV (Excel)',
            btnClearLedger: 'Clear Local Ledger',
            confirmClearLedger: 'Clear all {count} local ledger records? (BOSS chat history is untouched)',
            toastLedgerCleared: 'Local application ledger cleared',
            csvHeaderTime: 'Applied At',
            csvHeaderTitle: 'Job Title',
            csvHeaderCompany: 'Company',
            csvHeaderSalary: 'Salary',
            csvHeaderCity: 'City',
            csvHeaderHr: 'HR',
            csvHeaderJobUrl: 'Job URL',
            csvHeaderChatUrl: 'Chat URL',
            csvFilename: 'BOSS-Zhipin-Applications-{date}.csv',
            toastCsvExported: 'Exported {count} application records to CSV',
            jsonFilename: 'BOSS-Zhipin-Backup-{date}.json',
            toastJsonExported: 'Exported full JSON backup',

            kbdApplyDesc: 'Native "Apply" & auto-advance to next job',
            kbdNextDesc: 'Skip current job & move to next',
            kbdPrevDesc: 'Move back to previous job',
            kbdFavDesc: 'Native favorite / unfavorite current job',
            kbdShiftKey: 'Shift + Click',
            kbdShiftDesc: 'Allow native popup & jump straight to chat',
            kbdEscDesc: 'Emergency stop Batch Cruise / close panel',
            kbdPanelDesc: 'Toggle this control panel',
            btnExportJson: 'Export Full Backup',
            btnResetConfig: 'Reset Defaults',
            toastConfigReset: 'Restored recommended default settings',

            diagRouteSplit: 'Split-view job list (all features ready)',
            diagRouteDetail: 'Standalone job detail page (auto-stay ready)',
            diagRouteOther: 'List / other page',
            diagLineRoute: 'Route Mode: {mode}',
            diagNone: 'None',
            diagLineTabs: 'Detected Expect/Industry Tabs ({count}): {list}',
            diagCityFiltered: '{city} (auto-kept across reload rounds)',
            diagCityDefault: 'No city locked (default)',
            diagCityNotFound: 'City bar not detected',
            diagLineCity: 'Detected City Filter: {status}',
            diagBtnDetected: 'Detected',
            diagBtnSelectJob: 'Select a job',
            diagJdCount: '{len} chars ({src})',
            diagJdMissing: 'Not captured (select a job first)',
            diagLineCards: 'Left Cards: {cards} · Chat Btn: {btn} · JD Body: {jd}',
            diagScopeTitleJd: 'Title+JD',
            diagScopeTitleOnly: 'Title only',
            diagScopeWithJd: 'incl. JD',
            diagLineKw: 'Keywords: Whitelist {inc} ({incScope}) · Blacklist {exc} ({excScope})',
            diagLineNet: 'Passive Network Probe: {lists} list captures · {adds} apply confirmations',
            diagLearnedDefault: 'Default (official greet dialog + text check)',
            diagLineLearned: 'Learned Dialog Selector: {sel}',
            diagLineSafety: 'Safety Breaker Triggers: {count} (100% auto-passthrough for captcha/limits)',

            menuOpenPanel: '⚙️ Open BOSS Quick Apply Panel (Alt+B)',
            menuStopBatch: '⏹️ Emergency Stop Batch Cruise (Esc)',
            menuOpenBatch: '🚀 Open Humanized Batch Cruise',
            menuAutoStayOn: '🟢 Zero-Flicker Auto-Stay: ON (Click to Pause)',
            menuAutoStayOff: '⚪ Zero-Flicker Auto-Stay: PAUSED (Click to Enable)',
            toastMenuStayOn: 'Zero-flicker auto-stay enabled',
            toastMenuStayOff: 'Auto-stay paused',
            menuAutoAdvanceOn: '⚡ Auto-Advance Next Job: ON',
            menuAutoAdvanceOff: '⏸️ Auto-Advance Next Job: OFF',
            toastMenuAdvanceOn: 'Enabled: Auto-advance to next job',
            toastMenuAdvanceOff: 'Disabled: Stay on page only',
            menuOpenLedger: '📋 View Application Ledger / Export CSV',
            menuHideDock: '👁️ Hide Floating Capsule Dock',
            menuShowDock: '👁️ Show Floating Capsule Dock',
            menuCheckUpdates: '🔄 Check for Updates',
            updateChecking: 'Checking GitHub for updates...',
            updateUpToDate: 'Already up to date (v{ver})',
            updateAvailableTitle: 'New version v{latest} available',
            updateAvailableSub: 'Current v{current} → Click Update Now to install',
            updateActionNow: 'Update Now',
            updateActionGitHub: 'GitHub',
            updateFailed: 'Update check failed (network error or timeout)',
            updateUnsupported: 'Userscript manager does not support update checks',
        },
        zh: {
            timeJustNow: '刚刚',
            timeMinsAgo: '{n} 分钟前',
            timeHoursAgo: '{n} 小时前',
            jobUnnamed: '未命名岗位',
            jobCurrentFallback: '当前岗位',
            jobUnknown: '未知岗位',
            labelEmpty: '空',
            labelCurrentTab: '当前标签',
            labelCurrentList: '当前列表',
            labelDefaultList: '默认列表',
            labelRecDefault: '推荐/默认',
            labelCitySuffix: ' · 地点「{city}」',
            labelTabPrefix: '标签：{tab}',
            labelCityPrefix: '地点：{city}',
            labelPrevAppliedTotal: '前序累计已投 {count} 岗',
            labelLockTab: '标签「{tab}」',
            labelLockCity: '地点「{city}」',
            labelLockHint: '锁定{locked} · ',
            labelUnidentifiedJob: '未识别',
            labelUnidentifiedCompany: '未识别公司',

            descSrcDom: 'DOM正文',
            descSrcSemantic: '语义区块',
            descSrcFallback: '结构兜底',
            descSrcApi: '被动接口',
            descSrcNone: '未抓到',

            cardBadgeText: '已投',
            cardBadgeTitle: '已通过 BOSS 极速原生海投引擎发送招呼语',

            errPlatformStatusCode: '平台返回状态码 {code}',
            errPlatformLimitOrVerify: '检测到平台验证或沟通限制',
            errApplyConfirmTimeout: '投递确认超时',
            errApplyTimeoutWait: '超时未收到平台投递确认',
            errNativeClickFailed: '触发原生点击失败',
            errUnknownRuntime: '未知运行时异常',
            toastBreakerBatchTitle: '批量巡航已熔断急停 · 请处理官方提示',
            toastBreakerManualTitle: '已自动暂停 · 请查看官方提示',
            toastBreakerDefaultSub: '检测到平台验证或沟通限制，已原样保留弹窗',

            logQuotaDismissed: '已自动确认官方提醒（剩余 {remaining} 次机会）',
            logQuotaDismissedSub: '今日已与 {used} 位 BOSS 沟通',
            toastQuotaTitle: '官方提醒：今日已沟通 {used} 位 · 还剩 {remaining} 次',
            toastQuotaSub: '已自动点击「好」继续，无须手动干预',

            toastAppliedTitle: '已投 · {title}',
            toastDailyWarnSub: '今日已投 {count} 个，注意平台日上限',
            toastBatchProgressRound: '第{cur}/{total}轮 · {done}/{max}',
            toastBatchProgressSingle: '批量巡航 {done}/{max}',
            toastStayedAndAdvancing: '已留此页 · 自动切下一岗',
            toastStayedSilently: '已静默留在此页',
            toastBtnRewind: '回看',
            toastBtnChat: '去沟通',

            toastFirstJob: '已经是当前列表第 1 个岗位',
            toastNextPage: '本页已刷完 · 正在前往下一页',
            toastListEndTitle: '当前列表已全部刷完',
            toastListEndSubSkipped: '后面暂无未投递岗位，可调整筛选条件继续海投',
            toastListEndSubEnd: '已到达列表末尾',
            toastShiftBypassTitle: 'Shift 直达模式 · 已放行原生弹窗',
            toastShiftBypassSub: '本次投递不会自动切走，可直接进入聊天',
            toastNoChatBtnFound: '未找到当前岗位的沟通按钮',
            toastAlreadyChattedNext: '该岗位已沟通过 · 自动滑向下一岗',
            toastAlreadyChatted: '该岗位已沟通过',
            toastAutoAdvanceOn: '已开启：投完自动滑向下一岗',
            toastAutoAdvanceOff: '已切换：仅静默留在此页（不自动切岗）',

            errCityBtnNotFound: '未检测到页面地点筛选按钮',
            errCityPanelOpenFailed: '未能打开官方城市选择面板',
            errCityNotFoundInPanel: '城市面板中未找到「{city}」',
            errCityConfirmFailed: '未能确认地点切换回「{city}」',
            errCityRestoreFallback: '未能还原地点「{city}」',
            errModalAfterReload: '刷新后检测到弹窗：{reason}',
            errModalSwitchingTab: '切换标签时检测到弹窗：{reason}',
            errModalPrefix: '检测到弹窗：{reason}',
            errModalBeforeApply: '投递前检测到弹窗：{reason}',
            errModalDetected: '检测到官方弹窗/验证',
            errNoJobListAfterReload: '刷新后未检测到职位列表',
            errTabNotFound: '未找到「{tab}」标签，已安全停止防止误投',
            errTabSwitchVerifyFailed: '未能确认切回「{tab}」，已安全停止',
            errFilterParamsLost: '切回标签后网址筛选条件丢失，已自动停机保护',
            errEmptyRound: '整页已无可投递的新岗位，避免无意义重复刷新',
            errConsecutiveErrors: '连续 3 次未收到成功确认，为防风控已自动停止',

            phaseHumanRest: '拟人休整',
            phaseSyncingCard: '切岗同步中',
            phaseVisualCheck: '目视核验中',
            phasePausedHidden: '切页自动暂停',
            phasePausedManual: '已暂停',
            phaseResuming: '恢复巡航中',
            phaseRestoreCity: '还原地点「{city}」',
            phaseRestoreTab: '核验并归位「{tab}」',
            phaseReloadRelay: '刷新接力第{next}轮',
            phaseRelayWaitMount: '第{cur}/{total}轮·等待页面加载',
            phaseRoundCooldown: '第{cur}轮冷却',
            phaseLoadingMore: '触底拉取更多岗位',
            phaseRoundStarting: '第{cur}/{total}轮启动',
            phaseBatchStarting: '启动巡航中',
            phaseWaitNewList: '等待新列表加载',
            phaseWaitNextPage: '等待下一页加载',
            phaseSwitchingNext: '切换下一岗',
            phaseFiltering: '智能筛选中',
            phaseSkipping: '跳过中',
            phaseSendingGreet: '发送原生打招呼',
            phaseRetryingAfterQuota: '确认提醒后重试',
            phaseQuotaDismissed: '已确认官方提醒',
            phaseErrorCooldown: '异常缓冲',
            phaseRunning: '运行中',

            skipNoChatBtn: '未检测到沟通按钮',
            skipBtnDisabled: '按钮已禁用',
            skipAlreadyChatted: '已沟通过',
            skipBtnAbnormal: '按钮状态异常({text})',
            skipLedgerApplied: '历史账本已投',
            skipSameCompanyToday: '今日已投过同公司({company})',
            skipBlacklistedHeader: '标题/标签命中黑名单「{kw}」',
            skipJdUnloadedSafe: 'JD正文未加载完成，安全跳过防漏筛',
            skipBlacklistedJd: 'JD正文命中黑名单「{kw}」',
            skipWhitelistTitleMiss: '岗位标题未命中必含词',
            skipJdUnloadedWhitelist: 'JD正文未加载完成，无法核验必含词',
            skipWhitelistFullMiss: '标题与JD正文均未命中必含词',
            skipZombieHr: '僵尸HR({activeDesc})',
            skipLowActivityHr: '活跃度偏低({activeDesc})',
            skipBtnStateChanged: '按钮状态已变更',
            skipSelectionChanged: '选中岗位已变动，防止错投',

            logPausedHidden: '检测到切换标签页，已自动暂停',
            logPausedManual: '已手动暂停巡航',
            logResumedVisible: '返回页面，自动恢复巡航',
            logResumedManual: '已恢复批量巡航',
            batchSummaryMultiRound: '共 {cur}/{total} 轮 · 累计投递 {totalApplied} 个（本轮 {roundApplied} 个 · 跳过 {totalSkipped} 个）',
            batchSummarySingleRound: '成功投递 {applied} 个 · 跳过 {skipped} 个',
            stopTitleManual: '批量巡航已停止',
            stopTitleEsc: '已急停 (Esc) · 批量巡航结束',
            stopTitleCompletedMulti: '全部 {total} 轮批量巡航圆满完成',
            stopTitleCompletedSingle: '本轮批量巡航圆满完成',
            stopTitleBreaker: '风控熔断 · 批量巡航已自动急停',
            stopTitleListEnd: '列表已全部巡航完毕',
            stopTitleEmptyRound: '本轮无可投新岗位，已自动停止防空转',
            stopTitleTabRestoreFailed: '未找到原期望标签，已安全停止（防误投推荐页）',
            stopTitleCityRestoreFailed: '未能还原原地点筛选，已安全停止（防地点错乱）',
            stopTitleFilterLost: '检测到筛选条件变动，已安全停止防误投',
            stopTitleConsecutiveErrors: '连续异常自动保护停止',
            stopTitleRouteChanged: '已离开职位列表，巡航自动停止',
            stopTitleDefault: '批量巡航已结束',
            stopToastSubWithMsg: '{msg}（{summary}）',
            logRoundComplete: '第 {cur}/{total} 轮完成（投递 {applied} 个）',
            logRoundCompleteSub: '4秒后自动刷新并切回「{tab}」{citySuffix}开启第 {next} 轮',
            toastNextRoundTitle: '第 {cur}/{total} 轮完成 · 准备刷新下一轮',
            toastNextRoundSub: '4秒后自动刷新并归位「{tab}」{citySuffix}（按 Esc 可取消）',
            logRelayResumed: '刷新接力成功 · 准备第 {cur}/{total} 轮',
            logNoMultiTabBar: '当前页面无多标签栏，继续在默认「推荐」流巡航',
            logTabAlreadyAligned: '已确认位于「{tab}」',
            logTabRestored: '已精准切回「{tab}」',
            logTabAlignedSub: '标签与列表已对齐',
            logCityRestored: '已精准还原地点「{city}」',
            logCityRestoredSub: '列表已同步刷新',
            toastRoundReadyTitle: '第 {cur}/{total} 轮就绪 · 已归位「{tab}」{citySuffix}',
            toastRoundReadySub: '护号冷却 {sec} 秒后自动继续投递（按 Esc 可随时取消）',
            toastBatchSplitOnlyTitle: '请在 BOSS直聘 职位列表页开启批量巡航',
            toastBatchSplitOnlySub: '当前仅支持 BOSS直聘 左右分屏职位列表页',
            toastNoJobList: '未检测到左侧岗位列表，请等待页面加载完成',
            toastCloseModalFirst: '请先关闭当前页面弹窗/验证后再启动巡航',
            logBatchStarted: '{roundTag}启动巡航（本轮上限 {max} 岗）',
            logBatchStartedSub: '{tabHint}按 Esc 随时即时急停',
            logPageFinishedNext: '本页已巡航完，自动翻到下一页',
            logDetailTimeoutSkip: '详情加载超时，安全跳过',
            logSkippedJob: '跳过 · {title}',
            logBatchApplied: '已投 ({done}/{max}) · {title}',
            logUnconfirmedDelivery: '未确认送达 · {title}',
            logConsecutiveErrorsSub: '连续异常 {count}/3',
            logSyncedTabSwitch: '已同步切换目标标签 → 「{tab}」',
            logSyncedCitySwitch: '已同步切换锁定地点 → 「{city}」',
            logClearedCityLock: '已取消地点锁定',
            logRescanFromTop: '将从新列表首条继续巡航',
            batchRoundPrefix: '第{cur}/{total}轮 · ',
            batchLogEmpty: '尚未启动巡航 · 每条投递与跳过原因都将透明显示在此',

            dockTitleIdle: '海投',
            dockTitleCruise: '巡航',
            dockTitleCruiseRound: '巡航 {cur}/{total}轮',
            dockTitlePaused: '暂停',
            dockTitlePausedRound: '暂停 {cur}/{total}轮',
            dockPhaseSec: '{phase} {sec}秒',
            dockAdvanceTitleOn: '投完自动下一岗：已开启（点击切换）',
            dockAdvanceTitleOff: '投完自动下一岗：已关闭（点击切换）',
            dockAdvanceToggleTitle: '切换「投完自动滑到下一岗」',
            dockBatchStartTitle: '打开「批量巡航」配置与一键启动',
            dockBatchPauseToggleTitle: '暂停 / 继续批量巡航',
            dockPauseBatchTitle: '暂停批量巡航',
            dockResumeBatchTitle: '恢复批量巡航',
            dockBatchStopTitle: '紧急停止批量巡航 (Esc)',
            dockPanelTitle: '打开 BOSS 极速海投控制台 (Alt+B)',

            batchStatusReady: '就绪',
            batchStatusRunningSec: '{prefix}{phase}（{sec}秒）',
            batchStatusRunning: '{prefix}{phase}',
            batchStatusPausedHidden: '已暂停（切换标签页保护）',
            batchStatusPausedManual: '已手动暂停',
            batchStatusIdleMulti: '计划 {rounds} 轮 × {max} 岗（刷新归位「{tab}」{cityTag}）',
            batchStatusIdleSingle: '锁定「{tab}」{cityTag} · 100% 原生通道',
            batchKwBlockedTag: '（词拦{count}）',
            batchProgressInit: '已投 0/{max}',
            batchProgressMulti: '本轮 {done}/{max} · 累计 {totalDone}{kwTag}',
            batchProgressSingle: '已投 {done}/{max} · 跳过 {skipped}{kwTag}',

            panelTitle: 'BOSS 极速原生海投引擎 v{version}',
            panelSub: '100% 原生通道 · 零闪烁留页 · 自动下一岗',
            btnCloseEsc: '关闭 (Esc)',
            statToday: '今日投递',
            statTotal: '累计投递',
            statAdvance: '自动连滑',
            tabSettings: '设置',
            tabBatch: '批量',
            tabLedger: '账本',
            tabHelp: '帮助',

            optEnabledTitle: '零闪烁自动「留在此页」',
            optEnabledDesc: '100% 走原生沟通渠道，首帧前隐形关闭成功弹窗，不误吞验证码/上限',
            optAutoAdvanceTitle: '投完自动丝滑滑到下一岗',
            optAutoAdvanceDesc: '确认送达后自动选中左侧下一张卡片、居中跟滚并继续浏览',
            optPacingTitle: '切下一岗确认节奏',
            optPacingDesc: '留出极短视觉确认，避免恍惚没看清是否投出',
            optPacingInstant: '极速',
            optPacingSmooth: '丝滑',
            optPacingRelaxed: '从容',
            optSkipAppliedTitle: '智能跳过已投岗位',
            optSkipAppliedDesc: '自动滑向下一岗时，自动绕开此前已经投递过的岗位',
            optResetScrollTitle: '切岗后右侧 JD 自动回顶',
            optResetScrollDesc: '无缝从新岗位的标题、薪资和第一行描述看起',
            optAutoLoadMoreTitle: '触底自动预拉更多岗位',
            optAutoLoadMoreDesc: '快刷到左侧列表末尾时自动触发原生懒加载不断档',
            optMarkCardTitle: '左侧卡片显示「已投」微标',
            optMarkCardDesc: '一眼分辨列表里哪些岗位已经打过招呼',
            optShowToastTitle: '极轻角落微提示（含去沟通/回看）',
            optShowToastDesc: '不遮挡视线，悬停暂停；关闭即纯静默无提示模式',
            optToastPosTitle: '微提示停靠位置',
            optToastPosBR: '右下',
            optToastPosTR: '右上',
            optToastPosBC: '底中',
            optShiftBypassTitle: 'Shift + 点击临时直达聊天',
            optShiftBypassDesc: '遇到特别心仪的岗位，按住 Shift 点沟通可保留原弹窗',
            optHotkeysTitle: '开启零冲突键盘流',
            optHotkeysDesc: 'J/→ 跳过 · K/← 回看 · Enter/D 投递 · S 收藏（不抢 JD 上下滚动）',
            optDockTitle: '显示左下角极简悬浮胶囊',
            optDockDesc: '关闭后仍可随时按 Alt+B 或通过油猴菜单打开控制台',
            optUiLangTitle: '界面语言',
            optUiLangDesc: '跟随系统将自动匹配浏览器或系统默认语言',
            optLangAuto: '跟随系统',

            btnStartBatch: '从当前岗位开始批量巡航',
            btnPause: '暂停',
            btnResumeCruise: '继续巡航',
            btnStopEsc: '急停 (Esc)',
            optBatchMaxTitle: '每轮投递数量',
            optBatchMaxDesc: '每轮投满后自动收工或刷新接力下一轮',
            optBatchMaxUnit: '{n}岗',
            optBatchRoundsTitle: '自动刷新轮数',
            optBatchRoundsDesc: '>1 轮时每轮结束自动刷新页面拉新推荐流并接力续投',
            optBatchRoundUnit: '{n}轮',
            optBatchCooldownTitle: '轮间护号冷却',
            optBatchCooldownDesc: '刷新切回原标签后的缓冲休息时间（期间随时可 Esc 取消）',
            optBatchCooldownUnit: '{n}秒',
            optBatchRestoreTabTitle: '刷新后自动归位原标签与地点',
            optBatchRestoreTabDesc: '解决刷新跳回「推荐」或地点变回「全国」：自动切回原标签与城市再续投',
            optBatchSpeedTitle: '拟人随机节拍',
            optBatchSpeedDesc: '双随机抖动 + 每 6~8 岗自动长停顿，绝非机器人等距点击',
            optSpeedSafe: '护号(3.5-6.8秒)',
            optSpeedBalanced: '平衡',
            optSpeedFast: '快速',
            optSkipZombieTitle: '跳过僵尸 HR',
            optSkipZombieDesc: '自动绕开「半年前活跃 / 年前活跃」等长期不登录的岗位',
            optStrictHrTitle: '仅投本周内活跃 HR',
            optStrictHrDesc: '更严格筛选：只投在线/刚刚/今日/昨日/3日内/本周活跃的 HR',
            optDedupeCompTitle: '今日同公司去重',
            optDedupeCompDesc: '同一家公司今日/本轮只投 1 个岗位，防止连轰同一家 HR',
            optPauseHiddenTitle: '切换标签页自动暂停',
            optPauseHiddenDesc: '切去别的页面时自动暂停巡航，切回来自动续跑（防后台撞验证）',
            optSimReadTitle: '拟人轻滚右侧 JD',
            optSimReadDesc: '投递前轻扫一下 JD（更像真人，且留给你一眼看清按 Esc 拦截的机会）',
            optMatchJdTitle: '黑名单深度扫描职位描述（JD 正文）',
            optMatchJdDesc: '开启后黑名单同时扫描标题、公司、标签与完整 JD 正文，精准拦截正文里隐藏的屏蔽词',
            optIncludeJdTitle: '白名单同时扫描 JD 正文（宽松模式）',
            optIncludeJdDesc: '默认关闭＝白名单严格只匹配「岗位标题」更精准；开启后正文里出现必含词也会放行',
            lblWhitelist: '必含关键词（白名单 · 默认仅匹配岗位标题）',
            phWhitelist: '留空不限，例：前端, 后端, 运营, 架构（默认严格匹配岗位标题，命中任意即投）',
            lblBlacklist: '屏蔽关键词（黑名单 · 标题 / 公司 / 标签 / JD正文）',
            phBlacklist: '例：外包, 驻场, 电销, 高提成, 客服（标题/公司/标签/JD正文命中即跳过）',
            btnKwSelfCheck: '🔍 实测当前岗位（深度透视 JD 抓取与关键词命中结果）',
            kwCheckPass: '✅ 实测判定：当前岗位【会投递】',
            kwCheckBlock: '⛔ 实测判定：当前岗位【会跳过】→ {reason}',
            kwCheckJobLine: '当前岗位：{title} ｜ {company}',
            kwCheckRuleLine: '生效规则：白名单 {inc} 词（{incScope}） · 黑名单 {exc} 词（{excScope}）',
            kwCheckJdLine: '抓到 JD 正文：{len} 字（来源：{src}）',
            kwCheckSnippetLine: '正文预览：{snippet}',
            kwCheckNoJdHint: '（未抓到正文，请先点选左侧任意一个岗位）',
            kwCheckListLine: '左侧列表快检 ({total} 张)：仅标题/公司/标签即命中黑名单 {excHits} 张{incSuffix}',
            kwCheckListIncSuffix: ' · 标题不符白名单 {miss} 张',

            histSearchPlaceholder: '搜索已投职位 / 公司 / 城市...',
            histFilterToday: '今日',
            histFilterAll: '全部',
            histEmptySearch: '未找到匹配的投递记录',
            histEmptyToday: '今天还没有投递记录，点击「立即沟通」开始丝滑海投吧',
            histEmptyAll: '暂无投递记录',
            histBtnChat: '沟通',
            histBtnJobTitle: '查看岗位详情',
            btnExportCsv: '导出表格（Excel 可用）',
            btnClearLedger: '清空本地账本',
            confirmClearLedger: '确定清空全部 {count} 条本地投递账本记录吗？（不会影响 BOSS 聊天记录）',
            toastLedgerCleared: '已清空本地投递账本',
            csvHeaderTime: '投递时间',
            csvHeaderTitle: '职位名称',
            csvHeaderCompany: '公司名称',
            csvHeaderSalary: '薪资',
            csvHeaderCity: '城市',
            csvHeaderHr: 'HR',
            csvHeaderJobUrl: '岗位链接',
            csvHeaderChatUrl: '沟通链接',
            csvFilename: 'BOSS直聘投递记录-{date}.csv',
            toastCsvExported: '已导出 {count} 条投递记录表格',
            jsonFilename: 'BOSS直聘海投备份-{date}.json',
            toastJsonExported: '已导出完整数据备份',

            kbdApplyDesc: '原生「立即沟通」并自动滑向下一岗',
            kbdNextDesc: '跳过当前岗位，滑向下一岗',
            kbdPrevDesc: '滑回上一岗重新查看',
            kbdFavDesc: '原生收藏 / 取消收藏当前岗位',
            kbdShiftKey: 'Shift + 点击',
            kbdShiftDesc: '临时放行原弹窗，直接进入聊天',
            kbdEscDesc: '批量巡航中即时急停 / 关闭面板',
            kbdPanelDesc: '呼出 / 收起本控制台',
            btnExportJson: '导出完整备份',
            btnResetConfig: '恢复默认配置',
            toastConfigReset: '已恢复推荐默认配置',

            diagRouteSplit: '左右分屏列表页（全功能就绪）',
            diagRouteDetail: '独立职位详情页（原生留页就绪）',
            diagRouteOther: '列表/其他页',
            diagLineRoute: '当前路由模式：{mode}',
            diagNone: '无',
            diagLineTabs: '识别到期望/行业标签 ({count})：{list}',
            diagCityFiltered: '{city}（多轮刷新自动保持）',
            diagCityDefault: '未指定城市（默认）',
            diagCityNotFound: '未检测到地点栏',
            diagLineCity: '识别到地点筛选：{status}',
            diagBtnDetected: '已识别',
            diagBtnSelectJob: '待选中岗位',
            diagJdCount: '{len} 字（{src}）',
            diagJdMissing: '未抓到（请先选中一个岗位）',
            diagLineCards: '检测到左侧岗位卡片：{cards} 张 · 原生沟通按钮：{btn} · 当前 JD 正文：{jd}',
            diagScopeTitleJd: '标题+JD',
            diagScopeTitleOnly: '仅标题',
            diagScopeWithJd: '含JD正文',
            diagLineKw: '关键词筛选：白名单 {inc} 词（{incScope}）· 黑名单 {exc} 词（{excScope}）',
            diagLineNet: '被动网络探测：列表捕获 {lists} 次 · 投递确认 {adds} 次',
            diagLearnedDefault: '默认（官方打招呼弹窗 + 文案双核验）',
            diagLineLearned: '已学习弹窗特征：{sel}',
            diagLineSafety: '安全熔断保护触发：{count} 次（验证码/上限 100% 自动放行）',

            menuOpenPanel: '⚙️ 打开 BOSS 极速海投控制台 (Alt+B)',
            menuStopBatch: '⏹️ 紧急停止批量巡航 (Esc)',
            menuOpenBatch: '🚀 打开安全拟人批量巡航面板',
            menuAutoStayOn: '🟢 零闪烁自动留页：已开启（点击暂停）',
            menuAutoStayOff: '⚪ 零闪烁自动留页：已暂停（点击开启）',
            toastMenuStayOn: '已开启零闪烁自动留页',
            toastMenuStayOff: '已暂停自动留页',
            menuAutoAdvanceOn: '⚡ 投完自动滑到下一岗：已开启',
            menuAutoAdvanceOff: '⏸️ 投完自动滑到下一岗：已关闭',
            toastMenuAdvanceOn: '已开启：投完自动下一岗',
            toastMenuAdvanceOff: '已关闭：仅静默留页',
            menuOpenLedger: '📋 查看投递账本 / 导出表格',
            menuHideDock: '👁️ 隐藏左下角悬浮胶囊',
            menuShowDock: '👁️ 显示左下角悬浮胶囊',
            menuCheckUpdates: '🔄 检查更新',
            updateChecking: '正在检查 GitHub 最新版本…',
            updateUpToDate: '当前已是最新版本（v{ver}）',
            updateAvailableTitle: '发现新版本 v{latest}',
            updateAvailableSub: '当前 v{current} → 点击立即更新触发管理器安装',
            updateActionNow: '立即更新',
            updateActionGitHub: '打开 GitHub',
            updateFailed: '检查更新失败（网络异常或超时）',
            updateUnsupported: '当前脚本管理器不支持在线检查更新',
        },
    });

    function detectSystemLocale() {
        try {
            const rawList = [];
            if (Array.isArray(navigator.languages)) rawList.push(...navigator.languages);
            if (navigator.language) rawList.push(navigator.language);
            if (navigator.userLanguage) rawList.push(navigator.userLanguage);
            for (const raw of rawList) {
                const tag = String(raw || '').trim().toLowerCase();
                if (!tag) continue;
                return tag.startsWith('zh') ? 'zh' : 'en';
            }
        } catch (_) { }
        return 'en';
    }

    function resolveUiLocale() {
        if (config && (config.uiLang === 'en' || config.uiLang === 'zh')) return config.uiLang;
        return detectSystemLocale();
    }

    function t(key, vars = null) {
        const lang = resolveUiLocale();
        const dict = I18N[lang] || I18N.en;
        let str = Object.prototype.hasOwnProperty.call(dict, key)
            ? dict[key]
            : (Object.prototype.hasOwnProperty.call(I18N.en, key) ? I18N.en[key] : key);
        if (vars && typeof vars === 'object') {
            for (const [k, v] of Object.entries(vars)) {
                str = str.replaceAll(`{${k}}`, v === null || v === undefined ? '' : String(v));
            }
        }
        return str;
    }

    function formatDescSource(srcKey) {
        if (srcKey === 'dom_body') return t('descSrcDom');
        if (srcKey === 'semantic_block') return t('descSrcSemantic');
        if (srcKey === 'structural_fallback') return t('descSrcFallback');
        if (srcKey === 'passive_api') return t('descSrcApi');
        return t('descSrcNone');
    }

    function isFallbackJobTitle(title) {
        const s = compactText(title);
        if (!s) return true;
        return s === compactText(I18N.zh.jobCurrentFallback) || s === compactText(I18N.en.jobCurrentFallback);
    }

    const MAX_HISTORY = 2000;
    const MAX_JOB_CACHE = 2500;
    const STEALTH_ARM_TIMEOUT_MS = 4800;
    const NO_DIALOG_FALLBACK_MS = 520;
    const LOAD_MORE_WAIT_MS = 1800;
    const DUPLICATE_CLICK_GUARD_MS = 950;
    const TOAST_DURATION_MS = 2800;

    // 文案识别正则（严格白名单 + 异常风控黑名单优先）
    const APPLY_BTN_TEXT_RE = /^(?:立即沟通|跟他聊聊|立即打招呼|打招呼)$/;
    const CONTINUED_CHAT_TEXT_RE = /(?:继续沟通|查看沟通|去沟通|已沟通)/;
    const STAY_BTN_TEXT_RE = /^(?:留在此页|留在当前页|留在当前页面|继续浏览)$/;
    const CONTINUE_IN_DIALOG_RE = /^(?:继续沟通|立即沟通|去沟通|进入聊天)$/;
    const GREET_SUCCESS_TEXT_RE = /(?:已向\s*BOSS\s*发送消息|已向BOSS发送|打招呼成功|招呼语已发送|已发送消息|如需修改打招呼内容)/i;
    const DANGER_DIALOG_TEXT_RE = /(?:验证码|滑块|安全验证|旋转图片|点选|点击验证|拼图|人机验证|今日沟通.*上限|沟通次数.*上限|已达上限|达到上限|操作频繁|操作过于频繁|请求频繁|账号异常|异常提醒|风险提示|完善简历|简历不完整|简历尚未完善|附件简历|请先登录|重新登录|停止招聘|职位已关闭|职位不存在|开通VIP|购买畅聊|直豆|实名认证)/i;
    // 官方非阻塞额度提醒（例如「温馨提示：您今天已与120位BOSS沟通，还剩30次沟通机会哦」，严格要求剩余次数 >= 1，绝不碰 0 次上限或验证码）
    const QUOTA_REMINDER_DIALOG_RE = /(?:今天|今日)(?:已与|已沟通|沟通已达)\s*(\d+)\s*(?:位\s*BOSS\s*沟通|位\s*BOSS|次).*?还剩\s*([1-9]\d*)\s*次(?:沟通)?机会/i;
    const QUOTA_REMINDER_OK_BTN_RE = /^(?:好|好的|我知道了|知道了|确定)$/;
    const FAVORITE_BTN_TEXT_RE = /^(?:收藏|已收藏|感兴趣|已感兴趣)$/;
    const HR_ACTIVITY_TEXT_RE = /(?:刚刚活跃|今日活跃|昨日活跃|3日内活跃|本周活跃|本月活跃|2月内活跃|3月内活跃|半年前活跃|年前活跃|在线)/;
    const HR_ZOMBIE_RE = /(?:半年前活跃|年前活跃|超过半年|已停招)/;
    const HR_HOT_ACTIVE_RE = /(?:在线|刚刚活跃|今日活跃|昨日活跃|3日内活跃|本周活跃)/;
    const PUA_GLYPH_RE = /[\uE000-\uF8FF]/;

    // 已知 BOSS 直聘弹窗与列表候选选择器（多重兜底，不依赖脆弱单一类名）
    const KNOWN_GREET_DIALOG_SELECTORS = [
        '.greet-boss-dialog',
        '.boss-popup__wrapper.greet-boss-dialog',
        '.dialog-wrap.greet-boss-dialog',
    ];

    const GENERIC_DIALOG_CANDIDATE_SELECTOR = [
        '.greet-boss-dialog',
        '.boss-popup__wrapper',
        '.boss-dialog__wrapper',
        '.boss-dialog',
        '.boss-layer__wrapper',
        '.dialog-wrap',
        '.dialog-container',
        '.dialog-layer',
        '.dialog-box',
        '.el-dialog__wrapper',
        '.el-message-box__wrapper',
        '.van-dialog',
        '[role="dialog"]',
        '[aria-modal="true"]',
    ].join(', ');

    const JOB_CARD_SELECTORS = [
        '.rec-job-list li.job-card-box',
        '.job-list-container li.job-card-box',
        '.search-job-result li.job-card-box',
        'li.job-card-box',
        '.rec-job-list .job-card-wrap',
        '.job-list-container .job-card-wrap',
        '.job-list-box li.job-card-wrapper',
        'li.job-card-wrapper',
        '.job-card-wrap',
    ];

    const DETAIL_PANEL_SELECTORS = [
        '.job-detail-box',
        '.job-detail-container',
        '.job-detail-wrapper',
        '.job-detail-section',
        '.job-detail',
    ];

    const DETAIL_CHAT_BTN_SELECTORS = [
        '.job-detail-op .op-btn-chat',
        '.job-detail-box .op-btn-chat',
        '.job-detail-container .op-btn-chat',
        '.job-detail-op .btn-startchat',
        '.job-detail-box .btn-startchat',
        '.job-op .btn-startchat',
        '.info-primary .btn-startchat',
        '.btn-container .btn-startchat',
        'a.op-btn-chat',
        'a.btn-startchat',
        'button.op-btn-chat',
        'button.btn-startchat',
    ];

    const SVG_NS = 'http://www.w3.org/2000/svg';

    // 纯净矢量图标库（零 innerHTML）
    const ICONS = Object.freeze({
        zap: ['M13 2L3 14h9l-1 8 10-12h-9l1-8z'],
        check: ['M20 6L9 17l-5-5'],
        checkCircle: [
            { tag: 'circle', cx: 12, cy: 12, r: 9.5 },
            'M8.5 12.2l2.4 2.4 4.8-5.1',
        ],
        arrowDown: ['M12 5v14', 'M19 12l-7 7-7-7'],
        arrowUp: ['M12 19V5', 'M5 12l7-7 7 7'],
        arrowRight: ['M5 12h14', 'M13 5l7 7-7 7'],
        rotateCcw: ['M1 4v6h6', 'M3.51 15a9 9 0 1 0 2.13-9.36L1 10'],
        messageCircle: [
            'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z',
        ],
        sliders: ['M4 21v-7', 'M4 10V3', 'M12 21v-9', 'M12 8V3', 'M20 21v-5', 'M20 12V3', 'M1 14h6', 'M9 8h6', 'M17 16h6'],
        history: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5', 'M12 7v5l3 2'],
        keyboard: [
            { tag: 'rect', x: 2, y: 4, width: 20, height: 16, rx: 2 },
            'M6 8h.01', 'M10 8h.01', 'M14 8h.01', 'M18 8h.01',
            'M8 12h.01', 'M12 12h.01', 'M16 12h.01', 'M7 16h10',
        ],
        search: [{ tag: 'circle', cx: 11, cy: 11, r: 8 }, 'M21 21l-4.35-4.35'],
        download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
        trash: ['M3 6h18', 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'],
        externalLink: ['M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6', 'M15 3h6v6', 'M10 14L21 3'],
        x: ['M18 6L6 18', 'M6 6l12 12'],
        shieldCheck: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'M9 12l2 2 4-4'],
        alertTriangle: ['M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z', 'M12 9v4', 'M12 17h.01'],
        fastForward: ['M13 19l9-7-9-7v14z', 'M2 19l9-7-9-7v14z'],
        play: ['M6 4l14 8-14 8V4z'],
        square: [{ tag: 'rect', x: 5, y: 5, width: 14, height: 14, rx: 2 }],
        pause: [
            { tag: 'rect', x: 6, y: 4, width: 4, height: 16, rx: 1 },
            { tag: 'rect', x: 14, y: 4, width: 4, height: 16, rx: 1 },
        ],
    });

    function svgIcon(name, size = 16, strokeWidth = 2, extraClass = '') {
        const specs = ICONS[name] || ICONS.zap;
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', String(size));
        svg.setAttribute('height', String(size));
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', String(strokeWidth));
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        svg.style.flexShrink = '0';
        if (extraClass) svg.setAttribute('class', extraClass);
        for (const spec of specs) {
            if (typeof spec === 'string') {
                const p = document.createElementNS(SVG_NS, 'path');
                p.setAttribute('d', spec);
                svg.appendChild(p);
            } else if (spec && spec.tag) {
                const node = document.createElementNS(SVG_NS, spec.tag);
                for (const [ak, av] of Object.entries(spec)) {
                    if (ak !== 'tag') node.setAttribute(ak, String(av));
                }
                svg.appendChild(node);
            }
        }
        return svg;
    }

    // 100% CSP / TrustedTypes 安全的纯 DOM 构建器（全脚本零 innerHTML）
    function el(tag, props = {}, children = []) {
        const node = document.createElement(tag);
        if (props && typeof props === 'object') {
            for (const [k, v] of Object.entries(props)) {
                if (v === null || v === undefined || v === false) continue;
                if (k === 'className') node.className = String(v);
                else if (k === 'textContent') node.textContent = String(v);
                else if (k === 'value') node.value = String(v);
                else if (k === 'checked') node.checked = Boolean(v);
                else if (k === 'disabled') node.disabled = Boolean(v);
                else if (k === 'style') {
                    if (typeof v === 'object') Object.assign(node.style, v);
                    else node.setAttribute('style', String(v));
                } else if (k === 'dataset' && typeof v === 'object') {
                    for (const [dk, dv] of Object.entries(v)) {
                        if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
                    }
                } else if (k.startsWith('on') && typeof v === 'function') {
                    node.addEventListener(k.slice(2).toLowerCase(), v);
                } else {
                    node.setAttribute(k, v === true ? '' : String(v));
                }
            }
        }
        const list = Array.isArray(children) ? children : [children];
        for (const c of list) {
            if (c === null || c === undefined || c === false) continue;
            if (typeof c === 'string' || typeof c === 'number') {
                node.appendChild(document.createTextNode(String(c)));
            } else if (c instanceof Node) {
                node.appendChild(c);
            }
        }
        return node;
    }

    function clearNode(node) {
        while (node && node.firstChild) node.removeChild(node.firstChild);
    }

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    function normText(raw) {
        return String(raw || '').replace(/\s+/g, ' ').trim();
    }

    function compactText(raw) {
        return String(raw || '').replace(/\s+/g, '').trim();
    }

    function cleanSafeText(raw, maxLen = 80) {
        const s = normText(raw);
        if (!s || PUA_GLYPH_RE.test(s)) return '';
        return s.slice(0, maxLen);
    }

    function getTodayKey() {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function formatRelativeTime(ts) {
        const diff = Math.max(0, Date.now() - Number(ts || 0));
        if (diff < 60000) return t('timeJustNow');
        if (diff < 3600000) return t('timeMinsAgo', { n: Math.floor(diff / 60000) });
        if (diff < 86400000) return t('timeHoursAgo', { n: Math.floor(diff / 3600000) });
        const d = new Date(ts);
        return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }

    function formatDateTime(ts) {
        const d = new Date(Number(ts) || Date.now());
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    }

    function getAdvanceDelayMs() {
        if (config.advancePacing === 'instant') return 90;
        if (config.advancePacing === 'relaxed') return 420;
        return 220;
    }

    function isEditableElement(node) {
        if (!node || node.nodeType !== 1) return false;
        const tag = node.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(node.isContentEditable);
    }

    function isOwnUiNode(node) {
        if (!node || node.nodeType !== 1) return false;
        return Boolean(node.closest('#boss-ult-root, #boss-ult-toast-host, .boss-ult-card-badge'));
    }

    function isElementVisible(node) {
        if (!node || !node.isConnected) return false;
        try {
            const st = window.getComputedStyle(node);
            if (st.display === 'none' || st.visibility === 'hidden') return false;
            const rect = node.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
        } catch (_) {
            return false;
        }
    }

    function extractJobIdFromUrl(url) {
        if (!url || typeof url !== 'string') return '';
        const m = url.match(/\/job_detail\/([A-Za-z0-9_~-]+)\.html/i);
        if (m) return m[1];
        try {
            const u = new URL(url, location.origin);
            return u.searchParams.get('jobId') || u.searchParams.get('encryptJobId') || '';
        } catch (_) {
            return '';
        }
    }

    function makeJobKey(jobId, title, company) {
        if (jobId) return `id:${jobId}`;
        const t = compactText(title).toLowerCase();
        const c = compactText(company).toLowerCase();
        if (t && c) return `tc:${t}@${c}`;
        if (t) return `t:${t}`;
        return '';
    }

    /* =========================================================================
     * 1. 持久化存储、配置校验、投递账本与跨标签页实时同步
     * ========================================================================= */

    function gmGet(key, fallback) {
        try {
            const v = GM_getValue(key, STORAGE_MISSING);
            return v === STORAGE_MISSING || v === undefined || v === null ? fallback : v;
        } catch (_) {
            return fallback;
        }
    }

    function gmSet(key, val) {
        try {
            GM_setValue(key, val);
        } catch (_) { }
    }

    function parseStoredJson(key, fallback) {
        const raw = gmGet(key, STORAGE_MISSING);
        if (raw === STORAGE_MISSING) return fallback;
        if (typeof raw === 'string') {
            try { return JSON.parse(raw); } catch (_) { return fallback; }
        }
        return raw;
    }

    function unwrapEnvelope(raw) {
        if (raw && typeof raw === 'object' && '__tab' in raw && 'data' in raw) return raw.data;
        return raw;
    }

    function sanitizeConfig(raw) {
        const src = raw && typeof raw === 'object' ? raw : {};
        const warn = Number(src.dailyWarnThreshold);
        const maxBatch = Number(src.batchMaxCount);
        const rounds = Number(src.batchRounds);
        const cooldownSec = Number(src.batchRoundCooldownSec);
        return {
            uiLang: VALID_UI_LANGS.has(src.uiLang) ? src.uiLang : DEFAULT_CONFIG.uiLang,
            enabled: src.enabled !== undefined ? Boolean(src.enabled) : DEFAULT_CONFIG.enabled,
            autoAdvance: src.autoAdvance !== undefined ? Boolean(src.autoAdvance) : DEFAULT_CONFIG.autoAdvance,
            advancePacing: VALID_ADVANCE_PACING.has(src.advancePacing) ? src.advancePacing : DEFAULT_CONFIG.advancePacing,
            skipAppliedJobs: src.skipAppliedJobs !== undefined ? Boolean(src.skipAppliedJobs) : DEFAULT_CONFIG.skipAppliedJobs,
            resetDetailScroll: src.resetDetailScroll !== undefined ? Boolean(src.resetDetailScroll) : DEFAULT_CONFIG.resetDetailScroll,
            autoLoadMore: src.autoLoadMore !== undefined ? Boolean(src.autoLoadMore) : DEFAULT_CONFIG.autoLoadMore,
            markAppliedCard: src.markAppliedCard !== undefined ? Boolean(src.markAppliedCard) : DEFAULT_CONFIG.markAppliedCard,
            showToast: src.showToast !== undefined ? Boolean(src.showToast) : DEFAULT_CONFIG.showToast,
            toastPosition: VALID_TOAST_POS.has(src.toastPosition) ? src.toastPosition : DEFAULT_CONFIG.toastPosition,
            shiftBypass: src.shiftBypass !== undefined ? Boolean(src.shiftBypass) : DEFAULT_CONFIG.shiftBypass,
            enableHotkeys: src.enableHotkeys !== undefined ? Boolean(src.enableHotkeys) : DEFAULT_CONFIG.enableHotkeys,
            showFloatingDock: src.showFloatingDock !== undefined ? Boolean(src.showFloatingDock) : DEFAULT_CONFIG.showFloatingDock,
            dailyWarnThreshold: Number.isFinite(warn) && warn >= 0 && warn <= 500 ? Math.round(warn) : DEFAULT_CONFIG.dailyWarnThreshold,
            batchMaxCount: Number.isFinite(maxBatch) && maxBatch >= 1 && maxBatch <= 100 ? Math.round(maxBatch) : DEFAULT_CONFIG.batchMaxCount,
            batchRounds: Number.isFinite(rounds) && rounds >= 1 && rounds <= 6 ? Math.round(rounds) : DEFAULT_CONFIG.batchRounds,
            batchRoundCooldownSec: Number.isFinite(cooldownSec) && cooldownSec >= 5 && cooldownSec <= 120 ? Math.round(cooldownSec) : DEFAULT_CONFIG.batchRoundCooldownSec,
            batchRestoreExpectTab: src.batchRestoreExpectTab !== undefined ? Boolean(src.batchRestoreExpectTab) : DEFAULT_CONFIG.batchRestoreExpectTab,
            batchSpeed: VALID_BATCH_SPEED.has(src.batchSpeed) ? src.batchSpeed : DEFAULT_CONFIG.batchSpeed,
            batchSkipInactiveHr: src.batchSkipInactiveHr !== undefined ? Boolean(src.batchSkipInactiveHr) : DEFAULT_CONFIG.batchSkipInactiveHr,
            batchStrictActiveHr: src.batchStrictActiveHr !== undefined ? Boolean(src.batchStrictActiveHr) : DEFAULT_CONFIG.batchStrictActiveHr,
            batchDedupeCompany: src.batchDedupeCompany !== undefined ? Boolean(src.batchDedupeCompany) : DEFAULT_CONFIG.batchDedupeCompany,
            batchPauseOnHidden: src.batchPauseOnHidden !== undefined ? Boolean(src.batchPauseOnHidden) : DEFAULT_CONFIG.batchPauseOnHidden,
            batchSimulateRead: src.batchSimulateRead !== undefined ? Boolean(src.batchSimulateRead) : DEFAULT_CONFIG.batchSimulateRead,
            batchMatchJdContent: src.batchMatchJdContent !== undefined ? Boolean(src.batchMatchJdContent) : DEFAULT_CONFIG.batchMatchJdContent,
            batchIncludeMatchJd: src.batchIncludeMatchJd !== undefined ? Boolean(src.batchIncludeMatchJd) : DEFAULT_CONFIG.batchIncludeMatchJd,
            batchIncludeKw: typeof src.batchIncludeKw === 'string' ? src.batchIncludeKw.slice(0, 1000) : DEFAULT_CONFIG.batchIncludeKw,
            batchExcludeKw: typeof src.batchExcludeKw === 'string' ? src.batchExcludeKw.slice(0, 1000) : DEFAULT_CONFIG.batchExcludeKw,
        };
    }

    function sanitizeHistory(raw) {
        if (!Array.isArray(raw)) return [];
        const out = [];
        for (const item of raw) {
            if (!item || typeof item !== 'object') continue;
            const title = normText(item.title).slice(0, 100);
            const company = normText(item.company).slice(0, 80);
            const jobId = String(item.jobId || '').trim().slice(0, 80);
            if (!title && !jobId) continue;
            out.push({
                id: String(item.id || `a_${item.ts || Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
                jobId,
                key: String(item.key || makeJobKey(jobId, title, company)),
                title: title || t('jobUnnamed'),
                company,
                salary: cleanSafeText(item.salary, 40),
                city: normText(item.city).slice(0, 30),
                bossName: normText(item.bossName).slice(0, 40),
                activeDesc: normText(item.activeDesc).slice(0, 30),
                jobUrl: typeof item.jobUrl === 'string' && item.jobUrl.startsWith('https://www.zhipin.com/') ? item.jobUrl : '',
                chatUrl: typeof item.chatUrl === 'string' && item.chatUrl.startsWith('https://www.zhipin.com/') ? item.chatUrl : '',
                channel: String(item.channel || 'stealth'),
                ts: Number(item.ts) || Date.now(),
            });
            if (out.length >= MAX_HISTORY) break;
        }
        return out;
    }

    function sanitizeStats(raw) {
        const src = raw && typeof raw === 'object' ? raw : {};
        const today = getTodayKey();
        const sameDay = src.day === today;
        return {
            day: today,
            todayApplies: sameDay ? Math.max(0, Number(src.todayApplies) || 0) : 0,
            totalApplies: Math.max(0, Number(src.totalApplies) || 0),
            stealthClosed: Math.max(0, Number(src.stealthClosed) || 0),
            autoAdvances: Math.max(0, Number(src.autoAdvances) || 0),
            safetyGuards: Math.max(0, Number(src.safetyGuards) || 0),
        };
    }

    let config = sanitizeConfig(unwrapEnvelope(parseStoredJson(KEYS.CONFIG, DEFAULT_CONFIG)));
    let historyList = sanitizeHistory(unwrapEnvelope(parseStoredJson(KEYS.HISTORY, [])));
    let stats = sanitizeStats(unwrapEnvelope(parseStoredJson(KEYS.STATS, {})));
    let learnedDialogSelector = String(gmGet(KEYS.LEARNED_SEL, '') || '').trim();

    // 已投递快速查找集合（跨标签 + 本会话）
    const appliedKeys = new Set();
    function rebuildAppliedKeys() {
        appliedKeys.clear();
        for (const item of historyList) {
            if (item.jobId) appliedKeys.add(`id:${item.jobId}`);
            if (item.key) appliedKeys.add(item.key);
            const tk = makeJobKey('', item.title, item.company);
            if (tk) appliedKeys.add(tk);
        }
    }
    rebuildAppliedKeys();

    function persistConfig() {
        gmSet(KEYS.CONFIG, JSON.stringify({ __tab: TAB_ID, data: config }));
    }
    function persistHistory() {
        gmSet(KEYS.HISTORY, JSON.stringify({ __tab: TAB_ID, data: historyList }));
    }
    function persistStats() {
        gmSet(KEYS.STATS, JSON.stringify({ __tab: TAB_ID, data: stats }));
    }

    function saveLearnedDialogSelector(sel) {
        if (!sel || sel === learnedDialogSelector) return;
        // 仅记忆具备明确打招呼语义的类名，绝不记忆泛用 .dialog-wrap 避免误伤验证码/上限弹窗
        if (!/greet/i.test(sel)) return;
        learnedDialogSelector = sel;
        gmSet(KEYS.LEARNED_SEL, sel);
        injectLearnedShieldRule();
    }

    /* =========================================================================
     * 2. 运行态状态、页面路由识别、主题探测与被动职位元数据缓存
     * ========================================================================= */

    let currentTheme = 'dark'; // 'dark' | 'light'
    let stylesInjected = false;
    let learnedStyleEl = null;
    let domBooted = false;
    let isRouteActive = false;

    // 被动采集的真实明文职位信息缓存（解决 DOM 薪资字体加密问题）
    const jobCacheById = new Map();
    const jobCacheByTC = new Map();

    // 隐形原生留页状态机
    let applySession = null;
    let lastApplyClickAt = 0;
    let lastStealthHiddenNodes = new Set();
    let armedObserver = null;
    let buttonObserver = null;
    let cardBadgeObserver = null;
    let activeAdvanceTimer = null;
    let lastAppliedCardRef = null;
    let lastUserClickedTab = null; // 记录用户手动点击的期望/行业标签，作为实时权威参考
    let lastApiDiag = { seenAdd: 0, seenList: 0, lastCode: null, lastMsg: '' };

    // v2.1 安全拟人多轮批量巡航状态机（严格单线程 + 递增令牌 + 单标签 sessionStorage 跨刷新接力）
    const batchState = {
        status: 'idle',             // 'idle' | 'running' | 'paused'
        autoPausedByHidden: false,
        runId: 0,
        currentRound: 1,
        totalRounds: 1,
        totalAppliedAllRounds: 0,
        totalSkippedAllRounds: 0,
        targetTabCore: '',
        targetTabRaw: '',
        targetTabIndex: -1,
        targetCityText: '',
        appliedInRun: 0,
        skippedInRun: 0,
        kwBlockedInRun: 0,
        consecutiveErrors: 0,
        appliedCompaniesInRun: new Set(),
        phaseText: '',
        countdownSec: 0,
        listResetToken: 0,
        logs: [],                   // [{ kind: 'ok'|'skip'|'warn'|'info', text, sub, ts }]
        pendingApplyResolver: null,
        pendingApplyTimer: null,
    };

    // UI 引用
    let uiRefs = null;
    let toastHost = null;
    let activeToastCtrl = null;
    let activePanelTab = 'engine';
    let historyFilter = 'today'; // 'today' | 'all'
    let historySearch = '';
    let menuIds = [];

    function getRouteKind(pathname = location.pathname) {
        const p = String(pathname || '');
        if (/^\/web\/geek\/(?:jobs|job|recommend)/i.test(p)) return 'split';
        if (/^\/job_detail\//i.test(p)) return 'detail';
        if (/^\/(?:c\d+|gongsi\/job|citysite)/i.test(p)) return 'list';
        return 'other';
    }

    function isSupportedRoute(pathname = location.pathname) {
        return getRouteKind(pathname) !== 'other';
    }

    function upsertJobCache(raw) {
        if (!raw || typeof raw !== 'object') return;
        const jobId = String(raw.encryptJobId || raw.encryptId || raw.jobId || '').trim();
        const title = normText(raw.jobName || raw.title || '');
        const company = normText(raw.brandName || raw.companyName || raw.company || '');
        const salary = cleanSafeText(raw.salaryDesc || raw.salary || '', 40);
        const city = normText(raw.cityName || raw.city || '');
        const bossName = normText(raw.bossName || '');
        const bossTitle = normText(raw.bossTitle || '');
        const activeDesc = normText((raw.activeTimeDesc || raw.bossOnline) ? (raw.activeTimeDesc || '在线') : '');
        const description = normText(raw.postDescription || raw.jobDesc || raw.description || '').slice(0, 4000);
        const industry = normText(raw.brandIndustry || raw.industryName || raw.industry || '');
        const rawTags = [
            ...(Array.isArray(raw.jobLabels) ? raw.jobLabels : []),
            ...(Array.isArray(raw.skills) ? raw.skills : []),
            ...(Array.isArray(raw.showSkills) ? raw.showSkills : []),
            ...(Array.isArray(raw.welfareList) ? raw.welfareList : []),
        ].map((x) => normText(x)).filter(Boolean);
        const tags = rawTags.join(' ');
        const securityId = String(raw.securityId || '').trim();
        const lid = String(raw.lid || '').trim();
        const encryptBossId = String(raw.encryptBossId || raw.encBossId || '').trim();

        if (!jobId && !title) return;

        const existing = (jobId && jobCacheById.get(jobId)) || (title && company && jobCacheByTC.get(makeJobKey('', title, company))) || {};
        const merged = {
            jobId: jobId || existing.jobId || '',
            title: title || existing.title || '',
            company: company || existing.company || '',
            industry: industry || existing.industry || '',
            salary: salary || existing.salary || '',
            city: city || existing.city || '',
            bossName: bossName || existing.bossName || '',
            bossTitle: bossTitle || existing.bossTitle || '',
            activeDesc: activeDesc || existing.activeDesc || '',
            description: description || existing.description || '',
            tags: tags || existing.tags || '',
            securityId: securityId || existing.securityId || '',
            lid: lid || existing.lid || '',
            encryptBossId: encryptBossId || existing.encryptBossId || '',
        };

        if (merged.jobId) {
            jobCacheById.set(merged.jobId, merged);
            if (jobCacheById.size > MAX_JOB_CACHE) {
                const firstKey = jobCacheById.keys().next().value;
                if (firstKey) jobCacheById.delete(firstKey);
            }
        }
        const tcKey = makeJobKey('', merged.title, merged.company);
        if (tcKey) {
            jobCacheByTC.set(tcKey, merged);
            if (jobCacheByTC.size > MAX_JOB_CACHE) {
                const firstKey = jobCacheByTC.keys().next().value;
                if (firstKey) jobCacheByTC.delete(firstKey);
            }
        }
    }

    function detectTheme() {
        try {
            const bg = window.getComputedStyle(document.body || document.documentElement).backgroundColor || '';
            const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
            if (m) {
                const r = Number(m[1]), g = Number(m[2]), b = Number(m[3]);
                const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                currentTheme = lum < 120 ? 'dark' : 'light';
            } else {
                currentTheme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            }
        } catch (_) {
            currentTheme = 'light';
        }
        if (document.documentElement) {
            document.documentElement.dataset.bossUltTheme = currentTheme;
        }
    }

    /* =========================================================================
     * 3. 零痕迹只读被动网络监听（WeakMap 零属性污染，绝不篡改请求）
     * ========================================================================= */

    const xhrUrlMap = new WeakMap();

    function handlePassiveApiPayload(url, status, rawText) {
        if (!url || !rawText) return;
        try {
            // 1) 监听「立即沟通 / 打招呼」真实服务端响应
            if (/\/wapi\/zpgeek\/friend\/add\.json/i.test(url)) {
                lastApiDiag.seenAdd += 1;
                let data = null;
                try { data = JSON.parse(rawText); } catch (_) { return; }
                const code = data && typeof data.code === 'number' ? data.code : -1;
                const msg = normText(data?.message || data?.zpData?.stateDesc || '');
                lastApiDiag.lastCode = code;
                lastApiDiag.lastMsg = msg;

                if (status === 403 || status === 429 || code !== 0) {
                    // 平台返回限制/异常/验证码：立刻解除隐形护盾并即时熔断批量巡航，绝不吞掉官方提醒也不再继续重试！
                    const errDesc = msg || t('errPlatformStatusCode', { code: status !== 200 ? status : code });
                    if (applySession && (applySession.state === 'armed' || applySession.state === 'closing')) {
                        disarmStealth('api_error', errDesc);
                        stats.safetyGuards += 1;
                        persistStats();
                        syncUiState();
                    } else if (isBatchActive() && batchState.pendingApplyResolver) {
                        notifyBatchApplyResult('danger', errDesc);
                        stats.safetyGuards += 1;
                        persistStats();
                        syncUiState();
                    }
                    return;
                }

                // code === 0：真实服务端已确认发送打招呼！提取官方直达会话链接
                const zp = data.zpData || {};
                const encBossId = zp.encBossId || zp.encryptBossId || '';
                const secId = zp.securityId || '';
                let chatUrl = '';
                if (encBossId) {
                    const params = new URLSearchParams();
                    params.set('id', encBossId);
                    if (secId) params.set('securityId', secId);
                    chatUrl = `https://www.zhipin.com/web/geek/chat?${params.toString()}`;
                }

                if (applySession && (applySession.state === 'armed' || applySession.state === 'closing')) {
                    applySession.apiConfirmed = true;
                    if (chatUrl && !applySession.job.chatUrl) applySession.job.chatUrl = chatUrl;
                    if (encBossId) applySession.job.encryptBossId = encBossId;
                    scheduleNoDialogFallback(applySession);
                }
                return;
            }

            // 2) 被动采集职位列表 / 推荐列表 / 职位详情（detail / card）的干净明文数据
            if (/\/wapi\/zpgeek\/(?:search\/joblist|pc\/recommend\/job\/list|(?:pc\/)?job\/(?:detail|card)(?:\/card)?)\.json/i.test(url)) {
                lastApiDiag.seenList += 1;
                let data = null;
                try { data = JSON.parse(rawText); } catch (_) { return; }
                if (!data || data.code !== 0 || !data.zpData) return;

                const zp = data.zpData;
                const list = Array.isArray(zp.jobList) ? zp.jobList : (Array.isArray(zp.list) ? zp.list : null);
                if (list) {
                    for (const item of list) upsertJobCache(item);
                }
                if (zp.jobInfo) {
                    upsertJobCache({
                        ...zp.jobInfo,
                        brandName: zp.brandComInfo?.brandName || zp.jobInfo.brandName,
                        industryName: zp.brandComInfo?.industryName || zp.jobInfo.brandIndustry || zp.jobInfo.industryName || '',
                        bossName: zp.bossInfo?.name || zp.jobInfo.bossName,
                        bossTitle: zp.bossInfo?.title || zp.jobInfo.bossTitle || '',
                        activeTimeDesc: zp.bossInfo?.activeTimeDesc || '',
                        postDescription: zp.jobInfo.postDescription || zp.jobInfo.jobDesc || '',
                        securityId: zp.securityId || '',
                        lid: zp.lid || '',
                    });
                }
                if (zp.jobCard) {
                    upsertJobCache({
                        ...zp.jobCard,
                        brandName: zp.jobCard.brandName || zp.brandComInfo?.brandName || '',
                        industryName: zp.jobCard.brandIndustry || zp.jobCard.industryName || zp.brandComInfo?.industryName || '',
                        bossName: zp.jobCard.bossName || zp.bossInfo?.name || '',
                        bossTitle: zp.jobCard.bossTitle || zp.bossInfo?.title || '',
                        activeTimeDesc: zp.jobCard.activeTimeDesc || zp.bossInfo?.activeTimeDesc || '',
                        postDescription: zp.jobCard.postDescription || zp.jobCard.jobDesc || '',
                        securityId: zp.jobCard.securityId || zp.securityId || '',
                        lid: zp.jobCard.lid || zp.lid || '',
                    });
                }
            }
        } catch (_) { }
    }

    function installPassiveNetworkHooks() {
        // 1) XHR 只读监听器（使用 WeakMap 避免向原生 XHR 实例挂载自定义属性）
        try {
            const XHR = win.XMLHttpRequest;
            if (XHR && XHR.prototype && !XHR.prototype.__bqaPatched) {
                const origOpen = XHR.prototype.open;
                const origSend = XHR.prototype.send;

                XHR.prototype.open = function (method, url) {
                    try {
                        xhrUrlMap.set(this, typeof url === 'string' ? url : String(url || ''));
                    } catch (_) { }
                    return origOpen.apply(this, arguments);
                };

                XHR.prototype.send = function () {
                    try {
                        const url = xhrUrlMap.get(this) || '';
                        if (/\/wapi\/zpgeek\/(?:friend\/add|search\/joblist|pc\/recommend\/job\/list|(?:pc\/)?job\/(?:detail|card)(?:\/card)?)\.json/i.test(url)) {
                            this.addEventListener('load', function () {
                                try {
                                    if (!this.responseType || this.responseType === 'text') {
                                        handlePassiveApiPayload(url, this.status, this.responseText);
                                    }
                                } catch (_) { }
                            }, { once: true });
                        }
                    } catch (_) { }
                    return origSend.apply(this, arguments);
                };

                Object.defineProperty(XHR.prototype, '__bqaPatched', { value: true, enumerable: false });
            }
        } catch (_) { }

        // 2) fetch 只读克隆监听（返回原 Promise 零改动）
        try {
            const origFetch = win.fetch;
            if (typeof origFetch === 'function' && !origFetch.__bqaPatched) {
                const wrappedFetch = function (input) {
                    const p = origFetch.apply(this, arguments);
                    try {
                        const url = typeof input === 'string'
                            ? input
                            : (input && typeof input.url === 'string' ? input.url : '');
                        if (/\/wapi\/zpgeek\/(?:friend\/add|search\/joblist|pc\/recommend\/job\/list|(?:pc\/)?job\/(?:detail|card)(?:\/card)?)\.json/i.test(url)) {
                            p.then((res) => {
                                try {
                                    if (res && typeof res.clone === 'function') {
                                        res.clone().text().then((txt) => {
                                            handlePassiveApiPayload(url, res.status, txt);
                                        }).catch(() => { });
                                    }
                                } catch (_) { }
                            }).catch(() => { });
                        }
                    } catch (_) { }
                    return p;
                };
                Object.defineProperty(wrappedFetch, '__bqaPatched', { value: true, enumerable: false });
                win.fetch = wrappedFetch;
            }
        } catch (_) { }
    }

    /* =========================================================================
     * 4. 高韧性 BOSS 直聘 DOM 适配器（列表卡片 / 活跃项 / 详情区 / 按钮）
     * ========================================================================= */

    function getDetailContainer() {
        for (const sel of DETAIL_PANEL_SELECTORS) {
            const found = document.querySelector(sel);
            if (found && isElementVisible(found)) return found;
        }
        // 几何锚定兜底：从右侧「立即沟通 / 继续沟通」按钮向上定位真正的详情面板，绝不退化到 document.body 误抓左侧卡片！
        try {
            const btns = document.querySelectorAll(DETAIL_CHAT_BTN_SELECTORS.join(', '));
            for (const btn of btns) {
                if (isOwnUiNode(btn) || !isElementVisible(btn)) continue;
                let cur = btn.parentElement;
                let best = null;
                for (let d = 0; d < 8 && cur && cur !== document.body && cur !== document.documentElement; d++) {
                    if (cur.querySelector('li.job-card-box, .rec-job-list, .job-list-container')) break;
                    const r = cur.getBoundingClientRect();
                    if (r.width >= 340 && r.height >= 260 && r.left >= window.innerWidth * 0.25) {
                        best = cur;
                    }
                    cur = cur.parentElement;
                }
                if (best) return best;
            }
        } catch (_) { }
        return null;
    }

    function findPrimaryApplyButton() {
        // 1) 优先在右侧详情区 / 详情头部精准查找
        for (const sel of DETAIL_CHAT_BTN_SELECTORS) {
            const list = document.querySelectorAll(sel);
            for (const btn of list) {
                if (isOwnUiNode(btn) || !isElementVisible(btn)) continue;
                const txt = compactText(btn.textContent);
                if (APPLY_BTN_TEXT_RE.test(txt) || CONTINUED_CHAT_TEXT_RE.test(txt)) {
                    return btn;
                }
            }
        }
        // 2) 兜底：在右侧半屏范围内按精确按钮文案定位
        const detailRoot = getDetailContainer() || document.body;
        if (!detailRoot) return null;
        const candidates = detailRoot.querySelectorAll('a, button, [role="button"]');
        for (const btn of candidates) {
            if (isOwnUiNode(btn) || !isElementVisible(btn)) continue;
            if (btn.closest(GENERIC_DIALOG_CANDIDATE_SELECTOR)) continue;
            const txt = compactText(btn.textContent);
            if (APPLY_BTN_TEXT_RE.test(txt)) return btn;
        }
        return null;
    }

    function findFavoriteButton() {
        const detailRoot = getDetailContainer() || document.body;
        if (!detailRoot) return null;
        const known = detailRoot.querySelector('.op-btn-like, .btn-interest, .interest-btn, a[ka*="collect"], a[ka*="like"]');
        if (known && isElementVisible(known)) return known;
        const candidates = detailRoot.querySelectorAll('a, button, span[role="button"]');
        for (const elBtn of candidates) {
            if (isOwnUiNode(elBtn) || !isElementVisible(elBtn)) continue;
            if (elBtn.closest(GENERIC_DIALOG_CANDIDATE_SELECTOR)) continue;
            const txt = compactText(elBtn.textContent);
            if (FAVORITE_BTN_TEXT_RE.test(txt)) return elBtn;
        }
        return null;
    }

    function resolveNativeApplyButtonFromEvent(target) {
        if (!target || target.nodeType !== 1 || isOwnUiNode(target)) return null;
        // 排除弹窗内的「立即沟通 / 继续沟通」按钮
        if (target.closest(GENERIC_DIALOG_CANDIDATE_SELECTOR)) return null;

        const btn = target.closest(
            '.op-btn-chat, .btn-startchat, a[ka*="chat"], button, a, [role="button"]'
        );
        if (!btn || isOwnUiNode(btn)) return null;
        if (btn.closest(GENERIC_DIALOG_CANDIDATE_SELECTOR)) return null;

        // 禁用态按钮不触发
        if (btn.disabled || btn.classList.contains('is-disabled') || btn.classList.contains('disabled')) {
            return null;
        }

        const txt = compactText(btn.textContent);
        // 严格区分：只有「立即沟通 / 打招呼」才武装；「继续沟通」100% 放行原生跳转聊天！
        if (!txt || CONTINUED_CHAT_TEXT_RE.test(txt) || !APPLY_BTN_TEXT_RE.test(txt)) {
            return null;
        }
        return btn;
    }

    function isLikelyAdOrNonJobCard(card) {
        if (!card || !isElementVisible(card)) return true;
        const rect = card.getBoundingClientRect();
        if (rect.height < 48 || rect.width < 140) return true;
        const cls = String(card.className || '');
        if (/ad-card|banner|empty|loading|footer|placeholder/i.test(cls)) return true;
        const hasJobHint = Boolean(
            card.querySelector('a[href*="/job_detail/"], .job-name, .job-title, .salary, .job-salary, .company-name, .boss-name')
        );
        return !hasJobHint;
    }

    function getJobCards() {
        if (getRouteKind() === 'detail') return [];

        // 1) 优先匹配已知 BOSS 列表卡片选择器
        for (const sel of JOB_CARD_SELECTORS) {
            const raw = Array.from(document.querySelectorAll(sel));
            const valid = raw.filter((c) => !isOwnUiNode(c) && !isLikelyAdOrNonJobCard(c));
            if (valid.length > 0) return valid;
        }

        // 2) 结构兜底：在左侧列表区域通过共有父节点推断同级岗位卡片
        const anchors = Array.from(document.querySelectorAll('a[href*="/job_detail/"]'));
        const byParent = new Map();
        for (const a of anchors) {
            if (isOwnUiNode(a) || !isElementVisible(a)) continue;
            const rect = a.getBoundingClientRect();
            if (rect.left > window.innerWidth * 0.58) continue;
            const li = a.closest('li, [class*="job-card"], [class*="job-item"]');
            if (!li || !li.parentElement || isLikelyAdOrNonJobCard(li)) continue;
            const list = byParent.get(li.parentElement) || [];
            if (!list.includes(li)) list.push(li);
            byParent.set(li.parentElement, list);
        }
        let best = [];
        for (const list of byParent.values()) {
            if (list.length > best.length) best = list;
        }
        return best;
    }

    function extractJobInfoFromCard(card) {
        if (!card) return null;
        const link = card.querySelector('a.job-name, a[href*="/job_detail/"]');
        const href = link ? link.href : '';
        const jobId = extractJobIdFromUrl(href)
            || card.getAttribute('data-jobid')
            || card.dataset?.jobid
            || card.dataset?.encryptJobId
            || '';

        const titleEl = card.querySelector('.job-name, .job-title-text, .job-title a, a[href*="/job_detail/"]');
        const companyEl = card.querySelector('.boss-name, .company-name, .job-card-footer .boss-info span, .company-info a');
        const cityEl = card.querySelector('.company-location, .job-area, .job-area-wrapper');
        const salaryEl = card.querySelector('.job-salary, .salary');

        const title = normText(titleEl?.textContent || '');
        const company = normText(companyEl?.textContent || '');
        const city = normText(cityEl?.textContent || '');
        const rawSalary = cleanSafeText(salaryEl?.textContent || '', 40);

        const cached = (jobId && jobCacheById.get(jobId))
            || (title && company && jobCacheByTC.get(makeJobKey('', title, company)))
            || null;

        const finalTitle = cached?.title || title;
        const finalCompany = cached?.company || company;
        const finalJobId = cached?.jobId || jobId;

        return {
            jobId: finalJobId,
            key: makeJobKey(finalJobId, finalTitle, finalCompany),
            title: finalTitle || t('jobCurrentFallback'),
            company: finalCompany,
            salary: cached?.salary || rawSalary,
            city: cached?.city || city,
            bossName: cached?.bossName || '',
            activeDesc: cached?.activeDesc || '',
            jobUrl: href && href.startsWith('https://www.zhipin.com/')
                ? href
                : (finalJobId ? `https://www.zhipin.com/job_detail/${finalJobId}.html` : ''),
            chatUrl: cached?.encryptBossId
                ? `https://www.zhipin.com/web/geek/chat?id=${encodeURIComponent(cached.encryptBossId)}${cached.securityId ? `&securityId=${encodeURIComponent(cached.securityId)}` : ''}`
                : '',
            cardEl: card,
        };
    }

    function extractJobInfoFromDetail(hintJobId = '') {
        const detail = getDetailContainer() || document.body;
        if (!detail) return null;

        const titleEl = detail.querySelector('.job-name, .name h1, .job-detail-header .job-name, .job-title, h1');
        const companyEl = detail.querySelector('.boss-info-attr, .company-name, .sider-company .company-info a, .job-boss-info .boss-info-attr');
        const bossEl = detail.querySelector('.job-boss-info .name, .boss-info .name, .detail-boss-info .name');
        const cityEl = detail.querySelector('.job-address-desc, .text-city, .job-detail-header .tag-list li:first-child');
        const salaryEl = detail.querySelector('.job-salary, .salary');
        const detailLink = detail.querySelector('a[href*="/job_detail/"]');

        const routeKind = getRouteKind();
        const urlJobId = routeKind === 'detail' ? extractJobIdFromUrl(location.href) : '';
        const linkJobId = extractJobIdFromUrl(detailLink?.href || '');
        let jobId = routeKind === 'detail' ? (urlJobId || linkJobId) : linkJobId;

        const title = normText(titleEl?.textContent || '');
        // 右侧 .boss-info-attr 常见为 "某某科技 · 招聘经理"
        const companyAttrRaw = normText(companyEl?.textContent || '');
        let company = companyAttrRaw;
        let domBossTitle = '';
        if (/[·•|]/.test(companyAttrRaw)) {
            const parts = companyAttrRaw.split(/[·•|]/).map((s) => s.trim()).filter(Boolean);
            company = parts[0] || '';
            domBossTitle = parts.slice(1).join(' ').trim();
        }
        let bossName = normText(bossEl?.textContent || '');
        bossName = bossName.replace(/(?:刚刚活跃|今日活跃|本周活跃|本月活跃|半年前活跃|在线).*$/, '').trim();

        // 提取右侧职位描述正文（JD 内容）与岗位技能/福利标签
        const readVisibleText = (node) => normText((node && (node.innerText || node.textContent)) || '');
        const stripJdUiNoise = (rawStr) => normText(
            String(rawStr || '')
                .replace(/^(?:职位描述|岗位职责|职位详情|岗位描述)\s*/, '')
                .replace(/(?:不合适|微信扫码分享|扫码分享|举报|收藏|已收藏|立即沟通|继续沟通)/g, ' ')
        );
        const isNonJdDescNode = (node) => {
            if (!node || node.nodeType !== 1) return true;
            const cls = String(node.className || '');
            if (/(?:address|location|city|map|company-desc|boss-info|boss-active|salary|welfare-tip|warn|report|share|footer)/i.test(cls)) {
                return true;
            }
            if (node.closest && node.closest('.job-address, .job-boss-info, .boss-info, .job-detail-header, .job-detail-op, .sider-company')) {
                return true;
            }
            return false;
        };
        const descSelectors = [
            '.job-sec-text',
            '.job-detail-body .desc',
            '.job-detail-box .desc',
            '.job-detail-container .desc',
            '.job-detail-section .desc',
            '.job-detail-info .desc',
            '.detail-content .desc',
            '.job-description',
            '.job-detail-text',
            '.desc-text',
            '.job-detail-body .text',
            '.job-detail-body p',
            '.job-detail-body pre',
            '.job-detail-section p',
            'p.desc',
            '[class*="job-desc"]',
            '[class*="detail-desc"]',
            '.job-detail-body [class*="desc"]',
        ];
        let domDescription = '';
        let domDescSource = '';
        for (const dSel of descSelectors) {
            const nodes = detail.querySelectorAll(dSel);
            if (nodes.length > 0) {
                const combined = Array.from(nodes)
                    .filter((n) => !isOwnUiNode(n) && isElementVisible(n) && !isNonJdDescNode(n))
                    .map((n) => stripJdUiNoise(readVisibleText(n)))
                    .filter((t) => t && t.length >= 6)
                    .join('\n');
                if (combined.length > domDescription.length) {
                    domDescription = combined;
                    domDescSource = 'dom_body';
                }
            }
        }
        // 语义标题锚点：始终与选择器结果交叉比对取更长正文（兼容「职位描述」与「不合适/举报」同行包装的现代 BOSS 布局）
        if (detail !== document.body) {
            const headingNodes = detail.querySelectorAll('h1, h2, h3, h4, span, div, p');
            for (const h of Array.from(headingNodes)) {
                if (isOwnUiNode(h) || h.children.length > 1 || !isElementVisible(h)) continue;
                const ht = compactText(h.textContent);
                if (!/^(?:职位描述|岗位职责|职位详情|岗位描述)$/.test(ht)) continue;
                const candidateBlocks = [];
                const p1 = h.parentElement;
                if (p1 && p1 !== detail && p1 !== document.body && !isNonJdDescNode(p1)) {
                    candidateBlocks.push(stripJdUiNoise(readVisibleText(p1)));
                    // 若「职位描述」与「不合适/扫码分享/举报」同行，真正的正文在 p1 后方的同级节点或 p1.parentElement 内！
                    let sib = p1.nextElementSibling;
                    const sibTexts = [];
                    for (let k = 0; k < 6 && sib; k++) {
                        if (!isOwnUiNode(sib) && isElementVisible(sib) && !isNonJdDescNode(sib)) {
                            const sCls = String(sib.className || '');
                            if (/boss-info|address|map|company|recommend|similar|footer/i.test(sCls)) break;
                            const st = stripJdUiNoise(readVisibleText(sib));
                            if (st && st.length >= 10) sibTexts.push(st);
                        }
                        sib = sib.nextElementSibling;
                    }
                    if (sibTexts.length > 0) candidateBlocks.push(sibTexts.join('\n'));
                } else if (h.nextElementSibling && !isNonJdDescNode(h.nextElementSibling)) {
                    candidateBlocks.push(stripJdUiNoise(readVisibleText(h.nextElementSibling)));
                }
                for (const cand of candidateBlocks) {
                    if (cand.length > domDescription.length) {
                        domDescription = cand;
                        domDescSource = 'semantic_block';
                    }
                }
            }
        }
        // 结构兜底：若 BOSS 微调了正文类名，从右侧详情主体安全抓取纯正文（排除页头操作区与地图区）
        if (domDescription.length < 24 && detail !== document.body) {
            const bodyEl = detail.querySelector('.job-detail-body, .detail-content, .job-detail-content') || detail;
            const chunks = [];
            for (const ch of Array.from(bodyEl.children || [])) {
                if (isOwnUiNode(ch) || !isElementVisible(ch) || isNonJdDescNode(ch)) continue;
                const cls = String(ch.className || '');
                if (/header|op-btn|boss-info|address|map|company|footer|recommend|similar/i.test(cls)) continue;
                const t = stripJdUiNoise(readVisibleText(ch));
                if (t && t.length >= 12) chunks.push(t);
            }
            if (chunks.length > 0) {
                const joined = chunks.join('\n');
                if (joined.length > domDescription.length) {
                    domDescription = joined;
                    domDescSource = 'structural_fallback';
                }
            }
        }
        domDescription = domDescription.slice(0, 4000);

        const tagNodes = detail.querySelectorAll('.job-keyword-list li, .job-label-list li, .tag-list li, .job-tags span, .job-detail-body .tag-list li, .job-detail-header .tag-list li');
        const domTags = Array.from(tagNodes)
            .filter((n) => !isOwnUiNode(n))
            .map((n) => normText(n.textContent))
            .filter((t) => t && t.length <= 24)
            .join(' ');

        // 若右侧详情未带 /job_detail/ 链接，且调用方传入的 hintJobId 与当前右侧标题一致，则安全复用该缓存
        let cached = (jobId && jobCacheById.get(jobId)) || null;
        if (!cached && hintJobId) {
            const hinted = jobCacheById.get(hintJobId);
            if (hinted) {
                const tNow = compactText(title).replace(/(?:\.{2,}|…)$/, '');
                const tHint = compactText(hinted.title || '').replace(/(?:\.{2,}|…)$/, '');
                if (!tNow || !tHint || tNow === tHint || tNow.startsWith(tHint) || tHint.startsWith(tNow)) {
                    cached = hinted;
                    if (!jobId) jobId = hinted.jobId || hintJobId;
                }
            }
        }
        if (!cached && title && company) {
            cached = jobCacheByTC.get(makeJobKey('', title, company)) || null;
        }

        const finalTitle = cached?.title || title;
        const finalCompany = cached?.company || company;
        const finalJobId = cached?.jobId || jobId;

        const activeEl = detail.querySelector('.boss-active-time, .boss-online-tag, .job-boss-info .name span, .job-boss-info, .detail-boss-info');
        const activeMatch = normText(activeEl?.textContent || '').match(HR_ACTIVITY_TEXT_RE);
        const domActiveDesc = activeMatch ? activeMatch[0] : '';

        const cachedDesc = cached?.description || '';
        const useDomDesc = domDescription.length >= cachedDesc.length;
        const finalDescription = useDomDesc ? domDescription : cachedDesc;
        const descriptionSourceKey = finalDescription ? (useDomDesc ? (domDescSource || 'dom_body') : 'passive_api') : 'none';
        const descriptionSource = formatDescSource(descriptionSourceKey);
        const finalTags = [cached?.tags || '', domTags].filter(Boolean).join(' ').trim();

        return {
            jobId: finalJobId,
            key: makeJobKey(finalJobId, finalTitle, finalCompany),
            title: finalTitle || t('jobCurrentFallback'),
            company: finalCompany,
            industry: cached?.industry || '',
            salary: cached?.salary || cleanSafeText(salaryEl?.textContent || '', 40),
            city: cached?.city || normText(cityEl?.textContent || ''),
            bossName: cached?.bossName || bossName,
            bossTitle: cached?.bossTitle || domBossTitle,
            activeDesc: cached?.activeDesc || domActiveDesc,
            description: finalDescription,
            descriptionSourceKey,
            descriptionSource,
            tags: finalTags,
            jobUrl: (detailLink && detailLink.href)
                || (routeKind === 'detail' ? location.href.split('?')[0] : (finalJobId ? `https://www.zhipin.com/job_detail/${finalJobId}.html` : '')),
            chatUrl: cached?.encryptBossId
                ? `https://www.zhipin.com/web/geek/chat?id=${encodeURIComponent(cached.encryptBossId)}${cached.securityId ? `&securityId=${encodeURIComponent(cached.securityId)}` : ''}`
                : '',
        };
    }

    function isCardActive(card) {
        if (!card || !card.isConnected) return false;
        const hasActiveCls = (elNode) => {
            if (!elNode || !elNode.classList) return false;
            if (elNode.getAttribute && elNode.getAttribute('aria-selected') === 'true') return true;
            for (const c of elNode.classList) {
                if (/^(?:active|is-active|selected|is-selected|select|is-select|cur|current|job-card-active|card-active|active-card)$/i.test(c)) {
                    return true;
                }
                if (/(?:^|[-_])(active|selected|select)(?:$|[-_])/i.test(c)) {
                    return true;
                }
            }
            return false;
        };
        if (hasActiveCls(card)) return true;
        for (const ch of Array.from(card.children || [])) {
            if (hasActiveCls(ch)) return true;
        }
        // BOSS 分屏页选中态卡片常带有青绿色高亮边框（即使类名改版/混淆也能稳准识别）
        try {
            const st = window.getComputedStyle(card);
            if (
                (parseFloat(st.borderTopWidth) >= 1 && isTealColorString(st.borderTopColor))
                || (parseFloat(st.borderLeftWidth) >= 1 && isTealColorString(st.borderLeftColor))
            ) {
                return true;
            }
            const inner = card.firstElementChild;
            if (inner) {
                const ist = window.getComputedStyle(inner);
                if (
                    (parseFloat(ist.borderTopWidth) >= 1 && isTealColorString(ist.borderTopColor))
                    || (parseFloat(ist.borderLeftWidth) >= 1 && isTealColorString(ist.borderLeftColor))
                ) {
                    return true;
                }
            }
        } catch (_) { }
        return false;
    }

    function findActiveJobCard(cards = getJobCards(), preferredCard = null) {
        if (!cards || cards.length === 0) return { card: null, index: -1 };

        // 1) 优先匹配带明确 active 类的卡片
        for (let i = 0; i < cards.length; i++) {
            if (isCardActive(cards[i])) return { card: cards[i], index: i };
        }

        // 2) 其次匹配右侧详情页标题/ID对应的卡片
        const detail = extractJobInfoFromDetail();
        if (detail && (detail.jobId || detail.title)) {
            const detailTitleCompact = compactText(detail.title);
            for (let i = 0; i < cards.length; i++) {
                const info = extractJobInfoFromCard(cards[i]);
                if (!info) continue;
                if (detail.jobId && info.jobId && detail.jobId === info.jobId) {
                    return { card: cards[i], index: i };
                }
                if (detailTitleCompact && compactText(info.title) === detailTitleCompact) {
                    return { card: cards[i], index: i };
                }
            }
        }

        // 3) 若传入了点击前捕获的卡片引用且仍在列表内
        if (preferredCard && preferredCard.isConnected) {
            const idx = cards.indexOf(preferredCard);
            if (idx >= 0) return { card: preferredCard, index: idx };
        }

        return { card: null, index: -1 };
    }

    function isCardAlreadyApplied(card) {
        if (!card) return false;
        if (card.dataset.bossUltApplied === '1') return true;
        const cls = String(card.className || '');
        if (/communicated|applied|has-chat/i.test(cls)) return true;
        const info = extractJobInfoFromCard(card);
        if (!info) return false;
        if (info.jobId && appliedKeys.has(`id:${info.jobId}`)) return true;
        if (info.key && appliedKeys.has(info.key)) return true;
        const tc = makeJobKey('', info.title, info.company);
        if (tc && appliedKeys.has(tc)) return true;
        return false;
    }

    function decorateAppliedCards(forceRefresh = false) {
        if (!isRouteActive || getRouteKind() === 'detail') return;
        const cards = getJobCards();
        for (const card of cards) {
            const applied = isCardAlreadyApplied(card);
            const existingBadge = card.querySelector(':scope > .boss-ult-card-badge, .boss-ult-card-badge');
            if (applied && config.markAppliedCard) {
                card.dataset.bossUltApplied = '1';
                if (existingBadge && forceRefresh) {
                    existingBadge.remove();
                }
                if (!existingBadge || forceRefresh) {
                    const pos = window.getComputedStyle(card).position;
                    if (pos === 'static') card.style.position = 'relative';
                    const badge = el('span', {
                        className: 'boss-ult-card-badge',
                        title: t('cardBadgeTitle'),
                    }, [
                        svgIcon('check', 11, 2.6),
                        t('cardBadgeText'),
                    ]);
                    card.appendChild(badge);
                }
            } else if (existingBadge && !config.markAppliedCard) {
                existingBadge.remove();
            }
        }
    }

    function captureCurrentJobSnapshot(chatBtn) {
        const cards = getJobCards();
        const { card: activeCard, index: activeIndex } = findActiveJobCard(cards);
        const cardInfo = extractJobInfoFromCard(activeCard);
        const detailInfo = extractJobInfoFromDetail();

        const job = {
            jobId: detailInfo?.jobId || cardInfo?.jobId || '',
            title: detailInfo?.title && !isFallbackJobTitle(detailInfo.title) ? detailInfo.title : (cardInfo?.title || t('jobCurrentFallback')),
            company: detailInfo?.company || cardInfo?.company || '',
            salary: detailInfo?.salary || cardInfo?.salary || '',
            city: detailInfo?.city || cardInfo?.city || '',
            bossName: detailInfo?.bossName || cardInfo?.bossName || '',
            activeDesc: detailInfo?.activeDesc || cardInfo?.activeDesc || '',
            jobUrl: detailInfo?.jobUrl || cardInfo?.jobUrl || '',
            chatUrl: detailInfo?.chatUrl || cardInfo?.chatUrl || '',
        };
        job.key = makeJobKey(job.jobId, job.title, job.company);

        return {
            job,
            chatBtn,
            activeCard,
            activeIndex,
            routeKind: getRouteKind(),
        };
    }

    /* =========================================================================
     * 5. 零帧隐形原生留页引擎（首帧前同步拦截 + 原生点击「留在此页」+ 安全熔断）
     * ========================================================================= */

    function findDialogRoot(node) {
        if (!node || node.nodeType !== 1) return null;
        let cur = node;
        let best = null;
        while (cur && cur !== document.body && cur !== document.documentElement) {
            if (cur.matches && cur.matches(GENERIC_DIALOG_CANDIDATE_SELECTOR)) {
                best = cur;
            }
            cur = cur.parentElement;
        }
        return best || node;
    }

    function findStayAndContinueButtons(dialogRoot) {
        if (!dialogRoot) return { stayBtn: null, continueBtn: null };
        const clickables = dialogRoot.querySelectorAll('a, button, span, div[role="button"], .btn, .default-btn, .cancel-btn, .sure-btn');
        let stayBtn = null;
        let continueBtn = null;
        for (const node of clickables) {
            if (isOwnUiNode(node)) continue;
            // 跳过大容器，只匹配叶子或近似叶子按钮
            if (node.children.length > 3) continue;
            const txt = compactText(node.textContent);
            if (!txt || txt.length > 14) continue;
            if (!stayBtn && STAY_BTN_TEXT_RE.test(txt)) {
                stayBtn = node;
            } else if (!continueBtn && CONTINUE_IN_DIALOG_RE.test(txt)) {
                continueBtn = node;
            }
        }
        return { stayBtn, continueBtn };
    }

    function extractChatUrlFromContinueBtn(btn) {
        if (!btn) return '';
        const anchor = btn.tagName === 'A' ? btn : btn.closest('a');
        const raw = anchor?.href || btn.getAttribute('data-url') || btn.dataset?.url || '';
        if (!raw) return '';
        try {
            const abs = new URL(raw, location.origin).href;
            if (abs.startsWith('https://www.zhipin.com/web/geek/chat')) return abs;
        } catch (_) { }
        return '';
    }

    function buildSpecificGreetSelector(root) {
        if (!root || !root.classList) return '';
        const greetClasses = Array.from(root.classList).filter((c) => /greet/i.test(c) && /^[A-Za-z0-9_-]+$/.test(c));
        if (greetClasses.length > 0) {
            return greetClasses.map((c) => `.${c}`).join('');
        }
        return '';
    }

    function applyTemporaryStealthHide(dialogRoot) {
        if (!dialogRoot || dialogRoot.nodeType !== 1) return;
        const targets = [dialogRoot];
        // 若外层有紧贴的全屏遮罩包装器，一并同步隐形，彻底消除黑屏闪动
        const parent = dialogRoot.parentElement;
        if (parent && parent !== document.body && parent !== document.documentElement) {
            const pCls = String(parent.className || '');
            if (/popup|dialog|layer|modal|mask/i.test(pCls)) {
                targets.push(parent);
            }
        }
        // 同级独立遮罩层（仅限刚挂载在 dialogRoot 紧邻的 mask/overlay/dialog-layer）
        const prev = dialogRoot.previousElementSibling;
        if (prev && /mask|overlay|backdrop|dialog-layer/i.test(String(prev.className || ''))) {
            targets.push(prev);
        }
        const next = dialogRoot.nextElementSibling;
        if (next && /mask|overlay|backdrop|dialog-layer/i.test(String(next.className || ''))) {
            targets.push(next);
        }

        for (const t of targets) {
            if (lastStealthHiddenNodes.has(t)) continue;
            t.dataset.bossUltHiddenDialog = '1';
            lastStealthHiddenNodes.add(t);
        }
    }

    function restoreStealthHiddenNodes() {
        for (const node of lastStealthHiddenNodes) {
            try {
                if (node && node.dataset) {
                    delete node.dataset.bossUltHiddenDialog;
                }
            } catch (_) { }
        }
        lastStealthHiddenNodes.clear();
    }

    function scheduleSafeRestoreStealthNodes(deadlineTs = Date.now() + 380) {
        if (lastStealthHiddenNodes.size === 0) return;
        let anyStillOpen = false;
        for (const node of lastStealthHiddenNodes) {
            try {
                if (node && node.isConnected && window.getComputedStyle(node).display !== 'none') {
                    anyStillOpen = true;
                    break;
                }
            } catch (_) { }
        }
        if (!anyStillOpen || Date.now() >= deadlineTs) {
            restoreStealthHiddenNodes();
            return;
        }
        setTimeout(() => scheduleSafeRestoreStealthNodes(deadlineTs), 45);
    }

    function findQuotaReminderOkButton(dialogRoot) {
        if (!dialogRoot) return null;
        const clickables = dialogRoot.querySelectorAll('a, button, span, div[role="button"], .btn, .sure-btn, .confirm-btn, .boss-btn');
        for (const node of clickables) {
            if (isOwnUiNode(node) || !isElementVisible(node)) continue;
            if (node.children.length > 2) continue;
            const txt = compactText(node.textContent);
            if (QUOTA_REMINDER_OK_BTN_RE.test(txt)) return node;
        }
        return null;
    }

    // 自动识别并原生点击「您今天已与120位BOSS沟通，还剩30次沟通机会哦」类非阻塞温馨提示（严格排除上限/0次/验证码）
    function tryDismissQuotaReminderNode(root) {
        if (!root || root.nodeType !== 1 || isOwnUiNode(root)) return null;
        const fullText = normText(root.textContent);
        if (!fullText || DANGER_DIALOG_TEXT_RE.test(fullText)) return null;
        const match = fullText.match(QUOTA_REMINDER_DIALOG_RE);
        if (!match) return null;

        const used = Number(match[1]) || 0;
        const remaining = Number(match[2]) || 0;
        if (remaining < 1) return null;

        const okBtn = findQuotaReminderOkButton(root);
        if (!okBtn) return null;

        if (root.dataset && root.dataset.bossUltQuotaDismissing === '1') {
            return { dismissed: true, alreadyPending: true, used, remaining };
        }
        if (root.dataset) root.dataset.bossUltQuotaDismissing = '1';

        const clickOk = () => {
            try {
                if (okBtn && okBtn.isConnected) okBtn.click();
            } catch (_) { }
        };
        clickOk();
        setTimeout(() => {
            if (root.isConnected && isElementVisible(root)) clickOk();
            setTimeout(() => {
                if (root.dataset) delete root.dataset.bossUltQuotaDismissing;
            }, 260);
        }, 120);

        if (isBatchActive()) {
            pushBatchLog('info', t('logQuotaDismissed', { remaining }), t('logQuotaDismissedSub', { used }));
        }
        if (config.showToast) {
            showToast({
                kind: 'info',
                title: t('toastQuotaTitle', { used, remaining }),
                subtitle: t('toastQuotaSub'),
                duration: 2600,
            });
        }
        return { dismissed: true, alreadyPending: false, used, remaining };
    }

    function inspectDialogNodeForStealth(candidateNode) {
        if (!applySession || applySession.state !== 'armed') return false;
        if (!candidateNode || candidateNode.nodeType !== 1 || isOwnUiNode(candidateNode)) return false;

        const root = findDialogRoot(candidateNode);
        if (!root || isOwnUiNode(root)) return false;

        // 必须是当前可见（或刚挂载尚未隐藏）的弹窗
        try {
            const st = window.getComputedStyle(root);
            if (st.display === 'none') return false;
        } catch (_) { }

        const fullText = normText(root.textContent);
        if (!fullText) return false;

        // 【最高优先级安全护盾】发现验证码 / 上限 / 异常 / 简历提醒，立刻放行并撤除隐形！
        if (DANGER_DIALOG_TEXT_RE.test(fullText)) {
            disarmStealth('danger_dialog', fullText.slice(0, 60));
            stats.safetyGuards += 1;
            persistStats();
            syncUiState();
            return false;
        }

        // 识别 120 次沟通等官方非阻塞额度提醒（剩余次数 >= 1）：原生自动点「好」不打断巡航
        const quotaRes = tryDismissQuotaReminderNode(root);
        if (quotaRes && quotaRes.dismissed) {
            const curSession = applySession;
            if (curSession && !quotaRes.alreadyPending) {
                setTimeout(() => {
                    if (!applySession || applySession.id !== curSession.id || curSession.finished || curSession.state !== 'armed') return;
                    const btnText = compactText(curSession.chatBtn?.textContent || '');
                    if (curSession.apiConfirmed || CONTINUED_CHAT_TEXT_RE.test(btnText)) {
                        scheduleNoDialogFallback(curSession);
                    } else if (isBatchActive() && APPLY_BTN_TEXT_RE.test(btnText)) {
                        // 提醒框拦截了本次点击、尚未发出打招呼：通知巡航静默重试本岗位一次，不记异常
                        disarmStealth('quota_reminder');
                        notifyBatchApplyResult('quota_reminder_retry', quotaRes);
                    }
                }, 420);
            }
            return true;
        }

        const { stayBtn, continueBtn } = findStayAndContinueButtons(root);
        if (!stayBtn) return false;

        // 二次语义校验：确认确实是「已向BOSS发送消息」成功弹窗
        const isGreetClass = /greet/i.test(String(root.className || '')) || Boolean(root.querySelector('.greet-boss-dialog'));
        const isGreetText = GREET_SUCCESS_TEXT_RE.test(fullText) || Boolean(continueBtn);
        if (!isGreetClass && !isGreetText) return false;

        // 命中！在浏览器首帧绘制前同步压隐
        applyTemporaryStealthHide(root);

        // 自动记忆特征 greet 类名，后续连微任务都不用等直接 0ms CSS 预隐
        const learned = buildSpecificGreetSelector(root);
        if (learned) saveLearnedDialogSelector(learned);

        // 顺手提取原生「继续沟通」上的聊天直达 URL
        const chatUrl = extractChatUrlFromContinueBtn(continueBtn);
        if (chatUrl && !applySession.job.chatUrl) {
            applySession.job.chatUrl = chatUrl;
        }

        // 执行原生「留在此页」点击闭环
        closeGreetDialogNatively(applySession, root, stayBtn);
        return true;
    }

    function scanActiveDialogsForStealth() {
        if (!applySession || applySession.state !== 'armed') return false;
        const nodes = document.querySelectorAll(GENERIC_DIALOG_CANDIDATE_SELECTOR);
        for (const n of nodes) {
            if (inspectDialogNodeForStealth(n)) return true;
        }
        return false;
    }

    function closeGreetDialogNatively(session, dialogRoot, stayBtn) {
        if (!session || session.state !== 'armed') return;
        session.state = 'closing';
        // 弹窗已经成功捕获并进入原生关闭阶段，延长硬超时避免 4.8s 临界点误把成功投递判为 timeout
        if (session.hardTimer) {
            clearTimeout(session.hardTimer);
            session.hardTimer = setTimeout(() => {
                if (applySession && applySession.id === session.id && !session.finished) {
                    finishStealthSuccess(session, 'stealth_dialog');
                }
            }, 900);
        }

        const isDialogStillOpen = (node) => {
            if (!node || !node.isConnected) return false;
            try {
                const st = window.getComputedStyle(node);
                if (st.display === 'none') return false;
                const r = node.getBoundingClientRect();
                return r.width > 0 && r.height > 0;
            } catch (_) {
                return false;
            }
        };

        const triggerNativeStay = () => {
            try {
                if (stayBtn && stayBtn.isConnected) {
                    stayBtn.click();
                }
            } catch (_) { }
        };

        // 在微任务中第一时间触发原生「留在此页」，让 Vue 正常走关闭回调并解锁滚动
        queueMicrotask(() => {
            triggerNativeStay();

            // 65ms 后校验弹窗是否已由 Vue 正常关闭；极少数过渡场景下补点一次原生「留在此页」或右上角「×」
            setTimeout(() => {
                if (!session || session.finished) return;
                if (isDialogStillOpen(dialogRoot)) {
                    triggerNativeStay();
                    setTimeout(() => {
                        if (!session || session.finished) return;
                        if (isDialogStillOpen(dialogRoot)) {
                            const closeIcon = dialogRoot.querySelector('.close, .icon-close, .boss-popup__close, .dialog-close, [class*="close"]');
                            if (closeIcon && typeof closeIcon.click === 'function') {
                                try { closeIcon.click(); } catch (_) { }
                            }
                        }
                        finishStealthSuccess(session, 'stealth_dialog');
                    }, 90);
                } else {
                    finishStealthSuccess(session, 'stealth_dialog');
                }
            }, 65);
        });
    }

    function scheduleNoDialogFallback(session) {
        if (!session || session.finished || session.noDialogTimer) return;
        session.noDialogTimer = setTimeout(() => {
            if (!session || session.finished || session.state !== 'armed') return;
            // 最后再扫一次弹窗，确保没有漏网之鱼
            if (scanActiveDialogsForStealth()) return;
            // 若 API 已确认成功 或 按钮已原生翻转为「继续沟通」，视为无弹窗直接成功
            const btnText = compactText(session.chatBtn?.textContent || '');
            if (session.apiConfirmed || CONTINUED_CHAT_TEXT_RE.test(btnText)) {
                finishStealthSuccess(session, 'native_direct');
            }
        }, NO_DIALOG_FALLBACK_MS);
    }

    function disarmStealth(reason = 'done', detailMsg = '') {
        if (document.documentElement) {
            delete document.documentElement.dataset.bossUltStealth;
        }
        if (armedObserver) {
            try { armedObserver.disconnect(); } catch (_) { }
            armedObserver = null;
        }
        if (buttonObserver) {
            try { buttonObserver.disconnect(); } catch (_) { }
            buttonObserver = null;
        }
        if (applySession) {
            if (applySession.hardTimer) clearTimeout(applySession.hardTimer);
            if (applySession.noDialogTimer) clearTimeout(applySession.noDialogTimer);
            if (!applySession.finished && reason !== 'success') {
                applySession.state = 'aborted';
                applySession.finished = true;
            }
        }
        // 延迟极短一帧清理隐藏属性（若是异常中止则立刻同步还原，保证验证码/上限框 0ms 立现）
        if (reason === 'danger_dialog' || reason === 'api_error') {
            restoreStealthHiddenNodes();
            notifyBatchApplyResult('danger', detailMsg || t('errPlatformLimitOrVerify'));
            if (config.showToast) {
                showToast({
                    kind: 'warn',
                    title: isBatchActive() ? t('toastBreakerBatchTitle') : t('toastBreakerManualTitle'),
                    subtitle: detailMsg ? detailMsg.slice(0, 42) : t('toastBreakerDefaultSub'),
                    duration: 4600,
                });
            }
        } else {
            if (reason === 'timeout') {
                notifyBatchApplyResult('timeout', t('errApplyConfirmTimeout'));
            }
            scheduleSafeRestoreStealthNodes(Date.now() + 380);
        }
    }

    function armStealthApply(snapshot) {
        // 先清理任何遗留会话
        if (applySession && !applySession.finished) {
            disarmStealth('superseded');
        }

        const session = {
            id: `s_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            state: 'armed', // 'armed' | 'closing' | 'succeeded' | 'aborted'
            finished: false,
            apiConfirmed: false,
            startedAt: Date.now(),
            job: snapshot.job,
            chatBtn: snapshot.chatBtn,
            activeCard: snapshot.activeCard,
            activeIndex: snapshot.activeIndex,
            routeKind: snapshot.routeKind,
            hardTimer: null,
            noDialogTimer: null,
        };
        applySession = session;

        // 1) 开启武装期定向 CSS 预隐护盾（仅针对明确 greet-boss-dialog）
        if (document.documentElement) {
            document.documentElement.dataset.bossUltStealth = 'armed';
        }

        // 2) 安装首帧前同步 MutationObserver，捕获任何动态插入、文本更新或由 display:none 显示的弹窗
        armedObserver = new MutationObserver((mutations) => {
            if (!applySession || applySession.id !== session.id || session.state !== 'armed') return;
            for (const m of mutations) {
                if (m.type === 'childList') {
                    for (const node of m.addedNodes) {
                        if (node.nodeType !== 1 || isOwnUiNode(node)) continue;
                        if (inspectDialogNodeForStealth(node)) return;
                        if (node.querySelector) {
                            const nested = node.querySelector(GENERIC_DIALOG_CANDIDATE_SELECTOR);
                            if (nested && inspectDialogNodeForStealth(nested)) return;
                        }
                    }
                    if (m.target && m.target.nodeType === 1 && !isOwnUiNode(m.target)) {
                        const dlg = m.target.closest && m.target.closest(GENERIC_DIALOG_CANDIDATE_SELECTOR);
                        if (dlg && inspectDialogNodeForStealth(dlg)) return;
                    }
                } else if (m.type === 'attributes' && m.target && m.target.nodeType === 1) {
                    if (isOwnUiNode(m.target)) continue;
                    const dlg = m.target.matches && m.target.matches(GENERIC_DIALOG_CANDIDATE_SELECTOR)
                        ? m.target
                        : (m.target.closest && m.target.closest(GENERIC_DIALOG_CANDIDATE_SELECTOR));
                    if (dlg && inspectDialogNodeForStealth(dlg)) return;
                }
            }
        });

        try {
            armedObserver.observe(document.body || document.documentElement, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['style', 'class'],
            });
        } catch (_) { }

        // 3) 监听被点击的「立即沟通」按钮文本翻转（「立即沟通」->「继续沟通」）
        if (session.chatBtn && session.chatBtn.isConnected) {
            buttonObserver = new MutationObserver(() => {
                if (!applySession || applySession.id !== session.id || session.finished) return;
                const txt = compactText(session.chatBtn.textContent);
                if (CONTINUED_CHAT_TEXT_RE.test(txt)) {
                    scheduleNoDialogFallback(session);
                }
            });
            try {
                buttonObserver.observe(session.chatBtn, {
                    childList: true,
                    subtree: true,
                    characterData: true,
                });
            } catch (_) { }
        }

        // 4) 硬超时保底解除武装，永不卡死状态（若已进入 closing 收尾阶段则不再误判超时）
        session.hardTimer = setTimeout(() => {
            if (applySession && applySession.id === session.id && !session.finished && session.state === 'armed') {
                disarmStealth('timeout');
            }
        }, STEALTH_ARM_TIMEOUT_MS);

        // 立即扫一次防止同步挂载
        queueMicrotask(scanActiveDialogsForStealth);
    }

    function recordSuccessfulApply(session, channel) {
        const job = session.job || {};
        const today = getTodayKey();
        if (stats.day !== today) {
            stats.day = today;
            stats.todayApplies = 0;
        }
        stats.todayApplies += 1;
        stats.totalApplies += 1;
        if (channel === 'stealth_dialog') stats.stealthClosed += 1;
        persistStats();

        const entry = {
            id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            jobId: job.jobId || '',
            key: job.key || makeJobKey(job.jobId, job.title, job.company),
            title: job.title || t('jobCurrentFallback'),
            company: job.company || '',
            salary: cleanSafeText(job.salary || '', 40),
            city: job.city || '',
            bossName: job.bossName || '',
            activeDesc: job.activeDesc || '',
            jobUrl: job.jobUrl || '',
            chatUrl: job.chatUrl || '',
            channel,
            ts: Date.now(),
        };

        // 避免同岗位重复刷屏，顶置最新记录
        if (entry.key) {
            historyList = historyList.filter((h) => h.key !== entry.key);
            appliedKeys.add(entry.key);
        }
        if (entry.jobId) appliedKeys.add(`id:${entry.jobId}`);
        const tc = makeJobKey('', entry.title, entry.company);
        if (tc) appliedKeys.add(tc);

        historyList.unshift(entry);
        if (historyList.length > MAX_HISTORY) historyList.length = MAX_HISTORY;
        persistHistory();

        if (session.activeCard && session.activeCard.isConnected) {
            session.activeCard.dataset.bossUltApplied = '1';
            lastAppliedCardRef = session.activeCard;
        }
        decorateAppliedCards();
        syncUiState();
        return entry;
    }

    function finishStealthSuccess(session, channel) {
        if (!session || session.finished) return;
        session.state = 'succeeded';
        session.finished = true;

        disarmStealth('success');
        const entry = recordSuccessfulApply(session, channel);

        // 若正由批量巡航状态机接管，直接唤醒批量引擎并禁止独立 autoAdvance 抢跑（彻底杜绝双重跳岗）
        const managedByBatch = isBatchActive();
        if (managedByBatch) {
            notifyBatchApplyResult('success', entry);
        }

        const shouldAdvance = Boolean(!managedByBatch && config.autoAdvance && session.routeKind === 'split');

        // 达到温和日限提醒阈值
        const hitDailyWarn = config.dailyWarnThreshold > 0 && stats.todayApplies === config.dailyWarnThreshold;

        if (config.showToast) {
            const subParts = [];
            if (entry.company) subParts.push(entry.company);
            if (entry.salary) subParts.push(entry.salary);
            if (hitDailyWarn) {
                subParts.push(t('toastDailyWarnSub', { count: stats.todayApplies }));
            } else if (managedByBatch) {
                subParts.push(
                    batchState.totalRounds > 1
                        ? t('toastBatchProgressRound', {
                            cur: batchState.currentRound,
                            total: batchState.totalRounds,
                            done: batchState.appliedInRun + 1,
                            max: config.batchMaxCount,
                        })
                        : t('toastBatchProgressSingle', {
                            done: batchState.appliedInRun + 1,
                            max: config.batchMaxCount,
                        })
                );
            } else if (shouldAdvance) {
                subParts.push(t('toastStayedAndAdvancing'));
            } else {
                subParts.push(t('toastStayedSilently'));
            }

            const actions = [];
            if (shouldAdvance && session.activeCard && session.activeCard.isConnected) {
                actions.push({
                    label: t('toastBtnRewind'),
                    onClick: () => selectJobCardSmoothly(session.activeCard, { resetDetail: true, reason: 'rewind' }),
                });
            }
            if (entry.chatUrl) {
                actions.push({
                    label: t('toastBtnChat'),
                    primary: true,
                    onClick: () => window.open(entry.chatUrl, '_blank', 'noopener,noreferrer'),
                });
            }

            showToast({
                kind: hitDailyWarn ? 'warn' : 'success',
                title: t('toastAppliedTitle', { title: entry.title }),
                subtitle: subParts.join(' · '),
                actions,
                duration: hitDailyWarn ? 4500 : (managedByBatch ? 1900 : TOAST_DURATION_MS),
            });
        }

        if (shouldAdvance) {
            if (activeAdvanceTimer) clearTimeout(activeAdvanceTimer);
            const delay = getAdvanceDelayMs();
            activeAdvanceTimer = setTimeout(() => {
                activeAdvanceTimer = null;
                advanceToNextJob(session.activeCard, session.activeIndex);
            }, delay);
        }
    }

    /* =========================================================================
     * 6. 投完丝滑滑向下一岗引擎（精准定位 + 舒适居中跟滚 + 触底懒加载 + JD 回顶）
     * ========================================================================= */

    function findScrollableAncestor(elNode) {
        let cur = elNode ? elNode.parentElement : null;
        while (cur && cur !== document.body && cur !== document.documentElement) {
            try {
                const st = window.getComputedStyle(cur);
                const oy = st.overflowY;
                if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && cur.scrollHeight > cur.clientHeight + 24) {
                    return cur;
                }
            } catch (_) { }
            cur = cur.parentElement;
        }
        return null;
    }

    function scrollCardIntoComfortableView(card, instant = false) {
        if (!card || !card.isConnected) return;
        const behavior = instant ? 'auto' : 'smooth';
        const scroller = findScrollableAncestor(card);

        if (scroller) {
            const cRect = card.getBoundingClientRect();
            const sRect = scroller.getBoundingClientRect();
            // 目标黄金视觉线：位于左侧列表容器顶部往下约 28% 处（上方保留 1 条回顾，下方展示多条预告）
            const offsetInScroller = (cRect.top - sRect.top) + scroller.scrollTop;
            const targetTop = Math.max(0, offsetInScroller - Math.round(sRect.height * 0.28));
            try {
                scroller.scrollTo({ top: targetTop, behavior });
            } catch (_) {
                scroller.scrollTop = targetTop;
            }
            return;
        }

        // 页面整体滚动模式（无独立左侧滚动容器）
        const rect = card.getBoundingClientRect();
        const targetY = Math.max(0, window.scrollY + rect.top - Math.round(window.innerHeight * 0.28));
        try {
            window.scrollTo({ top: targetY, behavior });
        } catch (_) {
            window.scrollTo(0, targetY);
        }
    }

    function resetDetailPanelScroll(instant = false) {
        if (!config.resetDetailScroll) return;
        const detail = getDetailContainer();
        if (!detail) return;
        const behavior = instant ? 'auto' : 'smooth';

        const scrollTargets = new Set();
        const tryAdd = (n) => {
            if (!n || !n.isConnected) return;
            try {
                if (n.scrollTop > 0 || n.scrollHeight > n.clientHeight + 20) {
                    const oy = window.getComputedStyle(n).overflowY;
                    if (oy === 'auto' || oy === 'scroll' || oy === 'overlay' || n.scrollTop > 0) {
                        scrollTargets.add(n);
                    }
                }
            } catch (_) { }
        };

        tryAdd(detail);
        tryAdd(detail.parentElement);
        const innerCandidates = detail.querySelectorAll('.job-detail-body, .job-detail-content, .detail-content, [class*="scroll"], [class*="detail-body"]');
        innerCandidates.forEach(tryAdd);

        for (const t of scrollTargets) {
            if (t.scrollTop > 2) {
                try {
                    t.scrollTo({ top: 0, behavior });
                } catch (_) {
                    t.scrollTop = 0;
                }
            }
        }
    }

    function clickJobCardInPlace(card) {
        if (!card || !card.isConnected) return false;
        // 核心避坑：绝不直接点击带 target="_blank" 或指向公司主页 /gongsi/ 的 <a>，避免弹出新标签页！
        const safeInner = card.querySelector('.job-card-body, .card-area, .job-info, .job-title');
        let clickTarget = card;
        if (safeInner && isElementVisible(safeInner)) {
            const insideBlankLink = safeInner.closest('a[target="_blank"]');
            if (!insideBlankLink) clickTarget = safeInner;
        }

        try {
            clickTarget.click();
        } catch (_) {
            try { card.click(); } catch (__) { }
        }

        // 150ms 后校验该卡片是否已切为 active；若 Vue 只在特定内部节点绑定事件则兜底补点一次非新开标签子节点
        setTimeout(() => {
            if (!card.isConnected || isCardActive(card)) return;
            const titleLink = card.querySelector('a.job-name, a[href*="/job_detail/"]');
            if (titleLink && titleLink.getAttribute('target') !== '_blank') {
                try { titleLink.click(); } catch (_) { }
            } else {
                try { card.click(); } catch (_) { }
            }
        }, 150);

        return true;
    }

    function pulseCardHighlight(card) {
        if (!card || !card.isConnected) return;
        card.classList.remove('boss-ult-just-focused');
        void card.offsetWidth;
        card.classList.add('boss-ult-just-focused');
        setTimeout(() => {
            try { card.classList.remove('boss-ult-just-focused'); } catch (_) { }
        }, 650);
    }

    function selectJobCardSmoothly(card, opts = {}) {
        if (!card || !card.isConnected) return false;
        const instant = config.advancePacing === 'instant' && !opts.forceSmooth;

        clickJobCardInPlace(card);
        scrollCardIntoComfortableView(card, instant);
        pulseCardHighlight(card);

        if (opts.resetDetail !== false && config.resetDetailScroll) {
            resetDetailPanelScroll(instant);
            // Vue 异步切换右侧 JD 后再轻柔确保一次回顶
            setTimeout(() => resetDetailPanelScroll(true), 240);
        }

        return true;
    }

    function triggerLazyLoadMore(cards) {
        if (!config.autoLoadMore || !cards || cards.length === 0) return false;
        const lastCard = cards[cards.length - 1];
        const scroller = findScrollableAncestor(lastCard);
        // 同步把列表底部的加载哨兵元素（若有）滚入视口，确保触发 IntersectionObserver 与 scroll 监听
        const sentinel = lastCard.nextElementSibling || lastCard.parentElement?.nextElementSibling;
        if (scroller) {
            try {
                scroller.scrollTop = scroller.scrollHeight;
                scroller.dispatchEvent(new Event('scroll', { bubbles: true }));
                if (sentinel && isElementVisible(sentinel)) {
                    sentinel.scrollIntoView({ behavior: 'auto', block: 'end' });
                }
            } catch (_) { }
            return true;
        }
        try {
            const docBottom = Math.max(document.documentElement?.scrollHeight || 0, document.body?.scrollHeight || 0);
            if (docBottom > 0) window.scrollTo(0, docBottom);
            else lastCard.scrollIntoView({ behavior: 'auto', block: 'end' });
            if (sentinel && isElementVisible(sentinel)) {
                sentinel.scrollIntoView({ behavior: 'auto', block: 'end' });
            }
            window.dispatchEvent(new Event('scroll'));
        } catch (_) { }
        return true;
    }

    function tryClickPaginationNext() {
        const nextBtn = document.querySelector(
            '.options-pages a.next:not(.disabled), .options-pages .ui-icon-arrow-right, .pagination .btn-next:not(:disabled)'
        );
        if (!nextBtn || !isElementVisible(nextBtn)) return false;
        const anchor = nextBtn.closest('a, button') || nextBtn;
        if (anchor.classList.contains('disabled') || anchor.disabled) return false;
        try {
            anchor.click();
            return true;
        } catch (_) {
            return false;
        }
    }

    function pickTargetCard(cards, startIdx, direction = 1, respectSkipApplied = true) {
        if (!cards || cards.length === 0) return null;
        if (direction > 0) {
            for (let i = startIdx + 1; i < cards.length; i++) {
                if (respectSkipApplied && config.skipAppliedJobs && isCardAlreadyApplied(cards[i])) {
                    continue;
                }
                return { card: cards[i], index: i };
            }
            return null;
        }
        for (let i = startIdx - 1; i >= 0; i--) {
            return { card: cards[i], index: i };
        }
        return null;
    }

    async function advanceToNextJob(prevCard = null, prevIndex = -1, opts = {}) {
        if (activeAdvanceTimer) {
            clearTimeout(activeAdvanceTimer);
            activeAdvanceTimer = null;
        }
        const direction = opts.direction === -1 ? -1 : 1;
        const respectSkip = opts.respectSkip !== undefined ? Boolean(opts.respectSkip) : (direction > 0);
        const cards = getJobCards();
        if (cards.length === 0) return false;

        let { index: curIdx } = findActiveJobCard(cards, prevCard);
        if (curIdx < 0 && prevIndex >= 0 && prevIndex < cards.length) {
            curIdx = prevIndex;
        }
        if (curIdx < 0) curIdx = direction > 0 ? -1 : cards.length;

        const picked = pickTargetCard(cards, curIdx, direction, respectSkip);

        if (picked) {
            selectJobCardSmoothly(picked.card, { resetDetail: true, forceSmooth: Boolean(opts.fromHotkey) });
            if (direction > 0 && !opts.fromHotkey) {
                stats.autoAdvances += 1;
                persistStats();
                syncUiState();
            }
            // 快刷到列表底部（剩余 <= 3 条）时，顺手轻推懒加载提前预拉后续岗位，避免断档
            if (direction > 0 && config.autoLoadMore && picked.index >= cards.length - 3) {
                setTimeout(() => {
                    const scroller = findScrollableAncestor(picked.card);
                    if (scroller) scroller.dispatchEvent(new Event('scroll', { bubbles: true }));
                }, 480);
            }
            return true;
        }

        // 向上已到首条
        if (direction < 0) {
            if (config.showToast) {
                showToast({ kind: 'info', title: t('toastFirstJob'), duration: 1600 });
            }
            return false;
        }

        // 向下已到已加载末尾：尝试触发 BOSS 原生懒加载等待新卡片挂载
        if (config.autoLoadMore) {
            const beforeCount = cards.length;
            triggerLazyLoadMore(cards);

            const loaded = await new Promise((resolve) => {
                const deadline = Date.now() + LOAD_MORE_WAIT_MS;
                const check = () => {
                    const fresh = getJobCards();
                    if (fresh.length > beforeCount) {
                        resolve(fresh);
                        return;
                    }
                    if (Date.now() >= deadline) {
                        resolve(fresh);
                        return;
                    }
                    setTimeout(check, 160);
                };
                setTimeout(check, 220);
            });

            const afterPick = pickTargetCard(loaded, Math.max(curIdx, beforeCount - 1), 1, respectSkip);
            if (afterPick) {
                selectJobCardSmoothly(afterPick.card, { resetDetail: true });
                if (!opts.fromHotkey) {
                    stats.autoAdvances += 1;
                    persistStats();
                    syncUiState();
                }
                return true;
            }

            // 尝试翻页按钮（若为传统分页搜索页）
            if (tryClickPaginationNext()) {
                if (config.showToast) {
                    showToast({ kind: 'info', title: t('toastNextPage'), duration: 2200 });
                }
                return true;
            }
        }

        if (config.showToast) {
            showToast({
                kind: 'info',
                title: t('toastListEndTitle'),
                subtitle: config.skipAppliedJobs ? t('toastListEndSubSkipped') : t('toastListEndSubEnd'),
                duration: 2600,
            });
        }
        return false;
    }

    /* =========================================================================
     * 6.5 安全拟人多轮批量巡航状态机引擎（期望标签精准归位 · 跨刷新接力 · 风控熔断）
     * ========================================================================= */

    function isBatchActive() {
        return batchState.status === 'running' || batchState.status === 'paused';
    }

    function isBatchRunAlive(runId) {
        return batchState.runId === runId && (batchState.status === 'running' || batchState.status === 'paused');
    }

    // ---- 期望/行业标签栏识别（推荐 | 自定义求职期望 / 行业标签）----

    const TAB_BADGE_TEXT_RE = /^(?:行业|期望|热|新|推荐职位)$/;

    function normalizeExpectTabLabel(node) {
        if (!node) return { raw: '', core: '' };
        const primaryEl = findTabPrimaryTextElement(node);
        const attrTitle = normText(
            node.getAttribute?.('title')
            || node.getAttribute?.('aria-label')
            || primaryEl?.getAttribute?.('title')
            || primaryEl?.getAttribute?.('aria-label')
            || ''
        );
        const raw = compactText(node.textContent || '');
        const primaryRaw = primaryEl && primaryEl !== node ? compactText(primaryEl.textContent || '') : '';
        // 优先取主文字节点（避免把角标「行业」混入），若属性 title 提供完整未截断名且不含其他标签则采用
        let chosen = primaryRaw || raw;
        if (attrTitle && compactText(attrTitle).length >= chosen.length && compactText(attrTitle).length <= 36) {
            chosen = compactText(attrTitle);
        }
        // 去除角标「行业」「期望」以及末尾省略号，保留最稳的核心识别名
        const core = chosen
            .replace(/(?:行业|期望|推荐职位)$/g, '')
            .replace(/(?:\.{2,}|…)$/g, '')
            .trim();
        return { raw, core: core || raw };
    }

    function isTealColorString(rgbStr) {
        if (!rgbStr || typeof rgbStr !== 'string') return false;
        const m = rgbStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?/);
        if (!m) return false;
        if (m[4] !== undefined && Number(m[4]) <= 0.05) return false;
        const r = Number(m[1]), g = Number(m[2]), b = Number(m[3]);
        return g >= r + 35 && b >= r + 35 && g >= 115;
    }

    function isTabBadgeNode(elNode) {
        if (!elNode || elNode.nodeType !== 1) return false;
        const txt = compactText(elNode.textContent);
        if (TAB_BADGE_TEXT_RE.test(txt)) return true;
        const cls = String(elNode.className || '');
        if (/(?:^|[-_])(tag|badge|icon|sub-tag)(?:$|[-_])/i.test(cls) && txt.length <= 4) return true;
        return false;
    }

    // 精准定位标签的主标题文字节点（严格排除「行业」「期望」等常亮青色角标，杜绝误判未激活标签！）
    function findTabPrimaryTextElement(tabEl) {
        if (!tabEl || tabEl.nodeType !== 1) return tabEl;
        let bestEl = null;
        let bestLen = 0;
        try {
            const walker = document.createTreeWalker(tabEl, NodeFilter.SHOW_TEXT);
            let tNode;
            while ((tNode = walker.nextNode())) {
                const txt = compactText(tNode.nodeValue);
                if (!txt || TAB_BADGE_TEXT_RE.test(txt)) continue;
                const parent = tNode.parentElement;
                if (!parent || isTabBadgeNode(parent)) continue;
                if (txt.length > bestLen) {
                    bestLen = txt.length;
                    bestEl = parent;
                }
            }
        } catch (_) { }
        return bestEl || tabEl;
    }

    function hasExplicitActiveClass(elNode) {
        if (!elNode || !elNode.classList) return false;
        if (elNode.getAttribute('aria-selected') === 'true' || elNode.getAttribute('aria-current') === 'page') {
            return true;
        }
        for (const c of elNode.classList) {
            if (/^(?:active|is-active|selected|is-selected|cur|current|on)$/i.test(c)) return true;
            if (/(?:^|[-_])(active|selected|current)(?:$|[-_])/i.test(c)) return true;
        }
        return false;
    }

    function isNodeInsideJobListOrDetail(elNode) {
        if (!elNode || !elNode.closest) return false;
        return Boolean(elNode.closest('li.job-card-box, .job-card-wrap, li.job-card-wrapper, .job-list-container, .rec-job-list, .job-detail-box, .job-detail-container'));
    }

    function hasStickyOrFixedAncestor(elNode) {
        let cur = elNode;
        for (let depth = 0; depth < 6 && cur && cur !== document.body; depth++) {
            try {
                const pos = window.getComputedStyle(cur).position;
                if (pos === 'fixed' || pos === 'sticky') return true;
            } catch (_) { }
            cur = cur.parentElement;
        }
        return false;
    }

    // 同时兼容未滚动页顶、滚动后文档顶部位置以及吸顶状态栏（彻底解决首轮下滑后刷新前漏检标签/城市栏）
    function isInTopControlBand(elNode, rect, minDocTop = 25, maxDocTop = 340) {
        if (!elNode || !rect || isNodeInsideJobListOrDetail(elNode)) return false;
        const docTop = rect.top + (window.scrollY || 0);
        if (docTop >= minDocTop && docTop <= maxDocTop) return true;
        if (rect.top >= 0 && rect.top <= maxDocTop && hasStickyOrFixedAncestor(elNode)) return true;
        return false;
    }

    function getExpectTabActiveScore(tabEl) {
        if (!tabEl || !tabEl.isConnected) return 0;
        let score = 0;
        const primaryEl = findTabPrimaryTextElement(tabEl);

        // 收集该独立标签的所有核心检查节点：自身、从主文字到自身的中间包裹层、以及仅包裹本标签的单层父容器（绝不扫角标）
        const checkNodes = new Set([tabEl]);
        if (primaryEl && primaryEl !== tabEl && !isTabBadgeNode(primaryEl)) {
            let cur = primaryEl;
            for (let d = 0; d < 5 && cur && cur !== tabEl; d++) {
                if (!isTabBadgeNode(cur)) checkNodes.add(cur);
                cur = cur.parentElement;
            }
        }
        const parentEl = tabEl.parentElement;
        if (parentEl && parentEl !== document.body && !isOwnUiNode(parentEl)) {
            try {
                const pr = parentEl.getBoundingClientRect();
                if (pr.width <= 260 && pr.height <= 80 && countTabBadgesInside(parentEl) <= 1 && countDistinctTabTextGroups(parentEl) <= 1) {
                    checkNodes.add(parentEl);
                }
            } catch (_) { }
        }

        // 1) 显式激活类名（覆盖根/中间层/单标签父层，避免「推荐」的 active 类挂在包裹层上被漏判）
        for (const n of checkNodes) {
            if (hasExplicitActiveClass(n)) {
                score += 100;
                break;
            }
        }

        // 2) 主文字节点本身呈 BOSS 青绿色（严格跳过常亮青色的「行业」小角标）
        try {
            const pStyle = window.getComputedStyle(primaryEl || tabEl);
            if (isTealColorString(pStyle.color)) score += 60;
        } catch (_) { }

        // 3) 标签底部青色下划线 / 伪元素指示条（::after / ::before / border-bottom / 可见短横条子节点）
        let foundUnderline = false;
        try {
            for (const n of checkNodes) {
                if (foundUnderline) break;
                const rStyle = window.getComputedStyle(n);
                if (parseFloat(rStyle.borderBottomWidth) > 0 && isTealColorString(rStyle.borderBottomColor)) {
                    foundUnderline = true;
                    break;
                }
                for (const pseudo of ['::after', '::before']) {
                    const ps = window.getComputedStyle(n, pseudo);
                    if (ps && ps.content && ps.content !== 'none' && ps.display !== 'none') {
                        const bg = ps.backgroundColor || '';
                        const bgi = ps.backgroundImage || '';
                        if (isTealColorString(bg) || /0,\s*190|0,\s*166|#00b|#00a|00bebd|00d2d1/i.test(bgi)) {
                            foundUnderline = true;
                            break;
                        }
                    }
                }
            }
            // 兼容真实 DOM 下划线节点（如 <i class="active-line"> / <span class="bar">）
            if (!foundUnderline && tabEl.querySelectorAll) {
                for (const sub of tabEl.querySelectorAll('i, b, em, span, div')) {
                    if (isTabBadgeNode(sub) || compactText(sub.textContent).length > 0) continue;
                    const sr = sub.getBoundingClientRect();
                    if (sr.height >= 1 && sr.height <= 6 && sr.width >= 12 && sr.width <= 160) {
                        const ss = window.getComputedStyle(sub);
                        const bg = ss.backgroundColor || '';
                        const bgi = ss.backgroundImage || '';
                        if (isTealColorString(bg) || /0,\s*190|0,\s*166|linear-gradient/i.test(bgi)) {
                            foundUnderline = true;
                            break;
                        }
                    }
                }
            }
        } catch (_) { }
        if (foundUnderline) score += 40;

        return score;
    }

    function isExpectTabActive(tabEl) {
        return getExpectTabActiveScore(tabEl) >= 40;
    }

    function isMatchedTabCurrentlyActive(matched) {
        if (!matched || !matched.el || !matched.el.isConnected) return false;
        const cur = detectActiveExpectTab();
        if (cur) {
            if (cur.el === matched.el) return true;
            if (matched.core && cur.core === matched.core) return true;
        }
        return isExpectTabActive(matched.el);
    }

    function countTabBadgesInside(node) {
        if (!node || !node.querySelectorAll) return 0;
        let count = 0;
        for (const elNode of node.querySelectorAll('span, em, i, small, div')) {
            if (elNode.children.length > 0) continue;
            if (TAB_BADGE_TEXT_RE.test(compactText(elNode.textContent))) count += 1;
        }
        return count;
    }

    function countDistinctTabTextGroups(node) {
        if (!node || node.nodeType !== 1) return 0;
        let count = 0;
        try {
            const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
            let tNode;
            while ((tNode = walker.nextNode())) {
                const txt = compactText(tNode.nodeValue);
                if (!txt || txt.length < 2 || TAB_BADGE_TEXT_RE.test(txt)) continue;
                const parent = tNode.parentElement;
                if (!parent || isTabBadgeNode(parent)) continue;
                count += 1;
            }
        } catch (_) {}
        return count;
    }

    function findExpectTabs() {
        if (getRouteKind() !== 'split') return [];

        const isValidLeafTab = (n, recTop) => {
            if (!n || isOwnUiNode(n) || !isElementVisible(n) || isNodeInsideJobListOrDetail(n)) return false;
            if (n.querySelector('input, textarea, form')) return false;
            const r = n.getBoundingClientRect();
            if (!isInTopControlBand(n, r, 25, 300) || r.height < 16 || r.height > 64 || r.width < 22 || r.width > 240) return false;
            if (recTop !== null && Math.abs(r.top - recTop) > 28) return false;
            const txt = compactText(n.textContent);
            // 排除右侧「+」添加按钮、分隔竖线「|」以及搜索/地图/清空等非期望标签
            if (!txt || txt.length < 2 || txt.length > 32 || /^(?:搜索|地图|清空|\+|\|)$/.test(txt)) return false;
            // 单张真实标签内部绝不可能同时存在 >= 2 个「行业/期望」角标
            if (countTabBadgesInside(n) >= 2) return false;
            return true;
        };

        // 递归拆包容器（核心修复：解决 BOSS 将所有「行业/期望」标签包在同一个嵌套 expect-list 容器里导致合并误点的 Bug！）
        const collectLeafTabs = (container, recTop, out, depth = 0) => {
            if (!container || depth > 5) return;
            const children = Array.from(container.children || []);
            for (const ch of children) {
                if (isOwnUiNode(ch) || !isElementVisible(ch)) continue;
                if (ch.querySelector('input, textarea, form')) continue;
                const r = ch.getBoundingClientRect();
                if (r.height < 14 || r.height > 80 || Math.abs(r.top - recTop) > 32) continue;

                const txt = compactText(ch.textContent);
                if (!txt || txt.length < 2 || /^(?:搜索|地图|清空|\+|\|)$/.test(txt)) continue;

                // 判断 ch 是「多个标签的包裹容器」还是「单个独立标签」：
                // 1) 内部包含 >= 2 个「行业/期望」角标 -> 必是容器，继续下钻！
                // 2) 内部有 >= 2 个非角标横向子元素（各自具备独立标签文本） -> 必是容器，继续下钻！
                // 3) 内部有 >= 2 组独立非角标主文本节点，且存在子元素可继续拆分 -> 继续下钻！
                const badgeCount = countTabBadgesInside(ch);
                const subTabLikeChildren = Array.from(ch.children || []).filter((sub) => {
                    if (isOwnUiNode(sub) || !isElementVisible(sub) || isTabBadgeNode(sub)) return false;
                    const sr = sub.getBoundingClientRect();
                    const stxt = compactText(sub.textContent);
                    return sr.width >= 22 && sr.height >= 14 && stxt.length >= 2 && !TAB_BADGE_TEXT_RE.test(stxt) && !/^(?:搜索|地图|清空|\+|\|)$/.test(stxt);
                });

                const isMultiTabWrapper = badgeCount >= 2
                    || subTabLikeChildren.length >= 2
                    || (subTabLikeChildren.length === 1 && countDistinctTabTextGroups(ch) >= 2 && ch.children.length > 0);

                if (isMultiTabWrapper) {
                    collectLeafTabs(ch, recTop, out, depth + 1);
                    continue;
                }

                // 若 ch 只是单层外框包装（例如 <li><a class="tab">推荐</a></li> 或 <div><div class="item">技术(上海)行业</div></div>），
                // 当且仅当其尺寸过宽时下钻，否则保留当前可点击单标签节点
                if (r.width > 240 && ch.children.length > 0) {
                    collectLeafTabs(ch, recTop, out, depth + 1);
                    continue;
                }

                if (isValidLeafTab(ch, recTop)) {
                    out.push(ch);
                }
            }
        };

        // 策略 1：锚定精确文本为「推荐」的顶部标签，向上找到整条水平标签栏再递归拆出每个独立叶标签
        const candidates = document.querySelectorAll('a, li, div, span, button');
        let recAnchor = null;
        for (const elNode of candidates) {
            if (isOwnUiNode(elNode) || elNode.children.length > 2 || isNodeInsideJobListOrDetail(elNode)) continue;
            if (compactText(elNode.textContent) !== '推荐') continue;
            if (!isElementVisible(elNode)) continue;
            const r = elNode.getBoundingClientRect();
            if (isInTopControlBand(elNode, r, 30, 280) && r.left < window.innerWidth * 0.6) {
                recAnchor = elNode;
                break;
            }
        }

        if (recAnchor) {
            const recTop = recAnchor.getBoundingClientRect().top;
            let cur = recAnchor;
            for (let depth = 0; depth < 5 && cur && cur.parentElement; depth++) {
                const parent = cur.parentElement;
                const pRect = parent.getBoundingClientRect();
                if (pRect.height > 120) break;
                const found = [];
                collectLeafTabs(parent, recTop, found, 0);
                // 按从左到右排序并去重（避免父子重叠）
                const deduped = found
                    .filter((node) => !found.some((other) => other !== node && node.contains(other)))
                    .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
                if (deduped.length >= 2 && deduped.length <= 12) {
                    const hasRec = deduped.some((s) => normalizeExpectTabLabel(s).core === '推荐');
                    if (hasRec) {
                        return deduped.map((node, index) => {
                            const { raw, core } = normalizeExpectTabLabel(node);
                            return { el: node, index, raw, core };
                        });
                    }
                }
                cur = parent;
            }
        }

        // 策略 2：常见 BOSS 期望标签类名兜底（同样过滤掉容器型节点）
        const fallbackSel = '.expect-list li, .expect-list a, .c-expect-select li, .recommend-job-btn, .expect-item, .job-tab-item';
        const fallbackNodes = Array.from(document.querySelectorAll(fallbackSel))
            .filter((n) => isValidLeafTab(n, null))
            .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
        if (fallbackNodes.length >= 2) {
            return fallbackNodes.map((node, index) => {
                const { raw, core } = normalizeExpectTabLabel(node);
                return { el: node, index, raw, core };
            });
        }
        return [];
    }

    function detectActiveExpectTab({ strict = false } = {}) {
        const tabs = findExpectTabs();
        if (tabs.length === 0) return null;

        // 对所有同排标签综合打分，取严格最高分者（兼容「推荐」与行业标签在深浅主题/暗黑插件下的多种高亮样式）
        const weights = [];
        const colors = [];
        const colorCounts = new Map();
        for (const t of tabs) {
            const pEl = findTabPrimaryTextElement(t.el);
            let w = 400;
            let c = '';
            try {
                const st = window.getComputedStyle(pEl);
                w = Number(st.fontWeight) || 400;
                c = String(st.color || '').replace(/\s+/g, '');
            } catch (_) { }
            weights.push(w);
            colors.push(c);
            if (c) colorCounts.set(c, (colorCounts.get(c) || 0) + 1);
        }
        const minWeight = Math.min(...weights);
        const hasMajorityColor = Array.from(colorCounts.values()).some((cnt) => cnt >= 2);

        let bestTab = null;
        let bestScore = -1;
        let secondScore = -1;

        for (let i = 0; i < tabs.length; i++) {
            let s = getExpectTabActiveScore(tabs[i].el);
            if (weights[i] > minWeight + 50) s += 25;
            // 同排 >= 3 个标签时，若绝大多数标签同色而唯一一个标签颜色不同，说明该唯一异色标签即激活项（兼容暗黑插件改色）
            if (hasMajorityColor && colors[i] && colorCounts.get(colors[i]) === 1) {
                s += 30;
            }
            if (s > bestScore) {
                secondScore = bestScore;
                bestScore = s;
                bestTab = tabs[i];
            } else if (s > secondScore) {
                secondScore = s;
            }
        }
        if (bestTab && bestScore >= 25 && bestScore > secondScore) return bestTab;

        // 兜底：若页面近期有用户亲手点击过的期望标签且仍在当前列表内，优先采信
        if (lastUserClickedTab) {
            const matched = tabs.find((t) => t.core === lastUserClickedTab.core || t.raw === lastUserClickedTab.raw);
            if (matched) return matched;
        }
        if (strict) return null;
        return bestTab || tabs.find((t) => t.core === '推荐') || tabs[0];
    }

    function getTopCardsSignature() {
        const cards = getJobCards().slice(0, 3);
        return cards.map((c) => {
            const info = extractJobInfoFromCard(c);
            return `${info?.jobId || ''}:${compactText(info?.title || '')}`;
        }).join('|');
    }

    function clickExpectTabNatively(tabEl) {
        if (!tabEl || !tabEl.isConnected) return;
        const primaryEl = findTabPrimaryTextElement(tabEl);
        const targetInfo = normalizeExpectTabLabel(tabEl);
        try { (primaryEl || tabEl).click(); } catch (_) { try { tabEl.click(); } catch (__) { } }
        setTimeout(() => {
            if (!tabEl.isConnected) return;
            if (isMatchedTabCurrentlyActive({ el: tabEl, core: targetInfo.core })) return;
            try { tabEl.click(); } catch (_) { }
        }, 220);
    }

    // ---- 地点/城市筛选栏识别与刷新后原生自动归位（解决切标签/刷新后「北京」变回「全国/城市」）----

    function normalizeCityLabel(raw) {
        return compactText(raw)
            .replace(/[▾▼▽]/g, '')
            .replace(/\(\d+\)$/, '')
            .trim();
    }

    function findCityFilterButton() {
        if (getRouteKind() !== 'split') return null;

        // 策略 1：几何锚定在筛选栏「求职类型 / 薪资待遇 / 工作经验 / 学历要求」左侧同排的城市按钮（对类名混淆与页面滚动 100% 免疫）
        const anchorCandidates = document.querySelectorAll('div, span, a, li, button');
        let anchorEl = null;
        for (const elNode of anchorCandidates) {
            if (isOwnUiNode(elNode) || elNode.children.length > 4 || isNodeInsideJobListOrDetail(elNode)) continue;
            if (!isElementVisible(elNode)) continue;
            const txt = compactText(elNode.textContent);
            if (!/^(?:求职类型|薪资待遇|工作经验|学历要求|公司行业|公司规模|职位类型)(?:\(\d+\))?$/.test(txt)) continue;
            const r = elNode.getBoundingClientRect();
            if (isInTopControlBand(elNode, r, 60, 420) && r.height >= 20 && r.height <= 64) {
                anchorEl = elNode;
                break;
            }
        }

        if (anchorEl) {
            const aRect = anchorEl.getBoundingClientRect();
            let cur = anchorEl;
            for (let depth = 0; depth < 4 && cur && cur.parentElement; depth++) {
                const parent = cur.parentElement;
                const siblings = Array.from(parent.children).filter((ch) => {
                    if (isOwnUiNode(ch) || !isElementVisible(ch)) return false;
                    const cr = ch.getBoundingClientRect();
                    return Math.abs(cr.top - aRect.top) <= 28 && cr.height >= 20 && cr.height <= 68;
                });
                if (siblings.length >= 2) {
                    const leftSiblings = siblings
                        .filter((ch) => {
                            const cr = ch.getBoundingClientRect();
                            const t = normalizeCityLabel(ch.textContent);
                            if (!t || /^(?:求职类型|薪资待遇|工作经验|学历要求|公司行业|公司规模|职位类型)$/.test(t)) return false;
                            return cr.left < aRect.left - 4 && cr.width >= 32 && cr.width <= 190 && t.length >= 2 && t.length <= 14;
                        })
                        .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
                    if (leftSiblings.length > 0) {
                        return leftSiblings[0];
                    }
                }
                cur = parent;
            }
        }

        // 策略 2：常见 BOSS 城市按钮类名兜底
        const fallbackSel = '.condition-city-select, .city-label, .city-selected, .condition-city, [class*="city-select"], [ka*="city"]';
        for (const elNode of document.querySelectorAll(fallbackSel)) {
            if (isOwnUiNode(elNode) || !isElementVisible(elNode) || isNodeInsideJobListOrDetail(elNode)) continue;
            const r = elNode.getBoundingClientRect();
            const t = normalizeCityLabel(elNode.textContent);
            if (isInTopControlBand(elNode, r, 60, 420) && r.width >= 32 && r.width <= 190 && t.length >= 2 && t.length <= 14) {
                return elNode;
            }
        }
        return null;
    }

    function detectCurrentCityFilter() {
        const btn = findCityFilterButton();
        if (!btn) return null;
        const text = normalizeCityLabel(btn.textContent);
        if (!text) return null;
        return {
            el: btn,
            text,
            isFiltered: text !== '城市',
        };
    }

    function isSameCityName(a, b) {
        const x = normalizeCityLabel(a).replace(/市$/, '');
        const y = normalizeCityLabel(b).replace(/市$/, '');
        return Boolean(x && y && x === y);
    }

    function findCandidateCityPickerContainers() {
        const sel = [
            '.city-select-dialog',
            '.city-dialog',
            '.boss-dialog',
            '.boss-popup__wrapper',
            '.boss-layer__wrapper',
            '.dialog-wrap',
            '.dialog-container',
            '.dropdown-menu',
            '[role="dialog"]',
            '[class*="city-pop"]',
            '[class*="city-box"]',
            '[class*="city-list"]',
            '[class*="city-group"]',
            '[class*="city-picker"]',
            '[class*="city-wrap"]',
            '[class*="city-panel"]',
            '[class*="city-content"]',
            '[class*="city-select"]',
            '[class*="dropdown"]',
            '[class*="popover"]',
        ].join(', ');
        const out = [];
        for (const node of document.querySelectorAll(sel)) {
            if (isOwnUiNode(node) || !isElementVisible(node)) continue;
            if (node.closest('li.job-card-box, .job-list-container, .rec-job-list')) continue;
            out.push(node);
        }
        return out;
    }

    function findCityOptionInContainer(container, targetCity, triggerBtn) {
        if (!container || !targetCity) return null;
        const targetClean = normalizeCityLabel(targetCity).replace(/市$/, '');
        if (!targetClean) return null;

        const candidates = container.querySelectorAll('a, li, span, div, button');
        let fallbackMatch = null;
        for (const node of candidates) {
            if (isOwnUiNode(node) || !isElementVisible(node)) continue;
            if (triggerBtn && (node === triggerBtn || triggerBtn.contains(node))) continue;
            if (node.children.length > 2) continue;
            if (node.closest && node.closest('[class*="current-city"], [class*="locate"], [class*="dialog-header"], [class*="dialog-title"]')) continue;
            const txt = normalizeCityLabel(node.textContent);
            if (!txt || txt.length > 10) continue;
            if (/^(?:当前|热门|选择|切换|全部城市)/.test(txt)) continue;
            if (txt === targetClean || txt.replace(/市$/, '') === targetClean) {
                const tag = node.tagName;
                if (tag === 'LI' || tag === 'A' || tag === 'BUTTON') return node;
                if (!fallbackMatch) fallbackMatch = node;
            }
        }
        return fallbackMatch;
    }

    function setNativeInputValue(inputEl, val) {
        try {
            const desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
            if (desc && typeof desc.set === 'function') desc.set.call(inputEl, val);
            else inputEl.value = val;
            inputEl.dispatchEvent(new Event('input', { bubbles: true }));
            inputEl.dispatchEvent(new Event('change', { bubbles: true }));
        } catch (_) { }
    }

    async function restoreCityFilterNatively(targetCity, runId) {
        const cleanTarget = normalizeCityLabel(targetCity);
        if (!cleanTarget || cleanTarget === '城市') return { ok: true, already: true };

        const curCity = detectCurrentCityFilter();
        if (!curCity) return { ok: false, reason: t('errCityBtnNotFound') };
        if (isSameCityName(curCity.text, cleanTarget)) return { ok: true, already: true };

        setBatchPhase(t('phaseRestoreCity', { city: cleanTarget }));
        const beforeOverlays = new Set(findCandidateCityPickerContainers());
        const beforeSig = getTopCardsSignature();
        const beforeApi = lastApiDiag.seenList;

        // 1) 原生点击地点筛选按钮，唤起官方城市选择器（支持暂停冻结计时，绝不因后台切页误超时）
        try {
            if (curCity.el.scrollIntoView) curCity.el.scrollIntoView({ behavior: 'auto', block: 'nearest' });
            curCity.el.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
            curCity.el.click();
        } catch (_) { }

        let picker = null;
        let retriedInnerClick = false;
        let openElapsed = 0;
        while (openElapsed < 3400) {
            if (!(await ensureBatchRunningOrPaused(runId))) return { ok: false, reason: 'stopped' };
            const nowOverlays = findCandidateCityPickerContainers();
            for (const ov of nowOverlays) {
                if (ov === curCity.el || ov.contains(curCity.el)) continue;
                const txt = compactText(ov.textContent);
                if (!beforeOverlays.has(ov) && /(?:热门城市|全国|北京|上海|广州|深圳|按字母|城市)/.test(txt)) {
                    picker = ov;
                    break;
                }
            }
            if (!picker) {
                for (const ov of nowOverlays) {
                    if (ov === curCity.el || ov.contains(curCity.el)) continue;
                    const txt = compactText(ov.textContent);
                    if (/(?:热门城市|按字母|全部城市)/.test(txt) || (txt.includes('全国') && txt.includes('北京') && txt.includes('上海'))) {
                        picker = ov;
                        break;
                    }
                }
            }
            if (picker) break;

            if (!retriedInnerClick && openElapsed >= 700) {
                retriedInnerClick = true;
                const target = curCity.el.querySelector('span, a, div, i') || curCity.el;
                try {
                    target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
                    target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
                    if (typeof target.click === 'function') target.click();
                } catch (_) { }
            }
            await sleep(140);
            openElapsed += 140;
        }

        if (!isBatchRunAlive(runId)) return { ok: false, reason: 'stopped' };
        if (!picker) {
            return { ok: false, reason: t('errCityPanelOpenFailed') };
        }

        // 2) 优先在当前可见区域（如热门城市 / 全国）精确查找目标城市
        let optionEl = findCityOptionInContainer(picker, cleanTarget, curCity.el);

        // 3) 若不是热门城市：先尝试面板内城市搜索框，再尝试按字母分组标签逐个查找
        if (!optionEl) {
            const searchInput = picker.querySelector('input[type="text"], input[type="search"], input:not([type])');
            if (searchInput && isElementVisible(searchInput)) {
                setNativeInputValue(searchInput, cleanTarget);
                await sleep(480);
                if (!(await ensureBatchRunningOrPaused(runId))) return { ok: false, reason: 'stopped' };
                optionEl = findCityOptionInContainer(picker, cleanTarget, curCity.el);
            }
        }

        if (!optionEl) {
            const letterTabs = Array.from(picker.querySelectorAll('li, span, a, div, button')).filter((n) => {
                if (!isElementVisible(n) || n.children.length > 1) return false;
                return /^[A-Z]{2,6}$/.test(compactText(n.textContent));
            });
            for (const lt of letterTabs) {
                if (!(await ensureBatchRunningOrPaused(runId))) return { ok: false, reason: 'stopped' };
                try { lt.click(); } catch (_) { }
                await sleep(220);
                optionEl = findCityOptionInContainer(picker, cleanTarget, curCity.el);
                if (optionEl) break;
            }
        }

        if (!optionEl) {
            const closeBtn = picker.querySelector('.close, .icon-close, .boss-popup__close, [class*="close"]');
            if (closeBtn && typeof closeBtn.click === 'function') {
                try { closeBtn.click(); } catch (_) { }
            }
            return { ok: false, reason: t('errCityNotFoundInPanel', { city: cleanTarget }) };
        }

        // 4) 原生点击目标城市选项（若带确认按钮则一并点击）
        try { optionEl.click(); } catch (_) { }
        await sleep(240);
        if (!(await ensureBatchRunningOrPaused(runId))) return { ok: false, reason: 'stopped' };

        if (picker.isConnected && isElementVisible(picker)) {
            const confirmBtn = Array.from(picker.querySelectorAll('button, a, span')).find((b) => (
                isElementVisible(b) && b.children.length <= 1 && /^(?:确定|确认)$/.test(compactText(b.textContent))
            ));
            if (confirmBtn) {
                try { confirmBtn.click(); } catch (_) { }
            }
        }

        // 5) 严格等待地点按钮文本真正更新为目标城市且列表完成刷新（暂停冻结计时；文本连续稳定匹配满 1.2 秒亦提前放行）
        let synced = false;
        let syncElapsed = 0;
        let matchedStableMs = 0;
        while (syncElapsed < 6500) {
            if (!(await ensureBatchRunningOrPaused(runId))) return { ok: false, reason: 'stopped' };
            const nowCity = detectCurrentCityFilter();
            const cityMatched = Boolean(nowCity && isSameCityName(nowCity.text, cleanTarget));
            const listChanged = lastApiDiag.seenList > beforeApi || (getTopCardsSignature() && getTopCardsSignature() !== beforeSig);
            if (cityMatched) {
                matchedStableMs += 160;
                if (listChanged || matchedStableMs >= 1200) {
                    synced = true;
                    break;
                }
            } else {
                matchedStableMs = 0;
            }
            await sleep(160);
            syncElapsed += 160;
        }

        if (!isBatchRunAlive(runId)) return { ok: false, reason: 'stopped' };
        const finalCity = detectCurrentCityFilter();
        if (!synced && !(finalCity && isSameCityName(finalCity.text, cleanTarget))) {
            return { ok: false, reason: t('errCityConfirmFailed', { city: cleanTarget }) };
        }

        // 若下拉框未自动关闭，轻点其关闭图标收起（绝不派发 Esc 以免触发急停）
        if (picker.isConnected && isElementVisible(picker)) {
            const closeBtn = picker.querySelector('.close, .icon-close, .boss-popup__close, [class*="close"]');
            if (closeBtn && typeof closeBtn.click === 'function') {
                try { closeBtn.click(); } catch (_) { }
            }
        }

        await sleep(450);
        return { ok: true, already: false };
    }

    // ---- 单标签隔离 sessionStorage 跨刷新接力存取 ----

    function saveBatchRelayCheckpoint(payload) {
        try {
            sessionStorage.setItem(RELAY_SESSION_KEY, JSON.stringify({
                ...payload,
                savedAt: Date.now(),
                expiresAt: Date.now() + RELAY_TTL_MS,
            }));
        } catch (_) { }
    }

    function consumeBatchRelayCheckpoint() {
        try {
            const raw = sessionStorage.getItem(RELAY_SESSION_KEY);
            sessionStorage.removeItem(RELAY_SESSION_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return null;
            if (!parsed.expiresAt || Date.now() > Number(parsed.expiresAt)) return null;
            return parsed;
        } catch (_) {
            clearBatchRelayCheckpoint();
            return null;
        }
    }

    function clearBatchRelayCheckpoint() {
        try { sessionStorage.removeItem(RELAY_SESSION_KEY); } catch (_) { }
    }

    function normalizeForKeywordMatch(raw) {
        if (!raw || typeof raw !== 'string') return '';
        return raw
            .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '')
            .replace(/\u3000/g, ' ')
            .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    function escapeRegExp(s) {
        return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function parseKeywordList(raw) {
        if (!raw || typeof raw !== 'string') return [];
        const normalized = normalizeForKeywordMatch(raw);
        if (!normalized) return [];
        const parts = normalized
            .split(/[,，、;；|\n\s]+|(?<=[\u4e00-\u9fa5])[/／](?=[\u4e00-\u9fa5])/)
            .map((s) => s.trim())
            .filter(Boolean);
        return Array.from(new Set(parts));
    }

    // 精准中英文关键词匹配：
    // 1) 1~2 位纯英文字母词（如 ai/ui/bi/hr/pm/go/qa）采用英文词边界，避免 email/detail/build/good 误命中，同时完美匹配「AI产品」「懂AI」
    // 2) 纯中文 >=2 字词额外兼容去空格匹配，拦截 JD 中「高 提 成」「客 户 开 发」等空格拆分写法
    function doesTextMatchKeyword(normHay, compactHay, kw) {
        if (!kw || !normHay) return false;
        if (/^[a-z]{1,2}$/.test(kw)) {
            const re = new RegExp(`(?<![a-z])${escapeRegExp(kw)}(?![a-z])`);
            return re.test(normHay);
        }
        if (normHay.includes(kw)) return true;
        if (/^[\u4e00-\u9fa5]{2,}$/.test(kw) && compactHay && compactHay.includes(kw)) {
            return true;
        }
        return false;
    }

    function pushBatchLog(kind, text, sub = '') {
        batchState.logs.unshift({ kind, text, sub, ts: Date.now() });
        if (batchState.logs.length > 80) batchState.logs.length = 80;
        if (uiRefs && uiRefs.panel.classList.contains('open') && activePanelTab === 'batch') {
            renderBatchLog();
        }
    }

    function setBatchPhase(phaseText, countdownSec = 0) {
        batchState.phaseText = phaseText;
        batchState.countdownSec = countdownSec;
        syncBatchHud();
    }

    function notifyBatchApplyResult(outcome, payload = null) {
        if (!batchState.pendingApplyResolver) return;
        const resolver = batchState.pendingApplyResolver;
        batchState.pendingApplyResolver = null;
        if (batchState.pendingApplyTimer) {
            clearTimeout(batchState.pendingApplyTimer);
            batchState.pendingApplyTimer = null;
        }
        try {
            resolver({ outcome, payload });
        } catch (_) { }
    }

    function waitForBatchApplyOutcome(runId, timeoutMs = 6800) {
        return new Promise((resolve) => {
            if (!isBatchRunAlive(runId)) {
                resolve({ outcome: 'stopped', payload: null });
                return;
            }
            if (batchState.pendingApplyResolver) {
                notifyBatchApplyResult('superseded', null);
            }
            batchState.pendingApplyResolver = resolve;
            batchState.pendingApplyTimer = setTimeout(() => {
                if (batchState.pendingApplyResolver === resolve) {
                    batchState.pendingApplyResolver = null;
                    batchState.pendingApplyTimer = null;
                    resolve({ outcome: 'timeout', payload: t('errApplyTimeoutWait') });
                }
            }, timeoutMs);
        });
    }

    async function waitWhileBatchPaused(runId) {
        while (batchState.runId === runId && batchState.status === 'paused') {
            await sleep(140);
        }
        return batchState.runId === runId && batchState.status === 'running';
    }

    async function ensureBatchRunningOrPaused(runId) {
        if (!isBatchRunAlive(runId)) return false;
        if (batchState.status === 'paused') {
            return waitWhileBatchPaused(runId);
        }
        return true;
    }

    async function interruptibleBatchWait(totalMs, runId, phaseLabel = t('phaseHumanRest')) {
        let remaining = Math.max(0, totalMs);
        let lastShownSec = -1;
        while (remaining > 0) {
            if (!isBatchRunAlive(runId)) return false;
            if (batchState.status === 'paused') {
                const resumed = await waitWhileBatchPaused(runId);
                if (!resumed) return false;
                lastShownSec = -1;
            }
            const sec = Math.max(1, Math.ceil(remaining / 1000));
            if (sec !== lastShownSec || batchState.phaseText !== phaseLabel) {
                lastShownSec = sec;
                setBatchPhase(phaseLabel, sec);
            }
            const t0 = Date.now();
            const slice = Math.min(120, remaining);
            await sleep(slice);
            if (!isBatchRunAlive(runId)) return false;
            if (batchState.status === 'running') {
                remaining = Math.max(0, remaining - Math.max(slice, Date.now() - t0));
            }
        }
        return isBatchRunAlive(runId) && batchState.status === 'running';
    }

    function computeHumanizedDelayMs(appliedCount) {
        let minMs = 3500;
        let maxMs = 6800;
        if (config.batchSpeed === 'balanced') {
            minMs = 2200;
            maxMs = 4200;
        } else if (config.batchSpeed === 'fast') {
            minMs = 1300;
            maxMs = 2400;
        }
        // 类高斯双随机叠加，分布更贴近真人浏览节律（绝非等距机器人）
        const r = (Math.random() + Math.random()) / 2;
        let delay = Math.round(minMs + r * (maxMs - minMs));
        // 每投递 6~8 个加入一次自然“深呼吸/看简历”停顿，进一步降低风控特征
        if (appliedCount > 0 && appliedCount % (6 + (appliedCount % 3)) === 0) {
            delay += 3200 + Math.round(Math.random() * 3400);
        }
        return delay;
    }

    function getDetailSignature() {
        const info = extractJobInfoFromDetail();
        if (!info) return '';
        return `${info.jobId || ''}::${compactText(info.title)}::${compactText(info.company)}`;
    }

    function areCompaniesCompatible(a, b) {
        const x = compactText(a).toLowerCase();
        const y = compactText(b).toLowerCase();
        if (!x || !y) return true;
        return x === y || x.includes(y) || y.includes(x);
    }

    function isDetailSyncedWithCard(cardInfo, detailInfo, prevState = '') {
        if (!detailInfo) return false;
        if (cardInfo?.jobId && detailInfo.jobId) {
            return cardInfo.jobId === detailInfo.jobId;
        }

        const prevSig = typeof prevState === 'string' ? prevState : (prevState?.sig || '');
        const prevTitle = typeof prevState === 'object' && prevState ? compactText(prevState.title || '') : '';
        const prevCompany = typeof prevState === 'object' && prevState ? compactText(prevState.company || '') : '';
        const prevDesc = typeof prevState === 'object' && prevState ? (prevState.desc || '') : '';

        const leftTitle = compactText(cardInfo?.title || '').replace(/(?:\.{2,}|…)$/, '');
        const rightTitle = compactText(detailInfo.title || '');
        const rightCompany = compactText(detailInfo.company || '');
        const curSig = `${detailInfo.jobId || ''}::${rightTitle}::${rightCompany}`;

        if (leftTitle && rightTitle) {
            const titleOk = rightTitle === leftTitle || rightTitle.startsWith(leftTitle) || leftTitle.startsWith(rightTitle);
            if (titleOk) {
                // 情况 1：新岗位标题与上一岗不同（或首次核验 prevSig 为空）-> 右侧已明确切到目标岗位，无需受公司简称/全称差异误阻
                if (!prevSig || !prevTitle || rightTitle !== prevTitle) {
                    return true;
                }
                // 情况 2：相邻两张卡标题完全相同（如连续两个「产品经理」）-> 确认公司或正文已更新再放行，根除 0ms 假同步
                const compChanged = Boolean(prevCompany && rightCompany && rightCompany !== prevCompany);
                const compMatched = Boolean(cardInfo?.company && rightCompany && areCompaniesCompatible(cardInfo.company, rightCompany));
                const descChanged = Boolean(prevDesc && detailInfo.description && detailInfo.description !== prevDesc);
                if (compChanged || (curSig !== prevSig && compMatched) || descChanged) {
                    return true;
                }
                return false;
            }
        }

        // 兜底：若卡片与详情标题格式略有差异，只要右侧标题已明显切换为全新岗位且非占位符亦视为已同步
        if (prevSig && curSig && curSig !== prevSig && rightTitle && !isFallbackJobTitle(rightTitle) && (!prevTitle || rightTitle !== prevTitle)) {
            return true;
        }
        return false;
    }

    // 严格 Vue 详情同步闸门：确认右侧 JD 与目标卡片真正对齐后才允许评估和点击（既不误杀正常切岗，也防同名岗位读到旧 JD）
    async function selectCardAndWaitDetailSync(targetCard, runId) {
        if (!targetCard || !targetCard.isConnected) return null;
        const cardInfo = extractJobInfoFromCard(targetCard);
        const prevDetail = extractJobInfoFromDetail();
        const prevSig = getDetailSignature();
        const prevDesc = prevDetail?.description || '';
        const prevState = {
            sig: prevSig,
            title: prevDetail?.title || '',
            company: prevDetail?.company || '',
            desc: prevDesc,
        };
        const alreadyActive = isDetailSyncedWithCard(cardInfo, prevDetail, '')
            && (isCardActive(targetCard) || findActiveJobCard().card === targetCard);

        if (!alreadyActive) {
            setBatchPhase(t('phaseSyncingCard'));
            selectJobCardSmoothly(targetCard, { resetDetail: true, forceSmooth: true });
        } else {
            scrollCardIntoComfortableView(targetCard, false);
        }

        let synced = false;
        let headerElapsed = 0;
        let retriedClick = false;
        while (headerElapsed < 4500) {
            if (!(await ensureBatchRunningOrPaused(runId))) return null;
            const detailInfo = extractJobInfoFromDetail();
            const chatBtn = findPrimaryApplyButton();
            if (chatBtn && isDetailSyncedWithCard(cardInfo, detailInfo, alreadyActive ? '' : prevState)) {
                synced = true;
                break;
            }
            // 若 1.4 秒仍未切过去，柔和补点一次目标卡片（防止偶发点击被 Vue 吞掉）
            if (!alreadyActive && !retriedClick && headerElapsed >= 1400) {
                retriedClick = true;
                clickJobCardInPlace(targetCard);
            }
            await sleep(95);
            headerElapsed += 95;
        }

        // 兜底：若相邻两张卡标题、公司甚至正文模板恰好完全相同，按钮就绪且卡片已选中时放行进入后续评估
        if (!synced && !alreadyActive && isBatchRunAlive(runId)) {
            const fallbackDetail = extractJobInfoFromDetail(cardInfo?.jobId || '');
            const fallbackBtn = findPrimaryApplyButton();
            if (fallbackBtn && isDetailSyncedWithCard(cardInfo, fallbackDetail, '') && (isCardActive(targetCard) || headerElapsed >= 1500)) {
                synced = true;
            }
        }

        if (!synced || !(await ensureBatchRunningOrPaused(runId))) return null;
        // 额外留 150ms 等待 Vue 按钮文本与 HR 活跃度节点稳定渲染
        await sleep(150);
        if (!(await ensureBatchRunningOrPaused(runId))) return null;

        // 若开启了黑名单/白名单的 JD 正文扫描且已配置对应名单，严格等待目标新岗位的 JD 正文就绪（暂停态冻结计时，绝不用旧岗位缓存或旧正文蒙混过关）
        const hasKwRules = Boolean(
            (config.batchMatchJdContent && parseKeywordList(config.batchExcludeKw).length > 0)
            || (config.batchIncludeMatchJd && parseKeywordList(config.batchIncludeKw).length > 0)
        );
        let jdUnverified = false;
        if (hasKwRules) {
            const maxJdMs = alreadyActive ? 1200 : 2200;
            let jdElapsed = 0;
            let jdReady = false;
            while (jdElapsed < maxJdMs) {
                if (!(await ensureBatchRunningOrPaused(runId))) return null;
                const d = extractJobInfoFromDetail(cardInfo?.jobId || '');
                const descNow = d?.description || '';
                // 仅认目标新卡片 cardInfo.jobId 命中的被动详情缓存（绝不误认上一岗的 d.jobId！）
                const hasTargetCachedDesc = Boolean(cardInfo?.jobId && jobCacheById.get(cardInfo.jobId)?.description);
                const descUpdated = alreadyActive || !prevDesc || descNow !== prevDesc || hasTargetCachedDesc;
                if (descNow.length >= 6 && descUpdated) {
                    jdReady = true;
                    break;
                }
                await sleep(100);
                jdElapsed += 100;
            }
            if (!jdReady) {
                const finalCheck = extractJobInfoFromDetail(cardInfo?.jobId || '');
                const finalDesc = finalCheck?.description || '';
                const hasTargetCachedDesc = Boolean(cardInfo?.jobId && jobCacheById.get(cardInfo.jobId)?.description);
                if (finalDesc.length < 4 || (!alreadyActive && prevDesc && finalDesc === prevDesc && !hasTargetCachedDesc)) {
                    jdUnverified = true;
                }
            }
        }
        if (!(await ensureBatchRunningOrPaused(runId))) return null;

        return {
            cardInfo,
            detailInfo: extractJobInfoFromDetail(cardInfo?.jobId || ''),
            chatBtn: findPrimaryApplyButton(),
            jdUnverified,
        };
    }

    function hasAppliedCompanyToday(companyName) {
        const target = compactText(companyName).toLowerCase();
        if (!target) return false;
        if (batchState.appliedCompaniesInRun.has(target)) return true;
        const todayKey = getTodayKey();
        for (const h of historyList) {
            const d = new Date(h.ts);
            const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            if (k !== todayKey) continue;
            if (compactText(h.company).toLowerCase() === target) return true;
        }
        return false;
    }

    function evaluateJobForBatch(card, cardInfo, detailInfo, chatBtn, opts = {}) {
        const title = detailInfo?.title && !isFallbackJobTitle(detailInfo.title) ? detailInfo.title : (cardInfo?.title || '');
        const company = detailInfo?.company || cardInfo?.company || '';
        const jobId = detailInfo?.jobId || cardInfo?.jobId || '';
        const key = makeJobKey(jobId, title, company);
        const cachedByJobId = jobId ? jobCacheById.get(jobId) : null;
        const activeDesc = detailInfo?.activeDesc || cardInfo?.activeDesc || cachedByJobId?.activeDesc || '';

        if (!chatBtn || !isElementVisible(chatBtn)) {
            return { ok: false, reason: t('skipNoChatBtn'), title, company };
        }
        if (chatBtn.disabled || chatBtn.classList.contains('is-disabled') || chatBtn.classList.contains('disabled')) {
            return { ok: false, reason: t('skipBtnDisabled'), title, company };
        }
        const btnText = compactText(chatBtn.textContent);
        if (CONTINUED_CHAT_TEXT_RE.test(btnText)) {
            return { ok: false, reason: t('skipAlreadyChatted'), title, company };
        }
        if (!APPLY_BTN_TEXT_RE.test(btnText)) {
            return { ok: false, reason: t('skipBtnAbnormal', { text: btnText || t('labelEmpty') }), title, company };
        }

        if (config.skipAppliedJobs) {
            if (isCardAlreadyApplied(card) || (jobId && appliedKeys.has(`id:${jobId}`)) || (key && appliedKeys.has(key))) {
                return { ok: false, reason: t('skipLedgerApplied'), title, company };
            }
        }

        if (config.batchDedupeCompany && company && hasAppliedCompanyToday(company)) {
            return { ok: false, reason: t('skipSameCompanyToday', { company }), title, company };
        }

        const cardTags = card
            ? Array.from(card.querySelectorAll('.tag-list li, .job-card-footer span, .job-info span, .company-tag-list li'))
                .filter((n) => !isOwnUiNode(n) && n.children.length === 0)
                .map((n) => normText(n.textContent))
                .filter((t) => t && t.length <= 20)
                .join(' ')
            : '';
        const tagsAll = [detailInfo?.tags || '', cachedByJobId?.tags || '', cardTags].filter(Boolean).join(' ');
        const bossTitle = detailInfo?.bossTitle || cachedByJobId?.bossTitle || '';
        const industry = detailInfo?.industry || cachedByJobId?.industry || '';
        const allTitles = [detailInfo?.title && !isFallbackJobTitle(detailInfo.title) ? detailInfo.title : '', cardInfo?.title || ''].filter(Boolean).join(' ');
        const allCompanies = [detailInfo?.company || '', cardInfo?.company || ''].filter(Boolean).join(' ');
        const jdDescRaw = detailInfo?.description || '';
        const cachedDescRaw = cachedByJobId?.description || '';
        const jdDesc = jdDescRaw.length >= cachedDescRaw.length ? jdDescRaw : cachedDescRaw;

        const excludeList = parseKeywordList(config.batchExcludeKw);
        const includeList = parseKeywordList(config.batchIncludeKw);

        if (excludeList.length > 0) {
            const headerNorm = normalizeForKeywordMatch(`${allTitles} ${allCompanies} ${industry} ${bossTitle} ${tagsAll}`);
            const headerCompact = headerNorm.replace(/\s+/g, '');
            for (const kw of excludeList) {
                if (doesTextMatchKeyword(headerNorm, headerCompact, kw)) {
                    return { ok: false, kwBlocked: true, matchedKw: kw, matchedField: 'header', reason: t('skipBlacklistedHeader', { kw }), title, company };
                }
            }
            if (config.batchMatchJdContent) {
                if (opts.jdUnverified || !jdDesc) {
                    return { ok: false, kwBlocked: true, reason: t('skipJdUnloadedSafe'), title, company };
                }
                const descNorm = normalizeForKeywordMatch(jdDesc);
                const descCompact = descNorm.replace(/\s+/g, '');
                for (const kw of excludeList) {
                    if (doesTextMatchKeyword(descNorm, descCompact, kw)) {
                        return { ok: false, kwBlocked: true, matchedKw: kw, matchedField: 'jd', reason: t('skipBlacklistedJd', { kw }), title, company };
                    }
                }
            }
        }

        if (includeList.length > 0) {
            const titleNorm = normalizeForKeywordMatch(allTitles || title);
            const titleCompact = titleNorm.replace(/\s+/g, '');
            const titleHitKw = includeList.find((kw) => doesTextMatchKeyword(titleNorm, titleCompact, kw));
            if (!titleHitKw) {
                if (!config.batchIncludeMatchJd) {
                    return { ok: false, kwBlocked: true, reason: t('skipWhitelistTitleMiss'), title, company };
                }
                if (opts.jdUnverified && !jdDesc) {
                    return { ok: false, kwBlocked: true, reason: t('skipJdUnloadedWhitelist'), title, company };
                }
                const fullNorm = normalizeForKeywordMatch(`${allTitles} ${tagsAll} ${jdDesc}`);
                const fullCompact = fullNorm.replace(/\s+/g, '');
                const fullHitKw = includeList.find((kw) => doesTextMatchKeyword(fullNorm, fullCompact, kw));
                if (!fullHitKw) {
                    return { ok: false, kwBlocked: true, reason: t('skipWhitelistFullMiss'), title, company };
                }
            }
        }

        if (activeDesc) {
            if (config.batchSkipInactiveHr && HR_ZOMBIE_RE.test(activeDesc)) {
                return { ok: false, reason: t('skipZombieHr', { activeDesc }), title, company };
            }
            if (config.batchStrictActiveHr && !HR_HOT_ACTIVE_RE.test(activeDesc)) {
                return { ok: false, reason: t('skipLowActivityHr', { activeDesc }), title, company };
            }
        }

        return { ok: true, reason: '', title, company, activeDesc };
    }

    async function simulateHumanJdGlance(runId) {
        if (!config.batchSimulateRead) return true;
        const detail = getDetailContainer();
        if (detail) {
            const scrollEl = detail.scrollHeight > detail.clientHeight + 40
                ? detail
                : detail.querySelector('.job-detail-body, .job-detail-content, .detail-content');
            if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight + 40) {
                const dist = 160 + Math.round(Math.random() * 200);
                try { scrollEl.scrollTo({ top: dist, behavior: 'smooth' }); } catch (_) { }
            }
        }
        const glanceMs = 520 + Math.round(Math.random() * 580);
        return interruptibleBatchWait(glanceMs, runId, t('phaseVisualCheck'));
    }

    function pauseBatchRun(reason = 'manual') {
        if (batchState.status !== 'running') return;
        batchState.status = 'paused';
        batchState.autoPausedByHidden = reason === 'tab_hidden';
        setBatchPhase(reason === 'tab_hidden' ? t('phasePausedHidden') : t('phasePausedManual'), 0);
        pushBatchLog('info', reason === 'tab_hidden' ? t('logPausedHidden') : t('logPausedManual'));
        syncUiState();
        registerMenuCommands();
    }

    function resumeBatchRun(reason = 'manual') {
        if (batchState.status !== 'paused') return;
        if (reason === 'tab_visible' && !batchState.autoPausedByHidden) return;
        batchState.status = 'running';
        batchState.autoPausedByHidden = false;
        setBatchPhase(t('phaseResuming'), 0);
        pushBatchLog('info', reason === 'tab_visible' ? t('logResumedVisible') : t('logResumedManual'));
        syncUiState();
        registerMenuCommands();
    }

    function stopBatchRun(reason = 'manual', msg = '') {
        const wasActive = isBatchActive();
        clearBatchRelayCheckpoint();
        batchState.runId += 1;
        batchState.status = 'idle';
        batchState.autoPausedByHidden = false;
        batchState.phaseText = '';
        batchState.countdownSec = 0;

        notifyBatchApplyResult('stopped', null);
        if (activeAdvanceTimer) {
            clearTimeout(activeAdvanceTimer);
            activeAdvanceTimer = null;
        }

        if (wasActive) {
            const totalAllApplied = batchState.totalAppliedAllRounds + batchState.appliedInRun;
            const totalAllSkipped = batchState.totalSkippedAllRounds + batchState.skippedInRun;
            const roundPrefix = batchState.totalRounds > 1
                ? t('batchSummaryMultiRound', {
                    cur: batchState.currentRound,
                    total: batchState.totalRounds,
                    totalApplied: totalAllApplied,
                    roundApplied: batchState.appliedInRun,
                    totalSkipped: totalAllSkipped,
                })
                : t('batchSummarySingleRound', {
                    applied: batchState.appliedInRun,
                    skipped: batchState.skippedInRun,
                });
            const titleMap = {
                manual: t('stopTitleManual'),
                user_esc: t('stopTitleEsc'),
                completed: batchState.totalRounds > 1
                    ? t('stopTitleCompletedMulti', { total: batchState.totalRounds })
                    : t('stopTitleCompletedSingle'),
                safety_breaker: t('stopTitleBreaker'),
                list_end: t('stopTitleListEnd'),
                empty_round: t('stopTitleEmptyRound'),
                tab_restore_failed: t('stopTitleTabRestoreFailed'),
                city_restore_failed: t('stopTitleCityRestoreFailed'),
                filter_lost: t('stopTitleFilterLost'),
                consecutive_errors: t('stopTitleConsecutiveErrors'),
                route_changed: t('stopTitleRouteChanged'),
            };
            const isWarn = reason === 'safety_breaker'
                || reason === 'consecutive_errors'
                || reason === 'tab_restore_failed'
                || reason === 'city_restore_failed'
                || reason === 'filter_lost';
            const kind = isWarn ? 'warn' : (reason === 'completed' ? 'success' : 'info');
            pushBatchLog(kind === 'success' ? 'ok' : kind, titleMap[reason] || t('stopTitleDefault'), msg || roundPrefix);
            if (config.showToast || isWarn || reason === 'user_esc' || reason === 'completed') {
                showToast({
                    kind,
                    title: titleMap[reason] || t('stopTitleDefault'),
                    subtitle: msg ? t('stopToastSubWithMsg', { msg, summary: roundPrefix }) : roundPrefix,
                    duration: isWarn ? 5200 : 3800,
                });
            }
        }

        syncUiState();
        registerMenuCommands();
    }

    async function triggerNextRoundReload(myRunId, triggerReason = 'quota_done') {
        if (!(await ensureBatchRunningOrPaused(myRunId))) return;
        // 刷新前以严格模式复核激活标签与地点筛选（仅在明确唯一命中时更新，绝不被瞬态样式模糊覆盖回默认「推荐」！）
        const liveActiveTab = detectActiveExpectTab({ strict: true });
        if (liveActiveTab && liveActiveTab.core) {
            batchState.targetTabCore = liveActiveTab.core;
            batchState.targetTabRaw = liveActiveTab.raw;
            batchState.targetTabIndex = liveActiveTab.index;
        }
        const liveCity = detectCurrentCityFilter();
        if (liveCity) {
            batchState.targetCityText = liveCity.isFiltered ? liveCity.text : '';
        }

        const nextRound = batchState.currentRound + 1;
        const totalRounds = batchState.totalRounds;
        const tabLabel = batchState.targetTabCore || t('labelCurrentTab');
        const citySuffix = batchState.targetCityText ? t('labelCitySuffix', { city: batchState.targetCityText }) : '';

        pushBatchLog(
            'ok',
            t('logRoundComplete', { cur: batchState.currentRound, total: totalRounds, applied: batchState.appliedInRun }),
            t('logRoundCompleteSub', { tab: tabLabel, citySuffix, next: nextRound })
        );
        if (config.showToast) {
            showToast({
                kind: 'success',
                title: t('toastNextRoundTitle', { cur: batchState.currentRound, total: totalRounds }),
                subtitle: t('toastNextRoundSub', { tab: tabLabel, citySuffix }),
                duration: 3800,
            });
        }

        const waitOk = await interruptibleBatchWait(4000, myRunId, t('phaseReloadRelay', { next: nextRound }));
        if (!waitOk || !isBatchRunAlive(myRunId)) return;

        // 写入仅对本标签页生效的接力快照，然后原生刷新页面
        saveBatchRelayCheckpoint({
            nextRound,
            totalRounds,
            targetTabCore: batchState.targetTabCore,
            targetTabRaw: batchState.targetTabRaw,
            targetTabIndex: batchState.targetTabIndex,
            targetCityText: batchState.targetCityText,
            filterSearch: location.search || '',
            totalAppliedAllRounds: batchState.totalAppliedAllRounds + batchState.appliedInRun,
            totalSkippedAllRounds: batchState.totalSkippedAllRounds + batchState.skippedInRun,
            triggerReason,
        });

        location.reload();
    }

    async function restoreExpectTabAndResume(checkpoint) {
        if (!checkpoint || getRouteKind() !== 'split') return;

        const myRunId = batchState.runId + 1;
        batchState.runId = myRunId;
        batchState.status = 'running';
        batchState.autoPausedByHidden = false;
        batchState.currentRound = Math.max(2, Number(checkpoint.nextRound) || 2);
        batchState.totalRounds = Math.max(batchState.currentRound, Number(checkpoint.totalRounds) || batchState.currentRound);
        batchState.totalAppliedAllRounds = Math.max(0, Number(checkpoint.totalAppliedAllRounds) || 0);
        batchState.totalSkippedAllRounds = Math.max(0, Number(checkpoint.totalSkippedAllRounds) || 0);
        batchState.targetTabCore = String(checkpoint.targetTabCore || '');
        batchState.targetTabRaw = String(checkpoint.targetTabRaw || '');
        batchState.targetTabIndex = Number.isFinite(Number(checkpoint.targetTabIndex)) ? Number(checkpoint.targetTabIndex) : -1;
        batchState.targetCityText = normalizeCityLabel(checkpoint.targetCityText || '');
        batchState.appliedInRun = 0;
        batchState.skippedInRun = 0;
        batchState.kwBlockedInRun = 0;
        batchState.consecutiveErrors = 0;
        batchState.appliedCompaniesInRun.clear();
        batchState.logs = [];

        setBatchPhase(t('phaseRelayWaitMount', { cur: batchState.currentRound, total: batchState.totalRounds }));
        const targetSub = [
            batchState.targetTabCore ? t('labelTabPrefix', { tab: batchState.targetTabCore }) : '',
            batchState.targetCityText ? t('labelCityPrefix', { city: batchState.targetCityText }) : '',
            batchState.totalAppliedAllRounds > 0 ? t('labelPrevAppliedTotal', { count: batchState.totalAppliedAllRounds }) : '',
        ].filter(Boolean).join(' · ') || t('labelDefaultList');
        pushBatchLog(
            'info',
            t('logRelayResumed', { cur: batchState.currentRound, total: batchState.totalRounds }),
            targetSub
        );
        syncUiState();
        registerMenuCommands();

        // 若刷新完成时本标签页正处于后台且开启了切页自动暂停，先静默等待切回前台再归位，避免后台限频误超时！
        if (config.batchPauseOnHidden && document.visibilityState !== 'visible') {
            pauseBatchRun('tab_hidden');
        }
        if (!(await ensureBatchRunningOrPaused(myRunId))) return;

        // 1) 等待页面首屏期望标签（含「推荐」与自定义行业标签）与职位列表挂载完成（最长 9 秒活跃时间，暂停冻结不扣时）
        let mountElapsed = 0;
        while (mountElapsed < 9000) {
            if (!(await ensureBatchRunningOrPaused(myRunId))) return;
            const modalReason = getVisibleBlockingModalReason();
            if (modalReason) {
                stopBatchRun('safety_breaker', t('errModalAfterReload', { reason: modalReason }));
                return;
            }
            const hasCards = getJobCards().length > 0;
            const minExpectedTabs = Math.max(2, batchState.targetTabIndex >= 0 ? batchState.targetTabIndex + 1 : 2);
            const hasTabs = findExpectTabs().length >= minExpectedTabs;
            const hasCityBar = !batchState.targetCityText || Boolean(findCityFilterButton());
            // 若目标是「推荐」，卡片就绪后仍给标签栏最多 3.5 秒挂载（兼容无行业标签账号，同时确保有行业标签时必等齐再核验）
            const recTabWaitDone = batchState.targetTabCore === '推荐' && mountElapsed >= 3500;
            if (hasCards && hasCityBar && (hasTabs || !batchState.targetTabCore || recTabWaitDone)) {
                break;
            }
            await sleep(220);
            mountElapsed += 220;
        }
        if (!(await ensureBatchRunningOrPaused(myRunId))) return;

        // 2) 自动精准归位刷新前的标签（同时涵盖「推荐」与所有求职期望/行业标签，彻底杜绝刷新跳错标签！）
        const needRestoreTab = Boolean(config.batchRestoreExpectTab && batchState.targetTabCore);

        if (needRestoreTab) {
            const isTargetRecommend = batchState.targetTabCore === '推荐';
            setBatchPhase(t('phaseRestoreTab', { tab: batchState.targetTabCore }));
            const tabs = findExpectTabs();
            let matched = tabs.find((t) => t.core === batchState.targetTabCore)
                || tabs.find((t) => t.raw === batchState.targetTabRaw)
                || (!isTargetRecommend && tabs.find((t) => t.core && batchState.targetTabCore && (
                    t.core.startsWith(batchState.targetTabCore) || batchState.targetTabCore.startsWith(t.core)
                )));
            if (!matched && !isTargetRecommend && batchState.targetTabIndex >= 0 && tabs[batchState.targetTabIndex]) {
                const candidate = tabs[batchState.targetTabIndex];
                if (candidate && candidate.core !== '推荐') matched = candidate;
            }

            if (!matched) {
                if (isTargetRecommend && tabs.length === 0) {
                    // 账号未设置行业/期望标签栏、页面默认即推荐流时，无需中止
                    pushBatchLog('info', t('logNoMultiTabBar'));
                } else {
                    stopBatchRun('tab_restore_failed', t('errTabNotFound', { tab: batchState.targetTabCore }));
                    return;
                }
            } else {
                const alreadyOnTarget = isMatchedTabCurrentlyActive(matched);
                if (!alreadyOnTarget) {
                    const beforeSig = getTopCardsSignature();
                    const beforeApi = lastApiDiag.seenList;
                    clickExpectTabNatively(matched.el);

                    // 严格等待标签高亮 + 职位列表真正切为目标标签的数据（最长 6.5 秒活跃时间，暂停冻结不扣时）
                    let switchElapsed = 0;
                    let switched = false;
                    while (switchElapsed < 6500) {
                        if (!(await ensureBatchRunningOrPaused(myRunId))) return;
                        const modalReason = getVisibleBlockingModalReason();
                        if (modalReason) {
                            stopBatchRun('safety_breaker', t('errModalSwitchingTab', { reason: modalReason }));
                            return;
                        }
                        const tabActive = isMatchedTabCurrentlyActive(matched);
                        const listChanged = lastApiDiag.seenList > beforeApi || (getTopCardsSignature() && getTopCardsSignature() !== beforeSig);
                        if (tabActive && listChanged) {
                            switched = true;
                            break;
                        }
                        await sleep(160);
                        switchElapsed += 160;
                    }

                    if (!(await ensureBatchRunningOrPaused(myRunId))) return;
                    if (!switched && !isMatchedTabCurrentlyActive(matched)) {
                        stopBatchRun('tab_restore_failed', t('errTabSwitchVerifyFailed', { tab: batchState.targetTabCore }));
                        return;
                    }
                    // 给 Vue 500ms 渲染新列表卡片
                    await sleep(500);
                    if (!(await ensureBatchRunningOrPaused(myRunId))) return;
                }

                // 校验实质筛选参数完好（忽略仅用于行业/期望的 expectId/tag 参数变化，防止切回「推荐」误触发 filter_lost）
                const hasSubstantiveFilterParams = (searchStr) => {
                    if (!searchStr) return false;
                    try {
                        const sp = new URLSearchParams(searchStr);
                        for (const k of ['salary', 'experience', 'degree', 'jobType', 'scale', 'industry', 'stage', 'query']) {
                            if (sp.get(k)) return true;
                        }
                    } catch (_) { }
                    return false;
                };
                if (!isTargetRecommend && hasSubstantiveFilterParams(checkpoint.filterSearch) && !location.search) {
                    stopBatchRun('filter_lost', t('errFilterParamsLost'));
                    return;
                }

                pushBatchLog(
                    'ok',
                    alreadyOnTarget
                        ? t('logTabAlreadyAligned', { tab: matched.core || batchState.targetTabCore })
                        : t('logTabRestored', { tab: matched.core || batchState.targetTabCore }),
                    t('logTabAlignedSub')
                );
                syncUiState();
            }
        }

        // 2.5) 自动原生还原地点/城市筛选（解决刷新或切回期望标签后「北京」重置成「全国/城市」）
        if (config.batchRestoreExpectTab && batchState.targetCityText && batchState.targetCityText !== '城市') {
            const cityRes = await restoreCityFilterNatively(batchState.targetCityText, myRunId);
            if (!isBatchRunAlive(myRunId)) return;
            if (!cityRes.ok) {
                if (cityRes.reason !== 'stopped') {
                    stopBatchRun('city_restore_failed', cityRes.reason || t('errCityRestoreFallback', { city: batchState.targetCityText }));
                }
                return;
            }
            if (!cityRes.already) {
                pushBatchLog('ok', t('logCityRestored', { city: batchState.targetCityText }), t('logCityRestoredSub'));
                syncUiState();
            }
        }

        // 3) 轮间护号冷却倒计时（随时按 Esc 可取消）
        const coolSec = Math.max(5, Number(config.batchRoundCooldownSec) || 20);
        const cityReadyTag = batchState.targetCityText ? t('labelCitySuffix', { city: batchState.targetCityText }) : '';
        if (config.showToast) {
            showToast({
                kind: 'info',
                title: t('toastRoundReadyTitle', {
                    cur: batchState.currentRound,
                    total: batchState.totalRounds,
                    tab: batchState.targetTabCore || t('labelCurrentList'),
                    citySuffix: cityReadyTag,
                }),
                subtitle: t('toastRoundReadySub', { sec: coolSec }),
                duration: 3400,
            });
        }
        const coolOk = await interruptibleBatchWait(coolSec * 1000, myRunId, t('phaseRoundCooldown', { cur: batchState.currentRound }));
        if (!coolOk || !isBatchRunAlive(myRunId)) return;

        // 4) 正式接力执行本轮巡航
        startBatchRun({
            reuseRunId: myRunId,
            currentRound: batchState.currentRound,
            totalRounds: batchState.totalRounds,
            totalAppliedAllRounds: batchState.totalAppliedAllRounds,
            totalSkippedAllRounds: batchState.totalSkippedAllRounds,
            targetTabCore: batchState.targetTabCore,
            targetTabRaw: batchState.targetTabRaw,
            targetTabIndex: batchState.targetTabIndex,
            targetCityText: batchState.targetCityText,
        });
    }

    async function loadMoreCardsForBatch(prevCount, runId) {
        if (!config.autoLoadMore) return getJobCards();
        setBatchPhase(t('phaseLoadingMore'));
        const cards = getJobCards();
        triggerLazyLoadMore(cards);

        let elapsed = 0;
        let nudged = false;
        while (elapsed < 3800) {
            if (!(await ensureBatchRunningOrPaused(runId))) return [];
            const fresh = getJobCards();
            if (fresh.length > prevCount) return fresh;
            if (!nudged && elapsed >= 1500) {
                nudged = true;
                triggerLazyLoadMore(fresh.length > 0 ? fresh : cards);
            }
            await sleep(200);
            elapsed += 200;
        }
        return getJobCards();
    }

    async function startBatchRun(relayContext = null) {
        const isRelay = Boolean(relayContext && relayContext.reuseRunId);
        if (!isRelay && isBatchActive()) return;
        if (getRouteKind() !== 'split') {
            showToast({
                kind: 'warn',
                title: t('toastBatchSplitOnlyTitle'),
                subtitle: t('toastBatchSplitOnlySub'),
                duration: 3000,
            });
            return;
        }

        const initialCards = getJobCards();
        if (initialCards.length === 0) {
            if (isRelay) stopBatchRun('list_end', t('errNoJobListAfterReload'));
            else showToast({ kind: 'warn', title: t('toastNoJobList'), duration: 2400 });
            return;
        }

        if (hasVisibleBlockingModal()) {
            if (isRelay) stopBatchRun('safety_breaker', t('errModalDetected'));
            else showToast({ kind: 'warn', title: t('toastCloseModalFirst'), duration: 2800 });
            return;
        }

        // 确保零闪烁留页引擎处于开启态，并同步多行文本框中最新编辑的黑白名单关键词（防未失焦时漏保存）
        let cfgDirty = false;
        if (!config.enabled) {
            config.enabled = true;
            cfgDirty = true;
        }
        if (!isRelay && uiRefs) {
            if (uiRefs.batchIncludeInput) {
                const latestInc = uiRefs.batchIncludeInput.value.slice(0, 1000);
                if (latestInc !== config.batchIncludeKw) {
                    config.batchIncludeKw = latestInc;
                    cfgDirty = true;
                }
            }
            if (uiRefs.batchExcludeInput) {
                const latestExc = uiRefs.batchExcludeInput.value.slice(0, 1000);
                if (latestExc !== config.batchExcludeKw) {
                    config.batchExcludeKw = latestExc;
                    cfgDirty = true;
                }
            }
        }
        if (cfgDirty) persistConfig();

        let myRunId;
        if (isRelay) {
            myRunId = relayContext.reuseRunId;
            if (!isBatchRunAlive(myRunId)) return;
            batchState.currentRound = relayContext.currentRound;
            batchState.totalRounds = relayContext.totalRounds;
            batchState.totalAppliedAllRounds = relayContext.totalAppliedAllRounds;
            batchState.totalSkippedAllRounds = relayContext.totalSkippedAllRounds;
            batchState.targetTabCore = relayContext.targetTabCore;
            batchState.targetTabRaw = relayContext.targetTabRaw;
            batchState.targetTabIndex = relayContext.targetTabIndex;
            batchState.targetCityText = relayContext.targetCityText || '';
        } else {
            clearBatchRelayCheckpoint();
            myRunId = batchState.runId + 1;
            batchState.runId = myRunId;
            batchState.status = 'running';
            batchState.autoPausedByHidden = false;
            batchState.currentRound = 1;
            batchState.totalRounds = Math.max(1, config.batchRounds);
            batchState.totalAppliedAllRounds = 0;
            batchState.totalSkippedAllRounds = 0;
            const activeTab = detectActiveExpectTab();
            batchState.targetTabCore = activeTab?.core || '';
            batchState.targetTabRaw = activeTab?.raw || '';
            batchState.targetTabIndex = activeTab ? activeTab.index : -1;
            const curCity = detectCurrentCityFilter();
            batchState.targetCityText = curCity?.isFiltered ? curCity.text : '';
            batchState.logs = [];
        }

        batchState.appliedInRun = 0;
        batchState.skippedInRun = 0;
        batchState.kwBlockedInRun = 0;
        batchState.consecutiveErrors = 0;
        batchState.appliedCompaniesInRun.clear();
        setBatchPhase(
            batchState.totalRounds > 1
                ? t('phaseRoundStarting', { cur: batchState.currentRound, total: batchState.totalRounds })
                : t('phaseBatchStarting')
        );

        const roundTag = batchState.totalRounds > 1
            ? t('batchRoundPrefix', { cur: batchState.currentRound, total: batchState.totalRounds })
            : '';
        const lockParts = [];
        if (batchState.targetTabCore) lockParts.push(t('labelLockTab', { tab: batchState.targetTabCore }));
        if (batchState.targetCityText) lockParts.push(t('labelLockCity', { city: batchState.targetCityText }));
        const tabHint = lockParts.length > 0 ? t('labelLockHint', { locked: lockParts.join(' · ') }) : '';
        pushBatchLog(
            'info',
            t('logBatchStarted', { roundTag, max: config.batchMaxCount }),
            t('logBatchStartedSub', { tabHint })
        );
        syncUiState();
        registerMenuCommands();

        // 标记已在本轮审视过的卡片引用 + 职位唯一键（防虚拟列表复用 DOM 节点导致重复扫描，也防动态增删卡片导致 cursor 漏扫）
        let visitedCards = new WeakSet();
        const visitedJobKeys = new Set();
        let seenListResetToken = batchState.listResetToken;
        let endRetries = 0;

        try {
            // 起始定位：接力新轮次从第 0 张开始；手动首轮把当前选中卡片之前的卡片记为跳过起点，随后每步从头找首个未访卡片
            let cards = getJobCards();
            if (!isRelay) {
                const found = findActiveJobCard(cards);
                if (found.index > 0) {
                    for (let i = 0; i < found.index; i++) {
                        visitedCards.add(cards[i]);
                        const preKey = extractJobInfoFromCard(cards[i])?.key;
                        if (preKey) visitedJobKeys.add(preKey);
                    }
                }
            }

            while (isBatchRunAlive(myRunId)) {
                if (!(await ensureBatchRunningOrPaused(myRunId))) return;

                // 若巡航中途用户手动切换了顶部标签或地点筛选，自动等待新列表渲染并从第 0 张重新开始扫描
                if (seenListResetToken !== batchState.listResetToken) {
                    seenListResetToken = batchState.listResetToken;
                    visitedCards = new WeakSet();
                    visitedJobKeys.clear();
                    endRetries = 0;
                    const waitReset = await interruptibleBatchWait(900, myRunId, t('phaseWaitNewList'));
                    if (!waitReset) return;
                    continue;
                }

                // 0) 路由 & 阻塞弹窗前置安全体检
                if (getRouteKind() !== 'split') {
                    stopBatchRun('route_changed');
                    return;
                }
                const preModalReason = getVisibleBlockingModalReason();
                if (preModalReason) {
                    stopBatchRun('safety_breaker', t('errModalPrefix', { reason: preModalReason }));
                    return;
                }
                if (batchState.appliedInRun >= config.batchMaxCount) {
                    if (batchState.currentRound < batchState.totalRounds) {
                        await triggerNextRoundReload(myRunId, 'quota_done');
                    } else {
                        stopBatchRun('completed');
                    }
                    return;
                }

                // 1) 全量稳健定位下一个未审视的真实岗位卡片（对卡片增删/重排/虚拟 DOM 复用 100% 免疫）
                cards = getJobCards();
                let targetCard = null;
                let targetIdx = -1;
                let targetKey = '';
                for (let i = 0; i < cards.length; i++) {
                    const c = cards[i];
                    if (visitedCards.has(c)) continue;
                    const cKey = extractJobInfoFromCard(c)?.key || '';
                    if (cKey && visitedJobKeys.has(cKey)) {
                        visitedCards.add(c);
                        continue;
                    }
                    targetCard = c;
                    targetIdx = i;
                    targetKey = cKey;
                    break;
                }

                if (!targetCard) {
                    if (endRetries < 3 && config.autoLoadMore) {
                        endRetries += 1;
                        const loaded = await loadMoreCardsForBatch(cards.length, myRunId);
                        if (!isBatchRunAlive(myRunId)) return;
                        if (loaded.length > cards.length) {
                            endRetries = 0;
                            continue;
                        }
                    }
                    if (tryClickPaginationNext()) {
                        pushBatchLog('info', t('logPageFinishedNext'));
                        const okWait = await interruptibleBatchWait(2200, myRunId, t('phaseWaitNextPage'));
                        if (!okWait) return;
                        visitedCards = new WeakSet();
                        endRetries = 0;
                        continue;
                    }
                    // 多轮模式下：本轮若确实有投递产出且还有剩余轮次，则刷新拉取新推荐流；若本轮 0 产出则直接停机防空转死循环！
                    if (batchState.currentRound < batchState.totalRounds) {
                        if (batchState.appliedInRun > 0) {
                            await triggerNextRoundReload(myRunId, 'list_end_refresh');
                        } else {
                            stopBatchRun('empty_round', t('errEmptyRound'));
                        }
                        return;
                    }
                    stopBatchRun('list_end');
                    return;
                }

                visitedCards.add(targetCard);
                if (targetKey) visitedJobKeys.add(targetKey);
                endRetries = 0;

                // 2) 严格选中并等待右侧 Vue 详情与按钮完成同步
                const synced = await selectCardAndWaitDetailSync(targetCard, myRunId);
                if (!isBatchRunAlive(myRunId)) return;

                if (!synced) {
                    batchState.skippedInRun += 1;
                    pushBatchLog('skip', t('logDetailTimeoutSkip'), extractJobInfoFromCard(targetCard)?.title || '');
                    syncUiState();
                    await interruptibleBatchWait(450, myRunId, t('phaseSwitchingNext'));
                    continue;
                }

                // 3) 投递前智能过滤漏斗
                setBatchPhase(t('phaseFiltering'));
                const verdict = evaluateJobForBatch(targetCard, synced.cardInfo, synced.detailInfo, synced.chatBtn, {
                    jdUnverified: synced.jdUnverified,
                });
                if (!verdict.ok) {
                    batchState.skippedInRun += 1;
                    if (verdict.kwBlocked) batchState.kwBlockedInRun += 1;
                    pushBatchLog('skip', t('logSkippedJob', { title: verdict.title || t('jobUnknown') }), verdict.reason);
                    syncUiState();
                    // 跳过岗位仅需极短自然浏览间隔（320~620ms）
                    const skipWaitOk = await interruptibleBatchWait(320 + Math.round(Math.random() * 300), myRunId, t('phaseSkipping'));
                    if (!skipWaitOk) return;
                    continue;
                }

                // 4) 拟人目视核验轻滚（让你看得见即将投的岗位，随时 Esc 可拦）
                const glanceOk = await simulateHumanJdGlance(myRunId);
                if (!glanceOk) return;

                // 点击前最后一次安全体检 + 卡片一致性校验 + 最终实时关键词复核（根除晚渲染 JD 漏筛、手动切卡错投和弹窗冲突）
                const clickModalReason = getVisibleBlockingModalReason();
                if (clickModalReason) {
                    stopBatchRun('safety_breaker', t('errModalBeforeApply', { reason: clickModalReason }));
                    return;
                }
                const liveBtn = findPrimaryApplyButton();
                if (!liveBtn || !APPLY_BTN_TEXT_RE.test(compactText(liveBtn.textContent))) {
                    batchState.skippedInRun += 1;
                    pushBatchLog('skip', t('logSkippedJob', { title: verdict.title }), t('skipBtnStateChanged'));
                    syncUiState();
                    continue;
                }
                const liveDetail = extractJobInfoFromDetail(synced.cardInfo?.jobId || '');
                if (!targetCard.isConnected || !isDetailSyncedWithCard(synced.cardInfo, liveDetail, '')) {
                    batchState.skippedInRun += 1;
                    pushBatchLog('skip', t('logSkippedJob', { title: verdict.title }), t('skipSelectionChanged'));
                    syncUiState();
                    continue;
                }
                const finalVerdict = evaluateJobForBatch(targetCard, synced.cardInfo, liveDetail, liveBtn);
                if (!finalVerdict.ok) {
                    batchState.skippedInRun += 1;
                    if (finalVerdict.kwBlocked) batchState.kwBlockedInRun += 1;
                    pushBatchLog('skip', t('logSkippedJob', { title: finalVerdict.title || verdict.title }), finalVerdict.reason);
                    syncUiState();
                    continue;
                }

                // 5) 触发 100% 原生「立即沟通」点击，并等待隐形原生引擎回调真实结果（若撞上 120 次额度提醒框则自动点「好」后静默重试 1 次）
                let res = null;
                for (let attempt = 0; attempt < 2; attempt++) {
                    setBatchPhase(attempt === 0 ? t('phaseSendingGreet') : t('phaseRetryingAfterQuota'));
                    const clickTargetBtn = attempt === 0 ? liveBtn : findPrimaryApplyButton();
                    if (!clickTargetBtn || !APPLY_BTN_TEXT_RE.test(compactText(clickTargetBtn.textContent))) {
                        res = { outcome: 'skipped_changed', payload: null };
                        break;
                    }
                    const outcomePromise = waitForBatchApplyOutcome(myRunId, 6800);
                    try {
                        clickTargetBtn.click();
                    } catch (_) {
                        notifyBatchApplyResult('timeout', t('errNativeClickFailed'));
                    }
                    res = await outcomePromise;
                    if (!isBatchRunAlive(myRunId)) return;
                    if (res.outcome === 'quota_reminder_retry' && attempt === 0) {
                        const waitAfterDismiss = await interruptibleBatchWait(500, myRunId, t('phaseQuotaDismissed'));
                        if (!waitAfterDismiss) return;
                        continue;
                    }
                    break;
                }
                if (!res || !isBatchRunAlive(myRunId)) return;
                if (res.outcome === 'skipped_changed') {
                    batchState.skippedInRun += 1;
                    pushBatchLog('skip', t('logSkippedJob', { title: verdict.title }), t('skipBtnStateChanged'));
                    syncUiState();
                    continue;
                }

                if (res.outcome === 'success') {
                    batchState.appliedInRun += 1;
                    batchState.consecutiveErrors = 0;
                    const appliedTitle = finalVerdict.title || verdict.title;
                    const appliedCompany = finalVerdict.company || verdict.company;
                    const appliedActive = finalVerdict.activeDesc || verdict.activeDesc;
                    const compKey = compactText(appliedCompany).toLowerCase();
                    if (compKey) batchState.appliedCompaniesInRun.add(compKey);
                    pushBatchLog(
                        'ok',
                        t('logBatchApplied', { done: batchState.appliedInRun, max: config.batchMaxCount, title: appliedTitle }),
                        [appliedCompany, appliedActive].filter(Boolean).join(' · ')
                    );
                    syncUiState();

                    // 达到本轮目标：若还有下一轮则自动刷新并切回原标签接力；否则圆满收工
                    if (batchState.appliedInRun >= config.batchMaxCount) {
                        if (batchState.currentRound < batchState.totalRounds) {
                            await triggerNextRoundReload(myRunId, 'quota_done');
                        } else {
                            stopBatchRun('completed');
                        }
                        return;
                    }

                    // 快刷到列表底部时顺带触发原生预加载
                    if (config.autoLoadMore && targetIdx >= cards.length - 3) {
                        const scroller = findScrollableAncestor(targetCard);
                        if (scroller) scroller.dispatchEvent(new Event('scroll', { bubbles: true }));
                    }

                    // 6) 随机拟人节拍冷却
                    const coolMs = computeHumanizedDelayMs(batchState.appliedInRun);
                    const waited = await interruptibleBatchWait(coolMs, myRunId, t('phaseHumanRest'));
                    if (!waited) return;
                } else if (res.outcome === 'danger') {
                    stopBatchRun('safety_breaker', typeof res.payload === 'string' ? res.payload : t('errPlatformLimitOrVerify'));
                    return;
                } else if (res.outcome === 'stopped') {
                    return;
                } else {
                    batchState.consecutiveErrors += 1;
                    batchState.skippedInRun += 1;
                    pushBatchLog('warn', t('logUnconfirmedDelivery', { title: verdict.title }), t('logConsecutiveErrorsSub', { count: batchState.consecutiveErrors }));
                    syncUiState();
                    if (batchState.consecutiveErrors >= 3) {
                        stopBatchRun('consecutive_errors', t('errConsecutiveErrors'));
                        return;
                    }
                    const retryWait = await interruptibleBatchWait(1800, myRunId, t('phaseErrorCooldown'));
                    if (!retryWait) return;
                }
            }
        } catch (err) {
            if (isBatchRunAlive(myRunId)) {
                stopBatchRun('consecutive_errors', String(err?.message || t('errUnknownRuntime')).slice(0, 48));
            }
        }
    }

    /* =========================================================================
     * 7. 全局事件监听（捕获原生「立即沟通」点击 + 零冲突键盘流）
     * ========================================================================= */

    function onGlobalCaptureClick(e) {
        if (!isRouteActive) return;
        if (!e || e.button !== 0) return;

        // 实时捕捉用户手动点击顶部期望/行业标签，确保无论巡航前还是巡航中切换都能精准跟随！
        if (e.isTrusted && e.target && e.target.nodeType === 1 && !isOwnUiNode(e.target) && getRouteKind() === 'split') {
            const tabs = findExpectTabs();
            const hitTab = tabs.find((t) => t.el === e.target || t.el.contains(e.target))
                || (() => {
                    const wrapped = tabs.filter((t) => e.target.contains(t.el));
                    return wrapped.length === 1 ? wrapped[0] : null;
                })();
            if (hitTab) {
                lastUserClickedTab = { core: hitTab.core, raw: hitTab.raw, index: hitTab.index, ts: Date.now() };
                if (isBatchActive()) {
                    batchState.targetTabCore = hitTab.core;
                    batchState.targetTabRaw = hitTab.raw;
                    batchState.targetTabIndex = hitTab.index;
                    batchState.listResetToken += 1;
                    pushBatchLog('info', t('logSyncedTabSwitch', { tab: hitTab.core }), t('logRescanFromTop'));
                }
                setTimeout(() => { if (uiRefs) syncBatchHud(); }, 180);
            } else if (e.target.closest('.city-select-dialog, .city-dialog, .boss-popup__wrapper, .boss-layer__wrapper, .dialog-wrap, [class*="city"]')) {
                setTimeout(() => {
                    const liveCity = detectCurrentCityFilter();
                    if (isBatchActive() && liveCity) {
                        const nextCity = liveCity.isFiltered ? liveCity.text : '';
                        if (nextCity !== batchState.targetCityText) {
                            batchState.targetCityText = nextCity;
                            batchState.listResetToken += 1;
                            pushBatchLog(
                                'info',
                                nextCity ? t('logSyncedCitySwitch', { city: nextCity }) : t('logClearedCityLock'),
                                t('logRescanFromTop')
                            );
                        }
                    }
                    if (uiRefs) syncBatchHud();
                }, 420);
            }
        }

        // 若用户在自动切下一岗倒计时期间手动点击了左侧岗位卡片，立刻取消自动切岗以尊重手动选择
        if (activeAdvanceTimer && e.isTrusted && e.target && e.target.nodeType === 1 && !isOwnUiNode(e.target)) {
            const clickedCard = e.target.closest('li.job-card-box, .job-card-wrap, li.job-card-wrapper');
            if (clickedCard) {
                clearTimeout(activeAdvanceTimer);
                activeAdvanceTimer = null;
            }
        }

        if (!config.enabled && !isBatchActive()) return;

        const btn = resolveNativeApplyButtonFromEvent(e.target);
        if (!btn) return;

        // 逃生通道：Shift + 点击 临时放行原生弹窗，不自动切下一岗（适合心动岗位直接去聊）
        if (config.shiftBypass && e.shiftKey) {
            if (config.showToast) {
                showToast({
                    kind: 'info',
                    title: t('toastShiftBypassTitle'),
                    subtitle: t('toastShiftBypassSub'),
                    duration: 2000,
                });
            }
            return;
        }

        // 防手抖极短时间双击重复武装
        const now = Date.now();
        if (now - lastApplyClickAt < DUPLICATE_CLICK_GUARD_MS && applySession && applySession.state === 'armed') {
            return;
        }
        lastApplyClickAt = now;

        const snapshot = captureCurrentJobSnapshot(btn);
        armStealthApply(snapshot);
    }

    function getVisibleBlockingModalReason() {
        const dialogs = document.querySelectorAll(GENERIC_DIALOG_CANDIDATE_SELECTOR);
        for (const d of dialogs) {
            if (isOwnUiNode(d) || d.dataset.bossUltHiddenDialog === '1') continue;
            if (!isElementVisible(d)) continue;
            try {
                const st = window.getComputedStyle(d);
                if (parseFloat(st.opacity) <= 0.05 || st.pointerEvents === 'none') continue;
                const rect = d.getBoundingClientRect();
                const txt = normText(d.textContent);
                if (!txt) continue;
                if (DANGER_DIALOG_TEXT_RE.test(txt)) {
                    return txt.slice(0, 36);
                }
                // 遇到 120 次沟通等官方非阻塞额度提醒（剩余 >= 1 次），自动原生点「好」关闭，不触发巡航熔断
                const quotaDismiss = tryDismissQuotaReminderNode(d);
                if (quotaDismiss && quotaDismiss.dismissed) {
                    continue;
                }
                // 过滤极小的非阻塞浮层/气泡，保留真实模态弹窗
                if (rect.width >= 160 && rect.height >= 70) {
                    return txt.slice(0, 36);
                }
            } catch (_) { }
        }
        return '';
    }

    function hasVisibleBlockingModal() {
        return Boolean(getVisibleBlockingModalReason());
    }

    function onEmergencyEscKeyDown(e) {
        if (!isRouteActive || !e || e.key !== 'Escape') return;
        if (isBatchActive()) {
            e.preventDefault();
            e.stopPropagation();
            stopBatchRun('user_esc');
        }
    }

    function triggerPrimaryNativeApplyViaHotkey() {
        const btn = findPrimaryApplyButton();
        if (!btn) {
            showToast({ kind: 'warn', title: t('toastNoChatBtnFound'), duration: 1800 });
            return;
        }
        const txt = compactText(btn.textContent);
        if (CONTINUED_CHAT_TEXT_RE.test(txt)) {
            if (config.autoAdvance && getRouteKind() === 'split') {
                showToast({ kind: 'info', title: t('toastAlreadyChattedNext'), duration: 1500 });
                advanceToNextJob(null, -1, { direction: 1, fromHotkey: true });
            } else {
                showToast({ kind: 'info', title: t('toastAlreadyChatted'), duration: 1500 });
            }
            return;
        }
        if (APPLY_BTN_TEXT_RE.test(txt)) {
            // 直接触发原生按钮 click（会进入 onGlobalCaptureClick 走 100% 原生武装链路）
            btn.click();
        }
    }

    function onGlobalKeyDown(e) {
        if (!isRouteActive) return;

        // 【最高优先级】批量巡航运行/暂停时按 Esc 0ms 急停！
        if (e.key === 'Escape' && isBatchActive()) {
            e.preventDefault();
            stopBatchRun('user_esc');
            return;
        }

        // ESC 其次关闭我们的控制台面板
        if (e.key === 'Escape' && uiRefs && uiRefs.panel.classList.contains('open')) {
            e.preventDefault();
            closePanel();
            return;
        }

        // Alt + B：随时呼出 / 收起控制台
        if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'b') {
            e.preventDefault();
            togglePanel();
            return;
        }

        // 批量巡航中屏蔽手动切岗/投递快捷键，防止误触打架
        if (isBatchActive()) return;

        if (!config.enableHotkeys) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (isEditableElement(e.target) || isEditableElement(document.activeElement)) return;
        if (uiRefs && uiRefs.panel.classList.contains('open')) return;
        if (hasVisibleBlockingModal()) return;

        const key = e.key;
        const lower = key.toLowerCase();

        // J 或 →：下一岗（跳过不投）
        if ((lower === 'j' || key === 'ArrowRight') && getRouteKind() === 'split') {
            e.preventDefault();
            advanceToNextJob(null, -1, { direction: 1, respectSkip: false, fromHotkey: true });
            return;
        }

        // K 或 ←：上一岗
        if ((lower === 'k' || key === 'ArrowLeft') && getRouteKind() === 'split') {
            e.preventDefault();
            advanceToNextJob(null, -1, { direction: -1, respectSkip: false, fromHotkey: true });
            return;
        }

        // Enter 或 D：原生「立即沟通」（投完丝滑下一岗）
        if (key === 'Enter' || lower === 'd') {
            // 避免劫持焦点正好在页面某个原生链接/按钮上的 Enter
            if (key === 'Enter' && document.activeElement && document.activeElement !== document.body && document.activeElement.tagName === 'A') {
                return;
            }
            e.preventDefault();
            triggerPrimaryNativeApplyViaHotkey();
            return;
        }

        // S：原生「收藏 / 取消收藏」
        if (lower === 's') {
            const favBtn = findFavoriteButton();
            if (favBtn) {
                e.preventDefault();
                favBtn.click();
            }
        }
    }

    /* =========================================================================
     * 8. 商业级自适应双主题 CSS + 零闪烁隐身护盾
     * ========================================================================= */

    function injectLearnedShieldRule() {
        if (!learnedDialogSelector) return;
        if (!learnedStyleEl) {
            learnedStyleEl = document.createElement('style');
            learnedStyleEl.id = 'boss-ult-learned-shield';
            (document.head || document.documentElement).appendChild(learnedStyleEl);
        }
        learnedStyleEl.textContent = `
            html[data-boss-ult-stealth="armed"] ${learnedDialogSelector},
            html[data-boss-ult-stealth="armed"] .boss-popup__wrapper:has(${learnedDialogSelector}),
            html[data-boss-ult-stealth="armed"] .dialog-wrap:has(${learnedDialogSelector}) {
                opacity: 0 !important;
                visibility: hidden !important;
                pointer-events: none !important;
                transition: none !important;
                animation: none !important;
            }
        `;
    }

    function injectStyles() {
        if (stylesInjected) return;
        stylesInjected = true;

        const css = `
/* ===== 1. 零帧隐形原生留页护盾（仅武装期生效且严格限定打招呼成功弹窗） ===== */
html[data-boss-ult-stealth="armed"] .greet-boss-dialog,
html[data-boss-ult-stealth="armed"] .boss-popup__wrapper:has(.greet-boss-dialog),
html[data-boss-ult-stealth="armed"] .boss-layer__wrapper:has(.greet-boss-dialog),
html[data-boss-ult-stealth="armed"] .dialog-wrap:has(.greet-boss-dialog),
[data-boss-ult-hidden-dialog="1"] {
    opacity: 0 !important;
    visibility: hidden !important;
    pointer-events: none !important;
    transition: none !important;
    animation: none !important;
}

/* ===== 2. 左侧岗位卡片微标 & 丝滑切换轻脉动 ===== */
.boss-ult-card-badge {
    position: absolute;
    bottom: 42px;
    right: 14px;
    z-index: 6;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 2px 7px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: 0.02em;
    color: #00bebd;
    background: rgba(0, 190, 189, 0.12);
    border: 1px solid rgba(0, 190, 189, 0.34);
    pointer-events: none;
    user-select: none;
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
}

@keyframes bossUltFocusPulse {
    0% { box-shadow: 0 0 0 0 rgba(0, 190, 189, 0.42); }
    65% { box-shadow: 0 0 0 6px rgba(0, 190, 189, 0); }
    100% { box-shadow: 0 0 0 0 rgba(0, 190, 189, 0); }
}
.boss-ult-just-focused {
    animation: bossUltFocusPulse 0.62s cubic-bezier(0.22, 1, 0.36, 1);
}

/* ===== 3. 自适应深浅主题变量 ===== */
#boss-ult-root,
#boss-ult-toast-host {
    --bqa-accent: #00bebd;
    --bqa-accent-hover: #00a6a7;
    --bqa-accent-soft: rgba(0, 190, 189, 0.14);
    --bqa-accent-border: rgba(0, 190, 189, 0.36);
    --bqa-bg: rgba(18, 24, 28, 0.88);
    --bqa-bg-solid: #141b20;
    --bqa-surface: rgba(255, 255, 255, 0.055);
    --bqa-surface-hover: rgba(255, 255, 255, 0.095);
    --bqa-border: rgba(255, 255, 255, 0.11);
    --bqa-text: #eef4f6;
    --bqa-text-sub: #94a7b2;
    --bqa-text-muted: #677b86;
    --bqa-warn: #f59e0b;
    --bqa-danger: #f43f5e;
    --bqa-shadow: 0 14px 40px rgba(0, 0, 0, 0.45), 0 2px 10px rgba(0, 0, 0, 0.28);
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "SF Pro Text", "Helvetica Neue", "Microsoft YaHei", sans-serif;
    box-sizing: border-box;
    color: var(--bqa-text);
}

html[data-boss-ult-theme="light"] #boss-ult-root,
html[data-boss-ult-theme="light"] #boss-ult-toast-host {
    --bqa-bg: rgba(255, 255, 255, 0.92);
    --bqa-bg-solid: #ffffff;
    --bqa-surface: rgba(15, 23, 42, 0.045);
    --bqa-surface-hover: rgba(15, 23, 42, 0.08);
    --bqa-border: rgba(15, 23, 42, 0.1);
    --bqa-text: #0f172a;
    --bqa-text-sub: #475569;
    --bqa-text-muted: #94a3b8;
    --bqa-shadow: 0 12px 34px rgba(15, 23, 42, 0.13), 0 2px 8px rgba(15, 23, 42, 0.06);
}

#boss-ult-root *, #boss-ult-toast-host * {
    box-sizing: border-box;
}

/* ===== 4. 悬停暂停毛玻璃微提示 Toast ===== */
#boss-ult-toast-host {
    position: fixed;
    z-index: 2147483645;
    pointer-events: none;
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-width: 390px;
}
#boss-ult-toast-host.pos-bottom-right { right: 22px; bottom: 24px; align-items: flex-end; }
#boss-ult-toast-host.pos-top-right { right: 22px; top: 72px; align-items: flex-end; }
#boss-ult-toast-host.pos-bottom-center { left: 50%; bottom: 26px; transform: translateX(-50%); align-items: center; }

.bqa-toast {
    pointer-events: auto;
    position: relative;
    overflow: hidden;
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 240px;
    max-width: 390px;
    padding: 10px 13px;
    border-radius: 13px;
    background: var(--bqa-bg);
    border: 1px solid var(--bqa-border);
    box-shadow: var(--bqa-shadow);
    backdrop-filter: blur(18px) saturate(160%);
    -webkit-backdrop-filter: blur(18px) saturate(160%);
    opacity: 0;
    transform: translateY(10px) scale(0.97);
    transition: opacity 0.2s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
.bqa-toast.show {
    opacity: 1;
    transform: translateY(0) scale(1);
}
.bqa-toast-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 8px;
    flex-shrink: 0;
    background: var(--bqa-accent-soft);
    color: var(--bqa-accent);
}
.bqa-toast.warn .bqa-toast-icon {
    background: rgba(245, 158, 11, 0.16);
    color: var(--bqa-warn);
}
.bqa-toast.info .bqa-toast-icon {
    background: var(--bqa-surface);
    color: var(--bqa-text-sub);
}
.bqa-toast-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}
.bqa-toast-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--bqa-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.bqa-toast-sub {
    font-size: 11.5px;
    color: var(--bqa-text-sub);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.bqa-toast-actions {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
}
.bqa-toast-btn {
    border: 1px solid var(--bqa-border);
    background: var(--bqa-surface);
    color: var(--bqa-text);
    font-size: 11.5px;
    font-weight: 600;
    padding: 4px 8px;
    border-radius: 7px;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease;
    white-space: nowrap;
}
.bqa-toast-btn:hover {
    background: var(--bqa-surface-hover);
    border-color: var(--bqa-accent-border);
}
.bqa-toast-btn.primary {
    background: var(--bqa-accent);
    border-color: transparent;
    color: #062121;
}
.bqa-toast-btn.primary:hover {
    background: var(--bqa-accent-hover);
}
.bqa-toast-progress {
    position: absolute;
    left: 0;
    bottom: 0;
    height: 2px;
    width: 100%;
    background: var(--bqa-accent);
    transform-origin: left center;
    opacity: 0.72;
}
.bqa-toast.warn .bqa-toast-progress { background: var(--bqa-warn); }

/* ===== 5. 极简可拖拽悬浮胶囊 Dock ===== */
#boss-ult-root {
    position: fixed;
    left: 20px;
    bottom: 22px;
    z-index: 2147483644;
    user-select: none;
}
#boss-ult-root.hidden-dock .bqa-dock {
    display: none !important;
}

.bqa-dock {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 7px 5px 10px;
    border-radius: 999px;
    background: var(--bqa-bg);
    border: 1px solid var(--bqa-border);
    box-shadow: var(--bqa-shadow);
    backdrop-filter: blur(16px) saturate(150%);
    -webkit-backdrop-filter: blur(16px) saturate(150%);
    cursor: grab;
    transition: border-color 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease;
    opacity: 0.9;
}
.bqa-dock:hover {
    opacity: 1;
    border-color: var(--bqa-accent-border);
}
.bqa-dock.dragging {
    cursor: grabbing;
    opacity: 1;
}
.bqa-dock-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--bqa-accent);
    box-shadow: 0 0 8px rgba(0, 190, 189, 0.75);
    flex-shrink: 0;
}
.bqa-dock.paused .bqa-dock-dot {
    background: var(--bqa-text-muted);
    box-shadow: none;
}
.bqa-dock-label {
    font-size: 12px;
    font-weight: 600;
    color: var(--bqa-text);
    display: inline-flex;
    align-items: center;
    gap: 5px;
    white-space: nowrap;
}
.bqa-dock-count {
    font-variant-numeric: tabular-nums;
    font-size: 11.5px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 999px;
    background: var(--bqa-accent-soft);
    color: var(--bqa-accent);
}
.bqa-dock-sep {
    width: 1px;
    height: 14px;
    background: var(--bqa-border);
}
.bqa-dock-iconbtn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 25px;
    height: 25px;
    border-radius: 999px;
    border: none;
    background: transparent;
    color: var(--bqa-text-sub);
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
}
.bqa-dock-iconbtn:hover {
    background: var(--bqa-surface-hover);
    color: var(--bqa-text);
}
.bqa-dock-iconbtn.active {
    color: var(--bqa-accent);
    background: var(--bqa-accent-soft);
}

/* ===== 6. 商业级三标签毛玻璃控制面板 ===== */
.bqa-panel {
    position: fixed;
    left: 20px;
    bottom: 66px;
    width: 392px;
    max-width: calc(100vw - 32px);
    max-height: min(640px, calc(100vh - 104px));
    display: flex;
    flex-direction: column;
    border-radius: 18px;
    background: var(--bqa-bg);
    border: 1px solid var(--bqa-border);
    box-shadow: var(--bqa-shadow);
    backdrop-filter: blur(22px) saturate(165%);
    -webkit-backdrop-filter: blur(22px) saturate(165%);
    overflow: hidden;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform: translateY(10px) scale(0.97);
    transition: opacity 0.2s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.2s ease;
}
.bqa-panel.open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: translateY(0) scale(1);
}

.bqa-panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 16px 11px;
    border-bottom: 1px solid var(--bqa-border);
}
.bqa-brand {
    display: flex;
    align-items: center;
    gap: 9px;
}
.bqa-brand-badge {
    width: 30px;
    height: 30px;
    border-radius: 9px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #00d2d1, #009c9e);
    color: #042122;
    box-shadow: 0 4px 14px rgba(0, 190, 189, 0.32);
}
.bqa-brand-title {
    font-size: 13.5px;
    font-weight: 700;
    color: var(--bqa-text);
    letter-spacing: 0.01em;
}
.bqa-brand-sub {
    font-size: 11px;
    color: var(--bqa-text-sub);
    margin-top: 1px;
}
.bqa-close-btn {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    border: none;
    background: transparent;
    color: var(--bqa-text-sub);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
}
.bqa-close-btn:hover {
    background: var(--bqa-surface-hover);
    color: var(--bqa-text);
}

/* 顶部数据概览卡 */
.bqa-stats-strip {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    padding: 11px 14px 10px;
    border-bottom: 1px solid var(--bqa-border);
}
.bqa-stat-card {
    padding: 8px 10px;
    border-radius: 11px;
    background: var(--bqa-surface);
    border: 1px solid var(--bqa-border);
    display: flex;
    flex-direction: column;
    gap: 2px;
}
.bqa-stat-num {
    font-size: 17px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    color: var(--bqa-text);
    line-height: 1.2;
}
.bqa-stat-num.accent { color: var(--bqa-accent); }
.bqa-stat-lbl {
    font-size: 10.5px;
    color: var(--bqa-text-sub);
}

/* 三标签栏 */
.bqa-tabs {
    display: flex;
    gap: 4px;
    padding: 8px 14px;
    border-bottom: 1px solid var(--bqa-border);
}
.bqa-tab {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 7px 8px;
    border-radius: 9px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--bqa-text-sub);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
}
.bqa-tab:hover {
    background: var(--bqa-surface);
    color: var(--bqa-text);
}
.bqa-tab.active {
    background: var(--bqa-accent-soft);
    border-color: var(--bqa-accent-border);
    color: var(--bqa-accent);
}

/* 内容滚动区 */
.bqa-body {
    flex: 1;
    overflow-y: auto;
    padding: 12px 14px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
}
.bqa-body::-webkit-scrollbar { width: 5px; }
.bqa-body::-webkit-scrollbar-thumb { background: var(--bqa-border); border-radius: 99px; }

.bqa-pane { display: none; flex-direction: column; gap: 10px; }
.bqa-pane.active { display: flex; }

.bqa-section {
    border-radius: 12px;
    background: var(--bqa-surface);
    border: 1px solid var(--bqa-border);
    overflow: hidden;
}
.bqa-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--bqa-border);
}
.bqa-row:last-child { border-bottom: none; }
.bqa-row-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.bqa-row-title { font-size: 12.5px; font-weight: 600; color: var(--bqa-text); }
.bqa-row-desc { font-size: 11px; color: var(--bqa-text-sub); line-height: 1.38; }

/* 开关 Switch */
.bqa-switch {
    position: relative;
    width: 38px;
    height: 22px;
    flex-shrink: 0;
    border-radius: 999px;
    border: none;
    background: rgba(148, 163, 184, 0.34);
    cursor: pointer;
    transition: background 0.18s ease;
    padding: 0;
}
.bqa-switch::after {
    content: "";
    position: absolute;
    top: 3px;
    left: 3px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #ffffff;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
    transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
}
.bqa-switch.on {
    background: var(--bqa-accent);
}
.bqa-switch.on::after {
    transform: translateX(16px);
}

/* 分段选择器 */
.bqa-seg {
    display: inline-flex;
    background: var(--bqa-bg-solid);
    border: 1px solid var(--bqa-border);
    border-radius: 8px;
    padding: 2px;
    gap: 2px;
    flex-shrink: 0;
}
.bqa-seg-btn {
    border: none;
    background: transparent;
    color: var(--bqa-text-sub);
    font-size: 11px;
    font-weight: 600;
    padding: 4px 8px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.15s ease;
    white-space: nowrap;
}
.bqa-seg-btn.active {
    background: var(--bqa-accent);
    color: #052222;
}

/* 历史账本 */
.bqa-hist-toolbar {
    display: flex;
    align-items: center;
    gap: 6px;
}
.bqa-search-wrap {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 9px;
    border-radius: 9px;
    background: var(--bqa-surface);
    border: 1px solid var(--bqa-border);
    color: var(--bqa-text-sub);
}
.bqa-search-input {
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    background: transparent;
    color: var(--bqa-text);
    font-size: 12px;
}
.bqa-search-input::placeholder { color: var(--bqa-text-muted); }

.bqa-hist-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    max-height: 280px;
    overflow-y: auto;
    padding-right: 2px;
}
.bqa-hist-list::-webkit-scrollbar { width: 4px; }
.bqa-hist-list::-webkit-scrollbar-thumb { background: var(--bqa-border); border-radius: 99px; }

.bqa-hist-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 9px 10px;
    border-radius: 10px;
    background: var(--bqa-surface);
    border: 1px solid var(--bqa-border);
    transition: border-color 0.15s ease;
}
.bqa-hist-item:hover { border-color: var(--bqa-accent-border); }
.bqa-hist-main { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
.bqa-hist-title {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--bqa-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.bqa-hist-meta {
    font-size: 11px;
    color: var(--bqa-text-sub);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.bqa-hist-ops { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }

.bqa-mini-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    border-radius: 7px;
    border: 1px solid var(--bqa-border);
    background: var(--bqa-surface);
    color: var(--bqa-text-sub);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
    white-space: nowrap;
}
.bqa-mini-btn:hover {
    background: var(--bqa-surface-hover);
    color: var(--bqa-text);
    border-color: var(--bqa-accent-border);
}
.bqa-mini-btn.accent {
    color: var(--bqa-accent);
    background: var(--bqa-accent-soft);
    border-color: var(--bqa-accent-border);
}
.bqa-mini-btn.danger:hover {
    color: var(--bqa-danger);
    border-color: rgba(244, 63, 94, 0.4);
}

.bqa-empty {
    padding: 28px 12px;
    text-align: center;
    font-size: 12px;
    color: var(--bqa-text-muted);
}

/* 快捷键表格 */
.bqa-kbd-list {
    display: flex;
    flex-direction: column;
}
.bqa-kbd-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    border-bottom: 1px solid var(--bqa-border);
    font-size: 12px;
}
.bqa-kbd-row:last-child { border-bottom: none; }
.bqa-kbd {
    display: inline-flex;
    align-items: center;
    padding: 2px 7px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 700;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    background: var(--bqa-bg-solid);
    border: 1px solid var(--bqa-border);
    color: var(--bqa-accent);
}
.bqa-btn-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
}
.bqa-action-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid var(--bqa-border);
    background: var(--bqa-surface);
    color: var(--bqa-text);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
}
.bqa-action-btn:hover {
    background: var(--bqa-surface-hover);
    border-color: var(--bqa-accent-border);
}
.bqa-diag-box {
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--bqa-surface);
    border: 1px solid var(--bqa-border);
    font-size: 11.5px;
    color: var(--bqa-text-sub);
    line-height: 1.6;
}

/* ===== 7. v2.0 批量巡航实时胶囊 HUD 与控制台组件 ===== */
@keyframes bqaPulseDot {
    0%, 100% { box-shadow: 0 0 0 0 rgba(0, 190, 189, 0.75); }
    50% { box-shadow: 0 0 0 6px rgba(0, 190, 189, 0); }
}
.bqa-dock.cruising {
    border-color: var(--bqa-accent-border);
}
.bqa-dock.cruising .bqa-dock-dot {
    animation: bqaPulseDot 1.3s ease-in-out infinite;
}
.bqa-dock.batch-paused .bqa-dock-dot {
    background: var(--bqa-warn);
    box-shadow: 0 0 8px rgba(245, 158, 11, 0.6);
    animation: none;
}
.bqa-dock-phase {
    font-size: 11px;
    color: var(--bqa-text-sub);
    max-width: 110px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.bqa-dock-iconbtn.stop {
    color: #fff;
    background: var(--bqa-danger);
}
.bqa-dock-iconbtn.stop:hover {
    background: #e11d48;
    color: #fff;
}

.bqa-batch-hero {
    padding: 12px;
    border-radius: 12px;
    background: var(--bqa-surface);
    border: 1px solid var(--bqa-border);
    display: flex;
    flex-direction: column;
    gap: 10px;
}
.bqa-batch-hero.running {
    border-color: var(--bqa-accent-border);
    background: linear-gradient(135deg, rgba(0, 190, 189, 0.12), var(--bqa-surface));
}
.bqa-batch-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}
.bqa-batch-status {
    font-size: 12px;
    font-weight: 700;
    color: var(--bqa-text);
    line-height: 1.38;
    min-width: 0;
    flex: 1;
}
.bqa-batch-progress-text {
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: var(--bqa-accent);
    font-weight: 700;
    flex-shrink: 0;
    white-space: nowrap;
}
.bqa-progress-track {
    width: 100%;
    height: 6px;
    border-radius: 99px;
    background: var(--bqa-bg-solid);
    overflow: hidden;
    border: 1px solid var(--bqa-border);
}
.bqa-progress-fill {
    height: 100%;
    width: 0%;
    border-radius: 99px;
    background: linear-gradient(90deg, #00d2d1, #00a6a7);
    transition: width 0.25s ease;
}
.bqa-batch-cta-row {
    display: flex;
    gap: 8px;
}
.bqa-cta-btn {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 8px 12px;
    border-radius: 10px;
    border: 1px solid transparent;
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.15s ease;
}
.bqa-cta-btn.primary {
    background: linear-gradient(135deg, #00d2d1, #00a6a7);
    color: #042122;
}
.bqa-cta-btn.primary:hover { filter: brightness(1.06); }
.bqa-cta-btn.secondary {
    background: var(--bqa-surface-hover);
    border-color: var(--bqa-border);
    color: var(--bqa-text);
}
.bqa-cta-btn.danger {
    background: rgba(244, 63, 94, 0.16);
    border-color: rgba(244, 63, 94, 0.4);
    color: #fb7185;
}
.bqa-cta-btn.danger:hover {
    background: var(--bqa-danger);
    color: #fff;
}
.bqa-field-block {
    padding: 9px 12px;
    border-bottom: 1px solid var(--bqa-border);
    display: flex;
    flex-direction: column;
    gap: 6px;
}
.bqa-field-block:last-child { border-bottom: none; }
.bqa-text-input {
    width: 100%;
    padding: 7px 10px;
    border-radius: 8px;
    border: 1px solid var(--bqa-border);
    background: var(--bqa-bg-solid);
    color: var(--bqa-text);
    font-size: 12px;
    font-family: inherit;
    line-height: 1.45;
    outline: none;
    resize: vertical;
    transition: border-color 0.15s ease;
}
.bqa-text-input:focus { border-color: var(--bqa-accent-border); }
.bqa-kw-check-btn {
    width: 100%;
    padding: 7px 10px;
    border-radius: 8px;
    border: 1px dashed var(--bqa-accent-border);
    background: var(--bqa-accent-soft);
    color: var(--bqa-accent);
    font-size: 11.5px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.15s ease;
}
.bqa-kw-check-btn:hover { filter: brightness(1.08); }
.bqa-kw-check-box {
    display: none;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--bqa-border);
    background: var(--bqa-bg-solid);
    color: var(--bqa-text-sub);
    font-size: 11px;
    line-height: 1.55;
    white-space: pre-wrap;
    word-break: break-all;
}
.bqa-kw-check-box.show { display: block; }
.bqa-kw-check-box.hit-pass { border-color: var(--bqa-accent-border); }
.bqa-kw-check-box.hit-block { border-color: rgba(245, 158, 11, 0.48); }
.bqa-text-input::placeholder { color: var(--bqa-text-muted); }

.bqa-log-box {
    max-height: 146px;
    overflow-y: auto;
    border-radius: 10px;
    background: var(--bqa-surface);
    border: 1px solid var(--bqa-border);
    padding: 6px;
    display: flex;
    flex-direction: column;
    gap: 4px;
}
.bqa-log-box::-webkit-scrollbar { width: 4px; }
.bqa-log-box::-webkit-scrollbar-thumb { background: var(--bqa-border); border-radius: 99px; }
.bqa-log-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    padding: 4px 6px;
    border-radius: 6px;
    font-size: 11px;
    line-height: 1.35;
}
.bqa-log-row.ok { color: var(--bqa-accent); background: rgba(0, 190, 189, 0.08); }
.bqa-log-row.skip { color: var(--bqa-text-sub); }
.bqa-log-row.warn { color: var(--bqa-warn); background: rgba(245, 158, 11, 0.1); }
.bqa-log-row.info { color: var(--bqa-text); }
.bqa-log-main {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.bqa-log-sub {
    color: var(--bqa-text-muted);
    font-size: 10.5px;
    flex-shrink: 0;
    max-width: 130px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
        `;

        try {
            if (typeof GM_addStyle === 'function') {
                GM_addStyle(css);
            } else {
                const s = document.createElement('style');
                s.id = 'boss-ult-styles';
                s.textContent = css;
                (document.head || document.documentElement).appendChild(s);
            }
        } catch (_) { }

        injectLearnedShieldRule();
    }

    /* =========================================================================
     * 9. 悬停暂停毛玻璃角落微提示 Toast（零阻挡 · 一键「去沟通」与「回看」）
     * ========================================================================= */

    function ensureToastHost() {
        if (toastHost && toastHost.isConnected) return toastHost;
        toastHost = el('div', {
            id: 'boss-ult-toast-host',
            className: `pos-${config.toastPosition}`,
        });
        (document.body || document.documentElement).appendChild(toastHost);
        return toastHost;
    }

    function updateToastPositionClass() {
        if (!toastHost) return;
        toastHost.className = `pos-${config.toastPosition}`;
    }

    function dismissActiveToast() {
        if (!activeToastCtrl) return;
        const ctrl = activeToastCtrl;
        activeToastCtrl = null;
        if (ctrl.timer) clearTimeout(ctrl.timer);
        ctrl.node.classList.remove('show');
        setTimeout(() => {
            try { ctrl.node.remove(); } catch (_) { }
        }, 220);
    }

    function showToast({ kind = 'success', title = '', subtitle = '', actions = [], duration = TOAST_DURATION_MS }) {
        if (!document.body) return;
        detectTheme();
        const host = ensureToastHost();
        updateToastPositionClass();
        dismissActiveToast();

        const iconName = kind === 'warn' ? 'alertTriangle' : (kind === 'info' ? 'fastForward' : 'checkCircle');
        const progressEl = el('div', { className: 'bqa-toast-progress' });

        const actionNodes = Array.isArray(actions) ? actions.map((act) => el('button', {
            type: 'button',
            className: `bqa-toast-btn${act.primary ? ' primary' : ''}`,
            textContent: act.label,
            onClick: (ev) => {
                ev.stopPropagation();
                dismissActiveToast();
                try { act.onClick(); } catch (_) { }
            },
        })) : [];

        const toastNode = el('div', { className: `bqa-toast ${kind}` }, [
            el('div', { className: 'bqa-toast-icon' }, [svgIcon(iconName, 16, 2.2)]),
            el('div', { className: 'bqa-toast-body' }, [
                el('div', { className: 'bqa-toast-title', textContent: title }),
                subtitle ? el('div', { className: 'bqa-toast-sub', textContent: subtitle }) : null,
            ]),
            actionNodes.length > 0 ? el('div', { className: 'bqa-toast-actions' }, actionNodes) : null,
            progressEl,
        ]);

        host.appendChild(toastNode);
        requestAnimationFrame(() => toastNode.classList.add('show'));

        let remaining = Math.max(900, duration);
        let startedAt = Date.now();
        let paused = false;

        const ctrl = { node: toastNode, timer: null };
        activeToastCtrl = ctrl;

        const startCountdown = () => {
            startedAt = Date.now();
            progressEl.style.transition = `transform ${remaining}ms linear`;
            requestAnimationFrame(() => {
                if (!paused && activeToastCtrl === ctrl) {
                    progressEl.style.transform = 'scaleX(0)';
                }
            });
            ctrl.timer = setTimeout(() => {
                if (activeToastCtrl === ctrl) dismissActiveToast();
            }, remaining);
        };

        toastNode.addEventListener('mouseenter', () => {
            if (paused) return;
            paused = true;
            if (ctrl.timer) clearTimeout(ctrl.timer);
            const elapsed = Date.now() - startedAt;
            remaining = Math.max(350, remaining - elapsed);
            const ratio = Math.max(0, Math.min(1, remaining / Math.max(900, duration)));
            progressEl.style.transition = 'none';
            progressEl.style.transform = `scaleX(${ratio})`;
        });

        toastNode.addEventListener('mouseleave', () => {
            if (!paused || activeToastCtrl !== ctrl) return;
            paused = false;
            startCountdown();
        });

        startCountdown();
    }

    /* =========================================================================
     * 10. 极简可拖拽悬浮胶囊 + 三标签商业级控制面板 + 数据导出
     * ========================================================================= */

    function downloadTextFile(filename, content, mime = 'text/plain;charset=utf-8') {
        try {
            const blob = new Blob([content], { type: mime });
            const url = URL.createObjectURL(blob);
            const a = el('a', { href: url, download: filename, style: { display: 'none' } });
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
                a.remove();
                URL.revokeObjectURL(url);
            }, 250);
        } catch (_) { }
    }

    function exportHistoryCsv() {
        const header = [
            t('csvHeaderTime'),
            t('csvHeaderTitle'),
            t('csvHeaderCompany'),
            t('csvHeaderSalary'),
            t('csvHeaderCity'),
            t('csvHeaderHr'),
            t('csvHeaderJobUrl'),
            t('csvHeaderChatUrl'),
        ];
        const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
        const rows = historyList.map((h) => [
            formatDateTime(h.ts),
            h.title,
            h.company,
            h.salary,
            h.city,
            h.bossName,
            h.jobUrl,
            h.chatUrl,
        ].map(esc).join(','));
        const csv = '\uFEFF' + [header.map(esc).join(','), ...rows].join('\r\n');
        downloadTextFile(t('csvFilename', { date: getTodayKey() }), csv, 'text/csv;charset=utf-8');
        showToast({ kind: 'success', title: t('toastCsvExported', { count: historyList.length }), duration: 2000 });
    }

    function exportHistoryJson() {
        const payload = {
            exportedAt: new Date().toISOString(),
            version: VERSION,
            stats,
            config,
            history: historyList,
        };
        downloadTextFile(t('jsonFilename', { date: getTodayKey() }), JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
        showToast({ kind: 'success', title: t('toastJsonExported'), duration: 2000 });
    }

    function createSwitchRow(title, desc, checked, onToggle) {
        const btn = el('button', {
            type: 'button',
            className: `bqa-switch${checked ? ' on' : ''}`,
            role: 'switch',
            'aria-checked': String(Boolean(checked)),
            onClick: () => {
                const next = !btn.classList.contains('on');
                btn.classList.toggle('on', next);
                btn.setAttribute('aria-checked', String(next));
                onToggle(next);
            },
        });
        const row = el('div', { className: 'bqa-row' }, [
            el('div', { className: 'bqa-row-info' }, [
                el('div', { className: 'bqa-row-title', textContent: title }),
                desc ? el('div', { className: 'bqa-row-desc', textContent: desc }) : null,
            ]),
            btn,
        ]);
        return { row, switchEl: btn };
    }

    function createSegRow(title, desc, options, currentVal, onSelect) {
        const btns = [];
        const seg = el('div', { className: 'bqa-seg' });
        for (const opt of options) {
            const b = el('button', {
                type: 'button',
                className: `bqa-seg-btn${opt.value === currentVal ? ' active' : ''}`,
                textContent: opt.label,
                dataset: { val: opt.value },
                onClick: () => {
                    btns.forEach((x) => x.classList.toggle('active', x === b));
                    onSelect(opt.value);
                },
            });
            btns.push(b);
            seg.appendChild(b);
        }
        const row = el('div', { className: 'bqa-row' }, [
            el('div', { className: 'bqa-row-info' }, [
                el('div', { className: 'bqa-row-title', textContent: title }),
                desc ? el('div', { className: 'bqa-row-desc', textContent: desc }) : null,
            ]),
            seg,
        ]);
        return { row, btns };
    }

    function applyDockPosition(rootEl) {
        try {
            const raw = parseStoredJson(KEYS.DOCK, null);
            if (raw && typeof raw.left === 'number' && typeof raw.bottom === 'number') {
                const maxL = Math.max(12, window.innerWidth - 180);
                const maxB = Math.max(12, window.innerHeight - 60);
                rootEl.style.left = `${Math.min(maxL, Math.max(12, raw.left))}px`;
                rootEl.style.bottom = `${Math.min(maxB, Math.max(12, raw.bottom))}px`;
            }
        } catch (_) { }
    }

    function positionPanelNearDock() {
        if (!uiRefs) return;
        const { root, panel } = uiRefs;
        const rect = root.getBoundingClientRect();
        const panelW = 392;
        const left = Math.min(Math.max(16, rect.left), Math.max(16, window.innerWidth - panelW - 16));
        const bottom = Math.min(Math.max(66, window.innerHeight - rect.top + 10), window.innerHeight - 120);
        panel.style.left = `${left}px`;
        panel.style.bottom = `${bottom}px`;
    }

    function openPanel(tab = activePanelTab) {
        if (!uiRefs) buildUi();
        if (!uiRefs) return;
        detectTheme();
        activePanelTab = tab;
        switchPanelTab(tab);
        positionPanelNearDock();
        syncUiState();
        uiRefs.panel.classList.add('open');
    }

    function closePanel() {
        if (!uiRefs) return;
        uiRefs.panel.classList.remove('open');
    }

    function togglePanel() {
        if (!uiRefs) buildUi();
        if (!uiRefs) return;
        if (uiRefs.panel.classList.contains('open')) closePanel();
        else openPanel(activePanelTab);
    }

    function switchPanelTab(tabName) {
        if (!uiRefs) return;
        activePanelTab = tabName;
        for (const [name, btn] of Object.entries(uiRefs.tabs)) {
            btn.classList.toggle('active', name === tabName);
        }
        for (const [name, pane] of Object.entries(uiRefs.panes)) {
            pane.classList.toggle('active', name === tabName);
        }
        if (tabName === 'batch') {
            syncBatchHud();
            renderBatchLog();
        }
        if (tabName === 'history') renderHistoryList();
        if (tabName === 'diag') renderDiagnostics();
    }

    let lastResolvedLocale = resolveUiLocale();
    let panelOutsideClickBound = false;

    function rebuildUiForLocale(keepOpenIfOpen = true) {
        lastResolvedLocale = resolveUiLocale();
        const wasOpen = Boolean(uiRefs && uiRefs.panel && uiRefs.panel.classList.contains('open'));
        const savedTab = activePanelTab;
        if (uiRefs && uiRefs.root) {
            try { uiRefs.root.remove(); } catch (_) { }
        }
        uiRefs = null;
        if (isRouteActive && document.body) {
            buildUi();
            switchPanelTab(savedTab);
            if (keepOpenIfOpen && wasOpen) {
                openPanel(savedTab);
            }
        }
        decorateAppliedCards(true);
        registerMenuCommands();
    }

    function renderBatchLog() {
        if (!uiRefs || !uiRefs.batchLogBox) return;
        const box = uiRefs.batchLogBox;
        clearNode(box);
        if (batchState.logs.length === 0) {
            box.appendChild(el('div', {
                className: 'bqa-empty',
                style: { padding: '14px 8px' },
                textContent: t('batchLogEmpty'),
            }));
            return;
        }
        const frag = document.createDocumentFragment();
        for (const item of batchState.logs) {
            frag.appendChild(el('div', { className: `bqa-log-row ${item.kind}` }, [
                el('span', { className: 'bqa-log-main', textContent: item.text, title: item.text }),
                item.sub ? el('span', { className: 'bqa-log-sub', textContent: item.sub, title: item.sub }) : null,
            ]));
        }
        box.appendChild(frag);
    }

    function syncBatchHud() {
        if (!uiRefs) return;
        const active = isBatchActive();
        const paused = batchState.status === 'paused';

        uiRefs.dock.classList.toggle('cruising', batchState.status === 'running');
        uiRefs.dock.classList.toggle('batch-paused', paused);

        // 巡航运行时强制展示胶囊（确保随时可见急停按钮）
        uiRefs.root.classList.toggle('hidden-dock', !active && !config.showFloatingDock);

        if (active) {
            const hasMulti = batchState.totalRounds > 1;
            uiRefs.dockTitleText.textContent = paused
                ? (hasMulti ? t('dockTitlePausedRound', { cur: batchState.currentRound, total: batchState.totalRounds }) : t('dockTitlePaused'))
                : (hasMulti ? t('dockTitleCruiseRound', { cur: batchState.currentRound, total: batchState.totalRounds }) : t('dockTitleCruise'));
            uiRefs.dockCount.textContent = `${batchState.appliedInRun}/${config.batchMaxCount}`;
            uiRefs.dockPhase.style.display = '';
            uiRefs.dockPhase.textContent = batchState.countdownSec > 0
                ? t('dockPhaseSec', { phase: batchState.phaseText, sec: batchState.countdownSec })
                : (batchState.phaseText || t('phaseRunning'));
            uiRefs.dockAdvanceBtn.style.display = 'none';
            uiRefs.dockBatchStartBtn.style.display = 'none';
            uiRefs.dockBatchPauseBtn.style.display = '';
            uiRefs.dockBatchStopBtn.style.display = '';
            const wantIcon = paused ? 'play' : 'pause';
            if (uiRefs.dockBatchPauseBtn.dataset.icon !== wantIcon) {
                uiRefs.dockBatchPauseBtn.dataset.icon = wantIcon;
                clearNode(uiRefs.dockBatchPauseBtn);
                uiRefs.dockBatchPauseBtn.appendChild(svgIcon(wantIcon, 12, 2.2));
            }
            uiRefs.dockBatchPauseBtn.title = paused ? t('dockResumeBatchTitle') : t('dockPauseBatchTitle');
        } else {
            uiRefs.dockTitleText.textContent = t('dockTitleIdle');
            uiRefs.dockCount.textContent = String(stats.todayApplies);
            uiRefs.dockPhase.style.display = 'none';
            uiRefs.dockAdvanceBtn.style.display = '';
            uiRefs.dockBatchStartBtn.style.display = getRouteKind() === 'split' ? '' : 'none';
            uiRefs.dockBatchPauseBtn.style.display = 'none';
            uiRefs.dockBatchStopBtn.style.display = 'none';
        }

        // 同步批量面板内的进度卡片 & 当前实时识别到的期望标签与地点筛选
        uiRefs.batchHero.classList.toggle('running', active);
        const liveTab = active
            ? (batchState.targetTabCore || t('labelCurrentList'))
            : (detectActiveExpectTab()?.core || t('labelRecDefault'));
        const liveCityText = active
            ? batchState.targetCityText
            : (detectCurrentCityFilter()?.isFiltered ? detectCurrentCityFilter().text : '');
        const cityTag = liveCityText ? t('labelCitySuffix', { city: liveCityText }) : '';

        if (batchState.status === 'running') {
            const rPrefix = batchState.totalRounds > 1
                ? t('batchRoundPrefix', { cur: batchState.currentRound, total: batchState.totalRounds })
                : '';
            uiRefs.batchStatusText.textContent = batchState.countdownSec > 0
                ? t('batchStatusRunningSec', { prefix: rPrefix, phase: batchState.phaseText, sec: batchState.countdownSec })
                : t('batchStatusRunning', { prefix: rPrefix, phase: batchState.phaseText || t('phaseRunning') });
        } else if (paused) {
            uiRefs.batchStatusText.textContent = batchState.autoPausedByHidden
                ? t('batchStatusPausedHidden')
                : t('batchStatusPausedManual');
        } else {
            const plan = config.batchRounds > 1
                ? t('batchStatusIdleMulti', { rounds: config.batchRounds, max: config.batchMaxCount, tab: liveTab, cityTag })
                : t('batchStatusIdleSingle', { tab: liveTab, cityTag });
            uiRefs.batchStatusText.textContent = plan;
        }

        const pct = Math.min(100, Math.round((batchState.appliedInRun / Math.max(1, config.batchMaxCount)) * 100));
        const kwTag = batchState.kwBlockedInRun > 0 ? t('batchKwBlockedTag', { count: batchState.kwBlockedInRun }) : '';
        uiRefs.batchProgressText.textContent = batchState.totalRounds > 1 && active
            ? t('batchProgressMulti', {
                done: batchState.appliedInRun,
                max: config.batchMaxCount,
                totalDone: batchState.totalAppliedAllRounds + batchState.appliedInRun,
                kwTag,
            })
            : t('batchProgressSingle', {
                done: batchState.appliedInRun,
                max: config.batchMaxCount,
                skipped: batchState.skippedInRun,
                kwTag,
            });
        uiRefs.batchProgressFill.style.width = `${active ? pct : 0}%`;

        uiRefs.batchStartCta.style.display = active ? 'none' : '';
        uiRefs.batchPauseCta.style.display = active ? '' : 'none';
        uiRefs.batchStopCta.style.display = active ? '' : 'none';
        uiRefs.batchPauseCta.textContent = paused ? t('btnResumeCruise') : t('btnPause');
    }

    function renderHistoryList() {
        if (!uiRefs) return;
        const container = uiRefs.histList;
        clearNode(container);

        const todayKey = getTodayKey();
        const q = historySearch.trim().toLowerCase();

        const filtered = historyList.filter((item) => {
            if (historyFilter === 'today') {
                const d = new Date(item.ts);
                const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                if (k !== todayKey) return false;
            }
            if (q) {
                const hay = `${item.title} ${item.company} ${item.city} ${item.bossName}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        if (filtered.length === 0) {
            container.appendChild(el('div', {
                className: 'bqa-empty',
                textContent: q ? t('histEmptySearch') : (historyFilter === 'today' ? t('histEmptyToday') : t('histEmptyAll')),
            }));
            return;
        }

        const frag = document.createDocumentFragment();
        const slice = filtered.slice(0, 120);
        for (const item of slice) {
            const metaParts = [];
            if (item.company) metaParts.push(item.company);
            if (item.salary) metaParts.push(item.salary);
            if (item.city) metaParts.push(item.city);
            metaParts.push(formatRelativeTime(item.ts));

            const ops = el('div', { className: 'bqa-hist-ops' });
            if (item.chatUrl) {
                ops.appendChild(el('button', {
                    type: 'button',
                    className: 'bqa-mini-btn accent',
                    textContent: t('histBtnChat'),
                    onClick: () => window.open(item.chatUrl, '_blank', 'noopener,noreferrer'),
                }));
            }
            if (item.jobUrl) {
                ops.appendChild(el('button', {
                    type: 'button',
                    className: 'bqa-mini-btn',
                    title: t('histBtnJobTitle'),
                    onClick: () => window.open(item.jobUrl, '_blank', 'noopener,noreferrer'),
                }, [svgIcon('externalLink', 12, 2)]));
            }

            frag.appendChild(el('div', { className: 'bqa-hist-item' }, [
                el('div', { className: 'bqa-hist-main' }, [
                    el('div', { className: 'bqa-hist-title', textContent: item.title, title: item.title }),
                    el('div', { className: 'bqa-hist-meta', textContent: metaParts.join(' · ') }),
                ]),
                ops,
            ]));
        }
        container.appendChild(frag);
    }

    function renderDiagnostics() {
        if (!uiRefs) return;
        const routeKind = getRouteKind();
        const cardCount = getJobCards().length;
        const hasApplyBtn = Boolean(findPrimaryApplyButton());
        const tabs = findExpectTabs();
        const activeTab = detectActiveExpectTab();
        const curCity = detectCurrentCityFilter();
        const curDetail = extractJobInfoFromDetail();
        const incKws = parseKeywordList(config.batchIncludeKw);
        const excKws = parseKeywordList(config.batchExcludeKw);
        const jdPreview = curDetail?.description
            ? t('diagJdCount', { len: curDetail.description.length, src: curDetail.descriptionSource || 'DOM' })
            : t('diagJdMissing');
        const routeModeLabel = routeKind === 'split'
            ? t('diagRouteSplit')
            : (routeKind === 'detail' ? t('diagRouteDetail') : t('diagRouteOther'));
        const cityStatus = curCity
            ? (curCity.isFiltered ? t('diagCityFiltered', { city: curCity.text }) : t('diagCityDefault'))
            : t('diagCityNotFound');
        uiRefs.diagBox.textContent = [
            t('diagLineRoute', { mode: routeModeLabel }),
            t('diagLineTabs', {
                count: tabs.length,
                list: tabs.map((tb) => (activeTab && tb.el === activeTab.el ? `[${tb.core}]` : tb.core)).join(' / ') || t('diagNone'),
            }),
            t('diagLineCity', { status: cityStatus }),
            t('diagLineCards', {
                cards: cardCount,
                btn: hasApplyBtn ? t('diagBtnDetected') : t('diagBtnSelectJob'),
                jd: jdPreview,
            }),
            t('diagLineKw', {
                inc: incKws.length,
                incScope: config.batchIncludeMatchJd ? t('diagScopeTitleJd') : t('diagScopeTitleOnly'),
                exc: excKws.length,
                excScope: config.batchMatchJdContent ? t('diagScopeWithJd') : t('diagScopeTitleOnly'),
            }),
            t('diagLineNet', { lists: lastApiDiag.seenList, adds: lastApiDiag.seenAdd }),
            t('diagLineLearned', { sel: learnedDialogSelector || t('diagLearnedDefault') }),
            t('diagLineSafety', { count: stats.safetyGuards }),
        ].join('\n');
        uiRefs.diagBox.style.whiteSpace = 'pre-line';
    }

    function syncUiState() {
        if (!uiRefs) return;
        const today = getTodayKey();
        if (stats.day !== today) {
            stats.day = today;
            stats.todayApplies = 0;
        }

        uiRefs.root.style.display = isRouteActive ? '' : 'none';
        uiRefs.dock.classList.toggle('paused', !config.enabled);
        uiRefs.dockAdvanceBtn.classList.toggle('active', Boolean(config.enabled && config.autoAdvance));
        uiRefs.dockAdvanceBtn.title = config.autoAdvance ? t('dockAdvanceTitleOn') : t('dockAdvanceTitleOff');

        uiRefs.statToday.textContent = String(stats.todayApplies);
        uiRefs.statTotal.textContent = String(stats.totalApplies);
        uiRefs.statAdvance.textContent = String(stats.autoAdvances);

        const setSwitch = (sw, val) => {
            if (!sw) return;
            sw.classList.toggle('on', Boolean(val));
            sw.setAttribute('aria-checked', String(Boolean(val)));
        };
        setSwitch(uiRefs.swEnabled, config.enabled);
        setSwitch(uiRefs.swAutoAdvance, config.autoAdvance);
        setSwitch(uiRefs.swSkipApplied, config.skipAppliedJobs);
        setSwitch(uiRefs.swResetScroll, config.resetDetailScroll);
        setSwitch(uiRefs.swAutoLoadMore, config.autoLoadMore);
        setSwitch(uiRefs.swMarkCard, config.markAppliedCard);
        setSwitch(uiRefs.swShowToast, config.showToast);
        setSwitch(uiRefs.swShiftBypass, config.shiftBypass);
        setSwitch(uiRefs.swHotkeys, config.enableHotkeys);
        setSwitch(uiRefs.swDock, config.showFloatingDock);
        setSwitch(uiRefs.swBatchSkipZombie, config.batchSkipInactiveHr);
        setSwitch(uiRefs.swBatchStrictHr, config.batchStrictActiveHr);
        setSwitch(uiRefs.swBatchDedupeComp, config.batchDedupeCompany);
        setSwitch(uiRefs.swBatchPauseHidden, config.batchPauseOnHidden);
        setSwitch(uiRefs.swBatchSimRead, config.batchSimulateRead);
        setSwitch(uiRefs.swBatchMatchJd, config.batchMatchJdContent);
        setSwitch(uiRefs.swBatchIncludeJd, config.batchIncludeMatchJd);
        setSwitch(uiRefs.swBatchRestoreTab, config.batchRestoreExpectTab);

        uiRefs.pacingBtns.forEach((b) => b.classList.toggle('active', b.dataset.val === config.advancePacing));
        uiRefs.toastPosBtns.forEach((b) => b.classList.toggle('active', b.dataset.val === config.toastPosition));
        uiRefs.uiLangBtns.forEach((b) => b.classList.toggle('active', b.dataset.val === config.uiLang));
        uiRefs.batchMaxBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.val) === config.batchMaxCount));
        uiRefs.batchRoundBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.val) === config.batchRounds));
        uiRefs.batchCooldownBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.val) === config.batchRoundCooldownSec));
        uiRefs.batchSpeedBtns.forEach((b) => b.classList.toggle('active', b.dataset.val === config.batchSpeed));

        if (uiRefs.batchIncludeInput && document.activeElement !== uiRefs.batchIncludeInput) {
            uiRefs.batchIncludeInput.value = config.batchIncludeKw;
        }
        if (uiRefs.batchExcludeInput && document.activeElement !== uiRefs.batchExcludeInput) {
            uiRefs.batchExcludeInput.value = config.batchExcludeKw;
        }

        updateToastPositionClass();
        syncBatchHud();

        if (uiRefs.panel.classList.contains('open')) {
            if (activePanelTab === 'batch') renderBatchLog();
            if (activePanelTab === 'history') renderHistoryList();
            if (activePanelTab === 'diag') renderDiagnostics();
        }
    }

    function buildUi() {
        if (uiRefs || !document.body) return;

        const root = el('div', { id: 'boss-ult-root' });

        // 1) 悬浮胶囊 Dock（空闲极简 · 巡航态自动变形为实时进度 HUD + 暂停 + 红色急停）
        const dockTitleText = el('span', { textContent: t('dockTitleIdle') });
        const dockCount = el('span', { className: 'bqa-dock-count', textContent: String(stats.todayApplies) });
        const dockPhase = el('span', { className: 'bqa-dock-phase', style: { display: 'none' } });

        const dockAdvanceBtn = el('button', {
            type: 'button',
            className: `bqa-dock-iconbtn${config.autoAdvance ? ' active' : ''}`,
            title: t('dockAdvanceToggleTitle'),
            onClick: (ev) => {
                ev.stopPropagation();
                config.autoAdvance = !config.autoAdvance;
                persistConfig();
                syncUiState();
                showToast({
                    kind: 'info',
                    title: config.autoAdvance ? t('toastAutoAdvanceOn') : t('toastAutoAdvanceOff'),
                    duration: 1800,
                });
            },
        }, [svgIcon('fastForward', 13, 2.2)]);

        const dockBatchStartBtn = el('button', {
            type: 'button',
            className: 'bqa-dock-iconbtn',
            title: t('dockBatchStartTitle'),
            onClick: (ev) => {
                ev.stopPropagation();
                openPanel('batch');
            },
        }, [svgIcon('play', 12, 2.2)]);

        const dockBatchPauseBtn = el('button', {
            type: 'button',
            className: 'bqa-dock-iconbtn active',
            title: t('dockBatchPauseToggleTitle'),
            style: { display: 'none' },
            onClick: (ev) => {
                ev.stopPropagation();
                if (batchState.status === 'running') pauseBatchRun('manual');
                else if (batchState.status === 'paused') resumeBatchRun('manual');
            },
        }, [svgIcon('pause', 12, 2.2)]);

        const dockBatchStopBtn = el('button', {
            type: 'button',
            className: 'bqa-dock-iconbtn stop',
            title: t('dockBatchStopTitle'),
            style: { display: 'none' },
            onClick: (ev) => {
                ev.stopPropagation();
                stopBatchRun('manual');
            },
        }, [svgIcon('square', 11, 2.2)]);

        const dockPanelBtn = el('button', {
            type: 'button',
            className: 'bqa-dock-iconbtn',
            title: t('dockPanelTitle'),
            onClick: (ev) => {
                ev.stopPropagation();
                togglePanel();
            },
        }, [svgIcon('sliders', 13, 2.2)]);

        const dock = el('div', { className: 'bqa-dock' }, [
            el('span', { className: 'bqa-dock-dot' }),
            el('span', { className: 'bqa-dock-label' }, [dockTitleText, dockCount]),
            dockPhase,
            el('span', { className: 'bqa-dock-sep' }),
            dockAdvanceBtn,
            dockBatchStartBtn,
            dockBatchPauseBtn,
            dockBatchStopBtn,
            dockPanelBtn,
        ]);

        // 丝滑拖拽定位（区分点击与拖拽）
        let dragState = null;
        dock.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 || e.target.closest('button')) return;
            const rect = root.getBoundingClientRect();
            dragState = {
                startX: e.clientX,
                startY: e.clientY,
                origLeft: rect.left,
                origBottom: window.innerHeight - rect.bottom,
                moved: false,
            };
            dock.setPointerCapture(e.pointerId);
        });
        dock.addEventListener('pointermove', (e) => {
            if (!dragState) return;
            const dx = e.clientX - dragState.startX;
            const dy = e.clientY - dragState.startY;
            if (!dragState.moved && Math.hypot(dx, dy) > 5) {
                dragState.moved = true;
                dock.classList.add('dragging');
            }
            if (dragState.moved) {
                const maxL = Math.max(12, window.innerWidth - 180);
                const maxB = Math.max(12, window.innerHeight - 60);
                const left = Math.min(maxL, Math.max(12, Math.round(dragState.origLeft + dx)));
                const bottom = Math.min(maxB, Math.max(12, Math.round(dragState.origBottom - dy)));
                root.style.left = `${left}px`;
                root.style.bottom = `${bottom}px`;
            }
        });
        dock.addEventListener('pointerup', (e) => {
            if (!dragState) return;
            const wasMoved = dragState.moved;
            dragState = null;
            dock.classList.remove('dragging');
            try { dock.releasePointerCapture(e.pointerId); } catch (_) { }
            if (wasMoved) {
                const rect = root.getBoundingClientRect();
                gmSet(KEYS.DOCK, JSON.stringify({
                    left: Math.round(rect.left),
                    bottom: Math.round(window.innerHeight - rect.bottom),
                }));
                if (panel.classList.contains('open')) positionPanelNearDock();
            } else {
                togglePanel();
            }
        });

        // 2) 四标签控制面板
        const statToday = el('div', { className: 'bqa-stat-num accent', textContent: '0' });
        const statTotal = el('div', { className: 'bqa-stat-num', textContent: '0' });
        const statAdvance = el('div', { className: 'bqa-stat-num', textContent: '0' });

        const tabEngine = el('button', { type: 'button', className: 'bqa-tab active', onClick: () => switchPanelTab('engine') }, [
            svgIcon('sliders', 12, 2), t('tabSettings'),
        ]);
        const tabBatch = el('button', { type: 'button', className: 'bqa-tab', onClick: () => switchPanelTab('batch') }, [
            svgIcon('play', 12, 2), t('tabBatch'),
        ]);
        const tabHistory = el('button', { type: 'button', className: 'bqa-tab', onClick: () => switchPanelTab('history') }, [
            svgIcon('history', 12, 2), t('tabLedger'),
        ]);
        const tabDiag = el('button', { type: 'button', className: 'bqa-tab', onClick: () => switchPanelTab('diag') }, [
            svgIcon('keyboard', 12, 2), t('tabHelp'),
        ]);

        // --- Pane 1: 引擎设置 ---
        const swEnabledObj = createSwitchRow(
            t('optEnabledTitle'),
            t('optEnabledDesc'),
            config.enabled,
            (v) => { config.enabled = v; persistConfig(); syncUiState(); registerMenuCommands(); }
        );
        const swAutoAdvanceObj = createSwitchRow(
            t('optAutoAdvanceTitle'),
            t('optAutoAdvanceDesc'),
            config.autoAdvance,
            (v) => { config.autoAdvance = v; persistConfig(); syncUiState(); registerMenuCommands(); }
        );
        const pacingObj = createSegRow(
            t('optPacingTitle'),
            t('optPacingDesc'),
            [
                { value: 'instant', label: t('optPacingInstant') },
                { value: 'smooth', label: t('optPacingSmooth') },
                { value: 'relaxed', label: t('optPacingRelaxed') },
            ],
            config.advancePacing,
            (v) => { config.advancePacing = v; persistConfig(); syncUiState(); }
        );
        const swSkipAppliedObj = createSwitchRow(
            t('optSkipAppliedTitle'),
            t('optSkipAppliedDesc'),
            config.skipAppliedJobs,
            (v) => { config.skipAppliedJobs = v; persistConfig(); syncUiState(); }
        );
        const swResetScrollObj = createSwitchRow(
            t('optResetScrollTitle'),
            t('optResetScrollDesc'),
            config.resetDetailScroll,
            (v) => { config.resetDetailScroll = v; persistConfig(); syncUiState(); }
        );
        const swAutoLoadMoreObj = createSwitchRow(
            t('optAutoLoadMoreTitle'),
            t('optAutoLoadMoreDesc'),
            config.autoLoadMore,
            (v) => { config.autoLoadMore = v; persistConfig(); syncUiState(); }
        );
        const swMarkCardObj = createSwitchRow(
            t('optMarkCardTitle'),
            t('optMarkCardDesc'),
            config.markAppliedCard,
            (v) => { config.markAppliedCard = v; persistConfig(); decorateAppliedCards(); syncUiState(); }
        );
        const swShowToastObj = createSwitchRow(
            t('optShowToastTitle'),
            t('optShowToastDesc'),
            config.showToast,
            (v) => { config.showToast = v; persistConfig(); syncUiState(); }
        );
        const toastPosObj = createSegRow(
            t('optToastPosTitle'),
            '',
            [
                { value: 'bottom-right', label: t('optToastPosBR') },
                { value: 'top-right', label: t('optToastPosTR') },
                { value: 'bottom-center', label: t('optToastPosBC') },
            ],
            config.toastPosition,
            (v) => { config.toastPosition = v; persistConfig(); syncUiState(); }
        );
        const swShiftBypassObj = createSwitchRow(
            t('optShiftBypassTitle'),
            t('optShiftBypassDesc'),
            config.shiftBypass,
            (v) => { config.shiftBypass = v; persistConfig(); syncUiState(); }
        );
        const swHotkeysObj = createSwitchRow(
            t('optHotkeysTitle'),
            t('optHotkeysDesc'),
            config.enableHotkeys,
            (v) => { config.enableHotkeys = v; persistConfig(); syncUiState(); }
        );
        const swDockObj = createSwitchRow(
            t('optDockTitle'),
            t('optDockDesc'),
            config.showFloatingDock,
            (v) => { config.showFloatingDock = v; persistConfig(); syncUiState(); registerMenuCommands(); }
        );
        const uiLangObj = createSegRow(
            t('optUiLangTitle'),
            t('optUiLangDesc'),
            [
                { value: 'auto', label: t('optLangAuto') },
                { value: 'en', label: 'English' },
                { value: 'zh', label: '简体中文' },
            ],
            config.uiLang,
            (v) => {
                const nextLang = VALID_UI_LANGS.has(v) ? v : 'auto';
                config.uiLang = nextLang;
                persistConfig();
                rebuildUiForLocale(true);
            }
        );

        const paneEngine = el('div', { className: 'bqa-pane active' }, [
            el('div', { className: 'bqa-section' }, [
                swEnabledObj.row,
                swAutoAdvanceObj.row,
                pacingObj.row,
                swSkipAppliedObj.row,
                swResetScrollObj.row,
                swAutoLoadMoreObj.row,
            ]),
            el('div', { className: 'bqa-section' }, [
                swMarkCardObj.row,
                swShowToastObj.row,
                toastPosObj.row,
                swShiftBypassObj.row,
                swHotkeysObj.row,
                swDockObj.row,
                uiLangObj.row,
            ]),
        ]);

        // --- Pane 1.5: 安全拟人批量巡航 ---
        const batchStatusText = el('div', { className: 'bqa-batch-status', textContent: t('batchStatusReady') });
        const batchProgressText = el('div', { className: 'bqa-batch-progress-text', textContent: t('batchProgressInit', { max: config.batchMaxCount }) });
        const batchProgressFill = el('div', { className: 'bqa-progress-fill' });

        const batchStartCta = el('button', {
            type: 'button',
            className: 'bqa-cta-btn primary',
            onClick: () => {
                startBatchRun();
                // 启动后自动收起面板不挡视线，左下角胶囊实时显示进度+急停
                if (isBatchActive()) closePanel();
            },
        }, [svgIcon('play', 13, 2.3), t('btnStartBatch')]);

        const batchPauseCta = el('button', {
            type: 'button',
            className: 'bqa-cta-btn secondary',
            style: { display: 'none' },
            textContent: t('btnPause'),
            onClick: () => {
                if (batchState.status === 'running') pauseBatchRun('manual');
                else if (batchState.status === 'paused') resumeBatchRun('manual');
            },
        });

        const batchStopCta = el('button', {
            type: 'button',
            className: 'bqa-cta-btn danger',
            style: { display: 'none' },
            onClick: () => stopBatchRun('manual'),
        }, [svgIcon('square', 12, 2.3), t('btnStopEsc')]);

        const batchHero = el('div', { className: 'bqa-batch-hero' }, [
            el('div', { className: 'bqa-batch-top' }, [batchStatusText, batchProgressText]),
            el('div', { className: 'bqa-progress-track' }, [batchProgressFill]),
            el('div', { className: 'bqa-batch-cta-row' }, [batchStartCta, batchPauseCta, batchStopCta]),
        ]);

        const batchMaxObj = createSegRow(
            t('optBatchMaxTitle'),
            t('optBatchMaxDesc'),
            [
                { value: '15', label: t('optBatchMaxUnit', { n: 15 }) },
                { value: '25', label: t('optBatchMaxUnit', { n: 25 }) },
                { value: '35', label: t('optBatchMaxUnit', { n: 35 }) },
                { value: '50', label: t('optBatchMaxUnit', { n: 50 }) },
            ],
            String(config.batchMaxCount),
            (v) => { config.batchMaxCount = Number(v) || 25; persistConfig(); syncUiState(); }
        );

        const batchRoundObj = createSegRow(
            t('optBatchRoundsTitle'),
            t('optBatchRoundsDesc'),
            [
                { value: '1', label: t('optBatchRoundUnit', { n: 1 }) },
                { value: '2', label: t('optBatchRoundUnit', { n: 2 }) },
                { value: '3', label: t('optBatchRoundUnit', { n: 3 }) },
                { value: '4', label: t('optBatchRoundUnit', { n: 4 }) },
            ],
            String(config.batchRounds),
            (v) => { config.batchRounds = Number(v) || 1; persistConfig(); syncUiState(); }
        );

        const batchCooldownObj = createSegRow(
            t('optBatchCooldownTitle'),
            t('optBatchCooldownDesc'),
            [
                { value: '10', label: t('optBatchCooldownUnit', { n: 10 }) },
                { value: '20', label: t('optBatchCooldownUnit', { n: 20 }) },
                { value: '45', label: t('optBatchCooldownUnit', { n: 45 }) },
            ],
            String(config.batchRoundCooldownSec),
            (v) => { config.batchRoundCooldownSec = Number(v) || 20; persistConfig(); syncUiState(); }
        );

        const swBatchRestoreTabObj = createSwitchRow(
            t('optBatchRestoreTabTitle'),
            t('optBatchRestoreTabDesc'),
            config.batchRestoreExpectTab,
            (v) => { config.batchRestoreExpectTab = v; persistConfig(); syncUiState(); }
        );

        const batchSpeedObj = createSegRow(
            t('optBatchSpeedTitle'),
            t('optBatchSpeedDesc'),
            [
                { value: 'safe', label: t('optSpeedSafe') },
                { value: 'balanced', label: t('optSpeedBalanced') },
                { value: 'fast', label: t('optSpeedFast') },
            ],
            config.batchSpeed,
            (v) => { config.batchSpeed = v; persistConfig(); syncUiState(); }
        );

        const swBatchSkipZombieObj = createSwitchRow(
            t('optSkipZombieTitle'),
            t('optSkipZombieDesc'),
            config.batchSkipInactiveHr,
            (v) => { config.batchSkipInactiveHr = v; persistConfig(); syncUiState(); }
        );
        const swBatchStrictHrObj = createSwitchRow(
            t('optStrictHrTitle'),
            t('optStrictHrDesc'),
            config.batchStrictActiveHr,
            (v) => { config.batchStrictActiveHr = v; persistConfig(); syncUiState(); }
        );
        const swBatchDedupeCompObj = createSwitchRow(
            t('optDedupeCompTitle'),
            t('optDedupeCompDesc'),
            config.batchDedupeCompany,
            (v) => { config.batchDedupeCompany = v; persistConfig(); syncUiState(); }
        );
        const swBatchPauseHiddenObj = createSwitchRow(
            t('optPauseHiddenTitle'),
            t('optPauseHiddenDesc'),
            config.batchPauseOnHidden,
            (v) => { config.batchPauseOnHidden = v; persistConfig(); syncUiState(); }
        );
        const swBatchSimReadObj = createSwitchRow(
            t('optSimReadTitle'),
            t('optSimReadDesc'),
            config.batchSimulateRead,
            (v) => { config.batchSimulateRead = v; persistConfig(); syncUiState(); }
        );

        const swBatchMatchJdObj = createSwitchRow(
            t('optMatchJdTitle'),
            t('optMatchJdDesc'),
            config.batchMatchJdContent,
            (v) => { config.batchMatchJdContent = v; persistConfig(); syncUiState(); }
        );
        const swBatchIncludeJdObj = createSwitchRow(
            t('optIncludeJdTitle'),
            t('optIncludeJdDesc'),
            config.batchIncludeMatchJd,
            (v) => { config.batchIncludeMatchJd = v; persistConfig(); syncUiState(); }
        );

        const batchIncludeInput = el('textarea', {
            rows: '2',
            className: 'bqa-text-input',
            value: config.batchIncludeKw,
            placeholder: t('phWhitelist'),
            onInput: () => { config.batchIncludeKw = batchIncludeInput.value.slice(0, 1000); persistConfig(); },
            onChange: () => { config.batchIncludeKw = batchIncludeInput.value.slice(0, 1000); persistConfig(); },
        });
        const batchExcludeInput = el('textarea', {
            rows: '2',
            className: 'bqa-text-input',
            value: config.batchExcludeKw,
            placeholder: t('phBlacklist'),
            onInput: () => { config.batchExcludeKw = batchExcludeInput.value.slice(0, 1000); persistConfig(); },
            onChange: () => { config.batchExcludeKw = batchExcludeInput.value.slice(0, 1000); persistConfig(); },
        });

        const kwCheckBox = el('div', { className: 'bqa-kw-check-box' });
        const runLiveKeywordSelfCheck = () => {
            config.batchIncludeKw = batchIncludeInput.value.slice(0, 1000);
            config.batchExcludeKw = batchExcludeInput.value.slice(0, 1000);
            persistConfig();

            const cards = getJobCards();
            const { card: activeCard } = findActiveJobCard(cards);
            const cardInfo = extractJobInfoFromCard(activeCard);
            const detailInfo = extractJobInfoFromDetail(cardInfo?.jobId || '');
            const chatBtn = findPrimaryApplyButton();
            const incKws = parseKeywordList(config.batchIncludeKw);
            const excKws = parseKeywordList(config.batchExcludeKw);

            const verdict = evaluateJobForBatch(activeCard, cardInfo, detailInfo, chatBtn);
            // 同步快检当前左侧已加载卡片（仅按标题/公司/标签估算）
            let listExcHits = 0;
            let listIncMiss = 0;
            for (const c of cards) {
                const ci = extractJobInfoFromCard(c);
                const cTags = Array.from(c.querySelectorAll('.tag-list li, .job-card-footer span, .job-info span'))
                    .filter((n) => !isOwnUiNode(n) && n.children.length === 0)
                    .map((n) => normText(n.textContent))
                    .filter((txt) => txt && txt.length <= 20)
                    .join(' ');
                const hNorm = normalizeForKeywordMatch(`${ci?.title || ''} ${ci?.company || ''} ${cTags}`);
                const hComp = hNorm.replace(/\s+/g, '');
                if (excKws.length > 0 && excKws.some((kw) => doesTextMatchKeyword(hNorm, hComp, kw))) {
                    listExcHits += 1;
                } else if (incKws.length > 0 && !config.batchIncludeMatchJd) {
                    const tNorm = normalizeForKeywordMatch(ci?.title || '');
                    const tComp = tNorm.replace(/\s+/g, '');
                    if (!incKws.some((kw) => doesTextMatchKeyword(tNorm, tComp, kw))) listIncMiss += 1;
                }
            }

            const jdText = detailInfo?.description || '';
            const jdSnippet = jdText ? `${jdText.slice(0, 85)}${jdText.length > 85 ? '…' : ''}` : t('kwCheckNoJdHint');
            const incSuffix = incKws.length > 0 && !config.batchIncludeMatchJd
                ? t('kwCheckListIncSuffix', { miss: listIncMiss })
                : '';
            const lines = [
                verdict.ok ? t('kwCheckPass') : t('kwCheckBlock', { reason: verdict.reason }),
                t('kwCheckJobLine', {
                    title: detailInfo?.title || cardInfo?.title || t('labelUnidentifiedJob'),
                    company: detailInfo?.company || cardInfo?.company || t('labelUnidentifiedCompany'),
                }),
                t('kwCheckRuleLine', {
                    inc: incKws.length,
                    incScope: config.batchIncludeMatchJd ? t('diagScopeTitleJd') : t('diagScopeTitleOnly'),
                    exc: excKws.length,
                    excScope: config.batchMatchJdContent ? t('diagScopeWithJd') : t('diagScopeTitleOnly'),
                }),
                t('kwCheckJdLine', {
                    len: jdText.length,
                    src: detailInfo?.descriptionSource || t('descSrcNone'),
                }),
                t('kwCheckSnippetLine', { snippet: jdSnippet }),
                t('kwCheckListLine', { total: cards.length, excHits: listExcHits, incSuffix }),
            ];
            kwCheckBox.textContent = lines.join('\n');
            kwCheckBox.className = `bqa-kw-check-box show ${verdict.ok ? 'hit-pass' : 'hit-block'}`;
        };

        const btnKwCheck = el('button', {
            type: 'button',
            className: 'bqa-kw-check-btn',
            textContent: t('btnKwSelfCheck'),
            onClick: runLiveKeywordSelfCheck,
        });

        const batchLogBox = el('div', { className: 'bqa-log-box' });

        const paneBatch = el('div', { className: 'bqa-pane' }, [
            batchHero,
            el('div', { className: 'bqa-section' }, [
                batchMaxObj.row,
                batchRoundObj.row,
                batchCooldownObj.row,
                swBatchRestoreTabObj.row,
                batchSpeedObj.row,
                swBatchSkipZombieObj.row,
                swBatchStrictHrObj.row,
                swBatchDedupeCompObj.row,
                swBatchPauseHiddenObj.row,
                swBatchSimReadObj.row,
            ]),
            el('div', { className: 'bqa-section' }, [
                swBatchMatchJdObj.row,
                swBatchIncludeJdObj.row,
                el('div', { className: 'bqa-field-block' }, [
                    el('div', { className: 'bqa-row-title', textContent: t('lblWhitelist') }),
                    batchIncludeInput,
                ]),
                el('div', { className: 'bqa-field-block' }, [
                    el('div', { className: 'bqa-row-title', textContent: t('lblBlacklist') }),
                    batchExcludeInput,
                ]),
                el('div', { className: 'bqa-field-block' }, [
                    btnKwCheck,
                    kwCheckBox,
                ]),
            ]),
            batchLogBox,
        ]);

        // --- Pane 2: 投递账本 ---
        const searchInput = el('input', {
            type: 'text',
            className: 'bqa-search-input',
            value: historySearch,
            placeholder: t('histSearchPlaceholder'),
            onInput: () => {
                historySearch = searchInput.value;
                renderHistoryList();
            },
        });
        const btnFilterToday = el('button', {
            type: 'button',
            className: `bqa-seg-btn${historyFilter === 'today' ? ' active' : ''}`,
            textContent: t('histFilterToday'),
            onClick: () => {
                historyFilter = 'today';
                btnFilterToday.classList.add('active');
                btnFilterAll.classList.remove('active');
                renderHistoryList();
            },
        });
        const btnFilterAll = el('button', {
            type: 'button',
            className: `bqa-seg-btn${historyFilter === 'all' ? ' active' : ''}`,
            textContent: t('histFilterAll'),
            onClick: () => {
                historyFilter = 'all';
                btnFilterAll.classList.add('active');
                btnFilterToday.classList.remove('active');
                renderHistoryList();
            },
        });

        const histList = el('div', { className: 'bqa-hist-list' });
        const paneHistory = el('div', { className: 'bqa-pane' }, [
            el('div', { className: 'bqa-hist-toolbar' }, [
                el('div', { className: 'bqa-search-wrap' }, [svgIcon('search', 13, 2), searchInput]),
                el('div', { className: 'bqa-seg' }, [btnFilterToday, btnFilterAll]),
            ]),
            histList,
            el('div', { className: 'bqa-btn-grid' }, [
                el('button', { type: 'button', className: 'bqa-action-btn', onClick: exportHistoryCsv }, [
                    svgIcon('download', 13, 2), t('btnExportCsv'),
                ]),
                el('button', {
                    type: 'button',
                    className: 'bqa-action-btn',
                    onClick: () => {
                        if (historyList.length === 0) return;
                        if (!window.confirm(t('confirmClearLedger', { count: historyList.length }))) return;
                        historyList = [];
                        rebuildAppliedKeys();
                        persistHistory();
                        decorateAppliedCards();
                        renderHistoryList();
                        showToast({ kind: 'info', title: t('toastLedgerCleared'), duration: 1800 });
                    },
                }, [svgIcon('trash', 13, 2), t('btnClearLedger')]),
            ]),
        ]);

        // --- Pane 3: 快捷键与诊断 ---
        const diagBox = el('div', { className: 'bqa-diag-box' });
        const kbdItems = [
            ['Enter / D', t('kbdApplyDesc')],
            ['J / →', t('kbdNextDesc')],
            ['K / ←', t('kbdPrevDesc')],
            ['S', t('kbdFavDesc')],
            [t('kbdShiftKey'), t('kbdShiftDesc')],
            ['Esc', t('kbdEscDesc')],
            ['Alt + B', t('kbdPanelDesc')],
        ];
        const paneDiag = el('div', { className: 'bqa-pane' }, [
            el('div', { className: 'bqa-section' }, [
                el('div', { className: 'bqa-kbd-list' }, kbdItems.map(([k, desc]) => el('div', { className: 'bqa-kbd-row' }, [
                    el('span', { textContent: desc, style: { color: 'var(--bqa-text)' } }),
                    el('span', { className: 'bqa-kbd', textContent: k }),
                ]))),
            ]),
            diagBox,
            el('div', { className: 'bqa-btn-grid' }, [
                el('button', { type: 'button', className: 'bqa-action-btn', onClick: exportHistoryJson }, [
                    svgIcon('download', 13, 2), t('btnExportJson'),
                ]),
                el('button', {
                    type: 'button',
                    className: 'bqa-action-btn',
                    onClick: () => {
                        const prevUiLang = config.uiLang;
                        const prevLoc = resolveUiLocale();
                        config = sanitizeConfig(DEFAULT_CONFIG);
                        persistConfig();
                        if (prevUiLang !== config.uiLang || prevLoc !== resolveUiLocale()) {
                            rebuildUiForLocale(true);
                        } else {
                            syncUiState();
                            decorateAppliedCards();
                            registerMenuCommands();
                        }
                        showToast({ kind: 'info', title: t('toastConfigReset'), duration: 1800 });
                    },
                }, [svgIcon('rotateCcw', 13, 2), t('btnResetConfig')]),
            ]),
        ]);

        const panel = el('div', { className: 'bqa-panel' }, [
            el('div', { className: 'bqa-panel-header' }, [
                el('div', { className: 'bqa-brand' }, [
                    el('div', { className: 'bqa-brand-badge' }, [svgIcon('zap', 16, 2.3)]),
                    el('div', {}, [
                        el('div', { className: 'bqa-brand-title', textContent: t('panelTitle', { version: VERSION }) }),
                        el('div', { className: 'bqa-brand-sub', textContent: t('panelSub') }),
                    ]),
                ]),
                el('button', {
                    type: 'button',
                    className: 'bqa-close-btn',
                    title: t('btnCloseEsc'),
                    onClick: closePanel,
                }, [svgIcon('x', 16, 2.2)]),
            ]),
            el('div', { className: 'bqa-stats-strip' }, [
                el('div', { className: 'bqa-stat-card' }, [statToday, el('div', { className: 'bqa-stat-lbl', textContent: t('statToday') })]),
                el('div', { className: 'bqa-stat-card' }, [statTotal, el('div', { className: 'bqa-stat-lbl', textContent: t('statTotal') })]),
                el('div', { className: 'bqa-stat-card' }, [statAdvance, el('div', { className: 'bqa-stat-lbl', textContent: t('statAdvance') })]),
            ]),
            el('div', { className: 'bqa-tabs' }, [tabEngine, tabBatch, tabHistory, tabDiag]),
            el('div', { className: 'bqa-body' }, [paneEngine, paneBatch, paneHistory, paneDiag]),
        ]);

        // 点击面板外部自动收起（全局仅绑定一次，避免语言重建重复监听）
        if (!panelOutsideClickBound) {
            panelOutsideClickBound = true;
            document.addEventListener('mousedown', (e) => {
                if (!uiRefs || !uiRefs.panel.classList.contains('open')) return;
                if (uiRefs.root.contains(e.target)) return;
                closePanel();
            });
        }

        root.appendChild(dock);
        root.appendChild(panel);
        applyDockPosition(root);
        document.body.appendChild(root);

        uiRefs = {
            root,
            dock,
            dockTitleText,
            dockCount,
            dockPhase,
            dockAdvanceBtn,
            dockBatchStartBtn,
            dockBatchPauseBtn,
            dockBatchStopBtn,
            panel,
            statToday,
            statTotal,
            statAdvance,
            tabs: { engine: tabEngine, batch: tabBatch, history: tabHistory, diag: tabDiag },
            panes: { engine: paneEngine, batch: paneBatch, history: paneHistory, diag: paneDiag },
            histList,
            diagBox,
            batchHero,
            batchStatusText,
            batchProgressText,
            batchProgressFill,
            batchStartCta,
            batchPauseCta,
            batchStopCta,
            batchLogBox,
            batchIncludeInput,
            batchExcludeInput,
            swEnabled: swEnabledObj.switchEl,
            swAutoAdvance: swAutoAdvanceObj.switchEl,
            swSkipApplied: swSkipAppliedObj.switchEl,
            swResetScroll: swResetScrollObj.switchEl,
            swAutoLoadMore: swAutoLoadMoreObj.switchEl,
            swMarkCard: swMarkCardObj.switchEl,
            swShowToast: swShowToastObj.switchEl,
            swShiftBypass: swShiftBypassObj.switchEl,
            swHotkeys: swHotkeysObj.switchEl,
            swDock: swDockObj.switchEl,
            swBatchSkipZombie: swBatchSkipZombieObj.switchEl,
            swBatchStrictHr: swBatchStrictHrObj.switchEl,
            swBatchDedupeComp: swBatchDedupeCompObj.switchEl,
            swBatchPauseHidden: swBatchPauseHiddenObj.switchEl,
            swBatchSimRead: swBatchSimReadObj.switchEl,
            swBatchMatchJd: swBatchMatchJdObj.switchEl,
            swBatchIncludeJd: swBatchIncludeJdObj.switchEl,
            swBatchRestoreTab: swBatchRestoreTabObj.switchEl,
            pacingBtns: pacingObj.btns,
            toastPosBtns: toastPosObj.btns,
            uiLangBtns: uiLangObj.btns,
            batchMaxBtns: batchMaxObj.btns,
            batchRoundBtns: batchRoundObj.btns,
            batchCooldownBtns: batchCooldownObj.btns,
            batchSpeedBtns: batchSpeedObj.btns,
        };

        syncUiState();
    }

    /* =========================================================================
     * 11. 油猴菜单、跨标签页同步、SPA 路由监听与安全生命周期启动
     * ========================================================================= */

    function registerMenuCommands() {
        if (typeof GM_registerMenuCommand !== 'function') return;
        try {
            if (typeof GM_unregisterMenuCommand === 'function') {
                menuIds.forEach((id) => { try { GM_unregisterMenuCommand(id); } catch (_) { } });
            }
        } catch (_) { }
        menuIds = [];

        try {
            menuIds.push(GM_registerMenuCommand(t('menuOpenPanel'), () => openPanel('engine')));
            menuIds.push(GM_registerMenuCommand(
                isBatchActive() ? t('menuStopBatch') : t('menuOpenBatch'),
                () => {
                    if (isBatchActive()) stopBatchRun('manual');
                    else openPanel('batch');
                }
            ));
            menuIds.push(GM_registerMenuCommand(
                config.enabled ? t('menuAutoStayOn') : t('menuAutoStayOff'),
                () => {
                    config.enabled = !config.enabled;
                    persistConfig();
                    syncUiState();
                    registerMenuCommands();
                    showToast({ kind: 'info', title: config.enabled ? t('toastMenuStayOn') : t('toastMenuStayOff'), duration: 1800 });
                }
            ));
            menuIds.push(GM_registerMenuCommand(
                config.autoAdvance ? t('menuAutoAdvanceOn') : t('menuAutoAdvanceOff'),
                () => {
                    config.autoAdvance = !config.autoAdvance;
                    persistConfig();
                    syncUiState();
                    registerMenuCommands();
                    showToast({ kind: 'info', title: config.autoAdvance ? t('toastMenuAdvanceOn') : t('toastMenuAdvanceOff'), duration: 1800 });
                }
            ));
            menuIds.push(GM_registerMenuCommand(t('menuOpenLedger'), () => openPanel('history')));
            menuIds.push(GM_registerMenuCommand(
                config.showFloatingDock ? t('menuHideDock') : t('menuShowDock'),
                () => {
                    config.showFloatingDock = !config.showFloatingDock;
                    persistConfig();
                    syncUiState();
                    registerMenuCommands();
                }
            ));
            menuIds.push(GM_registerMenuCommand(t('menuCheckUpdates'), checkForScriptUpdates));
        } catch (_) { }
    }

    let updateCheckInFlight = false;

    function compareSemverStrings(a, b) {
        const pa = String(a || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
        const pb = String(b || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
        const len = Math.max(pa.length, pb.length, 3);
        for (let i = 0; i < len; i++) {
            const va = pa[i] || 0;
            const vb = pb[i] || 0;
            if (va !== vb) return va > vb ? 1 : -1;
        }
        return 0;
    }

    function parseRemoteUserscriptVersion(sourceText) {
        if (typeof sourceText !== 'string' || !sourceText) return null;
        const match = sourceText.slice(0, 4096).match(/^\s*\/\/\s*@version\s+v?(\d+(?:\.\d+){1,3})\b/mi);
        return match ? match[1] : null;
    }

    function openUpdateUrl(url) {
        try {
            if (typeof GM_openInTab === 'function') {
                GM_openInTab(url, { active: true, insert: true, setParent: true });
                return;
            }
        } catch (_) { }
        try { window.open(url, '_blank', 'noopener,noreferrer'); } catch (_) { }
    }

    function checkForScriptUpdates() {
        if (updateCheckInFlight) {
            showToast({ kind: 'info', title: t('updateChecking'), duration: 1800 });
            return;
        }
        if (typeof GM_xmlhttpRequest !== 'function') {
            showToast({
                kind: 'warn',
                title: t('updateUnsupported'),
                actions: [{ label: t('updateActionGitHub'), primary: true, onClick: () => openUpdateUrl(UPDATE_HOMEPAGE_URL) }],
                duration: 6000,
            });
            return;
        }
        updateCheckInFlight = true;
        showToast({ kind: 'info', title: t('updateChecking'), duration: 2200 });
        try {
            GM_xmlhttpRequest({
                method: 'GET',
                url: `${UPDATE_SCRIPT_URL}?t=${Date.now()}`,
                timeout: 10000,
                headers: { 'Cache-Control': 'no-cache' },
                onload(resp) {
                    updateCheckInFlight = false;
                    const remoteVer = (resp && resp.status >= 200 && resp.status < 300)
                        ? parseRemoteUserscriptVersion(resp.responseText)
                        : null;
                    if (!remoteVer) {
                        showToast({
                            kind: 'warn',
                            title: t('updateFailed'),
                            actions: [{ label: t('updateActionGitHub'), onClick: () => openUpdateUrl(UPDATE_HOMEPAGE_URL) }],
                            duration: 5000,
                        });
                        return;
                    }
                    if (compareSemverStrings(remoteVer, VERSION) > 0) {
                        showToast({
                            kind: 'success',
                            title: t('updateAvailableTitle', { latest: remoteVer }),
                            subtitle: t('updateAvailableSub', { current: VERSION }),
                            actions: [{ label: t('updateActionNow'), primary: true, onClick: () => openUpdateUrl(UPDATE_SCRIPT_URL) }],
                            duration: 9000,
                        });
                    } else {
                        showToast({ kind: 'success', title: t('updateUpToDate', { ver: VERSION }), duration: 2800 });
                    }
                },
                onerror() {
                    updateCheckInFlight = false;
                    showToast({
                        kind: 'warn',
                        title: t('updateFailed'),
                        actions: [{ label: t('updateActionGitHub'), onClick: () => openUpdateUrl(UPDATE_HOMEPAGE_URL) }],
                        duration: 5000,
                    });
                },
                ontimeout() {
                    updateCheckInFlight = false;
                    showToast({
                        kind: 'warn',
                        title: t('updateFailed'),
                        actions: [{ label: t('updateActionGitHub'), onClick: () => openUpdateUrl(UPDATE_HOMEPAGE_URL) }],
                        duration: 5000,
                    });
                },
            });
        } catch (_) {
            updateCheckInFlight = false;
            showToast({ kind: 'warn', title: t('updateFailed'), duration: 4000 });
        }
    }

    function setupCrossTabSync() {
        if (typeof GM_addValueChangeListener !== 'function') return;
        try {
            GM_addValueChangeListener(KEYS.CONFIG, (_k, _old, val, remote) => {
                if (!remote || !val) return;
                try {
                    const parsed = typeof val === 'string' ? JSON.parse(val) : val;
                    if (parsed && parsed.__tab === TAB_ID) return;
                    const prevUiLang = config.uiLang;
                    const prevLocale = lastResolvedLocale;
                    config = sanitizeConfig(unwrapEnvelope(parsed));
                    if (prevUiLang !== config.uiLang || prevLocale !== resolveUiLocale()) {
                        rebuildUiForLocale(true);
                    } else {
                        decorateAppliedCards();
                        syncUiState();
                        registerMenuCommands();
                    }
                } catch (_) { }
            });
            GM_addValueChangeListener(KEYS.HISTORY, (_k, _old, val, remote) => {
                if (!remote || !val) return;
                try {
                    const parsed = typeof val === 'string' ? JSON.parse(val) : val;
                    if (parsed && parsed.__tab === TAB_ID) return;
                    historyList = sanitizeHistory(unwrapEnvelope(parsed));
                    rebuildAppliedKeys();
                    decorateAppliedCards();
                    syncUiState();
                } catch (_) { }
            });
            GM_addValueChangeListener(KEYS.STATS, (_k, _old, val, remote) => {
                if (!remote || !val) return;
                try {
                    const parsed = typeof val === 'string' ? JSON.parse(val) : val;
                    if (parsed && parsed.__tab === TAB_ID) return;
                    stats = sanitizeStats(unwrapEnvelope(parsed));
                    syncUiState();
                } catch (_) { }
            });
        } catch (_) { }
    }

    function startCardBadgeObserver() {
        if (cardBadgeObserver) return;
        let debounceTimer = null;
        cardBadgeObserver = new MutationObserver((mutations) => {
            if (!isRouteActive || !config.markAppliedCard) return;
            if (applySession && applySession.state === 'armed') return;
            let relevant = false;
            for (const m of mutations) {
                for (const n of m.addedNodes) {
                    if (n.nodeType === 1 && !isOwnUiNode(n)) {
                        relevant = true;
                        break;
                    }
                }
                if (relevant) break;
            }
            if (!relevant) return;
            if (debounceTimer) clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                debounceTimer = null;
                decorateAppliedCards();
            }, 220);
        });
        try {
            cardBadgeObserver.observe(document.body, { childList: true, subtree: true });
        } catch (_) { }
    }

    function handleRouteChange() {
        const nextActive = isSupportedRoute(location.pathname);
        if (isBatchActive() && getRouteKind(location.pathname) !== 'split') {
            stopBatchRun('route_changed');
        }
        isRouteActive = nextActive;
        detectTheme();
        if (domBooted) {
            if (isRouteActive && !uiRefs) buildUi();
            syncUiState();
            if (isRouteActive) {
                setTimeout(decorateAppliedCards, 450);
            }
        }
    }

    function hookSpaNavigation() {
        try {
            const origPush = history.pushState;
            const origReplace = history.replaceState;
            history.pushState = function () {
                const res = origPush.apply(this, arguments);
                queueMicrotask(handleRouteChange);
                return res;
            };
            history.replaceState = function () {
                const res = origReplace.apply(this, arguments);
                queueMicrotask(handleRouteChange);
                return res;
            };
            window.addEventListener('popstate', handleRouteChange);
        } catch (_) { }
    }

    function bootDom() {
        if (domBooted) return;
        domBooted = true;

        injectStyles();
        detectTheme();
        isRouteActive = isSupportedRoute(location.pathname);

        document.addEventListener('click', onGlobalCaptureClick, true);
        window.addEventListener('keydown', onEmergencyEscKeyDown, true);
        document.addEventListener('keydown', onGlobalKeyDown, false);
        window.addEventListener('languagechange', () => {
            if (config.uiLang === 'auto' && resolveUiLocale() !== lastResolvedLocale) {
                rebuildUiForLocale(true);
            }
        });
        document.addEventListener('visibilitychange', () => {
            if (!config.batchPauseOnHidden) return;
            if (document.visibilityState !== 'visible') {
                if (batchState.status === 'running') pauseBatchRun('tab_hidden');
            } else if (batchState.status === 'paused' && batchState.autoPausedByHidden) {
                resumeBatchRun('tab_visible');
            }
        });

        if (isRouteActive) {
            buildUi();
            setTimeout(decorateAppliedCards, 500);
            // 检测是否存在同标签页跨刷新多轮接力快照（单标签隔离 + 3分钟自动过期）
            const pendingRelay = consumeBatchRelayCheckpoint();
            if (pendingRelay && getRouteKind() === 'split') {
                setTimeout(() => restoreExpectTabAndResume(pendingRelay), 650);
            }
        }
        startCardBadgeObserver();
        registerMenuCommands();

        // 适应 Dark Reader 等深色插件异步注入后的主题自动跟随
        setTimeout(detectTheme, 800);
        setTimeout(detectTheme, 2400);
        window.addEventListener('resize', () => {
            if (uiRefs && uiRefs.panel.classList.contains('open')) positionPanelNearDock();
        });
    }

    // document-start 阶段即刻部署被动网络钩子与基础样式
    installPassiveNetworkHooks();
    setupCrossTabSync();
    hookSpaNavigation();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootDom, { once: true });
    } else {
        bootDom();
    }
})();
