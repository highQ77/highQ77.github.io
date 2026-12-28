import { node } from "../../core/node.js"

/** 最短顯示時間，避免快取載入時一閃而過 */
const MIN_MS = 700
/** 最長等待時間，圖片未載完也會進入頁面 */
const MAX_MS = 6000

/** 首次載入畫面：等待首頁圖片與字型，並更新 index.html 內的 #splash */
export async function splash() {
    const el = document.getElementById('splash')
    if (!el) return
    const num = document.getElementById('splash-num')
    const start = performance.now()

    await firstRender()

    const tasks = [...galleryImages().map(loadImage), loadFont()]
    let loaded = 0
    tasks.forEach(t => t.then(() => loaded++))

    let shown = 0
    const tick = () => {
        const elapsed = performance.now() - start
        const target = elapsed > MAX_MS ? 1 : Math.min(loaded / tasks.length, elapsed / MIN_MS)
        shown += (target - shown) * .15
        if (target == 1 && shown > .995) shown = 1
        el.style.setProperty('--p', shown)
        num.textContent = Math.round(shown * 100) + '%'
        shown < 1 ? requestAnimationFrame(tick) : leave(el)
    }
    tick()
}

/** 等待 router 完成第一次渲染 */
function firstRender() {
    return new Promise(resolve => {
        const check = () => node.app()?.getChildren()[0] ? resolve() : requestAnimationFrame(check)
        check()
    })
}

/** 作品輪播圖網址（其他路由沒有這些圖，會直接略過） */
function galleryImages() {
    return [...document.querySelectorAll('.w77-shot')]
        .map(shot => getComputedStyle(shot).backgroundImage.match(/url\("(.+)"\)/)?.[1])
        .filter(Boolean)
}

/** 載入失敗也視為完成，不卡住畫面 */
function loadImage(src) {
    return new Promise(resolve => {
        const img = new Image()
        img.onload = img.onerror = resolve
        img.src = src
    })
}

/** 等待標題字型，避免進場後字體跳動 */
async function loadFont() {
    const link = document.querySelector('link[href*="fonts.googleapis.com"]')
    if (!link) return
    if (!link.sheet) await new Promise(resolve => link.onload = link.onerror = resolve)
    await document.fonts.load('700 1em "Space Grotesk"').catch(() => { })
}

/** 退場後移除節點 */
function leave(el) {
    document.documentElement.classList.remove('is-splashing')
    el.classList.add('is-done')
    setTimeout(() => el.remove(), 900)
}
