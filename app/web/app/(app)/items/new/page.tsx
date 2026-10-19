import { ItemForm } from "@/components/item-form/item-form"
import { getCategories, getMe } from "@/lib/api"

export const metadata = { title: "Emprestar um item" }

export default async function NewItemPage() {
  const [me, categories] = await Promise.all([getMe(), getCategories()])
  return (
    <ItemForm
      mode="create"
      categories={categories}
      owner={{
        id: me?.id ?? "eu",
        username: me?.username ?? "",
        first_name: me?.first_name ?? "Você",
        last_initial: (me?.last_name ?? "").charAt(0),
        avatar: me?.avatar ?? null,
        city: me?.city ?? "",
      }}
      initial={{
        name: "",
        description: "",
        category: "",
        subcategory: "",
        condition: "",
        segregation: "",
        allow_reservation: true,
        photos: [],
      }}
    />
  )
}
