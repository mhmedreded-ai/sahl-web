interface SahlBrandProps {
  size?: "sm" | "md";
  variant?: "light" | "dark";
  showSubtitle?: boolean;
}

export function SahlBrand({ size = "md", variant = "light", showSubtitle = true }: SahlBrandProps) {
  const isSm = size === "sm";
  const isDark = variant === "dark";

  return (
    <span className="inline-flex items-center gap-2.5 text-start">
      <span
        className={`grid shrink-0 place-items-center bg-[#0d9d91] font-bold text-white shadow-sm ${
          isSm
            ? "h-9 w-9 rounded-[12px] text-[22px]"
            : "h-[43px] w-[43px] rounded-[14px] text-[26px]"
        }`}
        aria-hidden="true"
      >
        س
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={`flex items-baseline gap-1.5 font-bold tracking-tight ${
            isSm ? "text-lg" : "text-[22px]"
          } ${isDark ? "text-white" : "text-[#14364a] dark:text-white"}`}
        >
          <span>SAHL</span>
          <span
            className={`font-semibold ${isSm ? "text-xs" : "text-sm"} ${
              isDark ? "text-[#56c9b8]" : "text-[#07998e] dark:text-[#56c9b8]"
            }`}
          >
            سهل
          </span>
        </span>
        {showSubtitle && (
          <small
            className={`text-[11px] font-medium ${
              isDark ? "text-[#a9bdc4]" : "text-[#7d929b] dark:text-[#a9bdc4]"
            }`}
          >
            حياتك وسكنك أسهل
          </small>
        )}
      </span>
    </span>
  );
}
