import { notFound } from "next/navigation"

import { ComponentGallery } from "./gallery"

export const metadata = { title: "Componentes" }

export default function ComponentsPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return <ComponentGallery />
}
