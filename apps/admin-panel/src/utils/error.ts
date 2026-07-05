export function extractError(error: unknown): string {
  const err = error as { response?: { data?: { message?: string } } } | undefined;
  return err?.response?.data?.message ?? "Something went wrong";
}
