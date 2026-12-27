// Keep the worker classic: the MediaPipe loader uses importScripts to instantiate WASM.
let model
self.onmessage = async ({ data }) => {
  try {
    if (data.init) {
      const { FilesetResolver, HandLandmarker } = await import('./vision_bundle.mjs')
      const base = new URL('.', self.location.href)
      const files = await FilesetResolver.forVisionTasks(base.href.slice(0, -1))
      self.postMessage({ progress: '正在初始化手部关键点模型' })
      model = await HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: new URL('hand_landmarker.task', base).href, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.53,
        minTrackingConfidence: 0.5,
      })
      self.postMessage({ ready: true })
    } else if (data.frame) {
      const results = model.detectForVideo(data.frame, data.time)
      self.postMessage({ points: results.landmarks[0] || null })
    }
  } catch (error) {
    self.postMessage({ error: error.message || '手部模型运行失败' })
  } finally {
    data.frame?.close()
  }
}
