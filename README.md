# Face Riot

[Open the portrait studio](https://luoenzhen.github.io/face-riot/)

Select one of 24 fictional, AI-generated adult portraits or choose **Use my photo** with a centered, front-facing image. Your photo is cropped to a square and processed in the browser. The editor does not send photos to a server or store them across reloads.

Drag the portrait to turn the head, or focus it and use the arrow keys. Live switches idle motion and blinking on and off. Reduced-motion preferences pause them initially. Export saves a 512 × 512 PNG.

The built-in gender, age group and ancestry choices swap portraits. Imported photos support the feature controls and skin adjustments, with their original background. Hair controls reshape and tint existing hair. The textured facial mesh supports subtle turns within the photographed view. Large edits can stretch details around glasses, hair and jewelry.

## Development

Serve this directory over HTTP with any static server. GitHub Pages uses the root of the main branch. There is no build step.

- `app.js` manages the editor, history and interaction.
- `portrait.js` projects and shades the depth mesh.
- `assets/` contains portrait sheets, precomputed landmarks, hair masks and fonts.
- `detect.js` loads the local MediaPipe runtime on demand for imported photos.

## Third-party resources

- [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304), [Face Landmarker](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task) and [Hair Segmenter](https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/1/hair_segmenter.tflite) from Google. See [MediaPipe license](lib/LICENSE.txt).
- [Delaunator 5.0.1](https://github.com/mapbox/delaunator) under the [ISC license](lib/delaunator-LICENSE.txt).
- [Anton](assets/anton-LICENSE.txt) and [Space Grotesk](assets/space-LICENSE.txt) via Fontsource, under the SIL Open Font License.

