# Face Riot

[Open the 3D editor](https://luoenzhen.github.io/face-riot/) · [Open the photo editor](https://luoenzhen.github.io/face-riot/photo.html)

## 3D editor

Choose a starting face under Presets. Drag a marker to sculpt paired features symmetrically. Shift-drag the nose tip for depth. Drag outside the markers to orbit, use the wheel or zoom buttons to frame the model, and select Studio, Clay or Wire to inspect the result.

The 3D editor uses WebGL 2. Age blends the adult and older mesh, with an older texture from age 55. The controls change a fitted head and shoulders. Hair uses textured mesh styles. Live adds subtle movement, blinks and optional pointer tracking. Edits last until the page is closed or reloaded.

Export saves a PNG of the current viewport without markers, or an OBJ mesh with UVs in neutral orientation. OBJ does not include materials or animation. The photo editor is separate and does not convert a photograph into a 3D model.

## Photo editor

Select one of 24 fictional, AI-generated adult portraits or choose **Use my photo** with a centered, front-facing image. Your photo is cropped to a square and processed in the browser. The editor does not send photos to a server or store them across reloads.

Drag the portrait to turn the head, or focus it and use the arrow keys. Live switches idle motion and blinking on and off. Reduced-motion preferences pause them initially. Export saves a 512 × 512 PNG.

The built-in gender, age group and ancestry choices swap portraits. Imported photos support the feature controls and skin adjustments, with their original background. Hair controls reshape and tint existing hair. The textured facial mesh supports subtle turns within the photographed view. Large edits can stretch details around glasses, hair and jewelry.

## Development

Serve this directory over HTTP with any static server. GitHub Pages uses the root of the main branch. There is no build step.

- `studio.js` and `head.js` manage the 3D editor and rendering. The `model/` directory holds the fitted geometry, morphs and textures.
- `app.js` manages the photo editor, history and interaction.
- `portrait.js` projects and shades the depth mesh.
- `assets/` contains portrait sheets, precomputed landmarks, hair masks and fonts.
- `detect.js` loads the local MediaPipe runtime on demand for imported photos.

## Third-party resources

- [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) under the [MIT license](lib/three-LICENSE.txt).
- [MakeHuman core](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data) supplied the HM08 base, high-poly eyes and morph targets. The [MakeHuman system asset pack](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) supplied skin and eye textures, hair, eyebrows and lashes. Converted and reduced for this editor under [CC0](model/CC0.md).
- The workspace and face sculpting workflow were inspired by [Humanoit](https://github.com/luoenzhen/humanoit). Face Riot is an independent implementation.

- [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304), [Face Landmarker](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task) and [Hair Segmenter](https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/1/hair_segmenter.tflite) from Google. See [MediaPipe license](lib/LICENSE.txt).
- [Delaunator 5.0.1](https://github.com/mapbox/delaunator) under the [ISC license](lib/delaunator-LICENSE.txt).
- [Anton](assets/anton-LICENSE.txt) and [Space Grotesk](assets/space-LICENSE.txt) via Fontsource, under the SIL Open Font License.

