import fs from 'node:fs';
import path from 'node:path';
// 回调关系映射表
const callbackmap: Record<string, ((paramData: unknown) => void)[]> = {};

/** 文件未变时刷新的间隔，单位毫秒 */
const WATCH_INTERVAL = 500;

/**
 * watch指定的js文件，并加载回调
 * 这个主要是用于动态加载
 * @notice 最终的文件名是由 path + file 组成，对于 path 不能使用相对路径
 * @param paramCallback 文件有变化，加载后的回调函数
 * @param paramPath 环境所在的路径 这里一定要填写绝对路径，否则会侦听不了文件的变化
 * @param paramFile 要watch的文件名
 * @param paramWatchOnly true 表示只在文件变化时回调（不立即加载一次）；
 *   false 表示注册后立即回调一次（加载当前内容）
 */
export function watchRequire(paramCallback: (paramData: unknown) => void, paramPath: string, paramFile: string, paramWatchOnly = true): void {
    const realPath = path.join(paramPath, paramFile);

    if (!callbackmap[realPath]) {
        const cbList: ((paramData: unknown) => void)[] = [];
        callbackmap[realPath] = cbList;

        // 注意：这里传入 interval，否则 fs.watchFile 会用默认的轮询间隔
        fs.watchFile(realPath, { interval: WATCH_INTERVAL }, () => {
            // 注意：动态加载被 watch 的模块，必须走 require，不能用 import
            const resolved = require.resolve(realPath);
            delete require.cache[resolved];

            // 变化后所有回调共用一个新加载的模块实例
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const mod = require(resolved);
            const len = cbList.length - 1;

            for (let i = len; 0 <= i; i--) {
                cbList[i](mod);
            }
        });
    }

    callbackmap[realPath].push(paramCallback);
    if (!paramWatchOnly) {
        // 注册时立即加载一次
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        paramCallback(require(require.resolve(realPath)));
    }
}
