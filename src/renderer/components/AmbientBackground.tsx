import React from 'react'

const AmbientBackground: React.FC = () => (
  <div className="ambient" aria-hidden>
    <div className="ambient-mesh" />
    <div className="ambient-dots" />
    <div className="ambient-vignette" />
  </div>
)

export default React.memo(AmbientBackground)
