import Link from "next/link";

type Variant = "primary" | "outline" | "inverse" | "inverse-outline" | "lime";

type Props = {
  href: string;
  label: string;
  variant?: Variant;
  className?: string;
};

const VARIANT_CLASS: Record<Variant, string> = {
  primary: "lb-btn lb-btn-primary",
  outline: "lb-btn lb-btn-outline",
  inverse: "lb-btn lb-btn-inverse",
  "inverse-outline": "lb-btn lb-btn-inverse-outline",
  lime: "lb-btn lb-btn-lime",
};

export function WipeLink({ href, label, variant = "primary", className = "" }: Props) {
  return (
    <Link href={href} className={`${VARIANT_CLASS[variant]} ${className}`.trim()}>
      <span className="lb-btn-wipe-inner">
        <span className="lb-btn-wipe-text" data-text={label}>
          {label}
        </span>
      </span>
    </Link>
  );
}
