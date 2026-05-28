import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'

/** MediaPipe Pose landmark names by index (0–32). */
const LANDMARK_NAMES = [
  'nose',
  'left_eye_inner',
  'left_eye',
  'left_eye_outer',
  'right_eye_inner',
  'right_eye',
  'right_eye_outer',
  'left_ear',
  'right_ear',
  'mouth_left',
  'mouth_right',
  'left_shoulder',
  'right_shoulder',
  'left_elbow',
  'right_elbow',
  'left_wrist',
  'right_wrist',
  'left_pinky',
  'right_pinky',
  'left_index',
  'right_index',
  'left_thumb',
  'right_thumb',
  'left_hip',
  'right_hip',
  'left_knee',
  'right_knee',
  'left_ankle',
  'right_ankle',
  'left_heel',
  'right_heel',
  'left_foot_index',
  'right_foot_index',
] as const

export interface MediaPipeLandmark {
  name: string
  x: number
  y: number
  z?: number
  visibility?: number
}

export interface MediaPipeDetectResponse {
  success: boolean
  landmarks: MediaPipeLandmark[]
  worldLandmarks: MediaPipeLandmark[]
  frame: { landmarks: MediaPipeLandmark[]; worldLandmarks?: MediaPipeLandmark[] }
}

const MIN_VISIBILITY = 0.3

let poseLandmarker: PoseLandmarker | null = null

async function getPoseLandmarker(): Promise<PoseLandmarker> {
  if (poseLandmarker) return poseLandmarker
  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
  )
  poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
    },
    runningMode: 'IMAGE',
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  })
  return poseLandmarker
}

function resultToLandmarks(
  poses: Array<Array<{ x: number; y: number; z?: number; visibility?: number }>>,
  useVisibility = true
): MediaPipeLandmark[] {
  if (!poses?.length) return []
  const pose = poses[0]
  const landmarks: MediaPipeLandmark[] = []
  for (let i = 0; i < pose.length && i < LANDMARK_NAMES.length; i++) {
    const lm = pose[i]
    const visibility = lm.visibility ?? 0
    if (useVisibility && visibility < MIN_VISIBILITY) continue
    landmarks.push({
      name: LANDMARK_NAMES[i],
      x: lm.x,
      y: lm.y,
      z: lm.z,
      visibility: useVisibility ? visibility : 1,
    })
  }
  return landmarks
}

/**
 * Detect pose from image using MediaPipe Pose Landmarker (runs in browser).
 */
export async function detectPoseFromImage(
  imageBase64: string
): Promise<MediaPipeDetectResponse> {
  const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64
  const binary = atob(base64Data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  const blob = new Blob([bytes], { type: 'image/jpeg' })
  const url = URL.createObjectURL(blob)
  const img = new Image()
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('Failed to load image'))
    img.src = url
  })
  URL.revokeObjectURL(url)

  const landmarker = await getPoseLandmarker()
  const result = landmarker.detect(img)
  const landmarks = resultToLandmarks(result.landmarks)

  if (landmarks.length === 0) {
    throw new Error('No body detected in image')
  }

  const worldLandmarks = result.worldLandmarks?.length
    ? resultToLandmarks(result.worldLandmarks, false)
    : []

  return {
    success: true,
    landmarks,
    worldLandmarks,
    frame: { landmarks, worldLandmarks: worldLandmarks.length ? worldLandmarks : undefined },
  }
}
