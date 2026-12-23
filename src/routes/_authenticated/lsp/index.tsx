import { createFileRoute } from "@tanstack/react-router";
import LSP from "@/features/lsp";
import { ProtectedRoute } from "@/components/ProtectedRoute";

export const Route = createFileRoute("/_authenticated/lsp/")({
  component: () => (
    <ProtectedRoute requiredService="lsp">
      <LSP />
    </ProtectedRoute>
  ),
});
