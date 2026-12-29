import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { PointCloud as PointCloudData } from '../lib/unproject';

interface Props {
  cloud: PointCloudData;
  pointSize: number;
}

export function PointCloud({ cloud, pointSize }: Props) {
  // Build the GPU geometry once per cloud; R3F won't dispose objects we pass
  // in via props, so we free GPU memory ourselves when the cloud changes.
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(cloud.positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(cloud.colors, 3));
    g.computeBoundingSphere();
    return g;
  }, [cloud]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <points geometry={geometry}>
      <pointsMaterial vertexColors size={pointSize} sizeAttenuation />
    </points>
  );
}
