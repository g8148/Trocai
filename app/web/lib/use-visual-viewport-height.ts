"use client"

import { useEffect } from "react"

import { DESKTOP_QUERY } from "@/lib/use-is-desktop"

const VARIABLE = "--app-height"
// Diferença mínima entre a tela e a área visível para contar como teclado.
const KEYBOARD_MIN_PX = 120

// No iOS o teclado encolhe só o visual viewport: a altura fixa da tela fica
// atrás dele e o Safari rola a página inteira. Este hook grava a altura
// visível em --app-height e desfaz essa rolagem no celular.
export function useVisualViewportHeight() {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const root = document.documentElement
    const desktop = window.matchMedia(DESKTOP_QUERY)

    const update = () => {
      // Com zoom de pinça a área visível encolhe sem teclado; multiplicar
      // pela escala mantém a tela inteira nesse caso.
      const visible = Math.round(viewport.height * viewport.scale)
      root.style.setProperty(VARIABLE, `${visible}px`)
      const keyboardOpen = root.clientHeight - visible > KEYBOARD_MIN_PX
      if (keyboardOpen && !desktop.matches && window.scrollY !== 0) {
        window.scrollTo(0, 0)
      }
    }

    update()
    viewport.addEventListener("resize", update)
    viewport.addEventListener("scroll", update)
    return () => {
      viewport.removeEventListener("resize", update)
      viewport.removeEventListener("scroll", update)
      root.style.removeProperty(VARIABLE)
    }
  }, [])
}
