import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

export default function About() {
  return (
    <>
      <h1>About</h1>
      <p>AI Users Lab is a small project for exploring a user directory.</p>
    </>
  );
}
