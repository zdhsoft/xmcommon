import _ from 'lodash';
import fs from 'node:fs';
import path from 'node:path';
import { MemorySize, error_common } from './constant';
import { XCommonRet } from './common_ret';

/** 日期偏移值，主要用于测试 */
let DateTimeOffset = 0;

/**
 * 检查对象属性结果，枚举
 */
export enum EnumCheckObjectCode {
    /** code = 0 表示完全符合，否则存在问题 */
    TotallySuitable = 0,
    /** code = -1 表示paramDestObject不是object对象 */
    DestIsNotObject = -1,
    /** code = -2 表示paramSimpleObject不是object对象 */
    SampleIsNotObject = -2,
    /** code = 1 表示缺少必要的属性 */
    MissAttrib = 1,
}
/**
 * 检查对象属性结果
 */
export interface ICheckObjectResult {
    /**  检查对象属性结果，枚举 */
    code: EnumCheckObjectCode;
    /** 多余属性名称列表 */
    extra: string[];
    /** 缺少的属性名称列表 */
    lack: string[];
}

/**
 * 分页信息
 * - 主要用于mysql的分页请求处理
 */
export interface IPageInfo {
    /** 开始下标 从0开始 */
    start: number;
    /** 取几条记录 最小1，最大1000 */
    length: number;
    /** 第几页，从1开始 */
    page: number;
    /** 每页的记录数，等同于length */
    pageSize: number;
}

/**
 * 常用工具类
 * - 这里会提供一组类静态成员的方法
 */
export class utils {
    /**
     * 取当前utils的版本号
     * - 注意：这里是硬编码的版本号，必须与 package.json 的 version 保持一致
     * @deprecated 无实际使用意义，请直接从 package.json 读取版本号
     * @return 当前utils版本号字符串
     */
    public static version(): string {
        return 'utils 2.0';
    }
    /**
     * 取调用堆栈
     * @static
     * @return 调用堆栈列表
     */
    public static GetStack(): NodeJS.CallSite[] {
        const orig = Error.prepareStackTrace;
        Error.prepareStackTrace = (__, paramStack) => {
            return paramStack;
        };
        const err = new Error();
        Error.captureStackTrace(err);
        const stack = err.stack as unknown as NodeJS.CallSite[];
        Error.prepareStackTrace = orig; // 恢复
        return stack;
    }

    /**
     * 取当前调用所在的文件名
     * @static
     * @param paramStack 调用堆栈列表
     * @return 返回的文件名
     */
    public static GetFileNameByStack(paramStack: NodeJS.CallSite[]): string | null {
        if (Array.isArray(paramStack) && paramStack.length > 1) {
            return paramStack[1].getFileName();
        } else {
            return null;
        }
    }
    /**
     * 取当前调用所在的行号
     * @static
     * @param paramStack 调用堆栈列表
     * @return 返回的行号
     */
    public static GetLineNumberByStack(paramStack: NodeJS.CallSite[]): number | null {
        if (Array.isArray(paramStack) && paramStack.length > 1) {
            return paramStack[1].getLineNumber();
        } else {
            return null;
        }
    }

    /**
     * 取当前调用所在的列
     * @static
     * @param paramStack 调用堆栈列表
     * @return 返回的列
     */
    public static GetColumnNumberByStack(paramStack: NodeJS.CallSite[]): number | null {
        if (Array.isArray(paramStack) && paramStack.length > 1) {
            return paramStack[1].getColumnNumber();
        } else {
            return null;
        }
    }

    /**
     * 取当前调用堆栈信息（即调用本函数的那个函数所在的位置）
     * @static
     * @return 当前的栈信息
     */
    public static GetStackInfo(): NodeJS.CallSite | null {
        const stackList = this.GetStack();
        // [0] 是 GetStack，[1] 是 GetStackInfo 自己，[2] 才是真正的调用者
        if (Array.isArray(stackList) && stackList.length >= 3) {
            return stackList[2];
        } else {
            return null;
        }
    }

    /**
     * 将src的属性复制到dest,只要用for in能够访问到的，都需要复制
     * @param paramDest     接收属的目标
     * @param paramSrc      定义属性的目标
     */
    public static dataAssign(paramDest: unknown, paramSrc: object): void {
        for (const k in paramSrc) {
            (paramDest as Record<string, unknown>)[k] = (paramSrc as Record<string, unknown>)[k];
        }
    }

    /**
     * 检查对象的属性，是否符合要求
     * - extra 表示是多余的属性，lack 表示是缺少的数据
     * - 是否"缺少"以参考对象中该属性是否被定义（!== undefined）为准，不看它的值是否为真
     * @static
     * @param paramDestObject 被检查的属性
     * @param paramSimpleObject 参考属性
     * @return 返回结果
     * - code = EnumCheckObjectCode.TotallySuitable: 0 表示完全符合，否则存在问题
     * - code = EnumCheckObjectCode.DestIsNotObject:-1 表示paramDestObject不是object对象
     * - code = EnumCheckObjectCode.SampleIsNotObject:-2 表示paramSimpleObject不是object对象
     * - code = EnumCheckObjectCode.MissAttrib:1 表示缺少必要的属性
     */
    public static checkObjectProperty(paramDestObject: unknown, paramSimpleObject: unknown): ICheckObjectResult {
        const ret: ICheckObjectResult = {
            code: EnumCheckObjectCode.TotallySuitable,
            extra: [],
            lack: [],
        };

        // 注意：数组和函数也能通过 _.isObject，这里要求真正的普通对象
        if (!this.isPlainObject(paramDestObject)) {
            ret.code = EnumCheckObjectCode.DestIsNotObject;
            return ret;
        }

        if (!this.isPlainObject(paramSimpleObject)) {
            ret.code = EnumCheckObjectCode.SampleIsNotObject;
            return ret;
        }

        for (const k in paramDestObject as Record<string, unknown>) {
            const kk = (paramSimpleObject as Record<string, unknown>)[k];
            if (kk === undefined) {
                ret.extra.push(k);
            }
        }

        for (const k in paramSimpleObject as Record<string, unknown>) {
            const v = (paramSimpleObject as Record<string, unknown>)[k];
            const kk = (paramDestObject as Record<string, unknown>)[k];
            // 只要参考对象里定义了这个属性（哪怕是 0、''、false），目标对象就必须也有
            if (v !== undefined && kk === undefined) {
                ret.lack.push(k);
            }
        }

        if (ret.lack.length > 0) {
            ret.code = EnumCheckObjectCode.MissAttrib;
        }
        return ret;
    }

    /**
     * 判断指定的参数，是否是字符串类型
     * @static
     * @param paramV 被检查的对象
     * @return 是字符串对象，则返回true,否则返回false
     */
    public static isString = _.isString;
    /**
     * 判断指定的参数是否为 null 或 undefined
     * - 当参数为null或undefined时，返回true
     * @static
     * @param paramV 被检查的对象
     * @return 如果是，则返回true,否则返回false
     */
    public static isNull(paramV: unknown): boolean {
        return paramV === undefined || paramV === null;
    }
    /**
     * 判断指定的参数，是否是function
     * @static
     * @param paramV 被检查的对象
     * @return 如果是，则返回true,否则返回false
     */
    public static isFunction = _.isFunction;

    /**
     * 检查指定的参数，是否是整数
     * @static
     * @param paramV 被检查的对象
     * @return 如果是，则返回true,否则返回false
     */
    public static isInteger = Number.isInteger;

    /**
     * 检查指定的参数，是否是安全整数
     * - 即该整数能被 JS 精确表示（在 ±2^53-1 范围内）
     * @static
     * @param paramV 被检查的对象
     * @return 如果是，则返回true,否则返回false
     */
    public static isSafeInteger = Number.isSafeInteger;

    /**
     * 检查指定的参数，是否是数组
     * @static
     * @param paramV 被检查的对象
     * @return 如果是，则返回true,否则返回false
     */
    public static isArray = Array.isArray;
    /**
     * 检查指定的参数，是否是number
     * - 注意：lodash 的实现下 NaN 也返回 true
     * @static
     * @param paramV 被检查的对象
     * @return 如果是，则返回true,否则返回false
     */
    public static isNumber = _.isNumber;

    /**
     * 判断指定的参数，是否是Object
     * - 注意：lodash 的实现下数组和函数也返回 true，如果需要"真正的对象"请用 isPlainObject
     * @static
     * @param paramV 被检查的对象
     * @return 如果是，则返回true,否则返回false
     */
    public static isObject = _.isObject;
    /**
     * 判断指定的参数，是否是普通对象（{}或 new Object() 创建的对象）
     * - 数组、函数、Map、Set、Date 等都返回 false
     * @param paramV 被检查的对象
     * @return 如果是，则返回true,否则返回false
     */
    public static isPlainObject(paramV: unknown): boolean {
        if (this.isNull(paramV)) {
            return false;
        }
        const proto = Object.getPrototypeOf(paramV);
        // Object.create(null) 的对象没有原型，也视为普通对象
        return proto === Object.prototype || proto === null;
    }
    /**
     * 检查指定的参数，是否是不是 null 或 undefined 的类对象
     * - 检查 `paramV` 是否类似于对象。 如果一个值不是“null”并且具有“object”的“typeof”结果，则它是类对象的。
     * @from lodash
     * @param paramV 被检查的对象
     * @returns 如果是，则返回true,否则返回false
     */
    public static isObjectLike = _.isObjectLike;
    /**
     * 判断指定的参数，
     * - 当参数不为null且不为undefined时，返回true isNull的反函数
     * @static
     * @param paramV 被检查的对象
     * @return 如果是，则返回true,否则返回false
     */
    public static isNotNull(paramV: unknown): boolean {
        return !(paramV === null || paramV === undefined);
    }

    /**
     * 检查指定的对象,是不是字符串并且不为空串
     * @static
     * @param paramV 被检查的对象
     * @return 检查结果 true表示是,false表示不是
     */
    public static isNotNullOrEmptyString(paramV: unknown): boolean {
        const r = _.isString(paramV);
        if (r) {
            return (paramV as string).length > 0;
        }
        return false;
    }

    public static isDate = _.isDate;
    public static isRegExp = _.isRegExp;
    public static isError = _.isError;
    public static isNaN = Number.isNaN;
    public static isFinite = Number.isFinite;
    public static isBoolean = _.isBoolean;
    public static isSymbol = _.isSymbol;
    public static isMap = _.isMap;
    public static isSet = _.isSet;
    public static isBuffer = Buffer.isBuffer;
    public static isEqual = _.isEqual;

    /**
     * 检查对象是不是"真正的空"（最轻量的一层判断）
     * - undefined、null、''、NaN 时返回 true
     * - 注意：0、false、[]、{} 都返回 false
     * @from thinkjs 从thinkjs借鉴过来的函数
     * @param paramV 被检查的值
     * @return true 表示为空
     */
    public static isTrueEmpty(paramV: unknown): boolean {
        if (paramV === undefined || paramV === null || paramV === '') return true;
        return Number.isNaN(paramV);
    }
    /**
     * 检查对象是不是空
     * - null, undefined, '', {}, false, 无效日期, 0, [], 空的Map/Set/Buffer, NaN 都视为空
     * - 正则、Error、function 永远视为非空
     * @from thinkjs 从thinkjs借鉴过来的函数
     * @param paramV 被检查的值
     * @return true 表示为空
     */
    public static isEmpty(paramV: unknown): boolean {
        if (this.isTrueEmpty(paramV)) {
            return true;
        } else if (this.isRegExp(paramV)) {
            return false;
        } else if (this.isDate(paramV)) {
            return this.isNaN((paramV as Date).getTime());
        } else if (Array.isArray(paramV)) {
            return paramV.length === 0;
        } else if (this.isString(paramV)) {
            return paramV.length === 0;
        } else if (this.isNumber(paramV)) {
            return paramV === 0;
        } else if (this.isBoolean(paramV)) {
            return paramV === false;
        } else if (this.isError(paramV)) {
            return false;
        } else if (this.isMap(paramV)) {
            // Map 没有可枚举的自有属性，必须用 size 判断
            return (paramV as Map<unknown, unknown>).size === 0;
        } else if (this.isSet(paramV)) {
            // Set 同理
            return (paramV as Set<unknown>).size === 0;
        } else if (this.isFunction(paramV)) {
            // 函数是有"能力"的，不能当成空
            return false;
        } else if (this.isObjectLike(paramV)) {
            return Object.keys(paramV as object).length === 0;
        } else if (this.isNaN(paramV)) {
            return true;
        }
        return false;
    }

    /**
     * 异步调用函数,注意：要求第一个参数回调函数
     * - 传入的函数要求是这样的  function (callback, arg1, arg2, ...), 第一个入参是回调函数;
     * @static
     * @param paramFunc 要调用的函数
     * @param args 要调用的参数
     * @return 返回回调函数的处理结果列表
     */
    // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
    public static async WaitFunction<T = unknown[]>(paramFunc: Function, ...args: unknown[]): Promise<T> {
        return new Promise(resolve => {
            paramFunc(
                (...result: unknown[]) => {
                    resolve(result as unknown as T);
                },
                ...args,
            );
        });
    }

    /**
     * 异步调用函数,注意：
     * - 传入的函数要求是这样的  function (arg1, arg2, ..., callback), 最后一个入参是回调函数;
     * - 这个函数和WaitFunction主要的区别是：传入函数的回调，是放到最后面的，而WaitFunction则要求是第一个参数
     *
     * @static
     * @param paramFunc 要调用的函数
     * @param args 要传给函数的参数数组
     * @return 返回回调函数的处理结果列表
     */
    // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
    public static async WaitFunctionEx<T = unknown[]>(paramFunc: Function, ...args: unknown[]): Promise<T> {
        return new Promise(resolve => {
            paramFunc(...args, (...result: unknown[]) => {
                resolve(result as unknown as T);
            });
        });
    }

    /**
     *  异步调用类成员函数,注意：要求第一个参数回调函数,
     *  - @see WaitFunction
     *  -  传入的函数要求是这样的  paramObject.function(callback, arg1, arg2, ...), 第一个入参是回调函数;
     * @static
     * @param paramObject 要调用函数的对象实例
     * @param paramFunctionName 要调用的函数名称
     * @param args 要调用的参数
     * @return 返回回调函数的传入参数列表
     */
    public static async WaitClassFunction<T = unknown[]>(paramObject: unknown, paramFunctionName: string, ...args: unknown[]): Promise<T> {
        return new Promise(resolve => {
            const target = paramObject as Record<string, (...paramArgs: unknown[]) => void>;
            target[paramFunctionName](
                (...result: unknown[]) => {
                    resolve(result as unknown as T);
                },
                ...args,
            );
        });
    }

    /**
     *  异步调用类成员函数,注意：要求最后一个参数回调函数
     * - @see WaitFunctionEx
     * - 传入的函数要求是这样的  paramObject.function(arg1, arg2, ..., callback), 最后一个入参是回调函数;
     * @static
     * @param paramObject 要调用函数的对象实例
     * @param paramFunctionName 要调用的函数名称
     * @param args 要调用的参数
     * @return 返回回调函数的传入参数列表
     */
    public static async WaitClassFunctionEx<T = unknown[]>(paramObject: unknown, paramFunctionName: string, ...args: unknown[]): Promise<T> {
        return new Promise(resolve => {
            const target = paramObject as Record<string, (...paramArgs: unknown[]) => void>;
            target[paramFunctionName](...args, (...result: unknown[]) => {
                resolve(result as unknown as T);
            });
        });
    }

    /**
     * 设置DateTimeOffset值
     * @static
     * @param datetime_offset 要偏移的时间，单位毫秒数
     * @return 返回
     * - true 表示设置成功，
     * - false 表示设置失败，指传入的参数不是有效的整数
     */
    public static SetDateTimeOffset(datetime_offset: number): boolean {
        if (Number.isInteger(datetime_offset)) {
            DateTimeOffset = datetime_offset;
            return true;
        } else {
            return false;
        }
    }
    /**
     * 取当前时间，会加上datetime_offset的值
     * - 会加手动设置的DateTimeOffset值
     * - 使用这个方法，主要是为了方便调试一些调整日期时间的计算
     * @return 当前时间戳
     */
    public static GetDateTimeNow(): number {
        return Date.now() + DateTimeOffset;
    }
    /**
     * 取当前时间戳
     * @return 当前时间戳
     */
    public static GetCurrNow(): number {
        return Date.now();
    }

    /**
     * 取当前时间的偏移时间
     */
    public static GetDateTimeOffset(): number {
        return DateTimeOffset;
    }

    /**
     * 格式化显示容量
     * - 非整数会先做处理：字符串按整数解析、number 四舍五入、其它视为0
     * - 非有限数（NaN、Infinity）和负数一律返回 "0"
     * @static
     * @param paramBytes 要格式化的字节数
     * @return  格式化的字符串，如 1.00KB、1.50MB
     */
    public static formatMemory(paramBytes: number): string {
        let bytes = paramBytes;

        // 检查当前传入的值，是不是整数
        if (!this.isInteger(bytes)) {
            // 如果不是整数，则做相应的处理
            if (this.isString(bytes)) {
                // 如果是字符串，则尝试将字符串转换成整数
                bytes = this.ToInteger(bytes as unknown as string, 0);
            } else if (this.isNumber(bytes)) {
                // 如果是number，则四舍五入，转换为整数
                bytes = Math.round(bytes);
            } else {
                // 其它值，则视为0
                bytes = 0;
            }
        }

        // NaN、Infinity、负数都没有合理的容量含义，统一按 0 处理
        if (!Number.isFinite(bytes) || bytes < 0) {
            bytes = 0;
        }

        if (bytes < MemorySize.K) {
            return bytes.toString(10);
        } else if (bytes < MemorySize.M) {
            // 小于1M，用KB显示
            return (bytes / MemorySize.K).toFixed(2) + 'KB';
        } else if (bytes < MemorySize.G) {
            // 小于1G，用MB显示
            return (bytes / MemorySize.M).toFixed(2) + 'MB';
        } else if (bytes < MemorySize.T) {
            // 小于1T，用GB显示
            return (bytes / MemorySize.G).toFixed(2) + 'GB';
        } else if (bytes < MemorySize.P) {
            // 小于1P，用TB显示
            return (bytes / MemorySize.T).toFixed(2) + 'TB';
        } else {
            // 1P及以上，用PB显示
            return (bytes / MemorySize.P).toFixed(2) + 'PB';
        }
    }
    /**
     * 休眠指定的毫秒数
     * - 这个函数仅用于async函数，并使用await才会有效
     * @param paramT 要休眠的时长
     * @return 无返回值
     */
    public static async sleep(paramT: number): Promise<void> {
        await this.WaitFunction(setTimeout, paramT);
    }

    /**
     * 将paramObject的key和values分别变成两个数组
     * - 注意：这里使用系统默认的方法，替代实现了
     * - 现在可以用javascript自带的Object.keys和Object.values替代，不需要该函数了
     * @param paramObject 参数表
     * @return 返回的结果
     */
    public static keyValues(paramObject: unknown): { keys: string[]; values: unknown[] } {
        return {
            keys: Object.keys(paramObject as Record<string, unknown>),
            values: Object.values(paramObject as Record<string, unknown>),
        };
    }

    /**
     * 格式化数字显示方式
     * 用法
     * - 这个是从网上找的代码，参考自下面的地址
     * - formatNumber(12345.999,'#,##0.00') => '12,345.99'
     * - formatNumber(12345.999,'#,##0.##') => '12,345.99'
     * - formatNumber(123,'000000')        => '000123'
     * - formatNumber(1234.5,'#,##0')      => '1,234'
     * @static
     * @param paramNumber 要格式化的数字
     * @param paramPattern 模式：'#'表示该位有数字才显示，'0'表示该位没有数字时补0，','表示千分位
     * @return 格式化后的字符串，参数不是有效数字时返回空串
     * @see https://blog.csdn.net/chelen_jak/article/details/87935993
     */
    public static formatNumber(paramNumber: number, paramPattern: string): string {
        if (!Number.isFinite(paramNumber) || !this.isString(paramPattern)) {
            // NaN、Infinity、非字符串模式都格式化不出来
            return '';
        }
        const n = paramNumber < 0 ? -paramNumber : paramNumber;
        const negative = paramNumber < 0 ? '-' : '';
        const strArr = n.toString().split('.');
        const fmtArr = paramPattern.split('.');

        let str = strArr[0];
        let fmt = fmtArr[0];

        // 用于返回的字符串
        let retString = '';
        let i = str.length - 1;
        let comma = false;

        for (let f = fmt.length - 1; f >= 0; f--) {
            switch (fmt.charAt(f)) {
                case '#':
                    if (i >= 0) {
                        retString = str.charAt(i) + retString;
                        i--;
                    }
                    break;
                case '0':
                    if (i >= 0) {
                        retString = str.charAt(i) + retString;
                        i--;
                    } else {
                        retString = '0' + retString;
                    }
                    break;
                case ',':
                    comma = true;
                    retString = ',' + retString;
                    break;
                default:
                    // 模式里的其它字符原样保留（如货币符号）
                    retString = fmt.charAt(f) + retString;
                    break;
            }
        }
        if (i >= 0) {
            if (comma) {
                // 模式位数不够，把剩余的数字按 3 位一组补上千分位
                const l = str.length;
                for (; i >= 0; i--) {
                    retString = str.charAt(i) + retString;
                    if (i > 0 && (l - i) % 3 === 0) retString = ',' + retString;
                }
            } else {
                retString = str.substring(0, i + 1) + retString;
            }
        }

        retString = retString + '.';

        str = strArr.length > 1 ? strArr[1] : '';
        fmt = fmtArr.length > 1 ? fmtArr[1] : '';
        i = 0;
        for (let f = 0; f < fmt.length; f++) {
            switch (fmt.charAt(f)) {
                case '#':
                    if (i < str.length) {
                        retString += str.charAt(i);
                        i++;
                    }
                    break;
                case '0':
                    if (i < str.length) {
                        retString += str.charAt(i);
                        i++;
                    } else {
                        retString += '0';
                    }
                    break;
                default:
                    // 模式里的其它字符原样保留
                    retString += fmt.charAt(f);
                    break;
            }
        }
        return negative + retString.replace(/^,+/, '').replace(/\.$/, '');
    }
    /**
     * 将指定的内容，转换为整数，如果转换失败，则用缺省值
     * - 固定按 10 进制解析，避免 "0x10" 被当成 16、"010" 被当成 8
     * @param paramSrcInteger 要被转换为整数的字符串
     * @param paramDefault 缺省值 = 0
     * @return 转换后的整数
     */
    public static ToInteger(paramSrcInteger: string, paramDefault = 0): number {
        let n = Number.parseInt(paramSrcInteger, 10);
        if (Number.isNaN(n)) {
            n = paramDefault;
        }
        return n;
    }
    /**
     * 将指定的内容，转换为数字，如果转换失败，则用缺省值
     * @param paramSrcNumber 要被转换为数字的字符串
     * @param paramDefault 缺省值 = 0
     * @return 转换后的浮点数
     */
    public static ToFloat(paramSrcNumber: string, paramDefault = 0): number {
        let n = Number.parseFloat(paramSrcNumber);
        if (Number.isNaN(n)) {
            n = paramDefault;
        }
        return n;
    }
    /**
     * 将字符串转换为json，如果出错返回undefined
     * 这个主要的做是，对异常做了处理，减少其它地方对异常处理的问题。
     * @param paramJsonString Json格式的字符串
     * @return 转换后的对象
     */
    public static JsonParse<T = object>(paramJsonString: string): T | undefined {
        try {
            return JSON.parse(paramJsonString);
        } catch (e) {
            //
        }
        return undefined;
    }
    /**
     * 原路径移动到新路径
     * - 注：在windows下面，C盘或非同盘符的文件是改不了名的
     * - 这个函数是调用fs的rename异步回调的版本，还有一个版本是同步版本 fs.renameSync
     * @param paramOldFilename
     * @param paramNewFilename
     * @return  移动结果
     *  - ret = true 表示移动成功
     *  - ret = false 表示移动失败
     *  - errInfo 出错信息
     */
    public static async renameFile(paramOldFilename: string, paramNewFilename: string): Promise<{ ret: boolean; errInfo: string }> {
        const [error] = await this.WaitClassFunctionEx(fs, 'rename', paramOldFilename, paramNewFilename);
        if (utils.isNull(error)) {
            return {
                ret: true,
                errInfo: '',
            };
        } else {
            return {
                ret: false,
                errInfo: `rename file fail: ${paramOldFilename}=>${paramNewFilename}: err=${JSON.stringify(error)}`,
            };
        }
    }

    /**
     * 创建目录
     * - 注意，请用绝对路径
     * @param paramPath 要创建的目录,支持多层级创建
     * @param paramMode 创建后，目录的权限，默认为0o777，参加linux的权限定义
     * @return 返回创建结果，只会返回成功失败
     */
    public static mkdirsSync(paramPath: string, paramMode = 0o777): boolean {
        return this.mkdirsSyncEx(paramPath, paramMode).ret;
    }
    /**
     * 检查指定的文件或目录，是否存在
     * @param paramFullPath 被检查的文件名或路径名
     * @deprecated 请用fileExistsSync
     * @return 检查结果
     *  - true 表示存在
     *  - false 表示不存在
     */
    public static fileExists(paramFullPath: string): boolean {
        return fs.existsSync(paramFullPath);
    }
    /**
     * 检查指定的文件或目录，是否存在
     * @param paramFullPath 被检查的文件名或路径名
     * @return 检查结果
     *  - true 表示存在
     *  - false 表示不存在
     */
    public static fileExistsSync(paramFullPath: string): boolean {
        return fs.existsSync(paramFullPath);
    }

    /**
     * 判断指定路径是不是目录
     * - 路径不存在时返回 false，不会抛异常
     * @param paramFullPath 被检查的文件名或路径名
     * @return 检查结果
     *  - true 表示是
     *  - false 表示不是（或不存在）
     */
    public static isDirSync(paramFullPath: string): boolean {
        try {
            if (!fs.existsSync(paramFullPath)) {
                return false;
            }
            return fs.statSync(paramFullPath).isDirectory();
        } catch (e) {
            return false;
        }
    }
    /**
     * 判断指定路径是不是文件
     * - 路径不存在时返回 false，不会抛异常
     * @param paramFullPath 被检查的文件名或路径名
     * @return 检查结果
     *  - true 表示是
     *  - false 表示不是（或不存在）
     */
    public static isFileSync(paramFullPath: string): boolean {
        try {
            if (!fs.existsSync(paramFullPath)) {
                return false;
            }
            return fs.statSync(paramFullPath).isFile();
        } catch (e) {
            return false;
        }
    }

    /**
     * 创建目录
     * - 注意，请用绝对路径， 这里会返回具体的错误信息
     * @param paramPath 要创建的目录,支持多层级创建
     * @param paramMode 创建后，目录的权限，默认为0o777
     * @return 返回创建结果，只会返回成功失败
     *  - ret = true 表示创建成功
     *  - ret = false 表示创建失败 ，msg为错误信息
     */
    public static mkdirsSyncEx(paramPath: string, paramMode = 0o777): { ret: boolean; msg: string } {
        const r = {
            ret: false,
            msg: '',
        };
        try {
            if (!fs.existsSync(paramPath)) {
                let pathTemp: string;
                paramPath.split(/[/\\]/).forEach(dirName => {
                    // 这里指用/ 或\ 都可以分隔目录  如  linux的/usr/local/services   和windows的 d:\temp\aaaa
                    if (pathTemp) {
                        pathTemp = path.join(pathTemp, dirName);
                    } else {
                        if (dirName === '') {
                            pathTemp = path.sep;
                        } else {
                            pathTemp = dirName;
                        }
                    }
                    if (!fs.existsSync(pathTemp)) {
                        fs.mkdirSync(pathTemp, paramMode);
                    }
                });
            }
            r.ret = true;
            return r;
        } catch (e) {
            r.ret = false;
            r.msg = 'create director fail! path=' + paramPath + ' errorMsg:' + e;
            return r;
        }
    }

    /**
     * 将一个比值（小数或字符串）按百分比四舍五入
     * - 返回的是"百分比数值"，如入参 12.3456 返回 1234.56（即 12.3456% 这个量级）
     * - 精度到 0.01%，超出部分四舍五入
     * - null、undefined、非数字、NaN 都返回 0
     * - 数字与字符串会得到一致的结果，例如 roundPercentage(12.3456) 与 roundPercentage('12.3456') 都是 1234.56
     * @param paramValue 百分比的值
     * @return round后的值
     */
    public static roundPercentage(paramValue: number | string): number {
        /** 最小保留的位数 */
        const minNumber = 1000000;
        /** 精度 */
        const PercentNumber = 100;

        if (paramValue === null || paramValue === undefined) {
            return 0;
        }
        let v: number;
        if (this.isString(paramValue)) {
            v = Number.parseFloat(paramValue as string);
        } else if (this.isNumber(paramValue)) {
            v = paramValue as number;
        } else {
            // 不是指定类型，视为0
            return 0;
        }
        if (!Number.isFinite(v)) {
            return 0;
        }
        v *= minNumber;
        return Math.round(v) / (minNumber / PercentNumber);
    }
    /**
     * 将数字转换为百分比的字符串
     * - 精确到 0.01%
     * - 与 roundPercentage 一样，入参是"比值"，例如 0.1234 返回 '12.34%'
     * @param paramValue 要格式化的值
     * @return 格式化的百分比字符串，null 或 undefined 返回 '0%'
     */
    public static formatPercentage(paramValue: number | string): string {
        return this.roundPercentage(paramValue).toString() + '%';
    }

    /**
     * 解析参数列表
     * - 一般指通过程序启动，传入的参数
     * - 对于参数中 -或--开始的，视为参数名，后面紧跟的是参数值
     * - 如果参数名后面紧跟的又是另一个参数名（或已经没有后续参数），则把这个参数记为 true
     * - 支持 --name=value 的写法
     *
     * @param paramArgs 参数列表
     *
     * @return
     * - _ 是未能识别的参数数组，
     * - args 是识别后的参数对象
     * @example
     * options(['--debug', '--port', '8080', 'a.txt'])
     * // => { _: ['a.txt'], args: { debug: true, port: '8080' } }
     */
    public static options(paramArgs: string[]): { _: string[]; args: Record<string, unknown> } {
        /**
         * 取参数名称
         * - 支持 --name=value 的写法，此时 value 会被单独取出来
         * @param paramArg 要解析的参数
         * @return 处理结果
         */
        function GetArgsName(paramArg: string): { isArg: boolean; argName: string; argValue: string | undefined; argOri: string } {
            const localRet: { isArg: boolean; argName: string; argValue: string | undefined; argOri: string } = {
                isArg: false,
                argName: '',
                argValue: undefined,
                argOri: paramArg,
            };

            let strName: string;
            if (paramArg.substring(0, 2) === '--') {
                // 如果是前缀--
                strName = paramArg.substring(2).trim();
            } else if (paramArg.substring(0, 1) === '-') {
                // 如果是前缀-
                strName = paramArg.substring(1).trim();
            } else {
                return localRet;
            }
            if (strName.length === 0) {
                return localRet;
            }
            // 支持 --name=value
            const eqIndex = strName.indexOf('=');
            if (eqIndex >= 0) {
                localRet.argValue = strName.substring(eqIndex + 1);
                strName = strName.substring(0, eqIndex).trim();
                if (strName.length === 0) {
                    // 形如 "=" 或 "--=1" 的，不认为是合法参数名
                    return localRet;
                }
            }
            localRet.isArg = true;
            localRet.argName = strName;
            return localRet;
        }

        const ret = { _: [] as string[], args: {} as Record<string, unknown> };

        let args = paramArgs || [];
        if (!Array.isArray(args)) {
            args = [args];
        }

        const argPre = {
            is: false, // 是否存在前缀
            argName: '', // 前缀的名称
            argOri: '', // 原始参数
        };

        /**
         * 把当前挂起的参数结束掉
         * - 没有取到值（后面紧跟的又是参数名，或已经到末尾）时记为 true
         */
        function flushArgPre(paramValue?: unknown) {
            if (argPre.is) {
                ret.args[argPre.argName] = paramValue === undefined ? true : paramValue;
            }
            argPre.is = false;
            argPre.argName = '';
            argPre.argOri = '';
        }

        for (let i = 0; i < args.length; i++) {
            let arg = args[i];
            const isString = utils.isString(arg); // 判断是否是字符串
            if (isString) {
                arg = (arg as string).trim();
            }

            if (!isString) {
                // 非字符串值，直接作为上一个参数的值
                if (argPre.is) {
                    flushArgPre(arg);
                } else {
                    ret._.push(arg);
                }
                continue;
            }

            const p = GetArgsName(arg as string);
            if (p.isArg) {
                // 遇到新的参数名，先把上一个参数结束掉（没有值则记为 true）
                flushArgPre();
                if (p.argValue !== undefined) {
                    // --name=value 形式，直接落值
                    ret.args[p.argName] = p.argValue;
                } else {
                    argPre.is = true;
                    argPre.argName = p.argName;
                    argPre.argOri = p.argOri;
                }
            } else if (argPre.is) {
                // 普通字符串，作为上一个参数的值
                flushArgPre(arg);
            } else {
                ret._.push(arg);
            }
        }

        // 如果存在前缀，但是，没有值，则记为 true
        flushArgPre();
        return ret;
    }

    /**
     * 检查value是否是字符串，不是则返回缺省值
     * @param paramValue 被检查的值
     * @param paramDefault 缺省值
     * @returns
     */
    public static stringOpts(paramValue: unknown, paramDefault: string): string {
        return _.isString(paramValue) ? (paramValue as string) : paramDefault;
    }
    /**
     * 检查value是否是整数，不是则返回缺省值
     * @param paramValue 被检查的值
     * @param paramDefault 缺省值
     * @returns
     */
    public static intOpts(paramValue: unknown, paramDefault: number): number {
        return Number.isInteger(paramValue) ? (paramValue as number) : paramDefault;
    }
    /**
     * 检查value是否是数字，不是则返回缺省值
     * @param paramValue 被检查的值
     * @param paramDefault 缺省值
     * @returns
     */
    public static numberOpts(paramValue: unknown, paramDefault: number): number {
        return _.isNumber(paramValue) ? (paramValue as number) : paramDefault;
    }
    /**
     * 检查value是否是boolean，不是则返回缺省值
     * @param paramValue 被检查的值
     * @param paramDefault 缺省值
     * @returns
     */
    public static boolOpts(paramValue: unknown, paramDefault: boolean): boolean {
        return _.isBoolean(paramValue) ? (paramValue as boolean) : paramDefault;
    }
    /**
     * 检查value是否是对象，不是则返回缺省值
     * - 注意：以 isPlainObject 判断，数组、函数、Date 等都不会被当作对象
     * @param paramValue 被检查的值
     * @param paramDefault 缺省值
     * @returns 检查通过返回原值，否则返回缺省值
     */
    public static objectOpts(paramValue: unknown, paramDefault: unknown): unknown {
        return _.isPlainObject(paramValue) ? paramValue : paramDefault;
    }
    /**
     * 随机一个 [0, MAX_SAFE_INTEGER] 之间的整数
     * - 两端是有偏的（Math.random 只覆盖 [0,1)），随机性要求高的场景不要用
     * @return 随机整数
     */
    public static randomInteger(): number {
        return Math.floor(Math.random() * (Number.MAX_SAFE_INTEGER + 1));
    }
    /**
     * 随机一个 [0, paramMaxInteger - 1] 之间的整数
     *
     * @param  paramMaxInteger 大于1的整数  注： 这里不会检查这个参数的有效性
     * @return 随机整数，参数非法时返回 0
     */
    public static randomScope(paramMaxInteger: number): number {
        if (!Number.isSafeInteger(paramMaxInteger) || paramMaxInteger <= 0) {
            // 参数非法时，不能用取模，否则会得到 NaN
            return 0;
        }
        return this.randomInteger() % paramMaxInteger;
    }
    /**
     * 随机一个指定最大值和最小值范围的整数
     * - paramMin 大于 paramMax 时，会自动交换两者
     * @param paramMin 大于等于0的整数 注： 这里不会检查这个参数的有效性
     * @param paramMax 大于1的整数 注： 这里不会检查这个参数的有效性
     * @return number 随机整数，参数非法时返回 0
     */
    public static randomBetween(paramMin: number, paramMax: number): number {
        if (!Number.isSafeInteger(paramMin) || !Number.isSafeInteger(paramMax)) {
            return 0;
        }
        let min = paramMin;
        let max = paramMax;
        if (min > max) {
            // 参数顺序反了，这里直接交换，避免算出奇怪的负数
            [min, max] = [max, min];
        }
        return this.randomScope(max - min + 1) + min;
    }
    /**
     * 限制字符串的长度，超过则自动截取，如果传入字符串为null或undefined,则返回缺省字符串
     * - 传入的不是字符串（如数字）会先转成字符串，与 notNullEmptyString 保持一致
     * @param paramString 要检查的字符串
     * @param paramMaxLength 最大字符数，不传或非整数则不截取
     * @param paramDefault 缺省字符串
     */
    public static limitString(paramString: string, paramMaxLength?: number, paramDefault = ''): string {
        const defaultString = utils.isNull(paramDefault) ? '' : paramDefault;
        let v = utils.isNull(paramString) ? defaultString : _.isString(paramString) ? paramString : String(paramString);
        if (utils.isInteger(paramMaxLength) && (paramMaxLength as number) >= 0) {
            if (paramMaxLength === 0) {
                v = '';
            } else if (v.length > (paramMaxLength as number)) {
                v = v.substring(0, paramMaxLength);
            }
        }
        return v;
    }
    /**
     * 检查处理字符串
     * - 如果要检查的字符串的值是一个null或undefined，则返回null
     * - 如果字符串经trim()处理后，为空串，则返回null
     * - 如果传入的不是字符串对象，会先转换成字符串后再做处理
     * - 其它情况，返回trim()的字符串
     * @param paramValue 要检查的字符串
     * @return {string | null} 返回null或trim()后的字符串
     */
    public static notNullEmptyString(paramValue: string): string | null {
        if (this.isNull(paramValue)) {
            return null;
        }
        const v = (_.isString(paramValue) ? paramValue : String(paramValue)).trim();
        if (v.length < 1) {
            return null;
        } else {
            return v;
        }
    }

    /**
     * 计算页的偏移量
     * - 优先使用 page/pageSize，它们不存在时退回 start/length 的语义
     */
    public static calcPageOffsetByPageInfo(paramPage: IPageInfo) {
        return this.calcPageOffset(paramPage.page, paramPage.pageSize);
    }
    /**
     * 计算页的偏移量
     * @param paramPageNo 第几页，从1开始
     * @param paramPageSize 每页的记录数
     * @return 偏移量
     */
    public static calcPageOffset(paramPageNo: number, paramPageSize: number) {
        return (paramPageNo - 1) * paramPageSize;
    }

    /**
     * 计算页信息
     * - 与mysql limit相对应
     * - 负数或非整数的 start 会按 0 处理，length 会夹到 [1, 1000]
     * @param paramStart 开始的下标，从0开始 默认值0
     * @param paramLength 对应的数量，取值范围 [1, 1000]，默认值为10
     */
    public static roundPageInfo(paramStart: number = 0, paramLength: number = 10): IPageInfo {
        const start = Number.isInteger(paramStart) && paramStart > 0 ? paramStart : 0;
        let length = Number.isInteger(paramLength) ? paramLength : 10;
        if (length < 1) {
            length = 10;
        } else if (length > 1000) {
            length = 1000;
        }
        // start 已经保证 >= 0，页数一定从 1 开始
        const page = Math.floor(start / length) + 1;
        return { start, length, page, pageSize: length };
    }
    /**
     * 计算最大页数 就是计算出来的页数
     * @param paramCount 总的记录数
     * @param paramPageSize 每页的记录数
     */
    public static calcMaxPage(paramCount: number, paramPageSize: number): XCommonRet<number> {
        const r = new XCommonRet<number>();
        r.setOK(0);
        do {
            if (!Number.isSafeInteger(paramCount)) {
                r.setError(error_common.ERR_FAIL, `paramCount = ${paramCount} is not safe integer!`);
                break;
            }

            if (!Number.isSafeInteger(paramPageSize)) {
                r.setError(error_common.ERR_FAIL, `paramPageSize = ${paramPageSize} is not safe integer!`);
                break;
            }

            if (paramPageSize <= 0) {
                r.setError(error_common.ERR_FAIL, `paramPageSize = ${paramPageSize} <= 0,  页数要是大于0的整数`);
                break;
            }

            if (paramCount <= 0) {
                // 如果记录数，小于等于0，则 总页数0
                break;
            }

            const p = paramCount % paramPageSize;
            let pageCnt = (paramCount - p) / paramPageSize;
            if (p > 0) {
                pageCnt++;
            }
            r.setOK(pageCnt);
        } while (false);
        return r;
    }
    /**
     * 取Set对象的key数组
     * @param paramSet 集合
     * @returns
     */
    public static getSetKeys<T>(paramSet: Set<T>): T[] {
        const r: T[] = [];
        for (const k of paramSet) {
            r.push(k);
        }
        return r;
    }
    /**
     * 取Map对象的key数组
     * @param paramMap Map
     * @returns
     */
    public static getMapKeys<K, V>(paramMap: Map<K, V>): K[] {
        const r: K[] = [];
        for (const [k] of paramMap) {
            r.push(k);
        }
        return r;
    }

    /**
     * 取Map对象的value数组
     * @param paramMap Map
     * @returns
     */
    public static getMapValues<K, V>(paramMap: Map<K, V>): V[] {
        const r: V[] = [];
        for (const [, v] of paramMap) {
            r.push(v);
        }
        return r;
    }

    /**
     * 取Map对象的key和value数组
     * @param paramMap Map
     * @returns
     */
    public static getMapKeyValues<K, V>(paramMap: Map<K, V>): { key: K[]; value: V[] } {
        const r: { key: K[]; value: V[] } = { key: [], value: [] };
        for (const [k, v] of paramMap) {
            r.key.push(k);
            r.value.push(v);
        }
        return r;
    }
    /**
     * 去除字符串中所有空白字符
     * @param paramV 指定的字符串
     * @returns 去除后的结果
     */
    public static trimAll(paramV: string): string {
        return paramV.replace(/[\s\uFEFF\xA0]/g, '');
    }
}

export default utils;
