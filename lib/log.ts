import path from 'path';
import util from 'util';
import { utils } from './utils';
import { datetimeUtils } from './datetimeUtils';

const workdir = process.cwd();
/**
 * 取文件名的短名称
 * 用于缩短日志文件名前缀的函数
 * - 会去掉当前工作目录前缀与扩展名
 * @param  paramFileName 文件名或路径
 * @return 去除当前路径的文件短名
 */
function shortpath(paramFileName: string): string {
    let ff = paramFileName.replace(workdir, '');
    const ext = path.extname(ff);
    const pp = path.dirname(ff);
    const basename = path.basename(ff, ext);

    if (pp === '\\' || pp === '/' || pp === '.') {
        ff = basename;
    } else {
        ff = path.join(pp, basename);
    }

    // 去掉最前面的分隔符
    return ff.replace(/^[/\\]+/, '');
}
/**
 * 生成日志前缀
 * - 如果传入的是一个文件路径（含 / 或 \），会自动缩短（去掉工作目录与扩展名）
 * - 如果传入的是一个普通 tag（如 'my.tag'），会原样保留，不会被当成扩展名截断
 * @param paramFilename 当前的文件名或 tag
 * @param args 其它前缀
 * @return 返回结果
 */
export function logPrefix(paramFilename: string, ...args: unknown[]): unknown[] {
    if (paramFilename === null || paramFilename === undefined) {
        return [...args];
    }
    return [normalizeTag(paramFilename), ...args];
}

/**
 * 把"文件名或tag"规整成日志用的名称
 * - 含路径分隔符的，按文件路径处理，走 shortpath
 * - 不含路径分隔符的，原样返回（避免 'my.tag' 被 path.extname 吃掉 '.tag'）
 * @param paramName 文件名或 tag
 * @return 规整后的名称
 */
function normalizeTag(paramName: string): string {
    if (/[/\\]/.test(paramName)) {
        return shortpath(paramName);
    }
    return paramName;
}

export interface ILog {
    name: string;
    trace(...paramLog: unknown[]): void;
    debug(...paramLog: unknown[]): void;
    /** log级别日志，等同于info */
    log(...paramLog: unknown[]): void;
    info(...paramLog: unknown[]): void;
    error(...paramLog: unknown[]): void;
    warn(...paramLog: unknown[]): void;
    msg(...paramLog: unknown[]): void;
    /** 致命错误日志 */
    fatal(...paramLog: unknown[]): void;
}

/**
 * 控制台日志类
 */
export class LogConsole implements ILog {
    private m_name: string = '';
    /**
     * 控制台日志构造函数
     * @param {string} [paramName=''] tag名称
     */
    public constructor(paramName = '') {
        this.m_name = paramName;
    }

    public get name() {
        return this.m_name;
    }

    public set name(paramName) {
        this.m_name = paramName;
    }

    private buildLog(categoryName: string, level: string, ...data: unknown[]) {
        return `[${categoryName} ${datetimeUtils.nowDateString()} ${level}] ${util.format('', ...data)}`;
    }

    public trace(...paramLog: unknown[]): void {
        // tslint:disable-next-line: no-console
        console.log(this.buildLog(this.name, 'TRACE', ...paramLog));
    }
    public debug(...paramLog: unknown[]) {
        // tslint:disable-next-line: no-console
        console.log(this.buildLog(this.name, 'DEBUG', ...paramLog));
    }
    public log(...paramLog: unknown[]) {
        // tslint:disable-next-line: no-console
        console.log(this.buildLog(this.name, '  LOG', ...paramLog));
    }
    public info(...paramLog: unknown[]) {
        // tslint:disable-next-line: no-console
        console.log(this.buildLog(this.name, ' INFO', ...paramLog));
    }
    public warn(...paramLog: unknown[]) {
        // tslint:disable-next-line: no-console
        console.log(this.buildLog(this.name, ' WARN', ...paramLog));
    }
    public error(...paramLog: unknown[]) {
        // tslint:disable-next-line: no-console
        console.log(this.buildLog(this.name, 'ERROR', ...paramLog));
    }
    public fatal(...paramLog: unknown[]) {
        // tslint:disable-next-line: no-console
        console.log(this.buildLog(this.name, 'FATAL', ...paramLog));
    }
    public msg(...paramLog: unknown[]) {
        // tslint:disable-next-line: no-console
        console.log(this.buildLog(this.name, '  MSG', ...paramLog));
    }
}

let defaultLog: ILog = new LogConsole('default');

/**
 * 日志管理器
 *
 * @class LogManager
 */
class LogManager {
    private m_MapLogger = new Map<string, ILog>();
    private m_createLog: (paramTag: string) => ILog = (paramTag: string) => new LogConsole(paramTag);

    /**
     * 取指定tag的日志
     * @param paramTag 指定的tag
     */
    public getLogger(paramTag: string): ILog {
        if (utils.isString(paramTag) && paramTag.length > 0) {
            let l = this.m_MapLogger.get(paramTag);

            if (utils.isNull(l)) {
                l = this.m_createLog(paramTag);
                this.m_MapLogger.set(paramTag, l);
            }
            return l as ILog;
        } else {
            return defaultLog;
        }
    }
    /** 设置缺省的log */
    public setDefaultLog(paramDefaultLog: ILog) {
        defaultLog = paramDefaultLog;
    }
    /** 设置创建log */
    public setCreateLog(paramCreateLog: (paramTag: string) => ILog) {
        this.m_createLog = paramCreateLog;
    }
}

/**
 * 日志管理器
 */
const logManager = new LogManager();
/**
 * @deprecated 不建议使用，可以直接使用logManager的setCreateLog方法，设置创建函数
 */
export type TGetLoggerFun = (paramTag: string) => ILog;
/**
 * 取日志管理实例
 * @returns 日志管理器
 */
export function GetLogManager() {
    return logManager;
}
/**
 * 取指定tag的log
 * 如果没有这个tag的日志，则创建一个
 * @param paramTag 取指定tag的log，传入文件路径时会自动缩短
 * @return 返回log
 */
let __getLogger = (paramTag: string): ILog => {
    const [prefix] = logPrefix(paramTag);
    return logManager.getLogger(prefix as string);
};
/**
 * 取指定tag的local log（保留原始 tag，不做缩短处理）
 * 如果没有这个tag的日志，则创建一个
 * @param paramTag 取指定tag的log
 * @return 返回log
 */
export function getLocalLogger(paramTag: string): ILog {
    return logManager.getLogger(paramTag);
}

/**
 * 重新设置getLogger
 * - 返回true表示设置成功
 * - 返回false表示paramGetLogger不是一个函数
 * @deprecated 不建议使用，可以直接使用logManager的setCreateLog方法，设置创建函数
 * @param {function} paramGetLogger 新的getLogger函数实现，替换getLogger
 * @return {boolean} 设置结果
 */
export function setGetLogger(paramGetLogger: (paramTag: string) => ILog): boolean {
    if (utils.isFunction(paramGetLogger)) {
        __getLogger = paramGetLogger;
        return true;
    }
    return false;
}

export function getLogger(paramTag: string): ILog {
    return __getLogger(paramTag);
}
