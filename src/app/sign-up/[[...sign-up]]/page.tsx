import { SignUp } from "@clerk/nextjs";
import { LogoWordmark } from "@/components/brand/logo-mark";
import Link from "next/link";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-loop-gradient p-6">
      <Link href="/">
        <LogoWordmark className="text-white [&_span]:text-white" iconSize={32} />
      </Link>
      <SignUp
        appearance={{
          elements: {
            rootBox: "mx-auto",
            card: "shadow-2xl rounded-2xl",
          },
        }}
      />
    </div>
  );
}
