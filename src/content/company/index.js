// The company edition overlays for all seven modules. Server only (api/content.js) and the preview:
// the overlays for Modules 2 to 7 hold paid lessons, so the live website bundles only Module 1's.
import { applyOverlay } from './apply.js'
import m1 from './m1.js'
import m2 from './m2.js'
import m3 from './m3.js'
import m4 from './m4.js'
import m5 from './m5.js'
import m6 from './m6.js'
import m7 from './m7.js'

export const overlays = { m1, m2, m3, m4, m5, m6, m7 }
export const companyModule = (mod) => (mod && overlays[mod.id] ? applyOverlay(mod, overlays[mod.id]) : mod)
