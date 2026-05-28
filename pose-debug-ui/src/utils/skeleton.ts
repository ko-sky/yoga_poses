/**
 * Связи между точками скелета для отрисовки.
 * Формат: [from, to] — линия от from к to.
 */
export const SKELETON_CONNECTIONS: [string, string][] = [
  ['left_shoulder', 'left_elbow'],
  ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'],
  ['right_elbow', 'right_wrist'],
  ['left_hip', 'left_knee'],
  ['left_knee', 'left_ankle'],
  ['left_ankle', 'left_heel'],
  ['left_heel', 'left_foot_index'],
  ['right_hip', 'right_knee'],
  ['right_knee', 'right_ankle'],
  ['right_ankle', 'right_heel'],
  ['right_heel', 'right_foot_index'],
  ['left_shoulder', 'right_shoulder'],
  ['left_hip', 'right_hip'],
  ['left_shoulder', 'left_hip'],
  ['right_shoulder', 'right_hip'],
]

/**
 * Суставы для расчёта углов: (proximal, vertex, distal).
 */
export const JOINT_DEFINITIONS: Array<{
  name: string
  proximal: string
  vertex: string
  distal: string
}> = [
  {
    name: 'leftElbow',
    proximal: 'left_shoulder',
    vertex: 'left_elbow',
    distal: 'left_wrist',
  },
  {
    name: 'rightElbow',
    proximal: 'right_shoulder',
    vertex: 'right_elbow',
    distal: 'right_wrist',
  },
  {
    name: 'leftKnee',
    proximal: 'left_hip',
    vertex: 'left_knee',
    distal: 'left_ankle',
  },
  {
    name: 'rightKnee',
    proximal: 'right_hip',
    vertex: 'right_knee',
    distal: 'right_ankle',
  },
]
