import { recognizer } from './gestures.js'

export async function track(video, signal, update, disconnected) {
  const read = recognizer()
  let stream, hands, face, id
  const release = () => {
    cancelAnimationFrame(id)
    stream?.getTracks().forEach((track) => track.stop())
    if (video.srcObject === stream) video.srcObject = null
    hands?.close()
    face?.close()
    hands = face = null
  }
  signal.addEventListener('abort', release, { once: true })
  stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
  })
  if (signal.aborted) return release()
  stream.getVideoTracks()[0].addEventListener('ended', disconnected, { once: true })
  video.srcObject = stream
  await video.play()
  signal.throwIfAborted()
  const { FilesetResolver, HandLandmarker, FaceDetector } = await import('@mediapipe/tasks-vision')
  const asset = (path) => new URL(path, document.baseURI).href
  const vision = await FilesetResolver.forVisionTasks(asset('wasm'))
  signal.throwIfAborted()
  hands = await HandLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: asset('models/hand.task') },
    runningMode: 'VIDEO',
    numHands: 2,
    minHandDetectionConfidence: 0.55,
  })
  if (signal.aborted) return release()
  face = await FaceDetector.createFromOptions(vision, {
    baseOptions: { modelAssetPath: asset('models/face.tflite') },
    runningMode: 'VIDEO',
  })
  if (signal.aborted) return release()
  let previous = -1,
    lastTime = -100,
    lastFace = -200,
    neutral
  let head = { x: 0, y: 0, depth: 1 }
  function tick(now) {
    if (signal.aborted) return
    try {
      if (video.readyState >= 2 && now - lastTime > 48 && video.currentTime !== previous) {
        previous = video.currentTime
        lastTime = now
        const { landmarks } = hands.detectForVideo(video, now)
        const result = read(landmarks, now, video.videoWidth / video.videoHeight)
        if (now - lastFace > 110) {
          lastFace = now
          const box = face.detectForVideo(video, now).detections[0]?.boundingBox
          if (box) {
            neutral ??= box.width
            head = {
              x: 1 - (2 * (box.originX + box.width / 2)) / video.videoWidth,
              y: 1 - (2 * (box.originY + box.height / 2)) / video.videoHeight,
              depth: Math.min(1.4, Math.max(0.75, box.width / neutral)),
            }
          } else head = { x: 0, y: 0, depth: 1 }
        }
        Object.assign(result.pose, head)
        update(result)
      }
      id = requestAnimationFrame(tick)
    } catch (error) {
      console.warn(error.message)
      disconnected()
    }
  }
  id = requestAnimationFrame(tick)
}
