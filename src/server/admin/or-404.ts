import "server-only";
import { notFound } from "next/navigation";
import { ApiError } from "@/server/api";

/** For pages: turns a missing record into the 404 page. */
export async function or404<T>(loading: Promise<T>): Promise<T> {
  try {
    return await loading;
  } catch (error) {
    if (error instanceof ApiError && error.code === "not_found") notFound();
    throw error;
  }
}
