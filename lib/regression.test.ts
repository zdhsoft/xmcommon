import { describe, expect, test } from '@jest/globals';
import utils from './utils';
import { datetimeUtils } from './datetimeUtils';
import { CommonReg, DatetimeConstant } from './constant';
import { XCommonRet, common_ret } from './common_ret';
import { EnumUtils } from './enumUtils';
import { CNYCurrency } from './cnycurrency';
import { EnumSimpleCodeError } from './simplecode';

describe('utils 修复后的行为', () => {
    test('formatNumber 应该正确格式化', () => {
        // 原 bug：substr 把长度参数当成偏移，导致字符重复
        expect(utils.formatNumber(12345.999, '#,##0.00')).toBe('12,345.99');
        expect(utils.formatNumber(12345.999, '#,##0.##')).toBe('12,345.99');
        expect(utils.formatNumber(123, '000000')).toBe('000123');
        expect(utils.formatNumber(1234567, '#,##0')).toBe('1,234,567');
        expect(utils.formatNumber(1234, '#,##0.00')).toBe('1,234.00');
        expect(utils.formatNumber(0.5, '0.00')).toBe('0.50');
        expect(utils.formatNumber(0, '0')).toBe('0');
        expect(utils.formatNumber(-1234.567, '#,##0.00')).toBe('-1,234.56');
        // 非法值不再输出乱码
        expect(utils.formatNumber(NaN, '#,##0.00')).toBe('');
        expect(utils.formatNumber(Infinity, '#,##0.00')).toBe('');
    });

    test('isEmpty 对 Map/Set/函数', () => {
        expect(utils.isEmpty(new Map())).toBe(true);
        expect(utils.isEmpty(new Map([['a', 1]]))).toBe(false);
        expect(utils.isEmpty(new Set())).toBe(true);
        expect(utils.isEmpty(new Set([1]))).toBe(false);
        expect(utils.isEmpty(() => 1)).toBe(false);
        expect(utils.isEmpty({ a: 1 })).toBe(false);
        expect(utils.isEmpty(Buffer.alloc(0))).toBe(true);
        expect(utils.isEmpty(Buffer.alloc(3))).toBe(false);
    });

    test('isPlainObject', () => {
        expect(utils.isPlainObject({})).toBe(true);
        expect(utils.isPlainObject(Object.create(null))).toBe(true);
        expect(utils.isPlainObject([])).toBe(false);
        expect(utils.isPlainObject(() => 1)).toBe(false);
        expect(utils.isPlainObject(new Date())).toBe(false);
        expect(utils.isPlainObject(null)).toBe(false);
    });

    test('checkObjectProperty 不依赖参考值的真假', () => {
        // 参考值 a 为 0（假值）时，也必须被认为是"必要的属性"
        expect(utils.checkObjectProperty({}, { a: 0 }).lack).toEqual(['a']);
        expect(utils.checkObjectProperty({}, { a: 0 }).code).toBe(1);
        // 数组不是普通对象
        expect(utils.checkObjectProperty([], {}).code).toBe(-1);
        // 多余的属性
        const r = utils.checkObjectProperty({ a: 1, b: 2 }, { a: 0 });
        expect(r.extra).toEqual(['b']);
        expect(r.lack).toEqual([]);
    });

    test('roundPercentage 字符串与数字结果一致', () => {
        expect(utils.roundPercentage(12.3456)).toBe(1234.56);
        expect(utils.roundPercentage('12.3456')).toBe(1234.56);
        expect(utils.roundPercentage(0.1234)).toBe(12.34);
        expect(utils.roundPercentage('0.1234')).toBe(12.34);
        expect(utils.roundPercentage(null as unknown as number)).toBe(0);
        expect(utils.roundPercentage('abc')).toBe(0);
        expect(utils.formatPercentage(0.1234)).toBe('12.34%');
        expect(utils.formatPercentage('0.1234')).toBe('12.34%');
    });

    test('options 连续参数不会串位', () => {
        const r1 = utils.options(['--debug', '--port', '8080', 'a.txt']);
        expect(r1.args).toEqual({ debug: true, port: '8080' });
        expect(r1._).toEqual(['a.txt']);

        const r2 = utils.options(['-a', '-b', '1']);
        expect(r2.args).toEqual({ a: true, b: '1' });
        expect(r2._).toEqual([]);

        // 末尾没有值的参数记为 true
        expect(utils.options(['--onlyflag']).args).toEqual({ onlyflag: true });

        // 支持 --name=value
        expect(utils.options(['--port=8080']).args).toEqual({ port: '8080' });
    });

    test('formatMemory 对异常输入', () => {
        expect(utils.formatMemory(1024)).toBe('1.00KB');
        expect(utils.formatMemory(0)).toBe('0');
        expect(utils.formatMemory(NaN)).toBe('0');
        expect(utils.formatMemory(Infinity)).toBe('0');
        expect(utils.formatMemory(-1)).toBe('0');
        expect(utils.formatMemory(1536.6)).toBe('1.50KB');
    });

    test('random* 参数非法时不返回 NaN', () => {
        expect(utils.randomScope(0)).toBe(0);
        expect(utils.randomScope(-1)).toBe(0);
        // min > max 时自动交换
        for (let i = 0; i < 20; i++) {
            const v = utils.randomBetween(10, 5);
            expect(v).toBeGreaterThanOrEqual(5);
            expect(v).toBeLessThanOrEqual(10);
        }
        const r = utils.randomScope(10);
        expect(Number.isInteger(r)).toBe(true);
        expect(r).toBeGreaterThanOrEqual(0);
        expect(r).toBeLessThan(10);
    });

    test('limitString 对非字符串也会截断', () => {
        expect(utils.limitString('abcdef', 3)).toBe('abc');
        expect(utils.limitString(12345 as unknown as string, 2)).toBe('12');
        expect(utils.limitString('abc', 0)).toBe('');
    });

    test('roundPageInfo 起始页从 1 开始', () => {
        expect(utils.roundPageInfo(0, 10)).toEqual({ start: 0, length: 10, page: 1, pageSize: 10 });
        expect(utils.roundPageInfo(-5, 10).page).toBe(1);
        expect(utils.roundPageInfo(-5, 10).start).toBe(0);
        expect(utils.roundPageInfo(0, 2000).length).toBe(1000);
    });

    test('ToInteger 固定十进制', () => {
        expect(utils.ToInteger('0x10')).toBe(0);
        expect(utils.ToInteger('12abc')).toBe(12);
        expect(utils.ToInteger('abc', 5)).toBe(5);
    });

    test('isDirSync/isFileSync 路径不存在时返回 false', () => {
        expect(utils.isDirSync('/definitely/not/exist')).toBe(false);
        expect(utils.isFileSync('/definitely/not/exist')).toBe(false);
        expect(utils.isDirSync(process.cwd())).toBe(true);
    });

    test('GetStackInfo 返回调用者', () => {
        function myCaller() {
            return utils.GetStackInfo();
        }
        const s = myCaller();
        // 应该拿到 myCaller 自己（即"调用 GetStackInfo 的那个函数"），而不是 GetStackInfo
        expect(s?.getFunctionName()).toBe('myCaller');
    });

    test('objectOpts 不接受数组与函数', () => {
        expect(utils.objectOpts({ a: 1 }, null)).toEqual({ a: 1 });
        expect(utils.objectOpts([], 'default')).toBe('default');
        expect(utils.objectOpts(() => 1, 'default')).toBe('default');
    });
});

describe('datetimeUtils 修复后的行为', () => {
    test('isBaseDate 各种合法格式', () => {
        expect(datetimeUtils.isBaseDate('2022-01-05')).toEqual({ year: '2022', month: '01', day: '05' });
        expect(datetimeUtils.isBaseDate('2022/01/05')).toEqual({ year: '2022', month: '01', day: '05' });
        expect(datetimeUtils.isBaseDate('2022.01.05')).toEqual({ year: '2022', month: '01', day: '05' });
        expect(datetimeUtils.isBaseDate('2022 01 05')).toEqual({ year: '2022', month: '01', day: '05' });
        expect(datetimeUtils.isBaseDate('2022年01月05日')).toEqual({ year: '2022', month: '01', day: '05' });
        expect(datetimeUtils.isBaseDate('2022年01月05')).toEqual({ year: '2022', month: '01', day: '05' });
        // 1.x 一直支持单位数的月/日，不能被收紧掉（向后兼容）
        expect(datetimeUtils.isBaseDate('2022-1-5')).toEqual({ year: '2022', month: '01', day: '05' });
        expect(datetimeUtils.isBaseDate('2022/1/5')).toEqual({ year: '2022', month: '01', day: '05' });
        expect(datetimeUtils.isBaseDate('2022年1月5日')).toEqual({ year: '2022', month: '01', day: '05' });
        expect(datetimeUtils.isBaseDate('2022-12-31')).toEqual({ year: '2022', month: '12', day: '31' });
    });

    test('isBaseDate 拒绝非法格式与不存在的日期', () => {
        expect(datetimeUtils.isBaseDate('')).toBeNull();
        expect(datetimeUtils.isBaseDate(null as unknown as string)).toBeNull();
        expect(datetimeUtils.isBaseDate('2022-13-01')).toBeNull();
        expect(datetimeUtils.isBaseDate('2022-01-0')).toBeNull();
        expect(datetimeUtils.isBaseDate('2022-02-31')).toBeNull();
        expect(datetimeUtils.isBaseDate('2022-1-32')).toBeNull();
        // 前后分隔符必须一致
        expect(datetimeUtils.isBaseDate('2022-01/05')).toBeNull();
        expect(datetimeUtils.isBaseDate('2022年01-05')).toBeNull();
        // 用 - 分隔却带"日"字
        expect(datetimeUtils.isBaseDate('2022-01-05日')).toBeNull();
    });

    test('isSimpleDate / isSampleDate', () => {
        expect(datetimeUtils.isSimpleDate('20220105')).toEqual({ year: '2022', month: '01', day: '05' });
        expect(datetimeUtils.isSimpleDate('20220231')).toBeNull();
        expect(datetimeUtils.isSimpleDate('20221301')).toBeNull();
        // 旧名称保持兼容
        expect(datetimeUtils.isSampleDate('20220105')).toEqual({ year: '2022', month: '01', day: '05' });
    });

    test('isExcelDate 非法入参返回 null', () => {
        expect(datetimeUtils.isExcelDate(25569)).toEqual({ year: '1970', month: '01', day: '01' });
        expect(datetimeUtils.isExcelDate(182623)).toEqual({ year: '2400', month: '01', day: '01' });
        expect(datetimeUtils.isExcelDate(NaN)).toBeNull();
        expect(datetimeUtils.isExcelDate(Infinity)).toBeNull();
        expect(datetimeUtils.isExcelDate(undefined as unknown as number)).toBeNull();
        expect(datetimeUtils.isExcelDate(0)).toBeNull();
    });

    test('1970 年以前的天数计算', () => {
        // 1970-01-01 之前，用 floor 而不是截断，避免整体偏移一天
        const t = new Date(1960, 2, 1, 10, 30).getTime();
        const localMs = t - new Date().getTimezoneOffset() * 60000;
        expect(datetimeUtils.CalcLocalDaysByUTC(t)).toBe(Math.floor(localMs / 86400000));

        const t2 = new Date(1969, 5, 15, 0, 0, 1).getTime();
        const localMs2 = t2 - new Date().getTimezoneOffset() * 60000;
        expect(datetimeUtils.CalcLocalDaysByUTC(t2)).toBe(Math.floor(localMs2 / 86400000));

        // 当天 0 点必须是当天的 0 点，不能跑到第二天
        const zero = new Date(datetimeUtils.getTodayZeroTime(t2));
        expect(zero.getDate()).toBe(15);
        expect(zero.getHours()).toBe(0);
    });

    test('DateTimeStringToUTCEx 区分失败与合法的 0', () => {
        expect(datetimeUtils.DateTimeStringToUTC('abc')).toBe(0);
        expect(datetimeUtils.DateTimeStringToUTCEx('abc')).toBeNull();
        // 1970-01-01T00:00:00Z 的时间戳正好是 0，属于合法值
        expect(datetimeUtils.DateTimeStringToUTCEx('1970-01-01T00:00:00Z')).toBe(0);
        // 1 毫秒之后也是合法的
        expect(datetimeUtils.DateTimeStringToUTCEx('1970-01-01T00:00:00.001Z')).toBe(1);
    });
});

describe('CommonReg 修复后的行为', () => {
    test('baseRangeDate 支持两位年份', () => {
        expect(CommonReg.baseRangeDate.test('2022-01-05 2022-02-06')).toBe(true);
        expect(CommonReg.baseRangeDate.test('22-01-05 22-02-06')).toBe(true);
        // 原来的 bug：d{2} 被当成字面量，导致 "dd-01-05" 也能匹配
        expect(CommonReg.baseRangeDate.test('dd-01-05 dd-02-06')).toBe(false);
    });

    test('currency 不接受尾点为空的写法', () => {
        expect(CommonReg.currency.test('1234.5678')).toBe(true);
        expect(CommonReg.currency.test('123.')).toBe(false);
        expect(CommonReg.currency.test('1.23456')).toBe(false);
    });

    test('url 支持多级路径与查询串', () => {
        expect(CommonReg.url.test('https://a.com/b/c')).toBe(true);
        expect(CommonReg.url.test('https://a.com/path/to/res?x=1&y=2')).toBe(true);
        expect(CommonReg.url.test('ftp://a.com')).toBe(false);
    });

    test('integer / decimal 不接受尾点为空的写法', () => {
        expect(CommonReg.integer.test('0')).toBe(true);
        expect(CommonReg.integer.test('007')).toBe(false);
        expect(CommonReg.decimal.test('1.')).toBe(false);
        expect(CommonReg.decimal.test('0.5')).toBe(true);
    });

    test('mobile_cn_none 第二位要求 3-9', () => {
        expect(CommonReg.mobile_cn_none.test('13800138000')).toBe(true);
        expect(CommonReg.mobile_cn_none.test('12000000000')).toBe(false);
    });
});

describe('common_ret / XCommonRet', () => {
    test('setOK 会清空旧错误信息', () => {
        const r = new XCommonRet<number>();
        r.setError(-1, 'boom').setOK(5);
        expect(r.err).toBe(0);
        expect(r.msg).toBe('');
        expect(r.isOK).toBe(true);

        const c = new common_ret();
        c.setError(-1, 'boom').setOK(1);
        expect(c.msg).toBe('');
    });
});

describe('EnumUtils', () => {
    enum Color {
        Red = 1,
        Green = 2,
    }
    test('keyInEnum 判断的是 key', () => {
        expect(EnumUtils.keyInEnum('Red', Color)).toBe(true);
        expect(EnumUtils.keyInEnum('1', Color)).toBe(false);
        expect(EnumUtils.valueInEnum(1, Color)).toBe(true);
        expect(EnumUtils.getEnumKeys(Color)).toEqual(['Red', 'Green']);
    });

    test('拼写错误的兼容别名不应污染枚举成员列表', () => {
        const keys = EnumUtils.getEnumKeys(EnumSimpleCodeError);
        expect(keys).toEqual(['OK', 'SEED_NOT_INTEGER', 'DATA_NOT_BUFFER', 'DATA_SIZE_TOO_LOW']);
        // 别名仍然可以访问，且指向同一个值
        expect((EnumSimpleCodeError as unknown as Record<string, number>).DATA_SIZE_TO_LOW).toBe(3);
        expect(EnumUtils.valueInEnum(3, EnumSimpleCodeError)).toBe(true);
    });
});

describe('审核补充的回归点', () => {
    test('selfAdd/selfSub 溢出时保持原金额不变', () => {
        const c = new CNYCurrency(90071992547409.91);
        c.selfAdd(0.01);
        expect(c.isErr).toBe(true);
        // 溢出后不能被静默清成 0
        expect(c.value).toBe(90071992547409.91);

        const d = new CNYCurrency(-90071992547409.91);
        d.selfSub(0.01);
        expect(d.isErr).toBe(true);
        expect(d.value).toBe(-90071992547409.91);
    });

    test('MIN_UTC 与 INVALID_UTC 不冲突', () => {
        expect(DatetimeConstant.INVALID_UTC).toBe(0);
        expect(DatetimeConstant.MIN_UTC).toBe(1);
    });

    test('isBaseDate 保持 1.x 的单位数月日兼容', () => {
        const r = datetimeUtils.isBaseDate('2022-1-5');
        expect(r).toEqual({ year: '2022', month: '01', day: '05' });
    });
});
