import type { PoseFrame } from '@/types'
import warriorGood from './samples/warrior_good.json'
import warriorVision from './samples/warrior_vision.json'
import warriorBadElbow from './samples/warrior_bad_elbow.json'
import warriorBadKnee from './samples/warrior_bad_knee.json'

export const SAMPLE_POSES: Array<{ name: string; frame: PoseFrame }> = [
  { name: 'Warrior Good', frame: warriorGood as PoseFrame },
  { name: 'Warrior Vision', frame: warriorVision as PoseFrame },
  { name: 'Warrior Bad Elbow', frame: warriorBadElbow as PoseFrame },
  { name: 'Warrior Bad Knee', frame: warriorBadKnee as PoseFrame },
]
