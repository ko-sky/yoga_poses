declare module '@mediapipe/tasks-vision' {
  export class FilesetResolver {
    static forVisionTasks(path: string): Promise<unknown>
  }

  export class PoseLandmarker {
    static createFromOptions(
      wasmFileset: unknown,
      options: {
        baseOptions: { modelAssetPath: string }
        runningMode: string
        numPoses?: number
        minPoseDetectionConfidence?: number
        minPosePresenceConfidence?: number
        minTrackingConfidence?: number
      }
    ): Promise<PoseLandmarker>

    detect(image: HTMLImageElement | HTMLCanvasElement): {
      landmarks: Array<Array<{ x: number; y: number; z?: number; visibility?: number }>>
      worldLandmarks: Array<Array<{ x: number; y: number; z?: number; visibility?: number }>>
    }
  }
}
