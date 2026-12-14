// 这里将提供日期相关的工具函数
import { CommonReg, DatetimeConstant } from './constant';

const PadRadix = 10;
/**
 * 将整数生成字符串，不足2位补0
 * 仅在这个模块中使用，不对外使用
 * - 这个函数用js原生的 padStart 实现
 * @param n 要转换的整数
 * @return 转换后的字符串
 */
function pad2(n: number): string {
    return n.toString(PadRadix).padStart(2, '0');
}
/**
 * 将整数生成字符串，不足3位补0
 * 仅在这个模块中使用，不对外使用
 * - 这个函数用js原生的 padStart 实现
 * @param n 要转换的整数
 * @return 转换后的字符串
 */
function pad3(n: number): string {
    return n.toString(PadRadix).padStart(3, '0');
}

/**
 * 检查是不是字符串类型
 * @param paramValue 被检查的值
 * @return true 表示是字符串
 */
function isStringValue(paramValue: unknown): paramValue is string {
    return typeof paramValue === 'string';
}

/**
 * 检查年月日是不是一个真实存在的日期
 * - 主要用于挡掉 2 月 30 日、4 月 31 日这类"格式正确但不存在"的日期
 * @param paramYear 年
 * @param paramMonth 月，1-12
 * @param paramDay 日，1-31
 * @return true 表示这个日期真实存在
 */
function isValidYmd(paramYear: number, paramMonth: number, paramDay: number): boolean {
    if (!Number.isInteger(paramYear) || !Number.isInteger(paramMonth) || !Number.isInteger(paramDay)) {
        return false;
    }
    if (paramMonth < 1 || paramMonth > 12 || paramDay < 1 || paramDay > 31) {
        return false;
    }
    const d = new Date(paramYear, paramMonth - 1, paramDay);
    return d.getFullYear() === paramYear && d.getMonth() === paramMonth - 1 && d.getDate() === paramDay;
}

let TimeZoneMinute = new Date().getTimezoneOffset(); // 时区，单位，分
let TimeZoneSecond = TimeZoneMinute * DatetimeConstant.SECOND_PRE_MINUTE; // 时区，单位，秒
let TimeZoneMillis = TimeZoneSecond * DatetimeConstant.MILLIS_PRE_SECOND; // 时区，单位，毫秒数

/**
 * 更新时区信息
 */
function UpdateTimeZone() {
    TimeZoneMinute = new Date().getTimezoneOffset(); // 时区，单位，分
    TimeZoneSecond = TimeZoneMinute * DatetimeConstant.SECOND_PRE_MINUTE; // 时区，单位，秒
    TimeZoneMillis = TimeZoneSecond * DatetimeConstant.MILLIS_PRE_SECOND; // 时区，单位，毫秒数
}

/**
 * 日期相关的工具类
 *
 * @class datetimeUtils
 */
// tslint:disable-next-line: class-name
export class datetimeUtils {
    /**
     * 取当前UTC时间戳,毫秒数
     * @return 当前UTC时间戳
     */
    public static getNow(): number {
        return Date.now();
    }
    /**
     * 取当前本地时间戳
     * @return 当前本地时间戳
     */
    public static getLocalNow(): number {
        return Date.now() - TimeZoneMillis;
    }

    /**
     * 取当前UTC时间戳,毫秒数
     * @see getNow()
     * @return 当前UTC时间戳
     */
    public static getUTCNow(): number {
        return Date.now();
    }
    /**
     * 取当前UTC时间戳,秒数
     * @return 当前UTC时间戳
     */
    public static getNowSecond(): number {
        return Math.floor(Date.now() / DatetimeConstant.MILLIS_PRE_SECOND);
    }
    /**
     * 取当前UTC时间戳,秒数
     * @see getNowSecond() 两者结果一样
     * @return 当前UTC时间戳
     */
    public static getUTCNowSecond(): number {
        return Math.floor(Date.now() / DatetimeConstant.MILLIS_PRE_SECOND);
    }
    /**
     * 取当前本地时间戳，秒数
     * @return 当前本地时间戳
     */
    public static getLocalNowSecond(): number {
        return this.getUTCNowSecond() - TimeZoneSecond;
    }
    /**
     * 取时区，单位分
     * @return 时区
     */
    public static getTimeZoneMinute(): number {
        return TimeZoneMinute;
    }
    /**
     * 取时区，单位秒
     * @return 时区
     */
    public static getTimeZoneSecond(): number {
        return TimeZoneSecond;
    }
    /**
     * 取时区，单位毫秒
     * @return 时区
     */
    public static getTimeZoneMillis(): number {
        return TimeZoneMillis;
    }
    /**
     * 更新时区
     */
    public static UpdateTimeZoneValue(): void {
        UpdateTimeZone();
    }

    /**
     * 将指定日期的对象,转换为年月日-时分秒的字符串
     * 格式为YYYY-MM-DD HH:mm:ss.ddd
     *
     * @static
     * @param paramDate 要转的日期对象
     * @param paramMillisFlag 是否带毫秒数
     * @param paramDaySplit 日期分隔符
     * @param paramTimeSplit 时间分隔符
     * @param paramMillisSplit 毫秒分隔符
     * @param paramDatetimeSplit 日期和时间的分隔符
     * @return 转换后的字符串
     *
     * @memberOf datetimeUtils
     */
    public static dateString(
        paramDate: Date,
        paramMillisFlag = true,
        paramDaySplit = '-',
        paramTimeSplit = ':',
        paramMillisSplit = '.',
        paramDatetimeSplit = ' ',
    ): string {
        const d = paramDate;
        const dateString = [d.getFullYear(), pad2(d.getMonth() + 1), pad2(d.getDate())].join(paramDaySplit);
        const timeString = [pad2(d.getHours()), pad2(d.getMinutes()), pad2(d.getSeconds())].join(paramTimeSplit);
        if (paramMillisFlag) {
            return [dateString, paramDatetimeSplit, timeString, paramMillisSplit, pad3(d.getMilliseconds())].join('');
        } else {
            return [dateString, paramDatetimeSplit, timeString].join('');
        }
    }

    /**
     * 生成日期相关的字符串
     * @param paramDate 要转的日期对象
     * @param paramDaySplit 日期分隔符
     * @returns String 生成的日期字符串
     */
    public static getDateString(paramDate: Date, paramDaySplit = '-'): string {
        return [paramDate.getFullYear(), pad2(paramDate.getMonth() + 1), pad2(paramDate.getDate())].join(paramDaySplit);
    }
    /**
     * 生成时间相关的字符串
     * @param paramDate 要转的日期对象
     * @param paramTimeSplit 时间分隔符，默认为:
     * @param paramMillisFlag 是需要输出毫秒数，默认为true
     * @param paramMillisSplit 时间与毫秒的分隔符,默认为.
     * @return string 时间相关的字符串
     */
    public static getTimeString(paramDate: Date, paramTimeSplit = ':', paramMillisFlag = true, paramMillisSplit = '.'): string {
        const timeString = [pad2(paramDate.getHours()), pad2(paramDate.getMinutes()), pad2(paramDate.getSeconds())].join(paramTimeSplit);
        if (paramMillisFlag) {
            return [timeString, paramMillisSplit, pad3(paramDate.getMilliseconds())].join('');
        } else {
            return timeString;
        }
    }
    /**
     * 生成YYYYMMDD_HHmmssddd格式的时间字符串
     *
     * @static
     * @param paramDate 要生成日期
     * @param paramMillisFlag 是要否要毫秒
     * @return 生成的字符串
     *
     * @memberof datetimeUtils
     */
    public static dateStringByFile(paramDate: Date, paramMillisFlag: boolean = true): string {
        const d = paramDate;
        const dateString = [
            d.getFullYear(),
            pad2(d.getMonth() + 1),
            pad2(d.getDate()),
            '_',
            pad2(d.getHours()),
            pad2(d.getMinutes()),
            pad2(d.getSeconds()),
            paramMillisFlag ? pad3(d.getMilliseconds()) : '',
        ].join('');
        return dateString;
    }
    /**
     * 将当前时间，转换为时间字符串
     *
     * @static
     * @param paramMillisFlag true 是否带毫秒数
     * @return
     *
     * @memberOf datetimeUtils
     */
    public static nowDateString(paramMillisFlag = true): string {
        return this.dateString(new Date(), paramMillisFlag);
    }

    /**
     * 判断是否是有效的时间戳
     * @param paramUTC
     * @return 判断结果
     * - true 表示有效
     * - false 表示无效
     */
    public static isValidUTC(paramUTC: number): boolean {
        if (Number.isSafeInteger(paramUTC) && paramUTC >= DatetimeConstant.MIN_UTC && paramUTC <= DatetimeConstant.MAX_UTC) {
            return true;
        } else {
            return false;
        }
    }
    /**
     * 将指定日期的时间戳,转换为年月日-时分秒的字符串
     * 格式为YYYY-MM-DD HH:mm:ss.ddd
     *
     * @static
     * @param paramUTC 要转的日期对象
     * @param paramMillisFlag 是否带毫秒数
     * @param paramDaySplit 日期分隔符
     * @param paramTimeSplit 时间分隔符
     * @param paramMillisSplit 毫秒分隔符
     * @param paramDatetimeSplit 日期和时间的分隔符
     * @return 转换后的字符串, 如果是无效时间戳，则返回null
     *
     * @memberOf datetimeUtils
     */
    public static dateStringByUTC(
        paramUTC: number,
        paramMillisFlag = true,
        paramDaySplit = '-',
        paramTimeSplit = ':',
        paramMillisSplit = '.',
        paramDatetimeSplit = ' ',
    ): string | null {
        if (!this.isValidUTC(paramUTC)) {
            return null;
        }
        return this.dateString(new Date(paramUTC), paramMillisFlag, paramDaySplit, paramTimeSplit, paramMillisSplit, paramDatetimeSplit);
    }
    /**
     * 将指定日期的本地时间,转换为年月日-时分秒的字符串
     * 格式为YYYY-MM-DD HH:mm:ss.ddd
     *
     * @static
     * @param paramLocalTime 要转的本地时间戳
     * @param paramMillisFlag 是否带毫秒数
     * @param paramDaySplit 日期分隔符
     * @param paramTimeSplit 时间分隔符
     * @param paramMillisSplit 毫秒分隔符
     * @param paramDatetimeSplit 日期和时间的分隔符
     * @return 转换后的字符串, 如果是无效时间戳，则返回null
     *
     * @memberOf datetimeUtils
     */
    public static dateStringByMillis(
        paramLocalTime: number,
        paramMillisFlag = true,
        paramDaySplit = '-',
        paramTimeSplit = ':',
        paramMillisSplit = '.',
        paramDatetimeSplit = ' ',
    ): string | null {
        return this.dateStringByUTC(this.ToUTCTime(paramLocalTime), paramMillisFlag, paramDaySplit, paramTimeSplit, paramMillisSplit, paramDatetimeSplit);
    }
    /**
     * 将yyyy-mm-dd hh:mm:ss的时间日期字符串，转换为utc时间戳，单位毫秒数
     * - 注意：返回 INVALID_UTC(0) 表示失败，而 0 同时也是合法的 1970-01-01T00:00:00.000Z
     *   如果这个区别对你有影响，请用 DateTimeStringToUTCEx
     * @param paramDateTimeString 要解析的时间字符串
     * @return 返回结果， 0 表示失败，无效时间
     */
    public static DateTimeStringToUTC(paramDateTimeString: string): number {
        const r = this.DateTimeStringToUTCEx(paramDateTimeString);
        return r === null ? DatetimeConstant.INVALID_UTC : r;
    }
    /**
     * 将yyyy-mm-dd hh:mm:ss的时间日期字符串，转换为utc时间戳，单位毫秒数
     * - 与 DateTimeStringToUTC 的区别是：失败时返回 null，不会与合法的 0 混淆
     * @param paramDateTimeString 要解析的时间字符串
     * @return 解析成功返回时间戳（包含合法的 0），失败返回 null
     */
    public static DateTimeStringToUTCEx(paramDateTimeString: string): number | null {
        if (!isStringValue(paramDateTimeString)) {
            return null;
        }
        const r = new Date(paramDateTimeString).getTime();
        if (Number.isNaN(r)) {
            return null;
        }
        // 注意：isValidUTC 会把 1970-01-01T00:00:00.000Z（时间戳正好是 0）判为无效，
        // 这里单独放行，保证 Ex 版本能区分"解析失败"和"合法的 0"。
        if (r === 0) {
            return 0;
        }
        if (!this.isValidUTC(r)) {
            return null;
        }
        return r;
    }
    /**
     * 将UTC时间转换为本地时间
     * @param paramUTC
     * @return {Number}
     */
    public static ToLocalTime(paramUTC: number): number {
        return paramUTC - TimeZoneMillis;
    }
    /**
     * 将本地时间转换为UTC时间
     * @param paramLocalTime
     * @return {Number}
     */
    public static ToUTCTime(paramLocalTime: number): number {
        return paramLocalTime + TimeZoneMillis;
    }
    /**
     * 取当天0点时间的UTC时间
     * - 以本地时间的 0 点为界
     * - 1970 年以前的日期也能正确计算
     * @param paramUTC 当前的UTC时间，单位毫秒
     * @return 当天本地 0 点对应的 UTC 时间戳
     */
    public static getTodayZeroTime(paramUTC: number): number {
        const localTime = this.ToLocalTime(paramUTC);
        const zeroLocal = Math.floor(localTime / DatetimeConstant.MILLIS_PRE_DAY) * DatetimeConstant.MILLIS_PRE_DAY;
        return this.ToUTCTime(zeroLocal);
    }
    /**
     * 判断是不是同一天
     * @param paramUTC1
     * @param paramUTC2
     * @return
     */
    public static isSameDay(paramUTC1: number, paramUTC2: number) {
        const t1 = this.getTodayZeroTime(paramUTC1);
        const t2 = this.getTodayZeroTime(paramUTC2);
        return t1 === t2;
    }

    /**
     * 比较本地时间相关的天数差
     * @param paramUTC1 毫秒数
     * @param paramUTC2 毫秒数
     * @return 相差的天数，同一天，返回0
     */
    public static diffLocalDays(paramUTC1: number, paramUTC2: number): number {
        const t1 = this.CalcLocalDaysByUTC(paramUTC1);
        const t2 = this.CalcLocalDaysByUTC(paramUTC2);
        return t1 - t2;
    }

    /**
     * 比较两个日期本地时间的天数差
     * @see diffLocalDays 两者的区别是传入参数的类型不一样
     * @param paramDate1 日期1
     * @param paramDate2 日期2
     * @return 相差的天数，同一天，返回0
     */
    public static diffLocalDaysByDate(paramDate1: Date, paramDate2: Date): number {
        const t1 = this.CalcLocalDaysByUTC(paramDate1.getTime());
        const t2 = this.CalcLocalDaysByUTC(paramDate2.getTime());
        return t1 - t2;
    }

    /**
     * 计算，1970到指定时间戳的本地天数
     * - 以本地时间的 0 点为天与天的边界
     * - 1970 年以前的时间也能正确计算（结果为负数）
     * @param paramUTC 指定日期的时间戳
     * @return 计算出来的本地天数
     */
    public static CalcLocalDaysByUTC(paramUTC: number): number {
        const localTime = this.ToLocalTime(paramUTC);
        // 注意：不能用 % 取模后相减，因为 JS 的 % 结果符号跟随被除数，负数会被向上取整
        return Math.floor(localTime / DatetimeConstant.MILLIS_PRE_DAY);
    }
    /**
     * 计算，公元元年到指定时间戳的本地天数
     * - 与Mysql的to_days计算结果相同
     * @param paramUTC 指定日期的时间戳
     * @return 计算出来的本地天数
     */
    public static CalcLocalDaysByUTCAtFirst(paramUTC: number): number {
        return this.CalcLocalDaysByUTC(paramUTC) + DatetimeConstant.DAYS_1970;
    }

    /**
     * 计算，1970到指定时间的本地天数
     * @param paramDate 指定的日期
     * @return 计算出来的本地天数
     */
    public static CalcLocalDaysByDate(paramDate: Date): number {
        return this.CalcLocalDaysByUTC(paramDate.getTime());
    }
    /**
     * 计算，公元元年到指定时间的本地天数
     * - 与Mysql的to_days计算结果相同
     * @param paramDate 指定的日期
     * @return 计算出来的本地天数
     */
    public static CalcLocalDaysByDateAtFirst(paramDate: Date): number {
        return this.CalcLocalDaysByUTCAtFirst(paramDate.getTime());
    }
    /**
     * 使用正则表达式 simpleDate 检查日期格式
     * - 支持 YYYYMMDD
     * - 同时会检查该日期是否真实存在（如 20220230 会返回 null）
     * @param paramValue YYYYMMDD格式的字符串
     * @returns
     *  - null 无效的格式
     *  - { year: string, month: string, day: string } 有效的则返加日期结构
     */
    public static isSimpleDate(paramValue: string) {
        if (!isStringValue(paramValue)) {
            return null;
        }
        const r = CommonReg.simpleDate.exec(paramValue);
        if (!r) {
            return null;
        }
        if (!isValidYmd(+r[1], +r[2], +r[3])) {
            return null;
        }
        return {
            year: r[1],
            month: r[2],
            day: r[3],
        };
    }
    /**
     * 使用正则表达式 simpleDate 检查日期格式（isSimpleDate 的旧名称）
     * @deprecated 拼写有误，请改用 isSimpleDate
     * @param paramValue YYYYMMDD格式的字符串
     * @see isSimpleDate
     */
    public static isSampleDate(paramValue: string) {
        return this.isSimpleDate(paramValue);
    }
    /**
     * 使用正则表达式 baseDate 检查日期格式
     * - YYYY-MM-DD
     * - YYYY/MM/DD
     * - YYYY\MM\DD
     * - YYYY.MM.DD
     * - YYYY MM DD
     * - YYYY年MM月DD日
     * - 前后两个分隔符必须一致，且会检查该日期是否真实存在（如 20220230 会返回 null）
     * @param paramValue YYYY-MM-DD YYYY/MM/DD YYYY\MM\DD YYYY.MM.DD YYYY MM DD等日期格式的字符串
     * @returns
     *  - null 无效的格式或日期不存在
     *  - { year: string, month: string, day: string } 有效的则返加日期结构
     */
    public static isBaseDate(paramValue: string) {
        if (!isStringValue(paramValue)) {
            return null;
        }
        const r = CommonReg.baseDate.exec(paramValue);
        if (!r) {
            return null;
        }
        // 分组 3、4 是分隔符形式的月日；分组 5、6 是中文年月日形式的月日
        const month = r[3] ?? r[5];
        const day = r[4] ?? r[6];
        if (!isValidYmd(+r[1], +month, +day)) {
            return null;
        }
        return {
            year: r[1],
            month: month.padStart(2, '0'),
            day: day.padStart(2, '0'),
        };
    }
    /**
     * 将excel中提取日期类型获得的日期整数，转换为指定的日期
     * - excel 的日期序列号以 1900-01-00 为起点，本函数以 1970-01-01（序列号 25569）为基准换算
     * @param paramExcelDate excel中日期类型（序列号）
     * @returns
     *  - null 无效的格式或超出支持范围
     *  - { year: string, month: string, day: string } 有效的则返加日期结构
     */
    public static isExcelDate(paramExcelDate: number) {
        const maxExcelDays = 182623; // 2400-01-01
        const minExcelDays = 25569; // 1970-01-01
        // 只要不是有限数（NaN、Infinity、-Infinity）就直接判无效
        if (!Number.isFinite(paramExcelDate)) {
            return null;
        }
        const intValue = Math.floor(paramExcelDate);
        if (intValue < minExcelDays || intValue > maxExcelDays) {
            // 如果超出指定范围
            return null;
        }
        const timeStamp = Math.round((intValue - minExcelDays) * DatetimeConstant.MILLIS_PRE_DAY + datetimeUtils.getTimeZoneMillis());
        const d = new Date(timeStamp);
        if (Number.isNaN(d.getTime())) {
            return null;
        }
        return {
            year: String(d.getFullYear()),
            month: String(d.getMonth() + 1).padStart(2, '0'),
            day: String(d.getDate()).padStart(2, '0'),
        };
    }
}
