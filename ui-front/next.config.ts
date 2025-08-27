import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: '/agentV2/general-agent/vibe-coding',
  assetPrefix: '/agentV2/general-agent/vibe-coding',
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
  webpack(config, options) {
    const { isServer } = options;
    config.module.rules.push({
      test: /\.(ogg|mp3|wav|mpe?g)$/i,
      exclude: config.exclude,
      use: [
        {
          loader: require.resolve("url-loader"),
          options: {
            limit: config.inlineImageLimit,
            fallback: require.resolve("file-loader"),
            publicPath: `${config.assetPrefix}/_next/static/images/`,
            outputPath: `${isServer ? "../" : ""}static/images/`,
            name: "[name]-[hash].[ext]",
            esModule: config.esModule || false,
          },
        },
      ],
    });

    return config;
  },
};

export default nextConfig;
