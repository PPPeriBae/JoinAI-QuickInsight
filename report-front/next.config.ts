import type { NextConfig } from "next";
import type { Configuration } from "webpack";

const nextConfig: NextConfig = {
  basePath: '/agentV2/general-agent/report',
  assetPrefix: '/agentV2/general-agent/report',
  /* config options here */
  eslint: {
    ignoreDuringBuilds: true,
  },
  devIndicators: {
    buildActivity: false,
    buildActivityPosition: 'bottom-right',
  },
  // 支持独立输出，用于Docker部署
  output: 'standalone',
  // 禁用Google Fonts优化，避免网络依赖
  optimizeFonts: false,
  webpack(config: Configuration, options: { isServer: boolean }) {
    const { isServer } = options;
    config.module?.rules?.push({
      test: /\.(ogg|mp3|wav|mpe?g)$/i,
      exclude: config.exclude,
      use: [
        {
          loader: "url-loader",
          options: {
            limit: (config as any).inlineImageLimit,
            fallback: "file-loader",
            publicPath: `${config.output?.publicPath || '/agentV2/general-agent/report'}/_next/static/images/`,
            outputPath: `${isServer ? "../" : ""}static/images/`,
            name: "[name]-[hash].[ext]",
            esModule: (config as any).esModule || false,
          },
        },
      ],
    });

    return config;
  },
};

export default nextConfig;

