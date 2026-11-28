'use client'

import * as React from 'react'
import { Toaster as SonnerToaster, toast, type ToasterProps } from 'sonner'

function Toaster({ ...props }: ToasterProps) {
  return (
    <SonnerToaster
      theme="light"
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            'group rounded-xl border border-border bg-white text-slate-900 shadow-elevated font-sans',
          title: 'text-sm font-semibold text-slate-900',
          description: 'text-xs text-slate-500',
          actionButton:
            'bg-blue-600 text-white hover:bg-blue-700 rounded-md px-2.5 py-1 text-xs font-medium',
          cancelButton:
            'bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-md px-2.5 py-1 text-xs font-medium',
          closeButton:
            'border-border bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-900',
        },
      }}
      {...props}
    />
  )
}

export { Toaster, toast }
