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
    groupUrl?: string;
    blurredUsernames?: string[];
}
export interface WidgetConfig {
    apiUrl: string;
    groupId?: number;
    groups?: GroupConfig[];
    maxMessages?: number;
    autoScroll?: boolean;
    groupUrl?: string;
    supportUrl?: string;
    title?: string;
    blurredUsernames?: string[];
    blurMessage?: string;
    height?: string;
    theme?: "dark" | "light" | "gradient" | "minimal" | "modern" | "custom";
    customColors?: CustomColors;
    customStyles?: CustomStyles;
    customCSS?: string;
    showTimestamp?: boolean;
    showAvatar?: boolean;
    showHeader?: boolean;
    showFooter?: boolean;
    compactMode?: boolean;
}
