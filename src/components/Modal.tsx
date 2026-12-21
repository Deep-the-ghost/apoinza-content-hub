import { type ReactNode, useEffect } from 'react'
import { X } from 'lucide-react'

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  maxWidth?: string
  children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1C18]/35 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`flex max-h-[90vh] w-full ${maxWidth} flex-col overflow-hidden rounded-2xl border border-[#E8E3DA] bg-white shadow-[0_24px_60px_rgba(31,28,24,0.16)] overscroll-contain`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#EFEAE1] px-6 py-5 sm:px-7">
          <div className="min-w-0">
            <h2 className="font-display text-[22px] font-medium leading-tight tracking-[-0.02em] text-[#1F1C18]">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-[13px] leading-relaxed text-[#6E675D]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-xl p-2 text-[#9B9388] transition-colors hover:bg-[#F4F2EC] hover:text-[#1F1C18]"
            aria-label="Close"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-6 py-6 sm:px-7">{children}</div>
      </div>
    </div>
  )
}
