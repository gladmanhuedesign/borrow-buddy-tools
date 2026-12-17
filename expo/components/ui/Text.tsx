import { Text as RNText, type TextProps as RNTextProps } from "react-native";

import { cn } from "@/lib/utils";

interface TextProps extends RNTextProps {
  variant?: "default" | "title" | "subtitle" | "caption";
}

const variantStyles = {
  default: "font-jk text-base text-foreground",
  title: "font-jk-extrabold text-2xl text-foreground",
  subtitle: "font-jk-bold text-lg text-foreground",
  caption: "font-jk text-sm text-muted-foreground",
};

export function Text({ variant = "default", className, ...props }: TextProps) {
  return <RNText className={cn(variantStyles[variant], className)} {...props} />;
}
