import { notFound } from "next/navigation";
import { getProduct, getCategories, getSizeTemplates } from "@/server/actions/products";
import { EditProductForm } from "./edit-form";
//just a comment
export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, categories, sizeTemplates] = await Promise.all([
    getProduct(id),
    getCategories(),
    getSizeTemplates(),
  ]);

  if (!product) {
    notFound();
  }

  return <EditProductForm product={product} categories={categories} sizeTemplates={sizeTemplates} />;
}
