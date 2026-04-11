import { TelegramChatMessage, WidgetConfig, GroupConfig } from "./types";
import { getThemeConfig, generateCSSVariables } from "./themes";
import "./styles.css";

export class TelegramWidget {
  private container: HTMLElement;
  private config: Required<
    Omit<
      WidgetConfig,
      | "groupId"
      | "groups"
      | "customColors"
      | "customStyles"
      | "customCSS"
      | "supportUrl"
    >
  > & {
    groupId?: number;
    groups?: GroupConfig[];
    supportUrl?: string;
    customColors?: WidgetConfig["customColors"];
    customStyles?: WidgetConfig["customStyles"];
    customCSS?: string;
  };
  private messages: TelegramChatMessage[] = [];
  private allMessages: TelegramChatMessage[] = []; // Store all messages from backend
  private isConnected: boolean = false;
  private error: string | null = null;
  private eventSource: EventSource | null = null;
  private messagesContainer: HTMLElement | null = null;
  private reconnectTimeout: number | null = null;
  private reconnectAttempts: number = 0;
  private readonly maxReconnectAttempts: number = 5;
  private readonly baseReconnectDelay: number = 3000;
  private actualGroupId: number | null = null;
  private customStyleElement: HTMLStyleElement | null = null;
  private activeGroupIndex: number = 0; // Track active tab
  private imagePreviewModal: HTMLElement | null = null;
  private scrollToBottomButton: HTMLElement | null = null;

  constructor(containerId: string, config: WidgetConfig) {
    const element = document.getElementById(containerId);
    if (!element) {
      throw new Error(`Container with id "${containerId}" not found`);
    }
    this.container = element;

    if (!config.apiUrl) {
      throw new Error("apiUrl is required in widget configuration");
    }

    this.config = {
      apiUrl: config.apiUrl,
      groupId: config.groupId,
      groups: config.groups,
      maxMessages: config.maxMessages || 50,
      autoScroll: config.autoScroll !== false,
      groupUrl: config.groupUrl || "", // Backward compatibility
      supportUrl: config.supportUrl || config.groupUrl || "", // New: footer button URL
      title: config.title || "Telegram Group Chat",
      blurredUsernames: config.blurredUsernames || [],
      blurMessage: config.blurMessage || "Tham gia nhóm để xem kèo",
      height: config.height || "600px",
      theme: config.theme || "dark",
      customColors: config.customColors,
      customStyles: config.customStyles,
      customCSS: config.customCSS,
      showTimestamp: config.showTimestamp !== false,
      showAvatar: config.showAvatar !== false,
      showHeader: config.showHeader !== false,
      showFooter: config.showFooter !== false,
      compactMode: config.compactMode || false,
    };

    // Random active tab for multi-group mode
    if (this.config.groups && this.config.groups.length > 1) {
      this.activeGroupIndex = Math.floor(
        Math.random() * this.config.groups.length,
      );
    }

    this.init();
  }

  private async init(): Promise<void> {
    this.render();
    this.createImagePreviewModal();
    this.createScrollToBottomButton();
    this.injectCustomCSS();
    await this.fetchGroupId();
    // Always connect, even without groupId (backend sends all messages)
    this.connect();
  }

  private async fetchGroupId(): Promise<void> {
    // If groupId is provided, use it
    if (this.config.groupId) {
      this.actualGroupId = this.config.groupId;
    }
    // If no groupId, widget will show all messages from all groups
  }

  private render(): void {
    this.container.style.height = this.config.height;

    // Apply theme
    const themeConfig = getThemeConfig(
      this.config.theme,
      this.config.customColors,
      this.config.customStyles,
    );
    const cssVars = generateCSSVariables(themeConfig);

    const headerStyle = themeConfig.styles.headerStyle || "gradient";
    const messageStyle = themeConfig.styles.messageStyle || "elevated";
    const avatarStyle = themeConfig.styles.avatarStyle || "circle";
    const compactClass = this.config.compactMode ? "compact" : "";

    // Check if multi-group mode
    const hasMultipleGroups =
      this.config.groups && this.config.groups.length > 1;
    const displayTitle = this.config.title; // Always use config.title for header
    const footerUrl = this.config.supportUrl; // Use supportUrl for footer button

    this.container.innerHTML = `
      <div class="telegram-widget-container ${compactClass}" style="${cssVars}">
        ${
          this.config.showHeader
            ? `
        <div class="telegram-widget-header ${headerStyle}">
          <div class="telegram-widget-header-left">
            <span class="telegram-widget-icon">💬</span>
            <h2 class="telegram-widget-title">${this.escapeHtml(displayTitle)}</h2>
          </div>
          <div class="telegram-widget-header-right">
            <div class="telegram-widget-status ${this.isConnected ? "connected" : "disconnected"}"></div>
            <span class="telegram-widget-count">${this.messages.length} tin nhắn</span>
          </div>
        </div>
        `
            : ""
        }
        ${
          hasMultipleGroups
            ? `
        <div class="telegram-widget-tabs">
          ${this.config
            .groups!.map(
              (group, index) => `
            <button 
              class="telegram-widget-tab ${index === this.activeGroupIndex ? "active" : ""}"
              data-group-index="${index}">
              ${this.escapeHtml(group.title)}
            </button>
          `,
            )
            .join("")}
        </div>
        `
            : ""
        }
        <div class="telegram-widget-error" style="display: none;">
          <p class="telegram-widget-error-text"></p>
        </div>
        <div class="telegram-widget-messages" data-message-style="${messageStyle}" data-avatar-style="${avatarStyle}">
          <div class="telegram-widget-empty">
            <p class="telegram-widget-empty-text">Chưa có tin nhắn nào</p>
          </div>
          <button class="telegram-widget-scroll-to-bottom" aria-label="Scroll to bottom">
            <svg viewBox="0 0 24 24" width="20" height="20">
              <path fill="currentColor" d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/>
            </svg>
          </button>
        </div>
        ${
          this.config.showFooter && footerUrl
            ? `
          <div class="telegram-widget-footer">
            <a href="${this.escapeHtml(footerUrl)}" 
               target="_blank" 
               rel="noopener noreferrer"
               class="telegram-widget-join-button">
              <span class="telegram-widget-join-content">
                <svg class="telegram-widget-join-icon" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
                Tham gia Group Telegram
              </span>
            </a>
          </div>
        `
            : ""
        }
      </div>
    `;

    this.messagesContainer = this.container.querySelector(
      ".telegram-widget-messages",
    );

    // Get scroll to bottom button reference
    this.scrollToBottomButton = this.container.querySelector(
      ".telegram-widget-scroll-to-bottom",
    );

    // Attach scroll listener to show/hide scroll-to-bottom button
    if (this.messagesContainer) {
      this.messagesContainer.addEventListener("scroll", () => {
        this.updateScrollToBottomButton();
      });
    }

    // Attach button click handler
    if (this.scrollToBottomButton) {
      this.scrollToBottomButton.addEventListener("click", () => {
        if (this.messagesContainer) {
          this.messagesContainer.scrollTo({
            top: this.messagesContainer.scrollHeight,
            behavior: "smooth",
          });
        }
      });
    }

    // Attach tab click handlers
    if (hasMultipleGroups) {
      const tabs = this.container.querySelectorAll(".telegram-widget-tab");
      tabs.forEach((tab) => {
        tab.addEventListener("click", (e) => {
          const index = parseInt(
            (e.target as HTMLElement).getAttribute("data-group-index") || "0",
          );
          this.switchTab(index);
        });
      });
    }
  }

  private connect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.setError(
        "Không thể kết nối sau nhiều lần thử. Vui lòng tải lại trang.",
      );
      return;
    }

    try {
      // Connect without groupId - backend sends all messages
      this.eventSource = new EventSource(
        `${this.config.apiUrl}/telegram/stream`,
      );

      this.eventSource.onopen = () => {
        this.isConnected = true;
        this.error = null;
        this.reconnectAttempts = 0;
        this.updateStatus();
        console.log("✅ Connected to Telegram stream");
      };

      this.eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === "init") {
            // Store all messages
            this.allMessages = [...data.messages].reverse();
            // Filter by groupId if specified
            this.filterAndRenderMessages();
          } else if (data.type === "message") {
            // Add to all messages
            this.allMessages.push(data.message);
            // Keep max 200 messages total
            if (this.allMessages.length > 200) {
              this.allMessages.shift();
            }
            // Check if message belongs to current view
            const shouldShow = this.shouldShowMessage(data.message);
            if (shouldShow) {
              // Add to messages array
              this.messages.push(data.message);
              // Keep max messages limit
              if (this.messages.length > this.config.maxMessages) {
                this.messages.shift();
                // Need full re-render when removing old messages
                this.renderMessages(false);
              } else {
                // Just append new message (no flicker)
                this.renderMessages(true);
              }
            }
          }
        } catch (err) {
          console.error("Error parsing message:", err);
        }
      };

      this.eventSource.onerror = () => {
        console.error("❌ SSE connection error");
        this.isConnected = false;
        this.updateStatus();

        if (this.eventSource) {
          this.eventSource.close();
        }

        this.reconnectAttempts += 1;
        const delay =
          this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
        const maxDelay = 30000;
        const reconnectDelay = Math.min(delay, maxDelay);

        this.setError(
          `Mất kết nối, đang thử kết nối lại (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`,
        );

        this.reconnectTimeout = window.setTimeout(
          () => this.connect(),
          reconnectDelay,
        );
      };
    } catch (err) {
      console.error("Error connecting to Telegram stream:", err);
      this.setError("Không thể kết nối đến Telegram");
    }
  }

  private filterAndRenderMessages(): void {
    // Multi-group mode
    if (this.config.groups && this.config.groups.length > 0) {
      const currentGroup = this.config.groups[this.activeGroupIndex];
      this.messages = this.allMessages
        .filter((msg) => msg.groupId === currentGroup.groupId)
        .slice(-this.config.maxMessages);
    }
    // Single group mode with groupId
    else if (this.actualGroupId) {
      this.messages = this.allMessages
        .filter((msg) => msg.groupId === this.actualGroupId)
        .slice(-this.config.maxMessages);
    }
    // Show all messages
    else {
      this.messages = this.allMessages.slice(-this.config.maxMessages);
    }
    this.renderMessages(false); // false = full render
  }

  private switchTab(index: number): void {
    if (index === this.activeGroupIndex) return;

    this.activeGroupIndex = index;
    this.filterAndRenderMessages();

    // Update tab UI
    const tabs = this.container.querySelectorAll(".telegram-widget-tab");
    tabs.forEach((tab, i) => {
      if (i === index) {
        tab.classList.add("active");
      } else {
        tab.classList.remove("active");
      }
    });
  }

  private shouldShowMessage(msg: TelegramChatMessage): boolean {
    // Multi-group mode
    if (this.config.groups && this.config.groups.length > 0) {
      const currentGroup = this.config.groups[this.activeGroupIndex];
      return msg.groupId === currentGroup.groupId;
    }
    // Single group mode with groupId
    else if (this.actualGroupId) {
      return msg.groupId === this.actualGroupId;
    }
    // Show all messages
    return true;
  }

  private renderMessages(appendOnly: boolean = false): void {
    if (!this.messagesContainer) return;

    if (this.messages.length === 0) {
      this.messagesContainer.innerHTML = `
        <div class="telegram-widget-empty">
          <p class="telegram-widget-empty-text">Chưa có tin nhắn nào</p>
        </div>
      `;
      return;
    }

    // Check if user is near bottom before rendering (within 100px of bottom)
    const isNearBottom = this.isUserNearBottom();

    if (appendOnly && this.messages.length > 0) {
      // Remove empty state if exists
      const emptyEl = this.messagesContainer.querySelector(
        ".telegram-widget-empty",
      );
      if (emptyEl) {
        emptyEl.remove();
      }

      // Only append the last message (no flicker)
      const lastMessage = this.messages[this.messages.length - 1];
      const messageEl = document.createElement("div");
      messageEl.innerHTML = this.renderMessage(lastMessage);

      // Append the new message element
      const firstChild = messageEl.firstElementChild;
      if (firstChild) {
        this.messagesContainer.appendChild(firstChild);

        // Attach click handler for this new message's images
        const photoWrapper = firstChild.querySelector(
          ".telegram-widget-photo-wrapper",
        );
        if (photoWrapper) {
          this.attachImageClickHandler(photoWrapper as HTMLElement);
        }
      }
    } else {
      // Full re-render (for init or when removing old messages)
      this.messagesContainer.innerHTML = this.messages
        .map((msg) => this.renderMessage(msg))
        .join("");

      this.attachImageClickHandlers();
    }

    this.updateStatus();

    // Update scroll-to-bottom button visibility
    this.updateScrollToBottomButton();

    // Only auto-scroll if user was near bottom and autoScroll is enabled
    if (this.config.autoScroll && isNearBottom) {
      this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }
  }

  private isUserNearBottom(): boolean {
    if (!this.messagesContainer) return true;

    const { scrollTop, scrollHeight, clientHeight } = this.messagesContainer;
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;

    // Consider "near bottom" if within 100px of the bottom
    return distanceFromBottom < 100;
  }

  private renderMessage(msg: TelegramChatMessage): string {
    // Determine blurred usernames and blur button URL based on mode
    let blurredUsernames: string[] = [];
    let blurButtonUrl = "";

    if (this.config.groups && this.config.groups.length > 0) {
      const currentGroup = this.config.groups[this.activeGroupIndex];
      blurredUsernames = currentGroup.blurredUsernames || [];
      blurButtonUrl = currentGroup.groupUrl || ""; // Use group's groupUrl for blur button
    } else {
      blurredUsernames = this.config.blurredUsernames;
      blurButtonUrl = this.config.groupUrl; // Backward compatibility
    }

    const isBlurred = blurredUsernames.includes(msg.sender.username || "");

    const avatarUrl = msg.sender.avatar?.startsWith("/")
      ? `${this.config.apiUrl}${msg.sender.avatar}`
      : msg.sender.avatar;

    const messageStyle =
      this.messagesContainer?.getAttribute("data-message-style") || "elevated";
    const avatarStyle =
      this.messagesContainer?.getAttribute("data-avatar-style") || "circle";

    return `
      <div class="telegram-widget-message ${messageStyle}">
        ${
          this.config.showAvatar
            ? `
        <img src="${this.escapeHtml(avatarUrl || "")}" 
             alt="${this.escapeHtml(msg.sender.name)}"
             class="telegram-widget-avatar ${avatarStyle}"
             loading="lazy" />
        `
            : ""
        }
        <div class="telegram-widget-message-content">
          <div class="telegram-widget-message-header">
            <span class="telegram-widget-sender-name">${this.escapeHtml(msg.sender.name)}</span>
            ${
              this.config.showTimestamp
                ? `
            <span class="telegram-widget-timestamp">${this.formatTime(msg.timestamp)}</span>
            `
                : ""
            }
          </div>
          <div class="telegram-widget-message-body">
            ${
              isBlurred
                ? `
            <div class="telegram-widget-blur-wrapper">
              <div class="telegram-widget-blurred">
                ${this.renderMessageContent(msg)}
              </div>
              <div class="telegram-widget-blur-button-container">
                <a href="${this.escapeHtml(blurButtonUrl)}" 
                   target="_blank"
                   rel="noopener noreferrer"
                   class="telegram-widget-blur-button">
                  <span class="telegram-widget-blur-text">${this.escapeHtml(this.config.blurMessage)}</span>
                </a>
              </div>
            </div>
          `
                : this.renderMessageContent(msg)
            }
          </div>
        </div>
      </div>
    `;
  }

  private renderMessageContent(msg: TelegramChatMessage): string {
    if (msg.type === "photo" && msg.photo) {
      const photoUrl = msg.photo.url.startsWith("/")
        ? `${this.config.apiUrl}${msg.photo.url}`
        : msg.photo.url;

      return `
        <div class="telegram-widget-photo-container">
          <div class="telegram-widget-photo-wrapper" data-photo-url="${this.escapeHtml(photoUrl)}">
            <img src="${this.escapeHtml(photoUrl)}" 
                 alt="Photo"
                 class="telegram-widget-photo"
                 loading="lazy" />
          </div>
          ${msg.text ? `<p class="telegram-widget-message-text" style="margin-top: 0.5rem;">${this.escapeHtml(msg.text)}</p>` : ""}
        </div>
      `;
    }

    if (msg.type === "sticker" && msg.sticker) {
      const maxSize = 120;
      const scale = Math.min(
        maxSize / (msg.sticker.width || maxSize),
        maxSize / (msg.sticker.height || maxSize),
      );
      const width = (msg.sticker.width || maxSize) * scale;
      const height = (msg.sticker.height || maxSize) * scale;

      const stickerUrl = msg.sticker.url.startsWith("/")
        ? `${this.config.apiUrl}${msg.sticker.url}`
        : msg.sticker.url;

      if (msg.sticker.isVideo) {
        return `
          <div class="telegram-widget-sticker-container">
            <video src="${this.escapeHtml(stickerUrl)}"
                   width="${width}"
                   height="${height}"
                   autoplay
                   loop
                   muted
                   playsinline
                   class="telegram-widget-sticker"></video>
          </div>
        `;
      }

      return `
        <div class="telegram-widget-sticker-container">
          <img src="${this.escapeHtml(stickerUrl)}"
               alt="${this.escapeHtml(msg.sticker.emoji || "Sticker")}"
               width="${width}"
               height="${height}"
               class="telegram-widget-sticker"
               loading="lazy" />
        </div>
      `;
    }

    if (msg.text) {
      return `<p class="telegram-widget-message-text">${this.escapeHtml(msg.text)}</p>`;
    }

    return "";
  }

  private updateStatus(): void {
    const statusEl = this.container.querySelector(".telegram-widget-status");
    const countEl = this.container.querySelector(".telegram-widget-count");

    if (statusEl) {
      statusEl.className = `telegram-widget-status ${this.isConnected ? "connected" : "disconnected"}`;
    }

    if (countEl) {
      countEl.textContent = `${this.messages.length} tin nhắn`;
    }
  }

  private setError(message: string): void {
    this.error = message;
    const errorEl = this.container.querySelector(".telegram-widget-error");
    const errorTextEl = this.container.querySelector(
      ".telegram-widget-error-text",
    );

    if (errorEl && errorTextEl) {
      errorTextEl.textContent = message;
      (errorEl as HTMLElement).style.display = "block";
    }
  }

  private escapeHtml(text: string): string {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  private formatTime(timestamp: number): string {
    return new Date(timestamp).toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  private injectCustomCSS(): void {
    if (!this.config.customCSS) return;

    // Remove existing custom style if any
    if (this.customStyleElement) {
      this.customStyleElement.remove();
    }

    // Create style element
    this.customStyleElement = document.createElement("style");
    this.customStyleElement.setAttribute("data-telegram-widget-custom", "");

    // Scope CSS to this widget instance
    const widgetId = this.container.id;
    const scopedCSS = this.scopeCSS(this.config.customCSS, `#${widgetId}`);

    this.customStyleElement.textContent = scopedCSS;
    document.head.appendChild(this.customStyleElement);
  }

  private scopeCSS(css: string, scope: string): string {
    // Simple CSS scoping - prepend scope to each selector
    return css.replace(/([^{}]+)\{/g, (match, selector) => {
      const trimmedSelector = selector.trim();
      // Skip @rules like @media, @keyframes
      if (trimmedSelector.startsWith("@")) {
        return match;
      }
      // Scope the selector
      const scopedSelector = trimmedSelector
        .split(",")
        .map((s: any) => `${scope} ${s.trim()}`)
        .join(", ");
      return `${scopedSelector} {`;
    });
  }

  private createImagePreviewModal(): void {
    // Create modal element
    const modal = document.createElement("div");
    modal.className = "telegram-widget-image-modal";
    modal.innerHTML = `
      <div class="telegram-widget-image-modal-backdrop"></div>
      <div class="telegram-widget-image-modal-content">
        <button class="telegram-widget-image-modal-close" aria-label="Close">
          <svg viewBox="0 0 24 24" width="24" height="24">
            <path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
          </svg>
        </button>
        <img class="telegram-widget-image-modal-img" src="" alt="Preview" />
      </div>
    `;

    document.body.appendChild(modal);
    this.imagePreviewModal = modal;

    // Close handlers
    const backdrop = modal.querySelector(
      ".telegram-widget-image-modal-backdrop",
    );
    const closeBtn = modal.querySelector(".telegram-widget-image-modal-close");

    const closeModal = () => {
      modal.classList.remove("active");
      document.body.style.overflow = "";
    };

    backdrop?.addEventListener("click", closeModal);
    closeBtn?.addEventListener("click", closeModal);

    // ESC key handler
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("active")) {
        closeModal();
      }
    });
  }

  private attachImageClickHandlers(): void {
    if (!this.messagesContainer) return;

    const photoWrappers = this.messagesContainer.querySelectorAll(
      ".telegram-widget-photo-wrapper",
    );

    photoWrappers.forEach((wrapper) => {
      this.attachImageClickHandler(wrapper as HTMLElement);
    });
  }

  private attachImageClickHandler(wrapper: HTMLElement): void {
    wrapper.addEventListener("click", (e) => {
      e.preventDefault();
      const photoUrl = wrapper.getAttribute("data-photo-url");
      if (photoUrl && this.imagePreviewModal) {
        const img = this.imagePreviewModal.querySelector(
          ".telegram-widget-image-modal-img",
        ) as HTMLImageElement;
        if (img) {
          img.src = photoUrl;
          this.imagePreviewModal.classList.add("active");
          document.body.style.overflow = "hidden";
        }
      }
    });
  }

  private createScrollToBottomButton(): void {
    // Button is now created in render() method as part of the HTML
    // This method is kept for compatibility but does nothing
  }

  private updateScrollToBottomButton(): void {
    if (!this.scrollToBottomButton || !this.messagesContainer) return;

    const isNearBottom = this.isUserNearBottom();

    if (isNearBottom) {
      this.scrollToBottomButton.classList.remove("visible");
    } else {
      this.scrollToBottomButton.classList.add("visible");
    }
  }

  public destroy(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }
    if (this.eventSource) {
      this.eventSource.close();
    }
    if (this.customStyleElement) {
      this.customStyleElement.remove();
    }
    if (this.imagePreviewModal) {
      this.imagePreviewModal.remove();
    }
    // scrollToBottomButton is now part of container, will be removed with container.innerHTML = ""
    this.container.innerHTML = "";
  }
}
