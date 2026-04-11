export interface TelegramChatMessage {
  id: number;
  text?: string;
  sender: {
    id: number;
    name: string;
    username?: string;
    avatar?: string;
  };
  timestamp: number;
  groupId: number;
  type: "text" | "photo" | "sticker";
  photo?: {
    fileId: string;
    url: string;
    thumbnail?: string;
    width?: number;
    height?: number;
  };
  sticker?: {
    fileId: string;
    url: string;
    emoji?: string;
    width?: number;
    height?: number;
    isAnimated?: boolean;
    isVideo?: boolean;
  };
}

export interface CustomColors {
  primary?: string;
  secondary?: string;
  background?: string;
  surface?: string;
  text?: string;
  textSecondary?: string;
  border?: string;
  success?: string;
  error?: string;
}

export interface CustomStyles {
  borderRadius?: "none" | "small" | "medium" | "large" | "full";
  spacing?: "compact" | "comfortable" | "spacious";
  fontSize?: "small" | "medium" | "large";
  fontFamily?: string;
  avatarStyle?: "circle" | "rounded" | "square";
  messageStyle?: "flat" | "elevated" | "outlined" | "bubble";
  headerStyle?: "gradient" | "solid" | "glass" | "minimal";
  animationSpeed?: "none" | "slow" | "normal" | "fast";
}

export interface GroupConfig {
  groupId: number;
  title: string;
  groupUrl?: string; // URL for blur message button
  blurredUsernames?: string[];
}

export interface WidgetConfig {
  apiUrl: string;
  groupId?: number; // Optional: Specific group ID, if not provided will use first active group
  groups?: GroupConfig[]; // Multiple groups configuration for tabs
  maxMessages?: number;
  autoScroll?: boolean;
  groupUrl?: string; // Deprecated: use supportUrl instead (for backward compatibility)
  supportUrl?: string; // URL for footer "Join Telegram Group" button
  title?: string; // Widget title (shown in header)
  blurredUsernames?: string[];
  blurMessage?: string;
  height?: string;
  theme?: "dark" | "light" | "gradient" | "minimal" | "modern" | "custom";
  customColors?: CustomColors;
  customStyles?: CustomStyles;
  customCSS?: string; // Custom CSS string to inject into widget
  showTimestamp?: boolean;
  showAvatar?: boolean;
  showHeader?: boolean;
  showFooter?: boolean;
  compactMode?: boolean;
}
