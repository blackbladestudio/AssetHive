export const DEFAULT_ANIMATION_SKELETON_PATH: string;
export const ANIMATION_RIG_ROOT: string;
export type AutoAnimationRig = string | { requiredMesh: string; meshPath: string };
export function chooseAnimationPreviewRig(explicit: { skeletonPath?: string | null; skeletalMeshPath?: string | null }, autoSkeletonPath: AutoAnimationRig): { skeletonPath: string; skeletalMeshPath: string };
