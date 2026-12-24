import React from 'react'
import { BRAND_MAP } from '../data/catalog'

interface EntryIconProps {
  iconType: 'brand' | 'emoji'
  iconKey: string
  color?: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  showShadow?: boolean
}

const SIZE_CLASSES = {
  xs: 'w-5 h-5 rounded-[6px] text-[11px]',
  sm: 'w-7 h-7 rounded-[8px] text-[14px]',
  md: 'w-9 h-9 rounded-[11px] text-[18px]',
  lg: 'w-11 h-11 rounded-[13px] text-[22px]',
  xl: 'w-14 h-14 rounded-[16px] text-[28px]',
}

function BrandGlyph({ id }: { id: string }) {
  switch (id) {
    case 'netflix':
      return (
        <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]">
          <path fill="#E50914" d="M6 3h3.6l4.8 11.6V3H18v18h-3.5L9.6 9.1V21H6V3z" />
        </svg>
      )
    case 'spotify':
      return (
        <svg viewBox="0 0 24 24" className="w-[66%] h-[66%]" fill="none">
          <path d="M4.5 9.2c5.1-1.5 10.6-1.2 15.2 1.2" stroke="#08120B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M5.8 13.1c4.2-1.2 8.7-.9 12.4 1" stroke="#08120B" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M7.1 16.7c3.3-.9 6.8-.7 9.8.8" stroke="#08120B" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'figma':
      return (
        <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]">
          <path fill="#F24E1E" d="M8.5 3h3.5v6H8.5a3 3 0 1 1 0-6z" />
          <path fill="#FF7262" d="M12 3h3.5a3 3 0 1 1 0 6H12V3z" />
          <path fill="#A259FF" d="M8.5 9H12v6H8.5a3 3 0 1 1 0-6z" />
          <circle cx="15" cy="12" r="3" fill="#1ABCFE" />
          <path fill="#0ACF83" d="M8.5 15H12v3a3 3 0 1 1-3.5-3z" />
        </svg>
      )
    case 'dropbox':
      return (
        <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="#FFFFFF">
          <path d="M7.5 4.5 3 7.5l4.5 3L12 7.5l-4.5-3zm9 0L12 7.5l4.5 3 4.5-3-4.5-3zM3 13.5l4.5 3L12 13.5l-4.5-3-4.5 3zm13.5-3-4.5 3 4.5 3 4.5-3-4.5-3zM7.5 17.6 12 20.5l4.5-2.9-4.5-3-4.5 3z" />
        </svg>
      )
    case 'googleone':
      return (
        <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="none">
          <path d="M12 5v14" stroke="#4285F4" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M7.8 9.2 12 5" stroke="#EA4335" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M7.8 9.2v0" stroke="#FBBC05" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M12 19a4 4 0 0 1-3.2-1.6" stroke="#34A853" strokeWidth="3.2" strokeLinecap="round" opacity="0.9" />
          <circle cx="15.8" cy="14.5" r="2.2" fill="#34A853" />
        </svg>
      )
    case 'icloud':
      return (
        <svg viewBox="0 0 24 24" className="w-[66%] h-[66%]" fill="#FFFFFF">
          <path d="M7 17.5h10.2a3.8 3.8 0 0 0 .5-7.6A5.2 5.2 0 0 0 7.9 8.7 4 4 0 0 0 7 17.5z" />
        </svg>
      )
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="#FFFFFF">
          <path d="M9.5 7.5 17 12l-7.5 4.5v-9z" />
        </svg>
      )
    case 'disney':
      return (
        <svg viewBox="0 0 24 24" className="w-[70%] h-[70%]" fill="none">
          <path d="M4.5 11.5c2.2-5 11.2-7.2 15.2-2.2" stroke="#60A5FA" strokeWidth="1.9" strokeLinecap="round" />
          <text x="12" y="16.8" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800" fontFamily="Georgia, serif">
            D+
          </text>
        </svg>
      )
    case 'prime':
      return (
        <svg viewBox="0 0 24 24" className="w-[72%] h-[72%]" fill="none">
          <text x="12" y="13" textAnchor="middle" fill="#FFFFFF" fontSize="7.4" fontWeight="800" fontFamily="system-ui">
            prime
          </text>
          <path d="M5.5 15.5c3.5 2.7 9.5 2.7 13 0" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M16.8 15.2l2 .2-.4 2" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'max':
      return (
        <svg viewBox="0 0 24 24" className="w-[78%] h-[78%]">
          <text x="12" y="15.2" textAnchor="middle" fill="#FFFFFF" fontSize="8.8" fontWeight="800" letterSpacing="-0.5" fontFamily="system-ui">
            max
          </text>
        </svg>
      )
    case 'appletv':
    case 'applemusic':
      return (
        <svg viewBox="0 0 24 24" className="w-[58%] h-[58%]" fill="#FFFFFF">
          <path d="M16.7 12.6c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.6-1.3-.1-2.5.8-3.1.8-.6 0-1.6-.7-2.7-.7-1.4 0-2.6.8-3.3 2-1.4 2.5-.4 6.1 1 8.1.7 1 1.5 2 2.5 2 1 0 1.4-.6 2.6-.6 1.2 0 1.5.6 2.6.6 1.1 0 1.7-.9 2.4-1.9.8-1.1 1.1-2.2 1.1-2.3-.1 0-1.9-.7-1.9-3.2zM14.7 6.3c.5-.7.9-1.6.8-2.5-.8 0-1.8.5-2.3 1.2-.5.6-.9 1.5-.8 2.4.9.1 1.8-.4 2.3-1.1z" />
        </svg>
      )
    case 'chatgpt':
      return (
        <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="none" stroke="#FFFFFF" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3.1" />
          <path d="M12 4.5v4.4M12 15.1v4.4M5.5 8.3l3.8 2.2M14.7 13.5l3.8 2.2M18.5 8.3l-3.8 2.2M9.3 13.5l-3.8 2.2" />
        </svg>
      )
    case 'claude':
      return (
        <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round">
          <path d="M12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3 6.3 17.7" />
        </svg>
      )
    case 'notion':
      return (
        <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]">
          <rect x="4" y="4" width="16" height="16" rx="2.5" fill="#FFFFFF" />
          <path d="M8.5 16.5V7.8l2-.2 3.8 5.6V7.6l1.7-.1v8.8l-1.9.1-3.9-5.7v5.7l-1.7.1z" fill="#191919" />
        </svg>
      )
    case 'adobe':
      return (
        <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="#FFFFFF">
          <path d="M14.4 4H20v16L14.4 4zM9.6 4H4v16L9.6 4zM12 10.2 15.6 20h-2.5l-1.1-3.2H9.6L12 10.2z" />
        </svg>
      )
    case 'microsoft':
      return (
        <svg viewBox="0 0 24 24" className="w-[56%] h-[56%]">
          <rect x="3" y="3" width="8.3" height="8.3" fill="#FFFFFF" opacity="0.96" />
          <rect x="12.7" y="3" width="8.3" height="8.3" fill="#FFFFFF" opacity="0.78" />
          <rect x="3" y="12.7" width="8.3" height="8.3" fill="#FFFFFF" opacity="0.78" />
          <rect x="12.7" y="12.7" width="8.3" height="8.3" fill="#FFFFFF" opacity="0.6" />
        </svg>
      )
    case 'github':
      return (
        <svg viewBox="0 0 24 24" className="w-[66%] h-[66%]" fill="#FFFFFF">
          <path d="M12 2.8a9.2 9.2 0 0 0-2.9 17.9c.5.1.6-.2.6-.5v-1.7c-2.6.6-3.1-1.1-3.1-1.1-.4-1.1-1-1.4-1-1.4-.9-.6.1-.6.1-.6.9.1 1.4 1 1.4 1 .8 1.4 2.2 1 2.7.8.1-.6.3-1 .6-1.3-2-.2-4.2-1-4.2-4.5 0-1 .4-1.8 1-2.5-.1-.2-.4-1.2.1-2.5 0 0 .8-.2 2.5 1a8.6 8.6 0 0 1 4.6 0c1.8-1.2 2.5-1 2.5-1 .5 1.3.2 2.3.1 2.5.6.7 1 1.5 1 2.5 0 3.5-2.1 4.3-4.2 4.5.3.3.6.8.6 1.7v2.5c0 .3.2.6.6.5A9.2 9.2 0 0 0 12 2.8z" />
        </svg>
      )
    case 'vercel':
      return (
        <svg viewBox="0 0 24 24" className="w-[58%] h-[58%]" fill="#FFFFFF">
          <path d="M12 4.5 20.5 19h-17L12 4.5z" />
        </svg>
      )
    case 'supabase':
      return (
        <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="#3ECF8E">
          <path d="M13.3 20.5c-.5.6-1.5.2-1.5-.6v-6.4H5.7c-.8 0-1.2-.9-.7-1.5l7.4-8.8c.5-.6 1.5-.2 1.5.6v6.4h6.1c.8 0 1.2.9.7 1.5l-7.4 8.8z" />
        </svg>
      )
    case 'xbox':
      return (
        <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="none" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round">
          <circle cx="12" cy="12" r="8" />
          <path d="M7.2 7.5c3.2 2 6.8 6.5 8.8 10.5M16.8 7.5c-3.2 2-6.8 6.5-8.8 10.5" />
        </svg>
      )
    case 'playstation':
      return (
        <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]" fill="#FFFFFF">
          <path d="M10.4 5.2v12.8l2.5.8V8.5c0-.6.3-.9.8-.7.6.2.9.7.9 1.4v3.4c1.6.8 2.9 0 2.9-2.2 0-2.3-.9-3.4-3.1-4.1l-4-1.1zM4.6 16.5c-1.5.5-1.8 1.5-.2 2.1 1.6.5 3.6.3 5-.2v-1.8l-1.9.7c-.7.2-1.3.1-1.3-.2 0-.2.3-.4.8-.6l2.4-.9v-1.9l-4.8 2.8zm14.6-1.1c-1.3-.4-2.8-.5-4.3-.1l-1 .3v1.8l2.2-.8c.8-.3 1.4-.2 1.4.2 0 .3-.4.5-1 .7l-2.6.9v1.8l5-1.8c1.7-.6 2-1.8.3-3z" />
        </svg>
      )
    case 'nintendo':
      return (
        <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="#FFFFFF">
          <path d="M9.6 4.5H7.2A3.2 3.2 0 0 0 4 7.7v8.6a3.2 3.2 0 0 0 3.2 3.2h2.4c.5 0 .8-.4.8-.8V5.3c0-.4-.3-.8-.8-.8zM7.4 10.6a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8zm7-6.1h2.4a3.2 3.2 0 0 1 3.2 3.2v8.6a3.2 3.2 0 0 1-3.2 3.2h-2.4a.8.8 0 0 1-.8-.8V5.3c0-.4.3-.8.8-.8zm2.4 10.6a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />
        </svg>
      )
    case 'twitch':
      return (
        <svg viewBox="0 0 24 24" className="w-[60%] h-[60%]" fill="#FFFFFF">
          <path d="M5 4h14v10l-4 4h-3.5L9 20.5V18H5V4zm2 2v9.5h3.5v2l2-2h2.7l1.8-1.8V6H7zm4.5 2.5h1.8v4h-1.8v-4zm4 0h1.8v4h-1.8v-4z" />
        </svg>
      )
    case 'crunchyroll':
      return (
        <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="#FFFFFF">
          <path d="M12 4a8 8 0 1 0 7.7 10.2A5.5 5.5 0 1 1 14 7.3a2.2 2.2 0 1 1 2.2 2.2c0-.3 0-.6-.1-.8A8 8 0 0 0 12 4z" />
        </svg>
      )
    case 'duolingo':
      return (
        <svg viewBox="0 0 24 24" className="w-[66%] h-[66%]" fill="#FFFFFF">
          <ellipse cx="9" cy="11.5" rx="2.6" ry="3.2" />
          <ellipse cx="15" cy="11.5" rx="2.6" ry="3.2" />
          <circle cx="9.6" cy="11.5" r="1.2" fill="#58CC02" />
          <circle cx="14.4" cy="11.5" r="1.2" fill="#58CC02" />
          <path d="M10.4 15.2h3.2L12 17.6l-1.6-2.4z" fill="#FFC800" />
        </svg>
      )
    case 'uberone':
      return (
        <svg viewBox="0 0 24 24" className="w-[74%] h-[74%]">
          <text x="12" y="15.2" textAnchor="middle" fill="#FFFFFF" fontSize="8.2" fontWeight="700" fontFamily="system-ui">
            Uber
          </text>
        </svg>
      )
    case '1password':
      return (
        <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="none">
          <circle cx="12" cy="12" r="8" stroke="#FFFFFF" strokeWidth="2.4" />
          <path d="M12 7.5v9" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      )
    case 'slack':
      return (
        <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]">
          <rect x="6" y="10.5" width="5.5" height="2.6" rx="1.3" fill="#36C5F0" />
          <rect x="10.5" y="4.5" width="2.6" height="5.5" rx="1.3" fill="#2EB67D" />
          <rect x="12.5" y="10.5" width="5.5" height="2.6" rx="1.3" fill="#ECB22E" />
          <rect x="10.5" y="14" width="2.6" height="5.5" rx="1.3" fill="#E01E5A" />
        </svg>
      )
    case 'zoom':
      return (
        <svg viewBox="0 0 24 24" className="w-[66%] h-[66%]" fill="#FFFFFF">
          <rect x="4" y="7.5" width="11.5" height="9" rx="2.2" />
          <path d="M16.5 10.3 20.5 7.8v8.4l-4-2.5v-3.4z" />
        </svg>
      )
    case 'audible':
      return (
        <svg viewBox="0 0 24 24" className="w-[66%] h-[66%]" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round">
          <path d="M4.5 13c3.5-3.2 11.5-3.2 15 0" />
          <path d="M7.5 15.8c2.2-1.8 6.8-1.8 9 0" />
          <path d="M12 18l-4-3h8l-4 3z" fill="#FFFFFF" stroke="none" />
        </svg>
      )
    case 'paramount':
      return (
        <svg viewBox="0 0 24 24" className="w-[66%] h-[66%]" fill="#FFFFFF">
          <path d="M12 6.5 17 17H7l5-10.5z" opacity="0.9" />
          <path d="M5 13.5a7.5 7.5 0 0 1 14 0" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeDasharray="1.5 1.8" />
        </svg>
      )
    case 'meliplus':
      return (
        <svg viewBox="0 0 24 24" className="w-[82%] h-[82%]">
          <text x="12" y="15.2" textAnchor="middle" fill="#FFFFFF" fontSize="8.2" fontWeight="800" fontFamily="system-ui">
            M+
          </text>
        </svg>
      )
    case 'vix':
      return (
        <svg viewBox="0 0 24 24" className="w-[78%] h-[78%]">
          <text x="12" y="15.6" textAnchor="middle" fill="#FFFFFF" fontSize="9.2" fontWeight="900" fontStyle="italic" fontFamily="system-ui">
            ViX
          </text>
        </svg>
      )
    case 'telcel':
      return (
        <svg viewBox="0 0 24 24" className="w-[70%] h-[70%]" fill="none">
          <path d="M4.5 10.5a11 11 0 0 1 15 0" stroke="#38BDF8" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M7.5 13.6a6.5 6.5 0 0 1 9 0" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="17.2" r="1.9" fill="#FFFFFF" />
        </svg>
      )
    case 'telmex':
      return (
        <svg viewBox="0 0 24 24" className="w-[74%] h-[74%]">
          <path fill="#FFFFFF" d="M5 7.2h14v3H13.6v7.6h-3.2v-7.6H5z" />
          <circle cx="18.2" cy="16.5" r="2.2" fill="#38BDF8" />
        </svg>
      )
    case 'izzi':
      return (
        <svg viewBox="0 0 24 24" className="w-[82%] h-[82%]">
          <text x="12" y="15.4" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="900" letterSpacing="-0.5" fontFamily="system-ui">
            izzi
          </text>
        </svg>
      )
    case 'totalplay':
      return (
        <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]">
          <path fill="#FFFFFF" d="M7 6.5 19 12 7 17.5V6.5z" />
          <circle cx="5.2" cy="12" r="1.4" fill="#22D3EE" />
          <path d="M12 4.5 14 5.5" stroke="#EC4899" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    case 'cfe':
      return (
        <svg viewBox="0 0 24 24" className="w-[82%] h-[82%]">
          <text x="12" y="15.4" textAnchor="middle" fill="#FFFFFF" fontSize="8.2" fontWeight="900" letterSpacing="0.2" fontFamily="system-ui">
            CFE
          </text>
          <path d="M14.5 5.2 11.4 9.5h2.2l-.9 3" stroke="#FDE047" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      )
    case 'bbva':
      return (
        <svg viewBox="0 0 24 24" className="w-[84%] h-[84%]">
          <text x="12" y="15.2" textAnchor="middle" fill="#FFFFFF" fontSize="6.8" fontWeight="800" letterSpacing="0.3" fontFamily="system-ui">
            BBVA
          </text>
        </svg>
      )
    case 'nu':
      return (
        <svg viewBox="0 0 24 24" className="w-[74%] h-[74%]">
          <text x="12" y="15.8" textAnchor="middle" fill="#FFFFFF" fontSize="10.2" fontWeight="900" letterSpacing="-0.8" fontFamily="system-ui">
            Nu
          </text>
        </svg>
      )
    default: {
      const def = BRAND_MAP.get(id)
      const label = def ? def.name.slice(0, 2).toUpperCase() : 'SV'
      return (
        <span className="font-bold text-white tracking-tight text-[42%] leading-none">{label}</span>
      )
    }
  }
}

export const EntryIcon: React.FC<EntryIconProps> = ({
  iconType,
  iconKey,
  color,
  size = 'md',
  className = '',
  showShadow = true,
}) => {
  const brandDef = iconType === 'brand' ? BRAND_MAP.get(iconKey) : undefined
  const bg = color || brandDef?.color || '#1F2937'

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 select-none relative overflow-hidden ${SIZE_CLASSES[size]} ${className}`}
      style={{
        background:
          iconType === 'emoji'
            ? `linear-gradient(145deg, ${bg}DD, ${bg}99)`
            : `linear-gradient(155deg, ${bg}, ${bg}E6)`,
        boxShadow: showShadow
          ? `0 4px 12px -2px ${bg}55, inset 0 1px 0 rgba(255,255,255,0.22)`
          : 'inset 0 1px 0 rgba(255,255,255,0.18)',
        border: '1px solid rgba(255,255,255,0.12)',
      }}
    >
      {iconType === 'emoji' ? (
        <span className="leading-none drop-shadow-sm">{iconKey}</span>
      ) : (
        <BrandGlyph id={iconKey} />
      )}
    </div>
  )
}
