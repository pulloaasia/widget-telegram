import { CustomColors, CustomStyles } from "./types";
export interface ThemeConfig {
    colors: CustomColors;
    styles: CustomStyles;
}
export declare const themes: Record<string, ThemeConfig>;
export declare function getThemeConfig(themeName: string, customColors?: CustomColors, customStyles?: CustomStyles): ThemeConfig;
export declare function generateCSSVariables(config: ThemeConfig): string;
