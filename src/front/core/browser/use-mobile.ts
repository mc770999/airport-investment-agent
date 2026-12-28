import * as React from "react"
import { screenSettings } from './config'

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${screenSettings.mobile.belowWidthPx - 1}px)`)
    const onChange = () => {
      setIsMobile(window.innerWidth < screenSettings.mobile.belowWidthPx)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < screenSettings.mobile.belowWidthPx)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}
