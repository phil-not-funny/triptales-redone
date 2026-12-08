import { PropsWithChildren } from "react";

interface Props extends PropsWithChildren {
  className?: string;
  title?: string;
  headingStyle?: "default" | "centered";
  spaced?: boolean;
}

const headingStyles = {
  default: "text-4xl font-bold",
  centered: "mb-6 text-center text-4xl font-bold",
};

export default async function PageHead({
  children,
  className,
  title,
  headingStyle = "default",
  spaced = false,
}: Props) {
  return (
    <div
      className={`min-h-screen w-full ${spaced ? "pt-12 pb-24" : ""} ${className}`}
    >
      {title && <h1 className={headingStyles[headingStyle]}>{title}</h1>}
      {children}
    </div>
  );
}
