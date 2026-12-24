import {build} from 'vite'
await build({build:{ssr:'luck.ts',outDir:'luck',minify:false}})
