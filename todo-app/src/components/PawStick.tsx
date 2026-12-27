/** Orange cat paws holding a stick along the top of the quest board. */
export function PawStick() {
  return (
    <svg className="paw-stick" viewBox="0 0 190 44" aria-hidden="true">
      <rect x="4" y="20" width="182" height="10" rx="5" fill="#8a5a35" stroke="#4e3222" strokeWidth="2" />
      <path d="M22 24h30M126 26h38" stroke="#c99560" strokeWidth="2" strokeLinecap="round" />
      {[52, 138].map((x) => (
        <g key={x} transform={`translate(${x} 0)`} stroke="#5b4032" strokeWidth="2">
          <path d="M-17 24V14a17 13 0 0 1 34 0v10a6 7 0 0 1-11 3 7 7 0 0 1-12 0 6 7 0 0 1-11-3z" fill="#f9a35b" />
          <path d="M-6 27v-7M6 27v-7" fill="none" strokeLinecap="round" />
          <path d="M-7 4v6M0 2v7M7 4v6" fill="none" stroke="#d9772f" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  )
}
