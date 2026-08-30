import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/layout/Header";

export const metadata: Metadata = {
  title: "KubeVisual — Interactive Kubernetes Learning Playground",
  description:
    "Learn Kubernetes by executing commands, visualizing clusters, editing YAML, and solving DevOps missions directly in your browser without owning a cluster.",
  keywords: [
    "Kubernetes",
    "kubectl",
    "DevOps",
    "Kubernetes playground",
    "Interactive terminal",
    "Cloud Native",
    "Learn Kubernetes",
    "Docker",
    "K8s tutorial",
  ],
  authors: [{ name: "KubeVisual Team" }],
  openGraph: {
    title: "KubeVisual — Interactive Kubernetes Learning Playground",
    description: "Learn Kubernetes by doing. Interactive terminal, visual cluster topology, and troubleshooting missions.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#080c14] text-slate-100 antialiased flex flex-col">
        <Header />
        <main className="flex-1 flex flex-col">{children}</main>
      </body>
    </html>
  );
}
