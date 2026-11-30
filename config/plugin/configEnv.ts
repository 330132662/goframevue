/**
 * 把 public/config.js 里的 %VITE_XXX% 占位符替换为对应环境变量。
 * - dev：中间件拦截 /config.js，改 env 后重启 dev server 生效
 * - build：closeBundle 时替换 dist/config.js（public 目录已由 Vite 复制完成）
 * 这样本地 / 测试线 / 生产线只改各自的 .env 文件，不用改 config.js，也不用切换打包命令。
 */
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import { loadEnv } from 'vite';
import type { Plugin } from 'vite';

// 兜底值：只在某个 mode 连 .env 都没配对应变量时生效
const DEFAULT_ENV: Record<string, string> = {
  VITE_API_DOMAIN: '',
  VITE_API_BASE_URL: 'http://localhost:8606',
};

export default function configEnvPlugin(): Plugin {
  let env = { ...DEFAULT_ENV };
  let mode = 'development';
  let outDir = resolve(process.cwd(), 'dist');

  const replaceEnv = (code: string) => {
    const missing = new Set<string>();
    const result = code.replace(/%(VITE_[A-Z0-9_]+)%/g, (match, key: string) => {
      if (env[key] === undefined) {
        missing.add(key);
        return match; // 保留占位符，便于一眼看出漏配
      }
      return env[key];
    });
    if (missing.size) {
      console.warn(
        `[config-env] 以下变量未在 .env / .env.${mode} 中定义，config.js 将保留占位符: ${[...missing].join(', ')}`
      );
    }
    return result;
  };

  return {
    name: 'goframe-config-env',
    configResolved(config) {
      // mode 决定加载 .env.[mode]；同名变量覆盖 .env 中的共享值
      mode = config.mode;
      env = { ...DEFAULT_ENV, ...loadEnv(mode, config.root, 'VITE_') };
      outDir = resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      const { publicDir } = server.config;
      if (!publicDir) return;
      const file = resolve(publicDir, 'config.js');
      if (!existsSync(file)) return;
      // 先于 Vite 内置 public 静态服务返回替换后的内容
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/config.js') return next();
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(replaceEnv(readFileSync(file, 'utf-8')));
      });
    },
    closeBundle() {
      const file = resolve(outDir, 'config.js');
      if (!existsSync(file)) {
        console.warn(`[config-env] 未找到 ${file}，跳过占位符替换`);
        return;
      }
      writeFileSync(file, replaceEnv(readFileSync(file, 'utf-8')));
    },
  };
}
