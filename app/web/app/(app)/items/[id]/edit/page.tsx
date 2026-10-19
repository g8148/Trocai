import { notFound } from "next/navigation"

import { ItemForm } from "@/components/item-form/item-form"
import { getCategories, getItem, getMe } from "@/lib/api"

export const metadata = { title: "Editar item" }

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [me, item, categories] = await Promise.all([
    getMe(),
    getItem(id),
    getCategories(),
  ])
  if (!item || item.owner.id !== me?.id) notFound()

  const category = categories.find((entry) =>
    entry.subcategories.some((sub) => sub.id === item.subcategory)
  )
  const photos = [...item.images]
    .sort((a, b) => Number(b.is_cover) - Number(a.is_cover))
    .map((image) => ({
      key: image.id,
      url: image.image,
      preview: image.image,
      status: "done" as const,
    }))

  return (
    <ItemForm
      mode="edit"
      itemId={item.id}
      categories={categories}
      owner={item.owner}
      initial={{
        name: item.name,
        description: item.description,
        category: category?.id ?? "",
        subcategory: item.subcategory ?? "",
        condition: item.condition,
        segregation: item.segregation,
        allow_reservation: item.allow_reservation,
        photos,
      }}
    />
  )
}
