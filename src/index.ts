import { TelegramWidget } from "./widget";
import { WidgetConfig, CustomColors, CustomStyles, GroupConfig } from "./types";

// Auto-initialize widgets on page load
if (typeof window !== "undefined") {
  window.addEventListener("DOMContentLoaded", () => {
    const widgets = document.querySelectorAll("[data-telegram-widget]");

    widgets.forEach((element) => {
      const apiUrl = element.getAttribute("data-api-url");
      if (!apiUrl) {
        console.error("Telegram Widget: data-api-url is required");
        return;
      }

      const groupIdAttr = element.getAttribute("data-group-id");

      // Parse groups configuration for multi-tab mode
      const groupsAttr = element.getAttribute("data-groups");
      let groups: GroupConfig[] | undefined;

      if (groupsAttr) {
        try {
          groups = JSON.parse(groupsAttr);
        } catch (e) {
          console.error("Failed to parse data-groups:", e);
        }
      }

      // Parse custom colors
      const customColors: CustomColors = {};
      const colorAttrs = [
        "primary",
        "secondary",
        "background",
        "surface",
        "text",
        "textSecondary",
        "border",
        "success",
        "error",
      ];
      colorAttrs.forEach((attr) => {
        const value = element.getAttribute(`data-color-${attr.toLowerCase()}`);
        if (value) {
          customColors[attr as keyof CustomColors] = value;
        }
      });

      // Parse custom styles
      const customStyles: CustomStyles = {};
      const borderRadius = element.getAttribute("data-border-radius");
      if (borderRadius)
        customStyles.borderRadius =
          borderRadius as CustomStyles["borderRadius"];

      const spacing = element.getAttribute("data-spacing");
      if (spacing) customStyles.spacing = spacing as CustomStyles["spacing"];

      const fontSize = element.getAttribute("data-font-size");
      if (fontSize)
        customStyles.fontSize = fontSize as CustomStyles["fontSize"];

      const fontFamily = element.getAttribute("data-font-family");
      if (fontFamily) customStyles.fontFamily = fontFamily;

      const avatarStyle = element.getAttribute("data-avatar-style");
      if (avatarStyle)
        customStyles.avatarStyle = avatarStyle as CustomStyles["avatarStyle"];

      const messageStyle = element.getAttribute("data-message-style");
      if (messageStyle)
        customStyles.messageStyle =
          messageStyle as CustomStyles["messageStyle"];

      const headerStyle = element.getAttribute("data-header-style");
      if (headerStyle)
        customStyles.headerStyle = headerStyle as CustomStyles["headerStyle"];

      const animationSpeed = element.getAttribute("data-animation-speed");
      if (animationSpeed)
        customStyles.animationSpeed =
          animationSpeed as CustomStyles["animationSpeed"];

      // Get custom CSS from data attribute or script tag
      let customCSS: string | undefined =
        element.getAttribute("data-custom-css") || undefined;
      if (!customCSS) {
        const cssScript = element.querySelector('script[type="text/css"]');
        if (cssScript && cssScript.textContent) {
          customCSS = cssScript.textContent;
        }
      }

      const config: WidgetConfig = {
        apiUrl: apiUrl,
        groupId: groupIdAttr ? parseInt(groupIdAttr) : undefined,
        groups: groups,
        maxMessages: parseInt(
          element.getAttribute("data-max-messages") || "50",
        ),
        autoScroll: element.getAttribute("data-auto-scroll") !== "false",
        groupUrl: element.getAttribute("data-group-url") || "", // Backward compatibility
        supportUrl:
          element.getAttribute("data-support-url") ||
          element.getAttribute("data-group-url") ||
          "", // Footer button URL
        title: element.getAttribute("data-title") || "Telegram Group Chat",
        blurredUsernames: (element.getAttribute("data-blurred-usernames") || "")
          .split(",")
          .map((u) => u.trim())
          .filter(Boolean),
        blurMessage:
          element.getAttribute("data-blur-message") ||
          "Tham gia nhóm để xem kèo",
        height: element.getAttribute("data-height") || "600px",
        theme:
          (element.getAttribute("data-theme") as WidgetConfig["theme"]) ||
          "dark",
        customColors:
          Object.keys(customColors).length > 0 ? customColors : undefined,
        customStyles:
          Object.keys(customStyles).length > 0 ? customStyles : undefined,
        customCSS: customCSS,
        showTimestamp: element.getAttribute("data-show-timestamp") !== "false",
        showAvatar: element.getAttribute("data-show-avatar") !== "false",
        showHeader: element.getAttribute("data-show-header") !== "false",
        showFooter: element.getAttribute("data-show-footer") !== "false",
        compactMode: element.getAttribute("data-compact-mode") === "true",
      };

      new TelegramWidget(element.id, config);
    });
  });
}

// Export for manual initialization
export { TelegramWidget };
export type {
  WidgetConfig,
  TelegramChatMessage,
  CustomColors,
  CustomStyles,
  GroupConfig,
} from "./types";

// Global namespace for browser usage
if (typeof window !== "undefined") {
  (window as any).TelegramChatWidget = TelegramWidget;
}
