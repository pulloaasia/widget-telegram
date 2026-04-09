import { CustomColors, CustomStyles } from "./types";

export interface ThemeConfig {
  colors: CustomColors;
  styles: CustomStyles;
}

export const themes: Record<string, ThemeConfig> = {
  dark: {
    colors: {
      primary: "#34d399",
      secondary: "#10b981",
      background: "#111827",
      surface: "#1f2937",
      text: "#e5e7eb",
      textSecondary: "#9ca3af",
      border: "#374151",
      success: "#34d399",
      error: "#ef4444",
    },
    styles: {
      borderRadius: "medium",
      spacing: "comfortable",
      fontSize: "medium",
      avatarStyle: "circle",
      messageStyle: "elevated",
      headerStyle: "gradient",
      animationSpeed: "normal",
    },
  },
  light: {
    colors: {
      primary: "#8b5cf6",
      secondary: "#6366f1",
      background: "#ffffff",
      surface: "#f9fafb",
      text: "#111827",
      textSecondary: "#6b7280",
      border: "#e5e7eb",
      success: "#10b981",
      error: "#ef4444",
    },
    styles: {
      borderRadius: "medium",
      spacing: "comfortable",
      fontSize: "medium",
      avatarStyle: "circle",
      messageStyle: "elevated",
      headerStyle: "gradient",
      animationSpeed: "normal",
    },
  },
  gradient: {
    colors: {
      primary: "#ec4899",
      secondary: "#8b5cf6",
      background: "#0f172a",
      surface: "#1e293b",
      text: "#f1f5f9",
      textSecondary: "#94a3b8",
      border: "#334155",
      success: "#22d3ee",
      error: "#f43f5e",
    },
    styles: {
      borderRadius: "large",
      spacing: "comfortable",
      fontSize: "medium",
      avatarStyle: "rounded",
      messageStyle: "bubble",
      headerStyle: "gradient",
      animationSpeed: "normal",
    },
  },
  minimal: {
    colors: {
      primary: "#000000",
      secondary: "#404040",
      background: "#ffffff",
      surface: "#fafafa",
      text: "#000000",
      textSecondary: "#737373",
      border: "#e5e5e5",
      success: "#22c55e",
      error: "#ef4444",
    },
    styles: {
      borderRadius: "small",
      spacing: "compact",
      fontSize: "small",
      avatarStyle: "square",
      messageStyle: "flat",
      headerStyle: "minimal",
      animationSpeed: "fast",
    },
  },
  modern: {
    colors: {
      primary: "#3b82f6",
      secondary: "#06b6d4",
      background: "#f8fafc",
      surface: "#ffffff",
      text: "#0f172a",
      textSecondary: "#64748b",
      border: "#cbd5e1",
      success: "#14b8a6",
      error: "#f43f5e",
    },
    styles: {
      borderRadius: "large",
      spacing: "spacious",
      fontSize: "medium",
      avatarStyle: "rounded",
      messageStyle: "outlined",
      headerStyle: "glass",
      animationSpeed: "normal",
    },
  },
};

export function getThemeConfig(
  themeName: string,
  customColors?: CustomColors,
  customStyles?: CustomStyles,
): ThemeConfig {
  const baseTheme = themes[themeName] || themes.dark;

  return {
    colors: { ...baseTheme.colors, ...customColors },
    styles: { ...baseTheme.styles, ...customStyles },
  };
}

export function generateCSSVariables(config: ThemeConfig): string {
  const { colors, styles } = config;

  const borderRadiusMap = {
    none: "0",
    small: "0.25rem",
    medium: "0.5rem",
    large: "1rem",
    full: "9999px",
  };

  const spacingMap = {
    compact: { message: "0.5rem", container: "0.75rem", gap: "0.5rem" },
    comfortable: { message: "0.75rem", container: "1rem", gap: "0.75rem" },
    spacious: { message: "1rem", container: "1.25rem", gap: "1rem" },
  };

  const fontSizeMap = {
    small: { base: "0.75rem", name: "0.75rem", time: "0.625rem" },
    medium: { base: "0.875rem", name: "0.875rem", time: "0.75rem" },
    large: { base: "1rem", name: "1rem", time: "0.875rem" },
  };

  const animationSpeedMap = {
    none: "0s",
    slow: "0.5s",
    normal: "0.3s",
    fast: "0.15s",
  };

  const spacing = spacingMap[styles.spacing || "comfortable"];
  const fontSize = fontSizeMap[styles.fontSize || "medium"];

  return `
    --tw-primary: ${colors.primary};
    --tw-secondary: ${colors.secondary};
    --tw-background: ${colors.background};
    --tw-surface: ${colors.surface};
    --tw-text: ${colors.text};
    --tw-text-secondary: ${colors.textSecondary};
    --tw-border: ${colors.border};
    --tw-success: ${colors.success};
    --tw-error: ${colors.error};
    --tw-border-radius: ${borderRadiusMap[styles.borderRadius || "medium"]};
    --tw-spacing-message: ${spacing.message};
    --tw-spacing-container: ${spacing.container};
    --tw-spacing-gap: ${spacing.gap};
    --tw-font-size-base: ${fontSize.base};
    --tw-font-size-name: ${fontSize.name};
    --tw-font-size-time: ${fontSize.time};
    --tw-font-family: ${styles.fontFamily || '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'};
    --tw-animation-speed: ${animationSpeedMap[styles.animationSpeed || "normal"]};
  `;
}
