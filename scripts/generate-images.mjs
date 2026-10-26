// Renders the PNG icons and social preview image from their SVG sources.
// Run with `npm run images` after editing public/favicon.svg or design/og-image.svg.
import { readFileSync, writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'

const render = (svgPath, outPath, width, background) => {
  const svg = readFileSync(svgPath, 'utf8')
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    background,
    font: { loadSystemFonts: true, defaultFontFamily: 'Arial' },
  })
    .render()
    .asPng()
  writeFileSync(outPath, png)
  console.log(`${outPath} (${width}px wide)`)
}

render('public/favicon.svg', 'public/favicon-32.png', 32)
// iOS ignores transparency and adds its own rounded corners, so give the touch icon a solid background.
render('public/favicon.svg', 'public/apple-touch-icon.png', 180, '#0e7490')
render('design/og-image.svg', 'public/og-image.png', 1200)
