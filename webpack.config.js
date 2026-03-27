const path = require("path");

module.exports = {
  entry: "./src/index.ts",
  output: {
    filename: "telegram-widget.js",
    path: path.resolve(__dirname, "dist"),
    library: "TelegramChatWidget",
    libraryTarget: "umd",
    globalObject: "this",
  },
  resolve: {
    extensions: [".ts", ".js"],
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: "ts-loader",
        exclude: /node_modules/,
      },
      {
        test: /\.css$/,
        use: ["style-loader", "css-loader"],
      },
    ],
  },
};
