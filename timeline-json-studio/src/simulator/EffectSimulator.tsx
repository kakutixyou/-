// src/simulator/EffectSimulator.tsx
import React from 'react'

export default function EffectSimulator() {
  return (
    <div className="simulator-placeholder">
      <div className="sim-icon">🎬</div>
      <div className="sim-title">EFFECT SIMULATOR</div>
      <div className="sim-sub">準備中</div>
      <div className="sim-desc">
        ここでは追加したエフェクトを<br />
        リアルタイムでプレビューできます
      </div>
      <div className="sim-tags">
        <span>Canvas API</span>
        <span>CSS Filter</span>
        <span>WebGL</span>
      </div>
    </div>
  )
}
