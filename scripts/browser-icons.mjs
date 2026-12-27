// Render the first portrait from the same sprite as the on-page picker.
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'

const atlas = await readFile(new URL('../assets/dragons.png', import.meta.url))
const browser = await chromium.launch({channel: 'chromium', headless: true, chromiumSandbox: true})
try {
  const page = await browser.newPage()
  const sizes = [16, 32, 48, 128]
  await page.setContent(`<!doctype html><style>div{overflow:hidden;position:relative;
    aspect-ratio:1;border-radius:24%;background:radial-gradient(circle at 45% 38%,#504e87,#1c1939)}
    img{position:absolute;width:408%;top:-18%;left:-20%}
    </style>${sizes.map(n=>`<div style="width:${n}px"><img></div>`).join('')}`)
  await page.locator('img').evaluateAll((images, src) => Promise.all(images.map(img => {
    img.src = src
    return img.decode()
  })), 'data:image/png;base64,' + atlas.toString('base64'))
  for (const [i,size] of sizes.entries()) {
    await page.locator('div').nth(i).screenshot({omitBackground:true, path:fileURLToPath(new URL(`../browser/icon${size}.png`, import.meta.url))})
  }
} finally {
  await browser.close()
}
