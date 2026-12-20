const paths = {
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  down: <path d="m6 9 6 6 6-6" />,
  share: <><circle cx="18" cy="5" r="2.500" /><circle cx="6" cy="12" r="2.500" /><circle cx="18" cy="19" r="2.500" /><path d="m8.300 10.800 7.400-4.500M8.300 13.200l7.400 4.500" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  locate: <><circle cx="12" cy="12" r="6" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></>,
  check: <path d="m5 12.500 4.500 4.500L19 7.500" />,
  map: <><path d="M12 21s-6.500-5.700-6.500-11a6.500 6.500 0 0 1 13 0c0 5.300-6.500 11-6.500 11Z" /><circle cx="12" cy="10" r="2.300" /></>,
  list: <path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01" />,
  install: <path d="M12 4v10m-4-4 4 4 4-4M5 19h14" />,
  dice: <><rect x="4" y="4" width="16" height="16" rx="3.500" /><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" strokeWidth="2.600" /></>,
  play: <><path d="M9.500 9.300a2.600 2.600 0 1 1 3.700 2.400c-.800.400-1.200.900-1.200 1.800M12 16.800h.01" /><circle cx="12" cy="12" r="9" /></>,
  heart: <path d="M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.400 12 20 12 20Z" />,
  picture: <><rect x="4" y="5" width="16" height="14" rx="2" /><circle cx="9" cy="10" r="1.500" /><path d="m5 18 5-4.500 3 2.500 3-3 4 4" /></>,
  code: <path d="m8.500 7-5 5 5 5M15.500 7l5 5-5 5" />,
  run: <path d="M8 5.500v13l10.500-6.500Z" fill="currentColor" />,
  pause: <path d="M8.500 6v12M15.500 6v12" strokeWidth="3.500" />,
  sound: <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11" />,
  risk: <path d="M12 4 2.800 19.500h18.400ZM12 10v4.500M12 17h.01" />,
  frame: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
}
export default function Icon({ name, size = 20, className = '' }: { name: keyof typeof paths; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 ${className}`}>
      {paths[name]}
    </svg>
  )
}
