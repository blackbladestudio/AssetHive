import { useEffect, useMemo, useState } from 'react';
import type { AssetRecord } from '../../types';
import type { AnimationFbxStats } from '../animationRules';
import { animationRulesRevision, findMonsterLoop } from '../animationMonsterRules';
import { animationType } from '../animationNavigation';

type LoadStats = (file: string, skeleton: string, revision: string) => Promise<AnimationFbxStats>;

export function useAnimationDetailStats(asset: AssetRecord | null | undefined, assets: AssetRecord[], filePath: string, skeletonPath: string, loadStats: LoadStats) {
  const type = asset && animationType(asset);
  const locomotion = type === '基础移动' || (type === '未分类' && /[\\/](?:Locomotion|Loco)[\\/]/i.test(filePath));
  const pair = useMemo(() => findMonsterLoop(locomotion ? filePath : '', assets), [locomotion, filePath, assets]);
  const revision = asset && filePath ? animationRulesRevision(asset) : '';
  const { filePath: loopPath, revision: loopRevision } = pair;
  const key = JSON.stringify([filePath, skeletonPath, revision, loopPath, loopRevision]);
  const [result, setResult] = useState<{key: string; stats: AnimationFbxStats | null; loopStats: AnimationFbxStats | null} | null>(null);
  useEffect(() => {
    if (!filePath) return;
    let active = true;
    void Promise.all([loadStats(filePath, skeletonPath, revision), loopPath ? loadStats(loopPath, '', loopRevision) : null])
      .then(([stats, loopStats]) => { if (active) setResult({ key, stats, loopStats }); })
      .catch(() => { if (active) setResult({ key, stats: null, loopStats: null }); });
    return () => { active = false; };
  }, [key, filePath, skeletonPath, revision, loopPath, loopRevision, loadStats]);
  const current = result?.key === key ? result : null;
  return { stats: current?.stats, loopStats: current?.loopStats, loading: !current, pair, locomotion };
}
