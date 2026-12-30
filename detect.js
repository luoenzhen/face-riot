import { FaceLandmarker, ImageSegmenter } from './lib/vision_bundle.mjs'

const wasm = {wasmLoaderPath:'lib/wasm/vision_wasm_internal.js',wasmBinaryPath:'lib/wasm/vision_wasm_internal.wasm'}
let detector, hair
export async function analyze(photo) {
  detector ??= await FaceLandmarker.createFromOptions(wasm, {baseOptions:{modelAssetPath:'lib/face_landmarker.task'}})
  const face = detector.detect(photo).faceLandmarks[0]
  if (!face) throw new Error('No face detected. Try a centered, front-facing portrait.')
  const points = face.map(p=>[p.x,p.y,p.z].map(v=>Math.round(v*10000)/10000))
  hair ??= await ImageSegmenter.createFromOptions(wasm,{baseOptions:{modelAssetPath:'lib/hair_segmenter.tflite'},outputConfidenceMasks:true})
  const result = hair.segment(photo)
  const mask = result.confidenceMasks.at(-1)
  const pixels = mask.getAsFloat32Array()
  const canvas = document.createElement('canvas')
  canvas.width=mask.width
  canvas.height=mask.height
  const ctx=canvas.getContext('2d')
  const data=ctx.createImageData(canvas.width,canvas.height)
  for (let i=0;i<pixels.length;i++) {
    data.data[i*4]=Math.round(pixels[i]*255)
    data.data[i*4+3]=255
  }
  result.close()
  ctx.putImageData(data,0,0)
  const small=document.createElement('canvas')
  small.width=small.height=192
  small.getContext('2d').drawImage(canvas,0,0,192,192)
  return {points,mask:small.toDataURL()}
}
