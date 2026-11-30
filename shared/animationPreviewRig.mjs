export const ANIMATION_RIG_ROOT = "\\\\fileshare\\share\\Artist\\Animation\\Rig";
export const DEFAULT_ANIMATION_SKELETON_PATH = "\\\\fileshare\\share\\Artist\\Animation\\Rig\\Character\\SK_Male\\SK_Male.fbx";

export function chooseAnimationPreviewRig(explicit, autoSkeletonPath) {
  const explicitSkeleton = String(explicit.skeletonPath || "").trim();
  const explicitMesh = String(explicit.skeletalMeshPath || "").trim();
  if (typeof autoSkeletonPath === "object") {
    const mesh = [explicitMesh, autoSkeletonPath.meshPath].find(file =>
      file && file.split(/[\\/]/).pop()?.toLowerCase() === autoSkeletonPath.requiredMesh.toLowerCase()) || "";
    return { skeletonPath: mesh || DEFAULT_ANIMATION_SKELETON_PATH, skeletalMeshPath: mesh };
  }
  if (explicitMesh || (explicitSkeleton && explicitSkeleton !== DEFAULT_ANIMATION_SKELETON_PATH)) {
    return { skeletonPath: explicitSkeleton || DEFAULT_ANIMATION_SKELETON_PATH, skeletalMeshPath: explicitMesh };
  }
  if (autoSkeletonPath) return { skeletonPath: autoSkeletonPath, skeletalMeshPath: "" };
  return {
    skeletonPath: DEFAULT_ANIMATION_SKELETON_PATH,
    skeletalMeshPath: ""
  };
}
