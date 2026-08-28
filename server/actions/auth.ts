"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

export async function loginAction(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Email and password are required" };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "Invalid email or password" };
  }

  redirect("/dashboard");
}

export async function signupAction(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const name = formData.get("name") as string;
  const businessName = formData.get("businessName") as string;

  if (!email || !password || !name || !businessName) {
    return { error: "All fields are required" };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    return { error: error.message };
  }

  if (data.user) {
    // Create business and user records
    const business = await prisma.business.create({
      data: {
        name: businessName,
        users: {
          create: {
            email,
            name,
            supabaseId: data.user.id,
            role: "OWNER",
          },
        },
        businessSettings: {
          create: {},
        },
      },
    });

    // Create default categories
    const defaultCategories = [
      "School Shoes", "Formal Shoes", "Sports Shoes", "Sandals",
      "Slippers", "Ladies Footwear", "Kids Footwear", "Men's Footwear", "Rainwear"
    ];
    
    await prisma.category.createMany({
      data: defaultCategories.map((name, i) => ({
        businessId: business.id,
        name,
        sortOrder: i,
      })),
    });

    // Create default size templates
    const defaultTemplates = [
      { name: "Men (UK)", sizes: ["6", "7", "8", "9", "10", "11"] },
      { name: "Women (UK)", sizes: ["4", "5", "6", "7", "8"] },
      { name: "Kids", sizes: ["1", "2", "3", "4", "5"] },
      { name: "School (UK)", sizes: ["5", "6", "7", "8", "9", "10"] },
    ];

    await prisma.sizeTemplate.createMany({
      data: defaultTemplates.map((t) => ({
        businessId: business.id,
        name: t.name,
        sizes: t.sizes,
      })),
    });
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function getCurrentUser() {
  const supabase = await createSupabaseServerClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();
  
  if (!authUser) return null;

  let user = await prisma.user.findUnique({
    where: { supabaseId: authUser.id },
    include: { business: true },
  });

  // Auto-provision if Supabase user exists but Prisma record is missing
  // (happens when signup DB write failed due to connection issues)
  if (!user) {
    try {
      const business = await prisma.business.create({
        data: {
          name: authUser.user_metadata?.businessName || authUser.email?.split("@")[0] || "My Business",
          users: {
            create: {
              email: authUser.email || "",
              name: authUser.user_metadata?.name || authUser.email?.split("@")[0] || "Owner",
              supabaseId: authUser.id,
              role: "OWNER",
            },
          },
          businessSettings: {
            create: {},
          },
        },
      });

      // Create default categories
      const defaultCategories = [
        "School Shoes", "Formal Shoes", "Sports Shoes", "Sandals",
        "Slippers", "Ladies Footwear", "Kids Footwear", "Men's Footwear", "Rainwear"
      ];
      await prisma.category.createMany({
        data: defaultCategories.map((name, i) => ({
          businessId: business.id,
          name,
          sortOrder: i,
        })),
        skipDuplicates: true,
      });

      // Create default size templates
      const defaultTemplates = [
        { name: "Men (UK)", sizes: ["6", "7", "8", "9", "10", "11"] },
        { name: "Women (UK)", sizes: ["4", "5", "6", "7", "8"] },
        { name: "Kids", sizes: ["1", "2", "3", "4", "5"] },
        { name: "School (UK)", sizes: ["5", "6", "7", "8", "9", "10"] },
      ];
      await prisma.sizeTemplate.createMany({
        data: defaultTemplates.map((t) => ({
          businessId: business.id,
          name: t.name,
          sizes: t.sizes,
        })),
        skipDuplicates: true,
      });
    } catch (e) {
      // If unique constraint violation, the user was likely created by a concurrent request
      console.warn("Auto-provision failed (likely already created):", (e as Error).message);
    }

    // Re-fetch regardless — either we just created it or a concurrent request did
    user = await prisma.user.findUnique({
      where: { supabaseId: authUser.id },
      include: { business: true },
    });
  }

  return user;
}

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
