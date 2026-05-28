export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export async function checkServerHealth(): Promise<boolean> {
  try {
    const r = await fetch(`${API_BASE}/health`, { method: 'GET' })
    return r.ok
  } catch {
    return false
  }
}

export interface VisionLandmark {
  name: string
  x: number
  y: number
  z?: number
  visibility?: number
}

export interface VisionDetectResponse {
  success: boolean
  landmarks: VisionLandmark[]
  frame: { landmarks: VisionLandmark[] }
}

function toErrorMessage(v: unknown): string {
  if (typeof v === 'string') return v
  if (v instanceof Error) return v.message
  if (v != null && typeof v === 'object' && 'message' in v) return String((v as { message: unknown }).message)
  return String(v ?? 'Vision detection failed')
}

export async function detectPoseFromImage(imageBase64: string): Promise<VisionDetectResponse> {
  const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64
  let res: Response
  let data: unknown
  try {
    res = await fetch(`${API_BASE}/vision/detect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: base64Data }),
    })
    data = await res.json()
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    throw new Error(msg.includes('fetch') ? `Cannot reach server at ${API_BASE}. Is it running?` : msg)
  }
  if (!res.ok) {
    const errMsg =
      data && typeof data === 'object' && 'error' in data
        ? toErrorMessage((data as { error: unknown }).error)
        : res.status === 422
          ? 'No body detected in image'
          : `Vision failed (HTTP ${res.status})`
    throw new Error(errMsg)
  }
  if (data && typeof data === 'object' && 'success' in data && (data as { success: unknown }).success === false) {
    const errMsg = 'error' in data ? toErrorMessage((data as { error: unknown }).error) : 'Vision detection failed'
    throw new Error(errMsg)
  }
  return data as VisionDetectResponse
}
